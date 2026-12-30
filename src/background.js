// Örtü — arka plan (Chrome'da service worker, Firefox'ta event page)
//
// Görevleri:
//   • token → gerçek değer haritasını tutmak (chrome.storage.session: yalnızca
//     bellekte, diske YAZILMAZ, tarayıcı kapanınca kaybolur)
//   • sağ tık menüsü ve klavye kısayollarını sayfaya iletmek
//   • kullanıcının eklediği ek siteler için content script'i dinamik kaydetmek
//   • yalnızca "kaç veri maskelendi" sayacını tutmak (içerik asla saklanmaz)
//
// Gizli pencereden diske HİÇBİR ŞEY yazılmaz: denetim kaydı ve sayaç dahil.
// Haritası da ayrı durur ve son gizli pencere kapanınca silinir.
//
// Haritanın kalıcı olmaması bilinçli. Diske yazmak, tarayıcı yenilendikten
// sonra da çözebilmeyi sağlardı ama kişisel veriyi diske indirirdi. Oturum
// belleği bu iş için yeterli.

// Firefox'ta importScripts yok; orada bu iki dosyayı manifest yüklüyor
// (tools/package.js, firefoxManifest).
if (typeof importScripts === 'function') importScripts('/src/i18n.js', '/src/policy.js');

const MAP_LIMIT = 4000;      // site başına en fazla token
const SCRIPT_ID = 'ortu-extra';

const CORE_FILES = [
    'engine/dictionaries.js',
    'engine/patterns.js',
    'engine/detect.js',
    'engine/tokenize.js',
    'engine/compliance.js',
    'src/i18n.js',
    'src/policy.js',
    'src/yazi.js',
    'src/ui.js',
    'src/content.js',
];

// ─── Kurulum ─────────────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(async (details) => {
    const { settings } = await chrome.storage.local.get('settings');
    // Sürüm yükseltmesinde eski ayarları taşı ve diske geri yaz; yoksa her
    // okumada tekrar çevirmek gerekir ve bir yerde unutulur.
    const migrated = ortuMigrate(settings);

    // Tanıtım yalnızca SIFIRDAN kurulumda açılır. Ölçüt iki şey birden:
    // kurulum sebebi 'install' VE depoda hiç ayar yok. Yalnızca sebebe
    // bakmak yetmez — eklentiyi kaldırıp yeniden kuran ya da geliştirme
    // sırasında yeniden yükleyen kullanıcı her seferinde karşılama
    // sayfasıyla karşılaşırdı.
    const ilkKurulum = !settings && details && details.reason === 'install';
    if (!ilkKurulum) migrated.onboarded = true;

    await chrome.storage.local.set({ settings: migrated });
    buildMenus(migrated);
    registerExtraSites();

    if (ilkKurulum) {
        chrome.tabs.create({ url: chrome.runtime.getURL('src/welcome.html') });
    }
});

chrome.runtime.onStartup.addListener(async () => {
    const { settings } = await chrome.storage.local.get('settings');
    buildMenus(ortuMigrate(settings));
    registerExtraSites();
});

// Menü başlıkları Chrome'da kalıcıdır: dil değişince yeniden kurulmaları
// gerekir, yoksa sağ tık menüsü eski dilde kalır. remove-then-create yerine
// removeAll kullanılıyor çünkü hangi menünün var olduğunu bilmek gerekmiyor.
function buildMenus(settings) {
    const lang = ortuPickLang(settings, chrome.i18n && chrome.i18n.getUILanguage
        ? chrome.i18n.getUILanguage() : 'tr');
    chrome.contextMenus.removeAll(() => {
        void chrome.runtime.lastError;
        chrome.contextMenus.create({
            id: 'ortu-mask',
            title: ortuT('menu.maskField', lang),
            contexts: ['editable'],
        }, () => void chrome.runtime.lastError);
        chrome.contextMenus.create({
            id: 'ortu-decode',
            title: ortuT('menu.decode', lang),
            contexts: ['selection'],
        }, () => void chrome.runtime.lastError);
    });
}

// Dil ayarı değişince menüleri tazele.
let lastMenuLang = null;
chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.settings) return;
    const s = ortuMigrate(changes.settings.newValue);
    const l = ortuPickLang(s, chrome.i18n && chrome.i18n.getUILanguage
        ? chrome.i18n.getUILanguage() : 'tr');
    if (l === lastMenuLang) return;
    lastMenuLang = l;
    buildMenus(s);
});

// ─── Menü ve kısayollar ──────────────────────────────────────────────────────

chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (!tab || tab.id == null) return;
    send(tab.id, info.menuItemId === 'ortu-decode' ? 'ortu:decode-selection' : 'ortu:mask-field');
});

