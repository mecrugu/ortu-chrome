// Örtü — arayüz katmanı
//
// Panel, rozet ve bildirim KAPALI bir shadow root içinde yaşar
// (mode: 'closed'). Content script'ler yalıtık dünyada çalıştığı için sayfa
// attachShadow'u ele geçiremiyor; kapalı root sayfanın panelde görünen kişisel
// veriyi okumasını gerçekten engelliyor. Bu sadece kozmetik bir yalıtım değil,
// gizlilik sınırının kendisi.
//
// Tasarım kararı: panel, mesaj kutusunun üstüne serilen ikinci bir kat ve
// arayüzü mesajın kendisi. Bulunan her kelime bir düğme; üstüne gelince örtü
// kalkıp gerçek değer görünüyor, tıklayınca açılıyor ya da örtülüyor. Gönder
// düğmesinin üstüne binmenin bilinen tehlikesi (ikinci tıkla kararı da
// aldırmak) stil bölümündeki yarım saniyelik kilitle kapatıldı.

const ORTU_UI = (() => {
    let host = null, root = null;

    // Geçerli arayüz dili. showPanel her açılışta tazeliyor; bildirim ve
    // rozet için content.js setLang ile ayarlıyor. Varsayılan Türkçe: dil
    // katmanı yüklenmemiş bir ortamda bile metin görünür kalsın.
    let LANG = 'tr';
    const T = (k) => (typeof ortuT === 'function' ? ortuT(k, LANG) : k);
    let panelEl = null, badgeEl = null, toastEl = null;
    let escHandler = null;
    let panelOdakla = null;
    let yerlesimBirak = null;
    let oncekiOdak = null;
    let listeTercihi = null;   // kullanıcı listeyi açıp kapattıysa bu sayfada hatırlanıyor

    const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; margin: 0; padding: 0 }

    /* Örtü dili. Renkler host'a değil iç öğelere yazılıyor: host sayfanın
       DOM'unda durur ve sayfanın kendi CSS'i oradaki değişkenleri ezebilir.
       İçerideki öğelere ulaşamaz.
       İki renk, iki anlam:
         mürekkep mavisi  örtülü (ıslak imzanın rengi)
         bloknot sarısı   açık gidecek
       Ayrım yalnızca renkte değil: örtülü kelimenin altında dikiş çizgisi var,
       açık kelimede yok. Kırmızı kalem yalnızca yasak uygulama ve hata için.
       Kontrast ve biçim kurallarını test.js denetliyor. */
    .backdrop, .badge, .toast {
      --o-kagit: #FFFFFF; --o-masa: #F3F4F7; --o-metin: #1D2130; --o-kursun: #5A6172;
      --o-cizgi: #E3E5EC; --o-kenar: #B9C0E0; --o-altkat: #C9CFEE; --o-secili: #EDEFF9;
      --o-murekkep: #2E3A86; --o-murekkep2: #232D6B; --o-dikis: #8592E3; --o-dugmeyazi: #FFFFFF;
      --o-ortu: #E1E5F6; --o-ortuyazi: #27316F; --o-bloknot: #FFEFB0; --o-bloknotyazi: #574100;
      --o-kalem: #A12622; --o-kalemzemin: #FBE7E4;
      --o-sis: rgba(243, 244, 247, .72);
      --o-yazi: "Ortu Sans", "Atkinson Hyperlegible Next", "Segoe UI", system-ui, -apple-system, sans-serif;
      font: 400 16px/1.5 var(--o-yazi); color: var(--o-metin); color-scheme: light;
      -webkit-font-smoothing: antialiased; text-align: left; letter-spacing: normal;
      scrollbar-width: thin; scrollbar-color: var(--o-kenar) transparent;
    }
    /* Sitenin zemini koyuysa kart da koyu (bkz. siteKoyu). */
    .koyu {
      --o-kagit: #262932; --o-masa: #1F2129; --o-metin: #ECEDF2; --o-kursun: #A9AEBD;
      --o-cizgi: #3A3E4A; --o-kenar: #4A5077; --o-altkat: #3B4478; --o-secili: #32364A;
      --o-murekkep: #BCC5F8; --o-murekkep2: #D2D8FB; --o-dikis: #7C88D0; --o-dugmeyazi: #171B33;
      --o-ortu: #3B4478; --o-ortuyazi: #E6E9FB; --o-bloknot: #51440F; --o-bloknotyazi: #FFE79A;
      --o-kalem: #FFB3A7; --o-kalemzemin: #4A2320;
      --o-sis: rgba(18, 20, 26, .62);
      color-scheme: dark;
    }

    button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; text-align: inherit }
    :focus-visible { outline: 2px solid var(--o-murekkep); outline-offset: 2px }
    .simge { flex: none; display: block; color: var(--o-murekkep); fill: currentColor }
    .simge .dikis { fill: var(--o-dikis) }

    /* Arkadaki sayfa soluyor ama duruyor: karar, konuşmanın içinde veriliyor. */
    .backdrop { position: fixed; inset: 0; z-index: 2147483646; background: var(--o-sis); animation: belir .12s ease-out }
    @keyframes belir { from { opacity: 0 } }

    /* ── Kart ──
       Mesaj kutusunun üstüne serilen ikinci kat; altından ucu görünen renkli
       katman bunu söylüyor. Yerini yerlestir() veriyor. Kart gönder düğmesinin
       üstüne binebildiği için ilk yarım saniye tıklama almıyor: düğmeye çift
       tıklayan, ikinci tıkla kararı da vermiş oluyordu. */
    .panel { position: fixed; left: 50%; bottom: 28px; width: min(800px, calc(100vw - 24px)); transform: translateX(-50%); user-select: none }
    .out, .val { user-select: text }
    .panel.liste { width: min(980px, calc(100vw - 24px)) }
    .panel::before { content: ''; position: absolute; left: 13px; right: 13px; bottom: -9px; height: 48px; border-radius: 0 0 16px 16px; background: var(--o-altkat) }
    .panel > * { animation: kilitli .5s step-end }
    @keyframes kilitli { from { pointer-events: none } }
    .kart {
      position: relative; display: flex; flex-direction: column; max-height: min(calc(100vh - 40px), 760px); overflow: auto; overscroll-behavior: contain;
      background: var(--o-kagit); border: 1px solid var(--o-kenar); border-radius: 16px;
    }
    .panel.yasak .kart { border-color: var(--o-kalem) }

    .head { flex: none; display: flex; align-items: center; gap: 4px; padding: 13px 13px 7px 24px }
    .head .simge { margin-right: 9px }
    .ozet { flex: 1; min-width: 0; font-size: 17px; line-height: 1.35 }
    .ozet b { font-weight: 700 }
    .link { min-height: 38px; padding: 0 12px; border-radius: 8px; font-size: 15px; color: var(--o-murekkep); white-space: nowrap }
    .link:hover, .link[aria-pressed="true"], .link[aria-expanded="true"] { background: var(--o-secili) }
    .x { flex: none; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 8px; color: var(--o-kursun) }
    .x:hover { background: var(--o-secili); color: var(--o-metin) }

    /* Mesajın kendisi. Bulunan her kelime bir düğme. */
    .govde { flex: 0 1 auto; min-height: 84px; display: grid; grid-template-columns: minmax(0, 1fr) }
    .out {
      min-height: 0; max-height: min(46vh, 420px); overflow: auto; overscroll-behavior: contain; padding: 4px 24px 18px;
      font-size: 17.5px; line-height: 36px; white-space: pre-wrap; overflow-wrap: anywhere;
    }
    .ort {
      display: inline-grid; max-width: 100%; vertical-align: baseline; border-radius: 4px; line-height: 27px; font-size: inherit; white-space: nowrap;
    }
    /* Altta gerçek değer (metne dahil değil, seçilip kopyalanamaz), üstte örtü.
       Örtünün genişliği örttüğü değer kadar. */
    .ort::before { content: attr(data-ham) / ''; grid-area: 1 / 1; min-width: 0; padding: 0 7px; overflow: hidden; text-overflow: ellipsis }
    .kapak {
      grid-area: 1 / 1; min-width: 0; padding: 0 7px; overflow: hidden; text-overflow: ellipsis; border-radius: 4px;
      background: var(--o-ortu); color: var(--o-ortuyazi); box-shadow: inset 0 -2px 0 var(--o-murekkep);
      clip-path: inset(0 0 0 0); transition: clip-path .16s ease-out;
    }
    .ort:not(.sakin):hover .kapak, .ort:focus-visible .kapak, .out.gercek .kapak { clip-path: inset(0 0 85% 0 round 2px); background: var(--o-murekkep); color: transparent }
    .ort.acik { display: inline; padding: 2px 7px; white-space: normal; background: var(--o-bloknot); color: var(--o-bloknotyazi); -webkit-box-decoration-break: clone; box-decoration-break: clone }
    .ort.acik::before { content: none }
    .ort.acik:hover { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px }
    .ort.parla { outline: 2px solid var(--o-murekkep); outline-offset: 1px }

    /* Liste: isteyince açılıyor, uzun metinde kendiliğinden */
    .yan { display: none }
    .panel.liste .yan { display: flex; flex-direction: column; min-height: 0; margin: 2px 0 14px; border-left: 1px solid var(--o-cizgi) }
    .body { min-height: 0; max-height: min(40vh, 370px); overflow: auto; overscroll-behavior: contain; padding: 0 12px }
    .row { display: grid; grid-template-columns: 18px minmax(0, 1fr) auto; align-items: center; column-gap: 13px; min-height: 44px; padding: 5px 12px; border-radius: 8px; cursor: pointer; line-height: 1.3 }
    .row:hover { background: var(--o-secili) }
    .val { font-size: 16px; overflow-wrap: anywhere }
    .meta { font-size: 13.5px; color: var(--o-kursun); overflow-wrap: anywhere }
    .hal { font-size: 14.5px; color: var(--o-kursun) }
    .row.open .hal { color: var(--o-bloknotyazi); background: var(--o-bloknot); border-radius: 4px; padding: 1px 7px }
    .row input {
      appearance: none; width: 18px; height: 18px; cursor: pointer; border-radius: 4px; border: 1.5px solid var(--o-bloknotyazi); background: var(--o-bloknot);
      display: grid; place-items: center;
    }
    .row input:checked { border-color: var(--o-murekkep); background: var(--o-murekkep) }
    .row input:checked::before { content: ''; width: 9px; height: 5px; margin-top: -3px; border: solid var(--o-dugmeyazi); border-width: 0 0 2px 2px; transform: rotate(-45deg) }
    .bulk { display: flex; flex-wrap: wrap; padding: 4px 12px 0 }

    /* Uyum değerlendirmesi */
    .comp { flex: 0 1 auto; margin: 0 1px; border-top: 1px solid var(--o-cizgi); max-height: 40vh; overflow: auto; overscroll-behavior: contain }
    summary { display: flex; align-items: center; gap: 10px; min-height: 46px; padding: 0 24px; cursor: pointer; list-style: none; font-weight: 600; position: sticky; top: 0; background: var(--o-kagit) }
    summary::-webkit-details-marker { display: none }
    summary::after { content: ''; width: 8px; height: 8px; margin: -4px 4px 0 auto; border: solid var(--o-kursun); border-width: 0 2px 2px 0; transform: rotate(45deg) }
    details[open] > summary::after { margin-top: 4px; transform: rotate(225deg) }
    summary:hover { background: var(--o-secili) }
    summary:focus-visible { outline-offset: -3px }
    .lvl { padding: 1px 9px; border-radius: 4px; font-size: 14px; font-weight: 600; background: var(--o-ortu); color: var(--o-ortuyazi) }
    .lvl.yuksek { background: var(--o-bloknot); color: var(--o-bloknotyazi) }
    .lvl.kritik, .lvl.yasak { background: var(--o-kalemzemin); color: var(--o-kalem) }
    .cgroup { padding: 0 24px 6px }
    .cgroup h5 { font: 600 15px/1.4 var(--o-yazi); color: var(--o-kursun); padding: 4px 0 }
    .citem { display: grid; grid-template-columns: 106px minmax(0, 1fr); gap: 14px; padding: 9px 0; border-top: 1px solid var(--o-cizgi); font-size: 15px; line-height: 1.45 }
    .cart { font-weight: 600; font-variant-numeric: tabular-nums }
    .cart.hot { color: var(--o-kalem) }
    .ctxt b { font-weight: 600 }
    .ev { display: block; margin-top: 2px; font-size: 14px; color: var(--o-kursun) }
    .comp > .cnote { padding: 4px 24px 14px; font-size: 14px }
    /* Yasak uygulamada uyarı metinden önce okunuyor. */
    .panel.yasak .comp { order: 1; border-top: 0 }
    .panel.yasak .govde { order: 2; border-top: 1px solid var(--o-cizgi); padding-top: 8px }
    .panel.yasak .opts, .panel.yasak .foot { order: 3 }

    .opts { display: none; flex: none; align-items: center; gap: 6px 14px; flex-wrap: wrap; padding: 10px 24px; border-top: 1px solid var(--o-cizgi) }
    .opts.show { display: flex }
    .opts h4 { font: 400 15px/1.4 var(--o-yazi); color: var(--o-kursun) }
    .chips { display: flex; gap: 4px }
    .chip { min-height: 36px; padding: 0 12px; border-radius: 8px; font-size: 15px }
    .chip:hover { background: var(--o-secili) }
    .chip[aria-pressed="true"] { background: var(--o-ortu); color: var(--o-ortuyazi); font-weight: 600 }

    .foot { flex: none; display: flex; align-items: center; gap: 6px; padding: 12px 14px 13px 24px; border-top: 1px solid var(--o-cizgi); position: sticky; bottom: 0; background: var(--o-kagit) }
    .cnote { color: var(--o-kursun); font-size: 14.5px; line-height: 1.4 }
    .foot .cnote { flex: 1; min-width: 0; white-space: pre-line }
    .spacer { flex: 1 }
    .btn { flex: none; min-height: 46px; padding: 0 16px; border-radius: 9px; font-size: 16px; text-align: center }
    .btn:hover { background: var(--o-secili) }
    .btn.ghost { color: var(--o-murekkep); font-size: 15px; padding: 0 12px }
    .btn.primary { padding: 0 22px; background: var(--o-murekkep); color: var(--o-dugmeyazi); font-weight: 600 }
    .btn.primary:hover { background: var(--o-murekkep2) }

    /* Geniş kartta liste metnin yanında, darsa altında */
    @media (min-width: 760px) {
      .panel.liste .govde { grid-template-columns: minmax(0, 1fr) minmax(290px, 38%) }
    }
    @media (max-width: 759px) {
      .panel.liste .yan { border-left: 0; border-top: 1px solid var(--o-cizgi); margin-top: 0; padding-top: 6px }
      .panel.liste .out { max-height: 30vh }
      .foot { flex-wrap: wrap }
      .foot .cnote { flex: 1 0 100% }
      .foot .spacer { display: none }
      .foot .primary { flex: 1 1 auto }
      .head { flex-wrap: wrap; padding-left: 18px }
      .ozet { flex: 1 0 calc(100% - 100px) }
      .head .link { order: 1 }
      .head .gercekTus, .foot .ghost { margin-left: -12px }
      .out { padding-inline: 18px }
      .foot, summary, .cgroup, .opts { padding-left: 18px }
      .citem { grid-template-columns: minmax(0, 1fr); gap: 2px }
    }

    /* Rozet: kutunun kenarına iliştirilmiş örtülü bir kelime */
    .badge {
      position: absolute; z-index: 2147483645; display: inline-flex; align-items: center; gap: 7px; height: 27px; padding: 0 10px 0 8px;
      border-radius: 5px; background: var(--o-ortu); color: var(--o-ortuyazi); box-shadow: inset 0 -2px 0 var(--o-murekkep);
      font: 500 14px/1 var(--o-yazi); white-space: nowrap; animation: belir .12s ease-out;
    }
    .badge:hover { background: var(--o-altkat) }
    /* Koruma kapalıyken: aynı yer, dikişsiz ve sönük. Bir şey bulunduğu
       izlenimi vermemeli, yalnızca kapalılığı bildirmeli. */
    .badge.off { background: var(--o-masa); color: var(--o-kursun); box-shadow: inset 0 0 0 1px var(--o-cizgi) }
    .badge.off .simge { color: var(--o-kursun) }
    .badge.off .dikis, .toast.hata .dikis { fill: currentColor; opacity: .5 }
    .badge.off:hover { color: var(--o-metin) }

    .toast {
      position: fixed; right: 20px; bottom: 28px; z-index: 2147483647; display: flex; align-items: center; gap: 12px;
      min-height: 50px; max-width: min(460px, calc(100vw - 40px)); padding: 8px 10px 8px 16px;
      background: var(--o-kagit); border: 1px solid var(--o-kenar); border-radius: 12px; font-size: 15.5px; line-height: 1.4; animation: belir .12s ease-out;
    }
    .toast::before { content: ''; position: absolute; z-index: -1; left: 10px; right: 10px; bottom: -8px; height: 24px; border-radius: 0 0 12px 12px; background: var(--o-altkat) }
    .toast::after { content: ''; position: absolute; z-index: -1; inset: 0; border-radius: 11px; background: var(--o-kagit) }
    .toast > span { padding: 4px 6px 4px 0 }
    .toast.hata { border-color: var(--o-kalem) }
    .toast.hata .simge { color: var(--o-kalem) }
    /* Kart açıkken karar düğmesinin üstüne binmesin. */
    .toast:has(~ .backdrop), .backdrop ~ .toast { bottom: auto; top: 20px }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation-duration: 1ms !important; transition: none !important }
      .panel > * { animation-duration: .5s !important }
    }
