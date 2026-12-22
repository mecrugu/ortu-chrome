// Örtü — arayüz katmanı
//
// Panel, rozet ve bildirim KAPALI bir shadow root içinde yaşar
// (mode: 'closed'). Content script'ler yalıtık dünyada çalıştığı için sayfa
// attachShadow'u ele geçiremiyor; kapalı root sayfanın panelde görünen kişisel
// veriyi okumasını gerçekten engelliyor. Bu sadece kozmetik bir yalıtım değil,
// gizlilik sınırının kendisi.
//
// Tasarım kararı: panel ekranın ORTASINDA açılır. Sohbet kutusu her zaman
// sayfanın en altında olduğu için alta yapışan bir panel gönder düğmesinin
// üstüne biniyor ve kullanıcı kararı okumadan tıklıyordu.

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
    let oncekiOdak = null;

    const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; margin: 0; padding: 0; scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, .22) transparent }

    /* Obsidyen & Kehribar. Renkler host'a değil iç öğelere yazılıyor: host
       sayfanın DOM'unda durur ve sayfanın kendi CSS'i oradaki değişkenleri
       ezebilir. İçerideki öğelere ulaşamaz.
       İki renk, iki anlam:
         kehribar  hassas veri yakalandı, karar bekliyor ya da açık gidecek
         adaçayı   örtüldü, güvende
       Gerisi fildişi ve kül. Üçüncü bir renk bilerek yok: yasak ve hata,
       kehribarın dolu hali. */
    .backdrop, .badge, .toast {
      --o-obsidyen: #121214; --o-komur: #1C1C1F; --o-cam: rgba(28, 28, 31, .85);
      --o-kenar: rgba(255, 255, 255, .08); --o-kenar2: rgba(255, 255, 255, .16);
      --o-ust: rgba(255, 255, 255, .06); --o-sinir: #71717A;
      --o-metin: #F4F4F5; --o-kul: #A1A1AA;
      --o-kehribar: #F59E0B; --o-kehribar-ince: rgba(245, 158, 11, .12); --o-kehribar-kenar: rgba(245, 158, 11, .36);
      --o-adacayi: #34D399;
      --o-ui: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      --o-mono: "JetBrains Mono", ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
      /* Simgeler SVG yolu olarak kırpılıyor, dosya ya da data: adresi değil:
         bazı sitelerin güvenlik kuralı onları engelliyor. */
      --o-kilit: path(evenodd, "M2.2 5V3.6a2.8 2.8 0 0 1 5.6 0V5h.4A1.3 1.3 0 0 1 9.5 6.3v4.1a1.3 1.3 0 0 1-1.3 1.3H1.8A1.3 1.3 0 0 1 .5 10.4V6.3A1.3 1.3 0 0 1 1.8 5zM3.5 5h3V3.6a1.5 1.5 0 0 0-3 0zM5 7.2a.9.9 0 0 0-.5 1.65V10h1V8.85A.9.9 0 0 0 5 7.2z");
      --o-perde: path("M0 .5h11v1.7H0zM.8 3h4.4C5 6.3 3.9 8.9 2.7 11.5H.8zM10.2 3H5.8C6 6.3 7.1 8.9 8.3 11.5h1.9z");
      --o-perde-buyuk: path("M0 .8h16.5v2.5H0zM1.2 4.5h6.6C7.5 9.5 5.9 13.3 4 17.2H1.2zM15.3 4.5H8.7C9 9.5 10.6 13.3 12.5 17.2h2.8z");
    }

    .backdrop {
      position: fixed; inset: 0; z-index: 2147483646;
      background: rgba(18, 18, 20, .55);
      display: grid; place-items: center;
      font-family: var(--o-ui); -webkit-font-smoothing: antialiased;
      /* Saydamlık değil renk canlanıyor: üst öğe saydamken içindeki
         backdrop-filter çalışmıyor ve bulanıklık sonradan birden geliyordu. */
      animation: karar .2s ease-out;
    }
    @keyframes karar { from { background-color: rgba(18, 18, 20, 0) } }

    /* Buzlu cam: arkadaki sohbet seçilmez ama orada olduğu hissedilir.
       Ayrımı gölge değil ince kenar yapıyor; bilinmeyen bir arka planda gölge
       kaybolur, kenar kaybolmaz. */
    .panel {
      width: min(560px, calc(100vw - 32px));
      max-height: min(720px, calc(100vh - 48px));
      display: flex; flex-direction: column;
      background: var(--o-cam); color: var(--o-metin);
      -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
      border: 1px solid var(--o-kenar2); border-radius: 16px;
      box-shadow: 0 28px 70px rgba(0, 0, 0, .55);
      overflow: hidden; color-scheme: dark;
      animation: perde-iner .2s cubic-bezier(.2, .7, .3, 1);
    }
    @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
      .panel { background: var(--o-komur) }
    }

    @keyframes belir { from { opacity: 0 } }
    @keyframes perde-iner {
      from { opacity: 0; clip-path: inset(0 -80px 100% -80px) }
      to { opacity: 1; clip-path: inset(0 -80px -80px -80px) }
    }
    /* Kapsülün zemini soldan sağa çekilir; metin hiç kaybolmaz. */
    @keyframes ortul { from { background-size: 0 100% } }
    @keyframes yuksel { from { opacity: 0; transform: translateY(6px) } }

    /* Kartın üstünde asılı tül: tek süs bu, bilgi taşıyan hiçbir yerde yok. */
    .head {
      position: relative;
      display: flex; align-items: center; gap: 10px;
      padding: 15px 18px 14px; border-bottom: 1px solid var(--o-kenar);
    }
    .head::before {
      content: ''; position: absolute; inset: 0; pointer-events: none;
      background: repeating-linear-gradient(90deg, rgba(255,255,255,.05) 0, rgba(255,255,255,.012) 7px, rgba(0,0,0,.13) 13px, rgba(255,255,255,.012) 19px, rgba(255,255,255,.05) 26px);
      -webkit-mask-image: linear-gradient(#000, transparent); mask-image: linear-gradient(#000, transparent);
    }
    .head > * { position: relative }
    .brand { font-size: 16px; font-weight: 650; letter-spacing: -.01em; line-height: 1.2 }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--o-adacayi); flex: none }
    .head .dot { width: 16.5px; height: 18px; border-radius: 0; background: var(--o-kehribar); clip-path: var(--o-perde-buyuk) }
    .head .why { font-size: 13px; color: var(--o-kul); padding-top: 1px }
    .x {
      margin-left: auto; background: none; border: 0; color: var(--o-kul);
      font-size: 14px; line-height: 1; cursor: pointer;
      min-width: 30px; min-height: 30px; border-radius: 8px;
      transition: background-color .2s, color .2s;
    }
    .x:hover { background: var(--o-ust); color: var(--o-metin) }

    .strip {
      display: flex; align-items: center; gap: 13px;
      padding: 12px 18px; border-bottom: 1px solid var(--o-kenar);
    }
    .count {
      font-size: 26px; font-weight: 650; font-variant-numeric: tabular-nums; line-height: 1;
      min-width: 24px; color: var(--o-kehribar);
    }
    .strip .types { font-size: 13.5px; font-weight: 500 }
    .strip .sub { font-size: 12px; color: var(--o-adacayi); margin-top: 2px; transition: color .2s }
    .strip.leaky .sub { color: var(--o-kehribar); font-weight: 600 }
    .bulk { margin-left: auto; display: flex; gap: 2px; flex: none }
    @media (max-width: 480px) { .bulk { flex-direction: column; align-items: flex-end; gap: 0 } }
    .link {
      font: inherit; background: none; border: 0; color: var(--o-kul); font-size: 12px;
      cursor: pointer; padding: 5px 8px; border-radius: 7px; white-space: nowrap;
      transition: background-color .2s, color .2s;
    }
    .link:hover { background: var(--o-ust); color: var(--o-metin) }

    /* min-height: 0 şart. Flex çocuğunun varsayılan min-height'i auto olduğu
       için liste uzunken panel max-height'ini aşıyor ve alt sıra (gönder
       düğmeleri) ekranın dışında kalıyordu. Alt sınır iki satırlık: uyum
       bölümü açıkken kısa pencerede liste tek satıra düşüyordu. */
    .body { flex: 1 1 auto; min-height: min(108px, 18vh); overflow-y: auto; padding: 4px 0; }

    .row {
      display: grid; grid-template-columns: 18px minmax(0, 1fr) auto;
      gap: 12px; align-items: start; padding: 10px 18px;
      cursor: pointer; transition: background-color .2s;
    }
    .row:hover { background: rgba(255, 255, 255, .03) }
    .row + .row { border-top: 1px solid var(--o-kenar) }
    .row input {
      appearance: none; -webkit-appearance: none; position: relative;
      width: 17px; height: 17px; margin-top: 1px; cursor: pointer;
      border: 1.5px solid var(--o-sinir); border-radius: 5px; background: var(--o-obsidyen);
      transition: background-color .2s, border-color .2s;
    }
    .row input:checked { background: var(--o-adacayi); border-color: var(--o-adacayi) }
    .row input:checked::after {
      content: ''; position: absolute; left: 4.5px; top: 1px; width: 4px; height: 8px;
      border: solid var(--o-obsidyen); border-width: 0 2px 2px 0; transform: rotate(45deg);
    }
    /* Kullanıcıdan "bu numara doğru mu" diye bakması isteniyor: 0/O ve 1/l
       ancak tek aralıklı yazıda ayrılıyor. */
    .val {
      font-family: var(--o-mono);
      font-size: 13px; word-break: break-word; line-height: 1.45;
    }
    .row.open .val { color: var(--o-kehribar) }
    .meta { font-size: 11.5px; color: var(--o-kul); margin-top: 4px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap }
    .warn { color: var(--o-kehribar); font-weight: 600 }
    .bar { display: inline-flex; gap: 2px }
    .bar i { width: 9px; height: 3px; border-radius: 1px; background: rgba(255, 255, 255, .14) }
    .bar i.on { background: var(--o-kul) }

    /* Sansür kapsülü. Perde: ad, yer, kurum gibi değerler. Kilit: tek başına
       kimliği belirleyen numaralar. İçindeki metin gidecek olanın birebir
       aynısıdır; süs için kısaltılmaz. */
    .tag, .ort {
      font-family: var(--o-mono); font-size: 11.5px; color: var(--o-metin);
      background: linear-gradient(var(--o-obsidyen), var(--o-obsidyen)) no-repeat 0 0 / 100% 100%;
      border: 1px solid var(--o-kenar2); border-radius: 6px; padding: 2px 8px 2px 7px;
      white-space: nowrap;
    }
    .tag::before, .ort::before {
      content: ''; display: inline-block; width: 11px; height: 12px; margin-right: 6px;
      vertical-align: -1.5px; background: var(--o-adacayi); clip-path: var(--o-perde);
    }
    .sert .tag::before, .ort.sert::before { width: 10px; clip-path: var(--o-kilit) }
    .tag { margin-top: 1px }
    .row:not(.open) .tag, .ort { animation: ortul .2s ease-out }
    .row.open .tag { visibility: hidden }
    .acik {
      font-family: var(--o-mono); font-size: .95em; color: var(--o-kehribar);
      text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px;
    }

    .preview, .comp { border-top: 1px solid var(--o-kenar); margin-top: -1px; flex: none }
    .preview > summary, .comp > summary {
      list-style: none; cursor: pointer; padding: 11px 18px;
      font-size: 12.5px; color: var(--o-kul); display: flex; gap: 9px; align-items: center;
      transition: color .2s;
    }
    .preview > summary:hover, .comp > summary:hover { color: var(--o-metin) }
    .preview > summary::-webkit-details-marker, .comp > summary::-webkit-details-marker { display: none }
    .preview > summary::before, .comp > summary::before {
      content: ''; width: 5px; height: 5px; margin: 0 2px; border: solid currentColor; border-width: 0 1.5px 1.5px 0;
      transform: rotate(-45deg); transition: transform .2s;
    }
    .preview[open] > summary::before, .comp[open] > summary::before { transform: translateY(-1.5px) rotate(45deg) }
    .out {
      margin: 0 18px 15px; padding: 11px 14px;
      border: 1px solid var(--o-kenar); border-radius: 10px;
      background: rgba(18, 18, 20, .7); color: var(--o-metin);
      max-height: min(170px, 17vh); overflow-y: auto;
      font-size: 12.5px; line-height: 2.05; white-space: pre-wrap; word-break: break-word;
      transition: border-color .2s;
    }
    .out.leaky { border-color: var(--o-kehribar-kenar) }

    /* Uyum bölümü — GDPR ve AI Act bulguları. Maskeleme listesinden görsel
       olarak ayrılıyor çünkü burada kullanıcıdan bir seçim beklenmiyor;
       bilgilendirme var. Renk yalnızca derece için, tek taşıyıcı değil:
       her satırda madde numarası da yazıyor. */
    .comp[open] { overflow-y: auto; flex: 0 1 auto; min-height: 96px }
    .comp .lvl {
      margin-left: auto; font-size: 11px; font-weight: 500;
      padding: 2px 10px; border-radius: 999px;
      border: 1px solid var(--o-kenar2); color: var(--o-kul);
    }
    .comp .lvl.yuksek { color: var(--o-kehribar); border-color: var(--o-kehribar-kenar) }
    .comp .lvl.kritik,
    .comp .lvl.yasak { color: var(--o-obsidyen); background: var(--o-kehribar); border-color: var(--o-kehribar); font-weight: 650 }
    .cgroup { padding: 0 18px 10px }
    .cgroup h5 { font-size: 12px; color: var(--o-kul); margin: 6px 0 4px; font-weight: 500 }
    .citem {
      display: flex; gap: 11px; align-items: flex-start;
      padding: 8px 0; border-top: 1px solid var(--o-kenar);
    }
    .citem:first-of-type { border-top: 0 }
    .cart {
      flex: none; font-family: var(--o-mono);
      font-size: 11px; padding: 2px 7px; border-radius: 6px; white-space: nowrap;
      background: var(--o-obsidyen); color: var(--o-kul); border: 1px solid var(--o-kenar2);
    }
    .cart.hot { color: var(--o-kehribar); background: var(--o-kehribar-ince); border-color: var(--o-kehribar-kenar) }
    .ctxt { font-size: 12.5px; color: var(--o-kul); line-height: 1.5 }
    .ctxt b { color: var(--o-metin); font-weight: 600 }
    .ctxt .ev { font-family: var(--o-mono); font-size: 11px }
    .cnote { margin: 10px 18px; font-size: 12px; color: var(--o-kul); line-height: 1.5; flex: none }
    .comp .cnote { margin-top: 2px }

    .foot {
      display: flex; align-items: center; gap: 8px; flex: none;
      padding: 13px 18px; border-top: 1px solid var(--o-kenar);
    }
    .btn {
      font: inherit; font-size: 13px; padding: 9px 14px; border-radius: 10px; min-height: 38px;
      border: 1px solid var(--o-kenar2); background: transparent; color: var(--o-kul); cursor: pointer;
      transition: background-color .2s, color .2s, border-color .2s;
    }
    .btn:hover { background: var(--o-ust); color: var(--o-metin) }
    .btn.primary {
      background: var(--o-kehribar); border-color: var(--o-kehribar); color: var(--o-obsidyen);
      font-weight: 650; padding: 9px 20px;
    }
    .btn.primary:hover { background: #FBB13C; border-color: #FBB13C }
    .btn.ghost { border-color: transparent }
    /* Yasak uyarısında önerilen yol yok; iki düğme de eşit okunur. */
    .panel.yasak .btn:not(.ghost) { color: var(--o-metin) }
    .spacer { flex: 1 }

    /* Kısa pencerede üç ayrı kaydırma alanı yerine tek kaydırma: düğmeler altta
       sabit kalır, hiçbir bölüm bir satıra sıkışmaz. */
    @media (max-height: 700px) {
      .panel { overflow-y: auto }
      .body, .comp[open] { flex: none; min-height: 0; overflow: visible }
      .out { max-height: none }
      .head { position: sticky; top: 0; z-index: 1; background: var(--o-komur) }
      .foot { position: sticky; bottom: 0; background: var(--o-komur) }
    }

    .opts { padding: 13px 18px; border-top: 1px solid var(--o-kenar); display: none; flex: none }
    .opts.show { display: block; animation: belir .2s ease-out }
    .opts h4 { font-size: 12px; color: var(--o-kul); margin-bottom: 8px; font-weight: 500 }
    .chips { display: flex; flex-wrap: wrap; gap: 6px }
    .chip {
      font-family: var(--o-mono); font-size: 12px; padding: 7px 13px; border-radius: 8px;
      border: 1px solid var(--o-kenar2); background: var(--o-obsidyen); color: var(--o-kul); cursor: pointer;
      transition: background-color .2s, color .2s;
    }
    .chip:hover { color: var(--o-metin) }
    .chip[aria-pressed="true"] { background: var(--o-metin); border-color: var(--o-metin); color: var(--o-obsidyen) }

    .x:focus-visible, .link:focus-visible, .btn:focus-visible, .chip:focus-visible,
    .badge:focus-visible, .row input:focus-visible, summary:focus-visible {
      outline: 2px solid var(--o-metin); outline-offset: 2px;
    }
    summary:focus-visible { outline-offset: -2px }

    /* Rozet: alana yapışık, tıklanınca paneli açar */
    .badge {
      position: absolute; z-index: 2147483645;
      display: inline-flex; align-items: center; gap: 8px;
      padding: 4px 11px; border-radius: 999px; cursor: pointer;
      background: rgba(28, 28, 31, .94); color: var(--o-metin); border: 1px solid var(--o-kehribar-kenar);
      -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
      font: 500 12px/1.3 var(--o-ui);
      box-shadow: 0 6px 18px rgba(0, 0, 0, .35);
      animation: yuksel .2s ease-out; transition: border-color .2s;
    }
    .badge:hover { border-color: var(--o-kehribar) }
    .badge .dot { width: 11px; height: 12px; border-radius: 0; background: var(--o-kehribar); clip-path: var(--o-perde) }
    .badge.sert .dot { width: 10px; clip-path: var(--o-kilit) }
    /* Koruma kapalıyken: aynı yer, belirgin biçimde sönük. Bir şey
       bulunduğu izlenimi vermemeli, yalnızca kapalılığı bildirmeli. */
    .badge.off { color: var(--o-kul); border-color: var(--o-kenar2); box-shadow: none }
    .badge.off .dot { width: 8px; height: 8px; border-radius: 50%; clip-path: none; background: transparent; border: 1.5px solid var(--o-sinir) }

    .toast {
      position: fixed; right: 18px; bottom: 18px; z-index: 2147483647;
      display: flex; align-items: center; gap: 11px;
      max-width: min(440px, calc(100vw - 36px));
      padding: 12px 15px; border-radius: 12px;
      background: rgba(28, 28, 31, .94); color: var(--o-metin); border: 1px solid var(--o-kenar2);
      -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
      font: 13px/1.45 var(--o-ui);
      box-shadow: 0 14px 36px rgba(0, 0, 0, .45);
      animation: yuksel .2s ease-out;
    }
    .toast .dot { width: 11px; height: 12px; border-radius: 0; clip-path: var(--o-perde) }
    .toast.hata { border-color: var(--o-kehribar-kenar) }
    .toast.hata .dot { background: var(--o-kehribar); width: 8px; height: 8px; border-radius: 50%; clip-path: none }
    .toast .link { flex: none; color: var(--o-metin); text-decoration: underline; text-underline-offset: 3px }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation: none !important; transition: none !important }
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

    function scoreBar(score) {
        const bar = el('span', 'bar');
        const filled = Math.max(1, Math.round((score || 0) * 5));
        for (let i = 0; i < 5; i++) {
            const seg = el('i');
            if (i < filled) seg.className = 'on';
            bar.appendChild(seg);
        }
        return bar;
    }

    // ── Panel ────────────────────────────────────────────────────────────────

    /**
     * @param {{
     *   text:string, findings:Array, settings:Object, labels:Object,
     *   reason:'paste'|'send'|'field', onceki?:Map<string,string>,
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
        const panel = el('div', 'panel');
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('aria-label', T('ui.dialogLabel'));

        // Çözme görünümü maskeleme değil, okuma işidir: liste, "maskesiz gönder"
        // ve stil ayarı burada anlamsız, gizleniyor.
        const isDecode = opts.reason === 'decode';
        const stil = (key) => {
            const anahtar = 'style.' + key + '.label', metin = T(anahtar);
            return metin === anahtar ? ORTU_STYLES[key].label : metin;
        };
        const yuzde = (n) => (LANG === 'tr' ? '%' + n : n + (LANG === 'es' ? ' %' : '%'));

        // Başlık
        const head = el('div', 'head');
        head.append(el('span', 'dot'), el('strong', 'brand', 'Örtü'));
        head.appendChild(el('span', 'why',
            isDecode ? T('ui.reason.decode')
                : opts.reason === 'paste' ? T('ui.reason.paste')
                    : opts.reason === 'field' ? T('ui.reason.field') : T('ui.reason.send')));
        const close = el('button', 'x', '✕');
        close.setAttribute('aria-label', T('ui.close'));
        close.onclick = () => { closePanel(); opts.onCancel && opts.onCancel(); };
        head.appendChild(close);
        panel.appendChild(head);

        // Özet şerit
        const summary = ortuSummarize(opts.findings, labels);
        const strip = el('div', 'strip');
        strip.appendChild(el('span', 'count', String(summary.total)));
        const types = el('div');
        types.appendChild(el('div', 'types', ortuGroupText(summary.groups, 3)));
        const sub = el('div', 'sub', T('ui.allMasked'));
        types.appendChild(sub);
        strip.appendChild(types);
        const bulk = el('div', 'bulk');
        const allMask = el('button', 'link', T('ui.maskAll'));
        const allOpen = el('button', 'link', T('ui.openAll'));
        bulk.append(allMask, allOpen);
        strip.appendChild(bulk);
        panel.appendChild(strip);
        if (!summary.total) strip.style.display = 'none';

        // Bulgu listesi
        const body = el('div', 'body');
        const rows = new Map();
        for (const item of summary.items) {
            const row = el('label', ORTU_HARD_IDS.includes(item.entity) ? 'row sert' : 'row');
            const cb = el('input');
            cb.type = 'checkbox';
            cb.checked = true;
            cb.setAttribute('aria-label', item.label + T('ui.maskThis'));
            const mid = el('div');
            mid.appendChild(el('div', 'val', item.value));
            const meta = el('div', 'meta');
            meta.appendChild(el('span', null, item.label));
            if (item.score != null) {
                meta.appendChild(scoreBar(item.score));
                meta.appendChild(el('span', null, yuzde(Math.round(item.score * 100))));
            }
            const leak = el('span', 'warn', T('ui.willLeak'));
            leak.style.display = 'none';
            meta.appendChild(leak);
            mid.appendChild(meta);
            // Sağdaki şerit türün kod adını değil, değerin YERİNE GEÇECEK metni
            // gösterir; render() dolduruyor.
            const tag = el('span', 'tag');
            row.append(cb, mid, tag);
            body.appendChild(row);
            rows.set(item.index, { row, cb, leak, tag });

            cb.onchange = () => {
                if (cb.checked) kept.delete(item.index); else kept.add(item.index);
                row.classList.toggle('open', !cb.checked);
                leak.style.display = cb.checked ? 'none' : '';
                render();
            };
        }
        panel.appendChild(body);
        if (!summary.total) body.style.display = 'none';

        allMask.onclick = () => {
            kept.clear();
            for (const { row, cb, leak } of rows.values()) {
                cb.checked = true; row.classList.remove('open'); leak.style.display = 'none';
            }
            render();
        };
        allOpen.onclick = () => {
            for (const [i, { row, cb, leak }] of rows) {
                kept.add(i); cb.checked = false; row.classList.add('open'); leak.style.display = '';
            }
            render();
        };

        // Uyum bölümü — yalnızca modüller açık ve bir bulgu varsa görünür.
        // Çözme görünümünde anlamsız olduğu için atlanıyor.
        if (!isDecode && opts.compliance) buildCompliance(panel, opts.compliance);

        // Eksiksizlik uyarısı. Kullanıcının karar verdiği an burası: panelde
        // listelenenler "yakalanabilenler"dir, "metindeki her kişisel veri"
        // değil. Bu cümle olmadan liste, olmadığı bir şeyi vaat ediyor.
        // Çözme görünümünde anlamsız olduğu için atlanıyor.
        // Yalnızca uyum uyarısı için açılan panelde ise ortada bir liste yok.
        if (!isDecode && summary.total) panel.appendChild(el('div', 'cnote', T('panel.note')));

        // Gidecek metin — son kontrol
        const preview = el('details', 'preview');
        preview.open = true;
        const sum = el('summary', null,
            isDecode ? T('ui.outDecoded')
                : opts.reason === 'paste' ? T('ui.outPaste') : T('ui.outSend'));
        const out = el('div', 'out');
        preview.append(sum, out);
        panel.appendChild(preview);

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
        panel.appendChild(opts_);

        // Alt sıra
        const foot = el('div', 'foot');
        const gear = el('button', 'btn ghost', T('ui.settings'));
        gear.onclick = () => opts_.classList.toggle('show');
        // Maskelenecek hiçbir şey yokken panel yalnızca uyum uyarısı için
        // açılmıştır. "Maskele ve gönder" demek yanıltıcı olurdu: maskelenecek
        // veri yok, kullanıcıdan beklenen karar "bu yükümlülüğü görerek devam
        // ediyor muyum" sorusudur.
        const onlyCompliance = !isDecode && !summary.total;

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
        // Yasak uygulamada yeşil "onay" rengi yanlış mesaj veriyor: devam etmek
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
            foot.append(gear, el('span', 'spacer'), raw, go);
        }
        panel.appendChild(foot);

        function render() {
            const masked = ortuMask(opts.text, opts.findings,
                { style: settings.style, kept, labels, adlar: opts.adlar, onceki: opts.onceki });
            // Dilimler giden metnin kendisi; yalnızca renklendiriliyorlar.
            // Birleşimleri masked.text'e eşit, testle de sabit.
            out.replaceChildren(...masked.parcalar.map((p) => {
                if (p.tur === 'duz') return document.createTextNode(p.metin);
                if (p.tur === 'acik') return el('span', 'acik', p.metin);
                return el('span', ORTU_HARD_IDS.includes(p.entity) ? 'ort sert' : 'ort', p.metin);
            }));
            for (const p of masked.parcalar) {
                const satir = p.tur === 'maske' && rows.get(p.index);
                if (satir) satir.tag.textContent = p.metin;
            }
            out.classList.toggle('leaky', kept.size > 0);
            strip.classList.toggle('leaky', kept.size > 0);
            sub.textContent = kept.size === 0
                ? T('ui.allMasked')
                : kept.size + T('ui.someOpen');
        }
        render();

        back.appendChild(panel);
        back.onclick = (e) => {
            if (e.target === back) { closePanel(); opts.onCancel && opts.onCancel(); }
        };
        r.appendChild(back);
        panelEl = back;

        // Tab panelin içinde döner. Odak sayfaya kaçarsa kullanıcı, panel hâlâ
        // karar beklerken editöre yazıp Enter'a basabiliyordu.
        const duraklar = () => [...panel.querySelectorAll('button, input, summary')]
            .filter((n) => !n.closest('.opts:not(.show)'));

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
        const b = el('button', tur === 'kapali' ? 'badge off' : tur === 'sert' ? 'badge sert' : 'badge');
        b.type = 'button';
        b.append(el('span', 'dot'), el('span', null, text));
        b.style.position = 'fixed';
        b.style.left = Math.max(8, rect.left) + 'px';
        b.style.top = Math.max(8, rect.top - 30) + 'px';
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
        t.append(el('span', 'dot'), el('span', null, message));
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
