// Örtü — ilk açılış.
//
// Kurulumdan sonra bir kez açılır. İşi ayar toplamak değil: eklentinin üç
// kararını (dil, kapsam, neyin yakalandığı) kullanıcıya YAŞATMAK. Üçüncü
// adımdaki canlı deneme, popup'taki "Dene" alanının aynısı; kullanıcı
// paneli ilk kez gerçek bir sohbette değil, burada görsün diye.
//
// Her değişiklik anında kaydedilir; "kaydet" düğmesi yok. Atla denirse de
// ayarlar varsayılanıyla kalır ve tanıtım bir daha açılmaz.

(() => {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const ADIM_SAYISI = 4;

    const manifest = chrome.runtime.getManifest();
    const siteler = { origins: manifest.host_permissions || [] };

    let settings = { ...ORTU_DEFAULTS };
    let lang = 'tr';
    let adim = 1;

    const T = (k) => ortuT(k, lang);

    // ─── Kaydetme ────────────────────────────────────────────────────────────

    function kaydet(patch) {
        settings = { ...settings, ...patch };
        chrome.storage.local.set({ settings });
    }

    // ─── Metinler ────────────────────────────────────────────────────────────

    function metinleriYaz() {
        document.documentElement.lang = lang;
        document.title = 'Örtü: ' + T('wel.title');
        for (const n of document.querySelectorAll('[data-i18n]')) {
            n.textContent = T(n.getAttribute('data-i18n'));
        }
        $('ozel').setAttribute('data-i18n-html', manifest.browser_specific_settings ? 'wel.s4.ozelFx' : 'wel.s4.ozelCr');
        // Yalnızca <b> ve <kbd> geçen kısa kalıplar. innerHTML kullanılmıyor.
        for (const n of document.querySelectorAll('[data-i18n-html]')) {
            n.replaceChildren(...T(n.getAttribute('data-i18n-html')).split(/(<(?:b|kbd)>.*?<\/(?:b|kbd)>)/).map((p) => {
                const m = /^<(b|kbd)>(.*)<\//.exec(p);
                if (!m) return document.createTextNode(p);
                const e = document.createElement(m[1]);
                e.textContent = m[2];
                return e;
            }));
        }
        $('next').textContent = adim === ADIM_SAYISI ? T('wel.finish') : T('wel.next');
    }

    // ─── Segmentler ──────────────────────────────────────────────────────────

    function segment(kap, secenekler, secili, sec) {
        kap.innerHTML = '';
        for (const o of secenekler) {
            const b = document.createElement('button');
            b.type = 'button';
            b.setAttribute('aria-pressed', String(o.deger === secili));
            b.appendChild(document.createTextNode(o.etiket));
            if (o.alt) {
                const s = document.createElement('span');
                s.className = 'sub';
                s.textContent = o.alt;
                b.appendChild(s);
            }
            b.onclick = () => sec(o.deger);
            kap.appendChild(b);
        }
    }

    function dilCiz() {
        // Dil adları kendi dillerinde yazılır: arayüz hangi dilde olursa
        // olsun "Español" arayan kişi onu görür.
        segment($('lang'), Object.entries(ORTU_LANGS).map(([k, ad]) => ({
            deger: k, etiket: ad,
        })), lang, (l) => {
            lang = l;
            kaydet({ lang: l });
            ciz();
        });
    }

    function kapsamCiz() {
        const p = ['dar', 'dengeli', 'tumu'];
        segment($('profile'), p.map((x) => ({
            deger: x, etiket: T('profile.' + x + '.label'), alt: T('profile.' + x + '.short'),
        })), settings.profile, (x) => {
            kaydet({ profile: x });
            ciz();
        });
        $('profileHint').textContent = T('profile.' + settings.profile + '.hint');
    }

    // ─── Canlı deneme ────────────────────────────────────────────────────────

    function dene() {
        const metin = $('try').value;
        const chips = $('chips');
        chips.innerHTML = '';
        $('out').textContent = '';
        if (!metin.trim()) return;

        const enabled = ortuResolveEntities(settings, ORTU_ALL_ENTITIES);
        const bulgular = ortuDetect(metin, { enabled, threshold: settings.threshold });
        const L = ortuLabels(lang);

        if (!bulgular.length) {
            const c = document.createElement('span');
            c.className = 'chip bos';
            c.textContent = T('popup.nothingCaught');
            chips.appendChild(c);
            $('out').textContent = metin;
            return;
        }
        const ozet = ortuSummarize(bulgular, L);
        for (const g of ozet.groups) {
            const c = document.createElement('span');
            c.className = 'chip';
            c.textContent = (g.count > 1 ? g.count + ' ' : '') + g.label;
            chips.appendChild(c);
        }
        const maskeli = ortuMask(metin, bulgular, { style: settings.style, labels: L, adlar: ortuTokenNames(lang) });
        const ham = new Map(bulgular.map((f) => [f.index, f.value]));
        $('out').replaceChildren(...maskeli.parcalar.map((p) => {
            if (p.tur !== 'maske') return document.createTextNode(p.metin);
            const n = document.createElement('span');
            n.className = 'ort';
            n.dataset.ham = ham.get(p.index) || p.metin;   // üstüne gelince görünen
            const kapak = document.createElement('span');
            kapak.className = 'kapak';
            kapak.textContent = p.metin;
            n.appendChild(kapak);
            return n;
        }));
    }

    // ─── Adımlar ─────────────────────────────────────────────────────────────

    function ciz() {
        document.body.dataset.adim = adim;   // son adımda soldaki zarf kapanıyor
        for (const s of document.querySelectorAll('section[data-step]')) {
            s.hidden = Number(s.dataset.step) !== adim;
        }
        $('pips').innerHTML = '';
        for (let i = 1; i <= ADIM_SAYISI; i++) {
            const p = document.createElement('span');
            p.className = 'pip' + (i <= adim ? ' on' : '');
            $('pips').appendChild(p);
        }
        $('back').hidden = adim === 1;
        $('skip').hidden = adim === ADIM_SAYISI;

        metinleriYaz();
        dilCiz();
        kapsamCiz();
        // Örnek metin dili takip eder, ama kullanıcı yazdıysa ona dokunulmaz.
        if (adim === 3) {
            const kutu = $('try');
            if (!kutu.dataset.dokunuldu) kutu.value = T('popup.sample');
            dene();
        }
    }

    // ─── Tarayıcı izinleri ───────────────────────────────────────────────────
    //
    // "Hazırsın" yalnızca doğruysa söylensin: Firefox'ta site izni kurulumda
    // reddedilebiliyor, gizli pencerede ise iki tarayıcı da eklentiyi kapalı
    // tutuyor. İkisi de sessizce korumasız kalmak demek.

    async function izinleriGoster() {
        const izinli = await chrome.permissions.contains(siteler).catch(() => true);
        $('izin').hidden = izinli;
        $('devrede').hidden = !izinli;
        const gizliAcik = await new Promise((r) => {
            try { chrome.extension.isAllowedIncognitoAccess(r); } catch (_) { r(true); }
        });
        $('ozel').hidden = gizliAcik;
    }

    function bitir() {
        kaydet({ onboarded: true });
        // Kapatma her ortamda izinli değil; kapanmazsa son adım zaten
        // "hazırsın" diyor, kullanıcı sekmeyi kendisi kapatabilir.
        setTimeout(() => { try { window.close(); } catch (_) { /* yok */ } }, 120);
    }

    // ─── Başlat ──────────────────────────────────────────────────────────────

    chrome.storage.local.get('settings', (v) => {
        settings = ortuMigrate(v && v.settings);
        lang = ortuPickLang(settings, navigator.language);

        $('next').onclick = () => {
            if (adim === ADIM_SAYISI) return bitir();
            adim++;
            ciz();
        };
        $('back').onclick = () => { adim = Math.max(1, adim - 1); ciz(); };
        $('skip').onclick = bitir;
        $('izinVer').onclick = () => chrome.permissions.request(siteler).catch(() => false).then(izinleriGoster);
        izinleriGoster();
        $('try').addEventListener('input', () => {
            $('try').dataset.dokunuldu = '1';
            dene();
        });

        ciz();
    });
})();