chrome.commands.onCommand.addListener(async (command) => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || tab.id == null) return;
    if (command === 'ortu-mask-field') send(tab.id, 'ortu:mask-field');
    else if (command === 'ortu-decode') send(tab.id, 'ortu:decode-selection');
});

function send(tabId, type) {
    chrome.tabs.sendMessage(tabId, { type }, () => void chrome.runtime.lastError);
}

// ─── Mesajlar ────────────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((msg, sender, respond) => {
    if (!msg || !msg.type) return;
    const gizli = !!(sender && sender.tab && sender.tab.incognito);

    if (msg.type === 'ortu:store-map') {
        storeMap(msg.host, msg.entries, gizli).then(() => respond({ ok: true }));
        return true;
    }

    if (msg.type === 'ortu:get-map') {
        // Belge jetonları yalnızca çözme anında ekleniyor; numaralandırma için
        // istenen haritada işleri yok.
        getMap(msg.host, msg.belge, gizli).then(entries => respond({ entries }));
        return true;
    }

    if (msg.type === 'ortu:clear-maps') {
        chrome.storage.session.clear().then(() => respond({ ok: true }));
        return true;
    }

    if (msg.type === 'ortu:count') {
        bump(msg.n, gizli && sender.tab.id).then(total => respond({ total }));
        return true;
    }

    if (msg.type === 'ortu:register-sites') {
        ekSiteler([msg.ekle], []).then(() => respond({ ok: true }));
        return true;
    }

    if (msg.type === 'ortu:audit') {
        if (gizli) { respond({ ok: true, n: 0 }); return; }
        appendAudit(msg.rec).then((n) => respond({ ok: true, n }));
        return true;
    }

    if (msg.type === 'ortu:audit-read') {
        chrome.storage.local.get('auditLog').then((r) => respond({ log: r.auditLog || [] }));
        return true;
    }

    if (msg.type === 'ortu:audit-clear') {
        chrome.storage.local.set({ auditLog: [] }).then(() => respond({ ok: true }));
        return true;
    }
});

// ─── Denetim kaydı ───────────────────────────────────────────────────────────
//
// Kurumsal uyum ekipleri için: hangi tür verinin hangi sağlayıcıya gittiğinin
// kaydı. İÇERİK TUTULMAZ — gelen satır content.js'te ortuComplianceRecord ile
// üretilir ve yalnızca tür, sayı ve madde numarası taşır. Bu, kaydın kendisinin
// bir sızıntı kaynağına dönüşmesini engelleyen tasarım kararı; test-compliance.js
// içindeki "DENETİM KAYDI hiçbir gerçek değer içermiyor" testi bunu doğruluyor.
//
// Üst sınır var: kayıt sınırsız büyürse storage.local kotası dolar ve eklentinin
// kendi ayarları yazılamaz hâle gelir.

const AUDIT_MAX = 2000;

async function appendAudit(rec) {
    if (!rec || typeof rec !== 'object') return 0;
    const { auditLog = [] } = await chrome.storage.local.get('auditLog');
    auditLog.push(rec);
    const trimmed = auditLog.length > AUDIT_MAX ? auditLog.slice(-AUDIT_MAX) : auditLog;
    await chrome.storage.local.set({ auditLog: trimmed });
    return trimmed.length;
}

// ─── Token haritası (oturum belleği) ─────────────────────────────────────────

const GIZLI = 'gizli:';     // yalnızca gizli pencerelere ait anahtarlar

function mapKey(host, gizli) {
    return (gizli ? GIZLI : '') + 'map:' + String(host || '').toLowerCase();
}

// Son gizli pencere kapanınca ona ait bellek de gider. Tarayıcı açık kaldıkça
// oturum belleği durduğu için kendiliğinden silinmezdi.
chrome.windows.onRemoved.addListener(async (id) => {
    const acik = await chrome.windows.getAll();
    if (acik.some((w) => w.incognito && w.id !== id)) return;
    const hepsi = Object.keys(await chrome.storage.session.get(null)).filter((k) => k.startsWith(GIZLI));
    if (hepsi.length) await chrome.storage.session.remove(hepsi);
});

async function storeMap(host, entries, gizli) {
    if (!host || !Array.isArray(entries) || !entries.length) return;
    const key = mapKey(host, gizli);
    const store = await chrome.storage.session.get(key);
    const merged = new Map(store[key] || []);
    for (const [token, value] of entries) merged.set(token, value);
    // Sınırı aşarsa en eskiler düşer: oturum belleği sonsuz büyümemeli.
    const trimmed = [...merged.entries()].slice(-MAP_LIMIT);
    await chrome.storage.session.set({ [key]: trimmed });
}

