// Örtü — popup
//
// İki iş: ayarları değiştirmek ve "Dene" alanı.
//
// Dene alanı sadece bir oyuncak değil: "neden maskelemedi?" sorusunun tek
// dürüst cevabı. Kullanıcı mevcut ayarlarıyla ne yakalandığını görür ve daha
// geniş bir kapsamın ne EKLEYECEĞİNİ ayrıca okur — kapsamı büyütmeden önce
// bedelini bilir.

const $ = (id) => document.getElementById(id);

// Arayüz dili. paint() her çağrıldığında ayarlardan tazeleniyor, böylece
// kullanıcı dili değiştirir değiştirmez popup kendini yeniden çiziyor.
let lang = 'tr';
const T = (k) => ortuT(k, lang);

// Örnek metin dile göre değişiyor: İspanyolca arayüzde Türkçe bir TC
// numarası göstermek, örneğin bütün amacını boşa çıkarıyor.
const ornek = () => T('popup.sample');

let settings = { ...ORTU_DEFAULTS };
let host = '';
// Content script bu sitede yükleniyor mu? Yüklenmiyorsa site anahtarının ve
// "korunuyor" yazısının hiçbir karşılığı yok.
let kapsamda = true;
// Site Örtü'nün listesinde ama tarayıcı izni kapalı: Firefox'ta ve Chrome'da
// kullanıcı bunu site bazında kapatabiliyor. Betik yüklenmiyor, "korunuyor"
// demek yanlış olur. Değer, geri istenecek izin kalıbı.
let kapaliIzin = null;
let adres = '';

init();

async function init() {
    const res = await chrome.storage.local.get(['settings', 'maskedTotal']);
    settings = ortuMigrate(res.settings);
    // Dil, T() kullanan İLK satırdan önce belirleniyor. Eskiden paint()
    // içinde belirleniyordu ve bu satır hep varsayılan dilde çiziliyordu.
    lang = ortuPickLang(settings, navigator.language);

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    // Gizli pencerenin sayacı yalnızca bellekte (bkz. background.js).
    const gizli = !!(tab && tab.incognito), sayac = gizli ? 'gizli:toplam' : 'maskedTotal';
    $('total').textContent = adet(gizli ? (await chrome.storage.session.get(sayac))[sayac] : res.maskedTotal, 'popup.totalMasked');
    adres = (tab && tab.url) || '';
    host = ortuHostOf(adres);
    $('siteName').textContent = host;
    await kapsamaBak();

    buildSegments();
    paint();
    refreshAddRow();

    $('enabled').onchange = () => save({ enabled: $('enabled').checked });
    $('typingHints').onchange = () => save({ typingHints: $('typingHints').checked });
    $('siteOn').onchange = () => {
        if (!host) return;
        save({ perSite: { ...settings.perSite, [host]: $('siteOn').checked } });
    };

    for (const key of ['gdprMode', 'aiActMode', 'professional', 'auditLog']) {
        $(key).onchange = () => save({ [key]: $(key).checked });
    }
    $('exportJson').onclick = () => exportAudit('json');
    $('exportCsv').onclick = () => exportAudit('csv');
    $('clearAudit').onclick = () => {
        chrome.runtime.sendMessage({ type: 'ortu:audit-clear' }, () => {
            $('clearAudit').textContent = T('popup.deleted');
            setTimeout(() => { $('clearAudit').textContent = T('popup.clearAudit'); refreshAudit(); }, 1200);
        });
    };
    refreshAudit();

    $('try').addEventListener('input', runTry);
    $('fill').onclick = () => { $('try').value = ornek(); runTry(); };
    $('clearTry').onclick = () => { $('try').value = ''; runTry(); };
    $('addSite').onclick = addCurrentSite;
    $('removeSite').onclick = removeCurrentSite;
    // Sayaç arka planda artıyor; popup açıkken de güncel kalsın.
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area === (gizli ? 'session' : 'local') && changes[sayac]) {
            $('total').textContent = adet(changes[sayac].newValue, 'popup.totalMasked');
        }
    });

    $('belge').onclick = () => {
        chrome.tabs.create({ url: chrome.runtime.getURL('src/belge.html') });
        window.close();
    };

    $('clearMaps').onclick = () => {
        chrome.runtime.sendMessage({ type: 'ortu:clear-maps' }, () => {
            $('clearMaps').textContent = T('popup.deleted');
            setTimeout(() => { $('clearMaps').textContent = T('popup.clearMaps'); }, 1500);
        });
    };
}