`;

    function ensure() {
        if (root) return root;
        host = document.createElement('div');
        host.setAttribute('data-ortu', '');
        // Panelin dili sayfanın dili değil, Örtü'nün dilidir. Büyük harf
        // dönüşümü ve tire bölme kurallarını bu belirliyor.
        host.setAttribute('lang', LANG);
        host.style.cssText = 'all:initial;position:static';
        (document.body || document.documentElement).appendChild(host);
        root = host.attachShadow({ mode: 'closed' });
        if (typeof ortuYaziYukle === 'function') ortuYaziYukle();
        const style = document.createElement('style');
        style.textContent = CSS;
        root.appendChild(style);
        return root;
    }

    function el(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }

    // Yarım örtü: Ö'nün sol yarısı açık, sağ yarısı örtünün altında. Ağdan resim
    // yüklenmiyor, bazı sitelerin güvenlik kuralı onları engelliyor.
    function simge(boy) {
        const NS = 'http://www.w3.org/2000/svg';
        const yap = (ad, oz) => {
            const n = document.createElementNS(NS, ad);
            for (const [k, v] of Object.entries(oz)) n.setAttribute(k, v);
            return n;
        };
        const s = yap('svg', { class: 'simge', viewBox: '0 0 49 64', height: boy, width: boy * 49 / 64, 'aria-hidden': 'true' });
        s.append(
            yap('circle', { cx: 9, cy: 13, r: 4.8 }),
            yap('path', { d: 'M18 22.2A16.8 16.8 0 1 0 18 55.8V48.1A9.2 9.2 0 1 1 18 29.9ZM22 0H35A14 14 0 0 1 49 14V50A14 14 0 0 1 35 64H22Z' }),
            yap('path', { class: 'dikis', d: 'M18 0h4v64h-4z' }));
        return s;
    }

    function carpi() {
        const s = simge(16);
        s.replaceChildren();
        s.setAttribute('viewBox', '0 0 16 16');
        s.setAttribute('width', '16');
        s.removeAttribute('class');
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        for (const [k, v] of [['d', 'M3 3l10 10M13 3L3 13'], ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linecap', 'round']]) p.setAttribute(k, v);
        s.appendChild(p);
        return s;
    }

    // ── Sitenin zemini ve mesaj kutusu ───────────────────────────────────────

    // Renk 0 (siyah) ile 1 (beyaz) arasında ne kadar açık? Saydam ya da
    // okunamayan renk null. Siteler renkleri oklch gibi biçimlerde de veriyor.
    function aciklik(renk) {
        const m = /^(rgba?|oklch|oklab|lch|lab|color)\(([^)]*)\)/.exec(renk || '');
        if (!m) return null;
        const parca = m[2].split(/[\s,/]+/).filter(Boolean);
        const [tur, sayi] = m[1] === 'color' ? [parca[0], parca.slice(1)] : [m[1], parca];
        const n = sayi.map((x) => (x.endsWith('%') ? parseFloat(x) / 100 : parseFloat(x)));
        if (n.length > 3 && n[3] < 0.5) return null;
        if (tur.startsWith('ok')) return n[0];
        if (tur === 'lab' || tur === 'lch') return sayi[0].endsWith('%') ? n[0] : n[0] / 100;
        const bol = tur.startsWith('rgb') ? 255 : 1;
        return (0.2126 * n[0] + 0.7152 * n[1] + 0.0722 * n[2]) / bol;
    }

    // Kart, sitenin o anki görünümüne uyuyor: işletim sisteminin değil, sitenin.
    function siteKoyu(hedef) {
        try {
            for (let k = hedef || document.body; k; k = k.parentElement) {
                const a = aciklik(getComputedStyle(k).backgroundColor);
                if (a != null) return a < 0.45;
            }
            const sema = getComputedStyle(document.documentElement).colorScheme || '';
            if (!/dark/.test(sema)) return false;
            return !/light/.test(sema) || matchMedia('(prefers-color-scheme: dark)').matches;
        } catch (_) { return false; }
    }

    // Metin alanı çoğu sitede mesaj kutusunun yalnızca içi. Kutuyu bulmak için
    // dışa doğru, boyu ya da eni belirgin büyüyene kadar yürünüyor.
    function mesajKutusu(hedef) {
        if (!hedef || !hedef.getBoundingClientRect) return null;
        const ilk = hedef.getBoundingClientRect();
        if (ilk.width < 120 || ilk.height < 8) return null;
        let kutu = ilk, enAz = Math.min(ilk.height, innerHeight * 0.5);
        for (let k = hedef.parentElement; k && k !== document.body; k = k.parentElement) {
            const s = k.getBoundingClientRect();
            if (s.height > enAz + 150 || s.width > ilk.width * 1.4 + 60 || s.width > innerWidth - 6) break;
            if (s.height > 8) { kutu = s; enAz = Math.min(enAz, s.height); }
        }
        return kutu.bottom > 60 && kutu.top < innerHeight ? kutu : null;
    }

    // ── Uyum bölümü ──────────────────────────────────────────────────────────
    //
    // Rapor ortuComplianceScan'den geliyor; burada yalnızca çiziliyor. Hiçbir
    // hukuki karar bu katmanda verilmiyor, böylece kural değişince yalnızca
    // compliance.js güncelleniyor.

    const lvlText = (lvl) => T('comp.lvl.' + lvl);

    function cItem(article, hot, html) {
        const row = el('div', 'citem');
        const tag = el('span', 'cart', article);
        if (hot) tag.classList.add('hot');
        const txt = el('div', 'ctxt');
        txt.append(...html);
        row.append(tag, txt);
        return row;
    }

    function evidence(list) {
        if (!list || !list.length) return el('span');
        return el('span', 'ev', T('comp.evidence') + '“' + list.join('”, “') + '”');
    }

    // Kural metni dil katmanından gelir; gelmezse motorun Türkçe metni
    // kullanılır. Böylece uyum motoru tek dilde kalıp sunum çok dilli oluyor.
    const ruleLabel = (r) => (typeof ortuT === 'function'
        ? ortuT('comp.rule.' + r.code + '.label', LANG) : null) || r.label;
    const ruleHint = (r) => (typeof ortuT === 'function'
        ? ortuT('comp.rule.' + r.code + '.hint', LANG) : null) || r.hint || '';

    function buildCompliance(panel, rep) {
        const g = rep.gdpr, a = rep.aiAct;
        const gOn = g && g.applicable, aOn = a && a.applicable;
        if (!gOn && !aOn) return;

        // En ağır derece başlıkta gösteriliyor.
        const order = ['dusuk', 'yok', 'orta', 'seffaflik', 'yuksek', 'kritik', 'yasak'];
        let worst = 'dusuk';
        for (const lvl of [gOn ? g.risk : null, aOn ? a.risk : null]) {
            if (lvl && order.indexOf(lvl) > order.indexOf(worst)) worst = lvl;
        }

        const box = el('details', 'comp');
        box.open = worst === 'kritik' || worst === 'yasak' || worst === 'yuksek';
        const sum = el('summary', null, T('comp.title'));
        const lvl = el('span', 'lvl ' + worst, lvlText(worst));
        sum.appendChild(lvl);
        box.appendChild(sum);

        // ── GDPR ──
        if (gOn) {
            const grp = el('div', 'cgroup');
            grp.appendChild(el('h5', null, T('comp.gdpr')));

            if (g.specialCategories.length) {
                for (const s of g.specialCategories) {
                    grp.appendChild(cItem('Art. ' + s.article, true, [
                        el('b', null, ruleLabel(s)),
                        document.createTextNode(T('comp.art9suffix')),
                        evidence(s.evidence),
                    ]));
                }
            }
            for (const s of g.criminal) {
                grp.appendChild(cItem('Art. ' + s.article, true, [
                    el('b', null, ruleLabel(s)),
                    document.createTextNode(T('comp.art10suffix')),
                    evidence(s.evidence),
                ]));
            }
            if (g.identifiers.length) {
                const direct = g.identifiers.filter((i) => i.kind === 'direct');
                const indirect = g.identifiers.filter((i) => i.kind === 'indirect');
                const parts = [];
                if (direct.length) parts.push(direct.length + T('comp.direct'));
                if (indirect.length) parts.push(indirect.length + T('comp.indirect'));
                grp.appendChild(cItem('Art. 4(1)', false, [
                    el('b', null, T('comp.personalData')),
                    document.createTextNode(' — ' + parts.join(', ') + '.'),
                ]));
            }
            if (g.transfer) {
                // Aktarım cümlesi motorun Türkçe özetinden değil, değerlendirme
                // SONUCUNDAN kuruluyor: yeterlilik durumu bir kod, metni dil
                // katmanı veriyor.
                grp.appendChild(cItem(g.transfer.chapterV ? T('comp.chapterV') : 'Art. 44',
                    g.transfer.adequacy === 'none', [
                        el('b', null, g.transfer.provider + ' · ' + g.transfer.country),
                        document.createTextNode(T('comp.transfer.' + g.transfer.adequacy)),
                    ]));
            }
            box.appendChild(grp);
        }

        // ── AI Act ──
        if (aOn) {
            const grp = el('div', 'cgroup');
            grp.appendChild(el('h5', null, T('comp.aiact')));

            for (const p of a.prohibited) {
                grp.appendChild(cItem('Art. ' + p.article, true, [
                    el('b', null, T('comp.prohibitedPrefix') + ruleLabel(p)),
                    document.createTextNode(' — ' + ruleHint(p)),
                    evidence(p.evidence),
                ]));
            }
            for (const h of a.highRisk) {
                grp.appendChild(cItem('Annex ' + h.annex, false, [
                    el('b', null, ruleLabel(h)),
                    document.createTextNode(' — ' + ruleHint(h)),
                    evidence(h.evidence),
                ]));
            }
            for (const t of a.transparency) {
                grp.appendChild(cItem('Art. ' + t.article, false, [
                    el('b', null, ruleLabel(t)),
                    document.createTextNode(' — ' + ruleHint(t)),
                ]));
            }
            if (a.role === 'deployer' && a.highRisk.length) {
                grp.appendChild(cItem('Art. 26', false, [
                    el('b', null, T('comp.deployer')),
                    document.createTextNode(T('comp.deployerText')),
                ]));
            }
            box.appendChild(grp);
        }

        box.appendChild(el('div', 'cnote', T('comp.note')));
        panel.appendChild(box);
    }

    // ── Panel ────────────────────────────────────────────────────────────────

    /**
     * @param {{
     *   text:string, findings:Array, settings:Object, labels:Object,
     *   reason:'paste'|'send'|'field'|'decode', onceki?:Map<string,string>,
     *   hedef?:Element (metin alanı; kart onun kutusunun üstüne oturur),
     *   onConfirm:(kept:Set<number>, settings:Object)=>void,
     *   onRaw?:()=>void, onCancel?:()=>void, onSettings?:(patch:Object)=>void
     * }} opts
     */
    function showPanel(opts) {
        LANG = opts.lang || LANG;
        if (host) host.setAttribute('lang', LANG);
        closePanel();
        hideBadge();
        oncekiOdak = document.activeElement;
        const r = ensure();
        const labels = opts.labels || {};
        let settings = { ...opts.settings };
        const kept = new Set();   // AÇIK bırakılacak bulgular

        const back = el('div', 'backdrop');
        // Host'taki `all: initial` dili de sıfırlıyor; ekran okuyucu ve tire
        // bölme kuralları için iç öğelerde ayrıca veriliyor.
        back.lang = LANG;
        if (siteKoyu(opts.hedef)) back.classList.add('koyu');
        const panel = el('div', 'panel');
        panel.setAttribute('role', 'dialog');
        panel.dataset.tur = opts.reason || '';   // yalnızca görünüm için
        panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('aria-label', T('ui.dialogLabel'));
        const kart = el('div', 'kart');
        panel.appendChild(kart);

        // Çözme görünümü maskeleme değil, okuma işidir: liste, "maskesiz gönder"
        // ve stil ayarı burada anlamsız, gizleniyor.
        const isDecode = opts.reason === 'decode';
        const stil = (key) => {
            const anahtar = 'style.' + key + '.label', metin = T(anahtar);
            return metin === anahtar ? ORTU_STYLES[key].label : metin;
        };
        const yuzde = (n) => (LANG === 'tr' ? '%' + n : n + (LANG === 'es' ? ' %' : '%'));
        // Tekil ve çoğul ayrı anahtarlarda: "1 item", "4 items".
        const adetli = (k, n) => T(k + (n === 1 ? '.bir' : '.cok')).replace('{n}', n);

        const summary = ortuSummarize(opts.findings, labels);
        const total = summary.total;
        const tur = new Map(summary.items.map((it) => [it.index, it.label]));

        // Başlık bir cümle: ne olacağını sayıyla söylüyor.
        const head = el('div', 'head');
        const ozet = el('div', 'ozet');
        ozet.setAttribute('role', 'status');
        const gercekTus = el('button', 'link gercekTus', T('ui.gercek'));
        const listeTus = el('button', 'link listeTus', T('ui.liste'));
        const close = el('button', 'x');
        close.appendChild(carpi());
        close.setAttribute('aria-label', T('ui.close'));
        close.onclick = () => { closePanel(); opts.onCancel && opts.onCancel(); };
        head.append(simge(25), ozet);
        if (total) head.append(gercekTus, listeTus);
        head.appendChild(close);
        kart.appendChild(head);

        function ozetYaz() {
            const acik = kept.size, ortulu = total - acik;
            if (!total) {
                ozet.replaceChildren(el('b', null, T(isDecode ? 'ui.outDecoded' : 'ui.n.uyari')));
                return;
            }
            const yon = opts.reason === 'send' ? 'send' : 'diger';
            ozet.replaceChildren(...(
                !ortulu ? [el('b', null, T('ui.n.hicbiri'))]
                    : !acik && total > 1 ? [el('b', null, T('ui.n.hepsi.' + yon).replace('{n}', total)), '.']
                        : [el('b', null, adetli('ui.n.' + yon, ortulu)),
                            acik ? ', ' + adetli('ui.n.acik', acik) + '.' : '.']));
        }

        // Mesajın kendisi ve yanında isteyince açılan liste
        const govde = el('div', 'govde');
        const out = el('div', 'out');
        const yan = el('div', 'yan');
        const body = el('div', 'body');
        const rows = new Map();
        for (const item of summary.items) {
            const row = el('label', 'row');
            const cb = el('input');
            cb.type = 'checkbox';
            cb.checked = true;
            cb.setAttribute('aria-label', item.value + ', ' + item.label + T('ui.maskThis'));
            const mid = el('div');
            mid.appendChild(el('div', 'val', item.value));
            // Türün yanında, değerin YERİNE GEÇECEK metin; render() dolduruyor.
            const meta = el('div', 'meta', item.label + ' ');
            const tag = el('span', 'tag');
            meta.appendChild(tag);
            if (item.score != null) meta.title = T('ui.eminlik') + yuzde(Math.round(item.score * 100));
            mid.appendChild(meta);
            const hal = el('span', 'hal');
            row.append(cb, mid, hal);
            body.appendChild(row);
            rows.set(item.index, { row, cb, tag, hal });
            cb.onchange = () => { degistir(item.index, !cb.checked); render(); };
            row.onmouseenter = () => parla(item.index, true);
            row.onmouseleave = () => parla(item.index, false);
        }
        const bulk = el('div', 'bulk');
        const allMask = el('button', 'link', T('ui.maskAll'));
        const allOpen = el('button', 'link', T('ui.openAll'));
        allMask.onclick = () => { for (const i of rows.keys()) degistir(i, false); render(); };
        allOpen.onclick = () => { for (const i of rows.keys()) degistir(i, true); render(); };
        bulk.append(allMask, allOpen);
        yan.append(body, bulk);
        govde.appendChild(out);
        if (total) govde.appendChild(yan);
        kart.appendChild(govde);

        function degistir(index, acik) {
            if (acik) kept.add(index); else kept.delete(index);
            const { row, cb, hal } = rows.get(index);
            cb.checked = !acik;
            row.classList.toggle('open', acik);
            hal.textContent = T(acik ? 'ui.acik' : 'ui.ortulu');
        }
        for (const i of rows.keys()) degistir(i, false);

        function parla(index, ac) {
            for (const n of out.querySelectorAll('.ort')) if (n.dataset.i === String(index)) n.classList.toggle('parla', ac);
        }

        const listeAc = (ac) => {
            panel.classList.toggle('liste', ac);
            listeTus.setAttribute('aria-expanded', String(ac));
            yerlestir();
        };
        listeTus.onclick = () => {
            listeTercihi = !panel.classList.contains('liste');
            listeAc(listeTercihi);
        };
        gercekTus.setAttribute('aria-pressed', 'false');
        gercekTus.onclick = () => {
            const ac = out.classList.toggle('gercek');
            gercekTus.setAttribute('aria-pressed', String(ac));
            gercekTus.textContent = T(ac ? 'ui.ortuluHal' : 'ui.gercek');
        };

        // Uyum bölümü — yalnızca modüller açık ve bir bulgu varsa görünür.
        // Çözme görünümünde anlamsız olduğu için atlanıyor.
        if (!isDecode && opts.compliance) buildCompliance(kart, opts.compliance);

        // Panel içi ayarlar
        const opts_ = el('div', 'opts');
        opts_.appendChild(el('h4', null, T('popup.style')));
        const chips = el('div', 'chips');
        for (const key of Object.keys(ORTU_STYLES)) {
            const chip = el('button', 'chip', stil(key));
            chip.setAttribute('aria-pressed', String(settings.style === key));
            chip.onclick = () => {
                settings = { ...settings, style: key };
                for (const c of chips.children) c.setAttribute('aria-pressed', 'false');
                chip.setAttribute('aria-pressed', 'true');
                opts.onSettings && opts.onSettings({ style: key });
                render();
            };
            chips.appendChild(chip);
        }
        opts_.appendChild(chips);
        kart.appendChild(opts_);

        // Alt sıra
        const foot = el('div', 'foot');
        const gear = el('button', 'btn ghost', T('ui.settings'));
        gear.setAttribute('aria-expanded', 'false');
        gear.onclick = () => {
            gear.setAttribute('aria-expanded', String(opts_.classList.toggle('show')));
            yerlestir();
        };
        // Maskelenecek hiçbir şey yokken panel yalnızca uyum uyarısı için
        // açılmıştır. "Maskele ve gönder" demek yanıltıcı olurdu: maskelenecek
        // veri yok, kullanıcıdan beklenen karar "bu yükümlülüğü görerek devam
        // ediyor muyum" sorusudur.
        const onlyCompliance = !isDecode && !total;

        const raw = el('button', 'btn', T('ui.sendRaw'));
        if (opts.reason === 'paste') raw.textContent = T('ui.pasteRaw');
        if (onlyCompliance) raw.textContent = T('ui.cancel');
        raw.onclick = onlyCompliance
            ? () => { closePanel(); opts.onCancel && opts.onCancel(); }
            : () => { closePanel(); opts.onRaw && opts.onRaw(); };

        const go = el('button', 'btn primary',
            isDecode ? T('ui.copyToClipboard')
                : onlyCompliance ? T('ui.proceed')
                    : opts.reason === 'paste' ? T('ui.maskPaste') : T('ui.maskSend'));
        // Yasak uygulamada dolu "onay" düğmesi yanlış mesaj veriyor: devam etmek
        // tavsiye edilen yol değil. Düğme nötrleştiriliyor.
        const yasak = !!(opts.compliance && opts.compliance.aiAct && opts.compliance.aiAct.prohibited.length);
        if (yasak) {
            go.classList.remove('primary');
            panel.classList.add('yasak');
        }
        // İlk odak Enter'ın ne yapacağını belirliyor. Yasak uyarısında "devam et"te
        // durursa, alışkanlıkla basılan ikinci Enter uyarıyı okunmadan geçiyor.
        const ilkOdak = !yasak ? go : onlyCompliance ? raw : close;
        go.onclick = () => { closePanel(); opts.onConfirm(kept, settings); };
        if (isDecode) {
            // Çözülmüş metin gerçek veri içerir: panoya yazmak bilinçli bir
            // seçim olmalı, kazara basılan ikinci bir düğme bulunmasın.
            foot.append(el('span', 'spacer'), go);
        } else {
            // Eksiksizlik uyarısı karar düğmesinin yanında: karttakiler
            // yakalanabilenler, metindeki her kişisel veri değil.
            foot.append(total ? el('div', 'cnote', T('ui.ipucu') + '\n' + T('ui.yakalamaz')) : el('span', 'spacer'));
            if (total) foot.append(gear);
            foot.append(raw, go);
        }
        kart.appendChild(foot);

        const hamDeger = new Map(opts.findings.map((f) => [f.index, f.value]));
        function kelime(p, sira) {
            const acik = p.tur === 'acik';
            const n = el('button', acik ? 'ort acik' : 'ort');
            const ham = acik ? p.metin : hamDeger.get(p.index) || p.metin;
            n.type = 'button';
            n.dataset.i = p.index;
            n.dataset.ham = ham;                       // örtü kalkınca görünen
            n.setAttribute('aria-pressed', String(!acik));
            n.setAttribute('aria-label', [ham, tur.get(p.index), T(acik ? 'ui.acik' : 'ui.ortulu')].filter(Boolean).join(', '));
            // Metin yalnızca giden hâli taşıyor; gerçek değer ::before'da.
            if (acik) n.textContent = p.metin; else n.appendChild(el('span', 'kapak', p.metin));
            n.onclick = () => {
                degistir(p.index, !acik);
                const odakta = root.activeElement === n;
                render();
                const yeni = out.querySelectorAll('.ort')[sira];
                if (!yeni) return;
                // İmleç hâlâ üstünde: örtünün kapandığı görülsün, hemen kalkmasın.
                yeni.classList.add('sakin');
                yeni.addEventListener('mouseleave', () => yeni.classList.remove('sakin'), { once: true });
                if (odakta) yeni.focus();
            };
            return n;
        }
        function render() {
            const masked = ortuMask(opts.text, opts.findings,
                { style: settings.style, kept, labels, adlar: opts.adlar, onceki: opts.onceki });
            // Dilimler giden metnin kendisi; yalnızca düğmeye çevriliyorlar.
            // Birleşimleri masked.text'e eşit, testle de sabit.
            let sira = 0;
            out.replaceChildren(...masked.parcalar.map((p) =>
                (p.tur === 'duz' ? document.createTextNode(p.metin) : kelime(p, sira++))));
            for (const p of masked.parcalar) {
                const satir = p.tur === 'maske' && rows.get(p.index);
                if (satir) satir.tag.textContent = p.metin;
            }
            out.classList.toggle('leaky', kept.size > 0);
            ozetYaz();
        }
        render();

        back.appendChild(panel);
        back.onclick = (e) => {
            if (e.target === back) { closePanel(); opts.onCancel && opts.onCancel(); }
        };
        r.appendChild(back);
        panelEl = back;

        // Kartın altı mesaj kutusunun altına denk geliyor, yukarı doğru büyüyor.
        // Kutu ekranın ortasındaysa ve yer yetmiyorsa kart aşağı kayıyor.
        function yerlestir() {
            const kutu = panelEl === back ? mesajKutusu(opts.hedef) : null;
            if (!kutu) return;
            const en = Math.round(Math.min(innerWidth - 24, Math.max(kutu.width + 12, panel.classList.contains('liste') ? 980 : 720)));
            const sol = Math.round(Math.min(innerWidth - en - 12, Math.max(12, kutu.left + kutu.width / 2 - en / 2)));
            Object.assign(panel.style, { width: en + 'px', left: sol + 'px', transform: 'none' });
            const boy = kart.offsetHeight;
            const alt = Math.min(innerHeight - kutu.bottom - 4, innerHeight - boy - 14);
            panel.style.bottom = Math.round(Math.max(18, alt)) + 'px';
        }
        listeAc(!!total && (listeTercihi != null ? listeTercihi : total > 8));
        window.addEventListener('resize', yerlestir);
        yerlesimBirak = () => window.removeEventListener('resize', yerlestir);
        const comp = kart.querySelector('.comp');
        if (comp) comp.addEventListener('toggle', yerlestir);
        // Uzun metinde ilk bulgu görünür olsun; kullanıcı aramasın.
        const ilk = out.querySelector('.ort');
        if (ilk && ilk.offsetTop - out.offsetTop > out.clientHeight - 60) out.scrollTop = ilk.offsetTop - out.offsetTop - 60;

        // Tab panelin içinde döner. Odak sayfaya kaçarsa kullanıcı, panel hâlâ
        // karar beklerken editöre yazıp Enter'a basabiliyordu.
        const duraklar = () => [...panel.querySelectorAll('button, input, summary')]
            .filter((n) => !n.closest('.opts:not(.show)') && !n.closest('.panel:not(.liste) .yan'));

        escHandler = (e) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                closePanel();
                opts.onCancel && opts.onCancel();
                return;
            }
            // Mesajı gönderen Enter basılı tutulursa tekrarları odaktaki
            // "Maskele ve gönder"e düşüyor ve panel okunmadan kapanıyordu.
            if (e.key === 'Enter' && e.repeat) {
                e.preventDefault();
                e.stopImmediatePropagation();
                return;
            }
            if (e.key === 'Tab') {
                const d = duraklar();
                const i = d.indexOf(r.activeElement);
                const j = e.shiftKey ? (i <= 0 ? d.length - 1 : i - 1)
                    : (i === d.length - 1 ? 0 : i + 1);
                e.preventDefault();
                e.stopPropagation();
                d[j] && d[j].focus();
            }
        };
        window.addEventListener('keydown', escHandler, true);
        panelOdakla = () => ilkOdak.focus();
        setTimeout(() => { if (panelEl === back) ilkOdak.focus(); }, 0);
    }

    function closePanel() {
        if (escHandler) { window.removeEventListener('keydown', escHandler, true); escHandler = null; }
        if (!panelEl) return;
        panelEl.remove();
        panelEl = null;
        if (yerlesimBirak) { yerlesimBirak(); yerlesimBirak = null; }
        panelOdakla = null;
        // Odak geldiği yere döner: vazgeçen kullanıcı yazmaya devam edebilsin.
        if (oncekiOdak && oncekiOdak.isConnected && oncekiOdak.focus) oncekiOdak.focus();
        oncekiOdak = null;
    }

    function focusPanel() { if (panelOdakla) panelOdakla(); }

    function isPanelOpen() { return !!panelEl; }

    // ── Rozet ────────────────────────────────────────────────────────────────

    function showBadge(target, text, onClick, tur) {
        hideBadge();
        if (!target || !target.getBoundingClientRect) return;
        const r = ensure();
        const rect = target.getBoundingClientRect();
        const b = el('button', tur === 'kapali' ? 'badge off' : 'badge');
        b.type = 'button';
        b.lang = LANG;
        if (siteKoyu(target)) b.classList.add('koyu');
        b.append(simge(17), el('span', null, text));
        b.style.position = 'fixed';
        b.style.left = Math.max(8, rect.left) + 'px';
        b.style.top = Math.max(8, rect.top - 32) + 'px';
        // mousedown'ı iptal etmek şart: aksi halde tıklama önce metin alanını
        // bulanıklaştırıyor, content.js blur'da rozeti kaldırıyor ve click hiç
        // ateşlenmiyordu. Rozet görünüyor ama tıklanamıyordu.
        b.addEventListener('mousedown', (e) => e.preventDefault());
        b.onclick = () => { hideBadge(); onClick && onClick(); };
        r.appendChild(b);
        badgeEl = b;
    }

    function hideBadge() {
        if (badgeEl) { badgeEl.remove(); badgeEl = null; }
    }

    // ── Bildirim ─────────────────────────────────────────────────────────────

    function toast(message, actionLabel, onAction, ms, tur) {
        const r = ensure();
        if (toastEl) toastEl.remove();
        const t = el('div', tur === 'hata' ? 'toast hata' : 'toast');
        t.setAttribute('role', tur === 'hata' ? 'alert' : 'status');
        t.lang = LANG;
        if (siteKoyu(null)) t.classList.add('koyu');
        t.append(simge(22), el('span', null, message));
        if (actionLabel) {
            const a = el('button', 'link', actionLabel);
            a.onclick = () => { t.remove(); toastEl = null; onAction && onAction(); };
            t.appendChild(a);
        }
        r.appendChild(t);
        toastEl = t;
        setTimeout(() => { if (toastEl === t) { t.remove(); toastEl = null; } }, ms || 5000);
    }

    function setLang(l) { if (l) LANG = l; }

    return { showPanel, closePanel, focusPanel, isPanelOpen, showBadge, hideBadge, toast, setLang };
})();