async function getMap(host, belge, gizli) {
    const key = mapKey(host, gizli);
    const store = await chrome.storage.session.get([key, 'belgeHarita', GIZLI + 'belgeHarita']);
    const site = store[key] || [];
    // Belge sayfasında maskelenen bir dosyanın cevabı herhangi bir sitede gelebilir.
    // Chrome belge sayfasını hep normal pencerede açtığı için gizli pencere ikisine
    // de bakar; normal pencere gizli olanı hiç görmez.
    if (!belge) return site;
    return site.concat(store.belgeHarita || [], (gizli && store[GIZLI + 'belgeHarita']) || []);
}

// ─── Sayaç ───────────────────────────────────────────────────────────────────

async function bump(n, gizliSekme) {
    const count = Number(n) || 0;
    if (count <= 0) return 0;
    if (gizliSekme) {
        const ad = GIZLI + 'toplam';
        const total = ((await chrome.storage.session.get(ad))[ad] || 0) + count;
        await chrome.storage.session.set({ [ad]: total });
        rozet(total, gizliSekme);
        return total;
    }
    const { maskedTotal = 0 } = await chrome.storage.local.get('maskedTotal');
    const total = maskedTotal + count;
    await chrome.storage.local.set({ maskedTotal: total });
    rozet(total);
    return total;
}

function rozet(total, tabId) {
    const yer = tabId ? { tabId } : {};
    chrome.action.setBadgeText({ text: total > 999 ? '999+' : String(total), ...yer });
    chrome.action.setBadgeBackgroundColor({ color: '#2E3A86', ...yer });
    if (chrome.action.setBadgeTextColor) chrome.action.setBadgeTextColor({ color: '#FFFFFF', ...yer });
}

// ─── Ek siteler ──────────────────────────────────────────────────────────────
//
// Manifest'te bilerek <all_urls> istenmiyor. Sebep yalnızca mağaza incelemesi
// değil: kullanıcının kendi bankasında yazdığı veriyi maskelemek anlamsız,
// veri zaten ait olduğu yere gidiyor. Tez şu: veriyi ÜÇÜNCÜ TARAF bir yapay
// zekâya taşırken koru. Başka site eklemek isteyen izni çalışma anında verir.

// extraSites'a yalnızca burası yazıyor. Firefox izin penceresini açarken
// popup'ı kapatabiliyor; popup'ın devam satırı o zaman hiç çalışmıyor ve izin
// verilmiş ama kaydedilmemiş bir site kalıyordu. İzin olayını dinlemek iki
// tarayıcıda da işi tamamlıyor. Aynı ek iki yoldan gelebilir; sıra tek.
let ekSira = Promise.resolve();
function ekSiteler(ekle, cikar) {
    ekSira = ekSira.catch(() => {}).then(async () => {
        const { extraSites = [] } = await chrome.storage.local.get('extraSites');
        const yeni = [...new Set([...extraSites, ...ekle.filter(Boolean)])].filter((h) => !cikar.includes(h));
        if (yeni.join() !== extraSites.join()) await chrome.storage.local.set({ extraSites: yeni });
        await registerExtraSites();
    });
    return ekSira;
}
// Yalnızca popup'ın istediği biçim: "https://*.ornek.com/*". Kullanıcı tarayıcı
// ayarından "bütün siteler" iznini açarsa bu bir site eklemek sayılmaz.
const ekKonaklar = (p) => ((p && p.origins) || [])
    .map((o) => (/^https:\/\/\*\.([^/*]+)\/\*$/.exec(o) || [])[1]).filter(Boolean);
chrome.permissions.onAdded.addListener((p) => { const h = ekKonaklar(p); if (h.length) ekSiteler(h, []); });
chrome.permissions.onRemoved.addListener((p) => { const h = ekKonaklar(p); if (h.length) ekSiteler([], h); });

async function registerExtraSites() {
    const { extraSites = [] } = await chrome.storage.local.get('extraSites');
    const matches = extraSites
        .map(h => String(h).replace(/^www\./, ''))
        .filter(Boolean)
        .map(h => 'https://*.' + h + '/*');

    const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [SCRIPT_ID] })
        .catch(() => []);

    if (!matches.length) {
        if (existing.length) await chrome.scripting.unregisterContentScripts({ ids: [SCRIPT_ID] });
        return;
    }

    const script = {
        id: SCRIPT_ID,
        matches,
        js: CORE_FILES,
        runAt: 'document_start',
        allFrames: false,
    };

    if (existing.length) await chrome.scripting.updateContentScripts([script]);
    else await chrome.scripting.registerContentScripts([script]);
}