// ─── Ek site ─────────────────────────────────────────────────────────────────
//
// Manifest'te bilerek <all_urls> istenmiyor. Başka bir siteye ihtiyacı olan
// kullanıcı izni burada, tıklama anında verir; content script o origin için
// dinamik kaydedilir. İzin verilmezse hiçbir şey değişmez.

async function kapsamaBak() {
    const liste = chrome.runtime.getManifest().host_permissions || [];
    const kalip = liste.find((p) => adres.startsWith(p.slice(0, -1)));
    const ek = kalip ? null : await ekKayit(host);
    const izin = kalip || (ek && 'https://*.' + ek + '/*');
    const var_ = !!izin && await chrome.permissions.contains({ origins: [izin] }).catch(() => false);
    kapsamda = var_;
    kapaliIzin = izin && !var_ ? izin : null;
}

// Ek site izni alt alan adlarını da kapsıyor ("https://*.ornek.com/*").
async function ekKayit(h) {
    if (!h) return null;
    const { extraSites = [] } = await chrome.storage.local.get('extraSites');
    return extraSites.find((s) => h === s || h.endsWith('.' + s)) || null;
}

async function addCurrentSite() {
    if (!host) return;
    // İstek ilk satırda: Firefox, tıklamadan sonra beklenen bir şey varsa reddediyor.
    const geri = kapaliIzin;
    const origin = geri || 'https://*.' + host + '/*';
    const granted = await chrome.permissions.request({ origins: [origin] }).catch(() => false);
    if (!granted) {
        $('addSite').textContent = T('popup.permissionDenied');
        setTimeout(refreshAddRow, 1800);
        return;
    }
    chrome.runtime.sendMessage({ type: 'ortu:register-sites', ekle: geri ? null : host }, () => {
        $('addSite').textContent = T('popup.added');
    });
}

// Ekleme gibi kaldırma da buradan yapılıyor: izin geri verilir, betiğin kaydı
// silinir. PRIVACY.md bunu vaat ediyordu ama düğmesi yoktu.
async function removeCurrentSite() {
    const kayit = await ekKayit(host);
    if (!kayit) return;
    const { extraSites = [] } = await chrome.storage.local.get('extraSites');
    await chrome.storage.local.set({ extraSites: extraSites.filter((h) => h !== kayit) });
    await chrome.permissions.remove({ origins: ['https://*.' + kayit + '/*'] }).catch(() => false);
    chrome.runtime.sendMessage({ type: 'ortu:register-sites' }, () => {
        $('removeSite').textContent = T('popup.removed');
    });
}

async function refreshAddRow() {
    // Yalnızca https siteler eklenebiliyor; tarayıcının kendi sayfaları değil.
    $('addRow').hidden = kapsamda || !/^https:/.test(adres);
    $('removeRow').hidden = !await ekKayit(host);
    $('siteRow').hidden = !host || !kapsamda;
    $('addSite').textContent = T(kapaliIzin ? 'popup.izinVer' : 'popup.addSite');
    $('removeSite').textContent = T('popup.removeSite');
}

function buildSegments() {
    segment('lang', ORTU_LANGS, null, 'lang');
    segment('sendMode', ORTU_SEND_MODES, 'sendHint', 'send');
    segment('pasteMode', ORTU_PASTE_MODES, 'pasteHint', 'paste');
    segment('profile', ORTU_PROFILES, 'profileHint', 'profile');
    segment('style', ORTU_STYLES, 'styleHint', 'style');
}

// `ns` dil katmanındaki anahtar önekidir. Etiket ve açıklama önce oradan
// aranıyor; bulunamazsa policy.js'teki Türkçe metin kullanılıyor. Böylece
// yeni bir mod eklendiğinde çeviri gelene kadar arayüz boş kalmıyor.
function segment(field, defs, hintId, ns) {
    const box = $(field);
    box.innerHTML = '';
    for (const key of Object.keys(defs)) {
        const b = document.createElement('button');
        b.dataset.key = key;
        b.onclick = () => save({ [field]: key });
        box.appendChild(b);
    }
    box._hint = hintId;
    box._defs = defs;
    box._ns = ns;
}

// Dil değişince bütün segment etiketleri ve açıklamaları yenilenir.
function paintSegments() {
    for (const field of ['lang', 'sendMode', 'pasteMode', 'profile', 'style']) {
        const box = $(field);
        const ns = box._ns;
        const current = field === 'lang' ? lang : settings[field];
        for (const b of box.children) {
            const k = b.dataset.key;
            const def = box._defs[k];
            // Dil düğmeleri kendi dillerinde yazar: bir İspanyol kullanıcı
            // arayüz Türkçeyken bile "Español" düğmesini tanır.
            b.textContent = field === 'lang' ? def
                : (ortuT(ns + '.' + k + '.label', lang) !== ns + '.' + k + '.label'
                    ? T(ns + '.' + k + '.label') : (def.label || k));
            b.setAttribute('aria-pressed', String(k === current));
            // Seçili olan, satır kapalıyken de okunuyor.
            if (k === current) document.querySelector(`[data-deger="${field}"]`).textContent = b.textContent;
        }
        if (box._hint) {
            const key = ns + '.' + current + '.hint';
            const txt = ortuT(key, lang);
            $(box._hint).textContent = txt === key ? ((box._defs[current] || {}).hint || '') : txt;
        }
    }
}

function paint() {
    lang = ortuPickLang(settings, navigator.language);
    // CSS'in büyük harf dönüşümü dile duyarlı: Türkçe bir lang değeriyle
    // "compliance" → "COMPLİANCE" oluyor. Belge dili seçili dile çekiliyor.
    document.documentElement.lang = lang;
    for (const node of document.querySelectorAll('[data-i18n]')) {
        node.textContent = T(node.dataset.i18n);
    }
    $('try').placeholder = T('popup.tryPlaceholder');
    paintSegments();

    $('enabled').checked = settings.enabled;
    $('typingHints').checked = settings.typingHints;
    for (const key of ['gdprMode', 'aiActMode', 'professional', 'auditLog']) {
        $(key).checked = settings[key] === true;
    }
    // Kapalı satırda hangi taramaların açık olduğu yazıyor.
    $('uyumDeger').textContent = [settings.gdprMode && 'GDPR', settings.aiActMode && 'AI Act'].filter(Boolean).join(', ')
        || T('send.kapali.label');
    // "Mesleki kullanım" yalnızca AI Act taraması açıkken anlam taşıyor.
    $('professional').disabled = !settings.aiActMode;
    $('profHint').hidden = !settings.aiActMode;
    $('auditTools').hidden = !settings.auditLog;
    $('siteOn').checked = host ? ortuSiteEnabled({ ...settings, enabled: true }, host) : false;

    // Özet BU site için: genel ayar açıkken site kapalıysa "korunuyor" demek
    // yanlış güven veriyordu.
    const st = ortuProtectionSummary(settings, { host, kapsamda, izinYok: !!kapaliIzin });
    $('statusText').textContent = st.key ? T(st.key) : st.text;
    $('durum').className = 'durum ' + st.level;

    runTry();
}

async function save(patch) {
    settings = ortuMigrate({ ...settings, ...patch });
    await chrome.storage.local.set({ settings });
    paint();
}

// ─── Dene ────────────────────────────────────────────────────────────────────

function runTry() {
    const text = $('try').value;
    const found = $('found'), out = $('out'), wider = $('wider');
    found.innerHTML = ''; out.textContent = ''; wider.textContent = '';
    if (!text.trim()) return;

    const enabled = ortuResolveEntities(settings, ORTU_ALL_ENTITIES);
    const findings = ortuDetect(text, { enabled, threshold: settings.threshold });

    if (!findings.length) {
        found.appendChild(chip(T('popup.nothingCaught'), 'bos'));
    } else {
        // Etiketler seçili dilden gelmeli; ORTU_LABELS Türkçe sabit.
        const s = ortuSummarize(findings, ortuLabels(lang));
        for (const g of s.groups) found.appendChild(chip((g.count > 1 ? g.count + ' ' : '') + g.label));
        out.replaceChildren(...seritler(ortuMask(text, findings, { style: settings.style, labels: ortuLabels(lang), adlar: ortuTokenNames(lang) }), findings));
    }

    // Daha geniş kapsam ne eklerdi?
    if (settings.profile !== 'tumu') {
        const all = ortuDetect(text, { enabled: new Set(ORTU_ALL_ENTITIES), threshold: settings.threshold });
        const have = new Set(findings.map(f => f.start + ':' + f.entity));
        const extra = all.filter(f => !have.has(f.start + ':' + f.entity));
        if (extra.length) {
            const labels = [...new Set(extra.map(f => ortuLabels(lang)[f.entity] || f.entity))];
            wider.textContent = T('popup.widerWould') + labels.join(', ');
        }
    }
}

// Maskeli metnin dilimleri; içerik giden metnin aynısı. Gerçek değer ::before'da,
// üstüne gelince görünüyor.
function seritler(masked, findings) {
    const ham = new Map(findings.map((f) => [f.index, f.value]));
    return masked.parcalar.map((p) => {
        if (p.tur !== 'maske') return document.createTextNode(p.metin);
        const n = document.createElement('span');
        n.className = 'ort';
        n.dataset.ham = ham.get(p.index) || p.metin;
        const kapak = document.createElement('span');
        kapak.className = 'kapak';
        kapak.textContent = p.metin;
        n.appendChild(kapak);
        return n;
    });
}

function chip(text, tur) {
    const c = document.createElement('span');
    c.className = tur ? 'chip ' + tur : 'chip';
    c.textContent = text;
    return c;
}

// ─── Denetim kaydı ───────────────────────────────────────────────────────────
//
// Kayıt içerik barındırmaz; dışa aktarım da aynı satırları olduğu gibi verir.
// İndirme için chrome.downloads izni istenmedi — data: URL ile bir <a> tıklaması
// yeterli ve eklentiye yeni bir izin eklemek, gizlilik iddiasını zayıflatırdı.

// "1 registros" yazmasın: İspanyolca ve İngilizcede tekil biçim ayrı.
function adet(n, anahtar) {
    return (n || 0) + T(anahtar + (n === 1 ? '1' : ''));
}

function refreshAudit() {
    chrome.runtime.sendMessage({ type: 'ortu:audit-read' }, (res) => {
        if (chrome.runtime.lastError) return;
        const n = (res && res.log || []).length;
        $('auditCount').textContent = n ? adet(n, 'popup.records') : T('popup.noRecords');
    });
}

function download(name, mime, body) {
    const a = document.createElement('a');
    a.href = 'data:' + mime + ';charset=utf-8,' + encodeURIComponent(body);
    a.download = name;
    a.click();
}

function stamp() {
    return new Date().toISOString().slice(0, 10);
}

const CSV_COLS = [
    'zaman', 'site', 'saglayici', 'islem', 'maskelenen', 'acik_birakilan',
    'veri_turleri', 'gdpr_risk', 'ozel_nitelikli', 'ceza_verisi',
    'aktarim_ulke', 'aktarim_yeterlilik', 'gdpr_maddeler',
    'aiact_risk', 'aiact_rol', 'yasak', 'yuksek_risk', 'seffaflik', 'aiact_maddeler',
];

function csvCell(v) {
    const s = v == null ? '' : String(v);
    return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function toCsv(log) {
    const rows = [CSV_COLS.join(',')];
    for (const r of log) {
        const g = r.gdpr || {}, a = r.aiAct || {};
        rows.push([
            new Date(r.ts).toISOString(),
            r.host, r.provider, r.action, r.masked, r.kept,
            (r.entities || []).map((e) => e.entity + ':' + e.count).join(' '),
            g.risk, (g.specialCategories || []).join(' '), (g.criminal || []).join(' '),
            g.transfer ? g.transfer.country : '', g.transfer ? g.transfer.adequacy : '',
            (g.articles || []).join(' '),
            a.risk, a.role, (a.prohibited || []).join(' '),
            (a.highRisk || []).join(' '), (a.transparency || []).join(' '),
            (a.articles || []).join(' '),
        ].map(csvCell).join(','));
    }
    return rows.join('\n');
}

function exportAudit(fmt) {
    chrome.runtime.sendMessage({ type: 'ortu:audit-read' }, (res) => {
        if (chrome.runtime.lastError) return;
        const log = (res && res.log) || [];
        if (!log.length) {
            $('auditCount').textContent = T('popup.noRecords');
            return;
        }
        if (fmt === 'csv') {
            download('ortu-denetim-' + stamp() + '.csv', 'text/csv', toCsv(log));
        } else {
            download('ortu-denetim-' + stamp() + '.json', 'application/json',
                JSON.stringify({
                    uretim: new Date().toISOString(),
                    surum: chrome.runtime.getManifest().version,
                    not: ortuT('popup.auditNote', lang),
                    kayitlar: log,
                }, null, 2));
        }
    });
}
