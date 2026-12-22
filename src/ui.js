// Örtü — arayüz katmanı
//
// Panel, rozet ve bildirim KAPALI bir shadow root içinde yaşar
// (mode: 'closed'). Content script'ler yalıtık dünyada çalıştığı için sayfa
// attachShadow'u ele geçiremiyor; kapalı root sayfanın panelde görünen kişisel
// veriyi okumasını gerçekten engelliyor. Bu sadece kozmetik bir yalıtım değil,
// gizlilik sınırının kendisi.
//
// Tasarım kararı: panel ekranın ALTINDAN kalkan bir bariyer; mesaj kutusunu
// mühürler. Alta yapışmanın bilinen tehlikesi (gönder düğmesinin üstüne binip
// ikinci tıkla kararı da aldırmak) stil bölümünde iki önlemle kapatıldı.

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
    * { box-sizing: border-box; margin: 0; padding: 0; border-radius: 0; scrollbar-width: thin; scrollbar-color: #FFFFFF #09090B }

    /* Endüstriyel kriptografi modülü. Renkler host'a değil iç öğelere
       yazılıyor: host sayfanın DOM'unda durur ve sayfanın kendi CSS'i oradaki
       değişkenleri ezebilir. İçerideki öğelere ulaşamaz.
       İki renk, iki anlam:
         turuncu  yakalandı, durduruldu ya da açık gidecek
         yeşil    kilitlendi
       Gerisi karbon ve saf beyaz. Köşeler keskin, çizgiler 1.5px ve opak,
       gölge yalnızca sert ofset. Bu kuralları test.js denetliyor. */
    .backdrop, .badge, .toast {
      --o-karbon: #09090B; --o-beyaz: #FFFFFF; --o-gri: #A9A9B2;
      --o-turuncu: #FF4F00; --o-yesil: #00FF66;
      --o-cizgi: #FFFFFF; --o-cizgi2: #6F6F7A; --o-sonuk: #33333A;
      --o-mono: "Ortu Mono", "JetBrains Mono", "Space Mono", ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
      /* Nokta ızgara: devre kartı dokusu. */
      --o-izgara: radial-gradient(circle, #2B2B31 1px, transparent 1.3px) 0 0 / 9px 9px;
      /* Uyarı şeridi. */
      --o-serit: repeating-linear-gradient(-45deg, #FF4F00 0 11px, #09090B 11px 22px);
      /* Simge: üç satır yazı, ortadaki sansürlü. Ağdan resim yüklenmiyor,
         bazı sitelerin güvenlik kuralı onları engelliyor. */
      --o-kilit: path(evenodd, "M2.2 5V3.6a2.8 2.8 0 0 1 5.6 0V5H10v7H0V5zM3.7 5h2.6V3.6a1.3 1.3 0 0 0-2.6 0zM4.2 7v3h1.6V7z");
      font-family: var(--o-mono); font-feature-settings: "calt" 0; -webkit-font-smoothing: antialiased;
      color-scheme: dark;
    }

    /* Arkadaki sayfa yarım ton baskıya dönüyor: orada, ama artık çalışmıyor. */
    .backdrop {
      position: fixed; inset: 0; z-index: 2147483646;
      background: radial-gradient(circle, #09090B 1.2px, transparent 1.45px) 0 0 / 4px 4px, rgba(9, 9, 11, .5);
      display: grid; align-items: end;
      animation: belir .16s steps(4);
    }
    @keyframes belir { from { opacity: 0 } }

    /* ── Güvenlik bariyeri ──
       Ekranın altından kalkıp mesaj kutusunu mühürlüyor. Alta yapışan bir
       panelin bilinen tehlikesi gönder düğmesinin üstüne binmesi: düğmeye çift
       tıklayan, ikinci tıkla kararı da vermiş oluyordu. İki önlem var. Bariyer
       ilk yarım saniye tıklama almıyor (yükselirken imlecin altından geçen
       şalterler dahil) ve sayfanın gönder düğmesinin durduğu sağ alt bölgede
       yalnızca "Maskele" var; "Olduğu gibi" solda. */
    .panel {
      width: 100%; max-height: min(86vh, 720px); overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain;
      display: grid; grid-template-columns: minmax(0, 1fr);
      background: var(--o-izgara), var(--o-karbon); color: var(--o-beyaz);
      border-top: 1.5px solid var(--o-cizgi);
      font: 500 13px/1.5 var(--o-mono);
      animation: kalk .3s linear(0, .3 18%, .72 42%, 1 64%, .982 74%, 1 84%, .996 92%, 1);
    }
    @keyframes kalk { from { transform: translateY(100%) } }
    .panel > * { animation: kilitli .5s step-end }
    @keyframes kilitli { from { pointer-events: none } }
    .panel::before { content: ''; height: 14px; background: var(--o-serit); border-bottom: 1.5px solid var(--o-cizgi) }
    .panel.yasak::before { height: 30px }

    .head {
      display: flex; align-items: stretch; min-height: 48px; border-bottom: 1.5px solid var(--o-cizgi);
      position: sticky; top: 0; z-index: 3; background: var(--o-izgara), var(--o-karbon);
      text-transform: uppercase;
    }
    .head > * { order: 1; display: flex; align-items: center }
    .head .dot {
      flex: none; width: 48px; border-right: 1.5px solid var(--o-cizgi);
      background:
        linear-gradient(#09090B 0 0) 13px 13px / 22px 3px no-repeat,
        linear-gradient(#09090B 0 0) 9px 50% / 30px 8px no-repeat,
        linear-gradient(#09090B 0 0) 13px calc(100% - 13px) / 14px 3px no-repeat,
        var(--o-turuncu);
    }
    .brand { font-size: 21px; font-weight: 800; letter-spacing: -.02em; padding: 0 16px; border-right: 1.5px solid var(--o-cizgi); background: var(--o-karbon) }
    .why { font-size: 12px; font-weight: 700; padding: 0 16px; border-right: 1.5px solid var(--o-cizgi); background: var(--o-karbon) }
    .head::before, .head::after {
      display: flex; align-items: center; padding: 0 16px; font-size: 11px; font-weight: 700; white-space: nowrap;
      border-left: 1.5px solid var(--o-cizgi); background: var(--o-karbon);
    }
    .head::before { content: 'STATUS: HOLD' / ''; order: 2; margin-left: auto; color: var(--o-karbon); background: var(--o-turuncu) }
    .head::after { content: 'ORTU // SEC-MOD v1.0' / ''; order: 3; text-transform: none }
    .panel.yasak .head::before { content: 'STATUS: HALT' / '' }
    .panel[data-tur="decode"] .head::before { content: 'STATUS: OPEN' / ''; background: var(--o-beyaz) }
    .x {
      order: 4; flex: none; width: 48px; justify-content: center; border: 0; border-left: 1.5px solid var(--o-cizgi);
      background: var(--o-karbon); color: var(--o-beyaz); font: 800 15px var(--o-mono); cursor: pointer;
    }
    .x:hover { background: var(--o-beyaz); color: var(--o-karbon) }

    /* Sol bölme: sayaç */
    .strip { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; border-bottom: 1.5px solid var(--o-cizgi) }
    /* Nokta vuruşlu gösterge: rakam, turuncu LED ızgarasının içinden kesiliyor. */
    .count {
      font-size: 112px; line-height: .9; font-weight: 800; letter-spacing: -.06em; padding: 6px 18px 10px 16px;
      background: radial-gradient(circle at 50% 50%, var(--o-turuncu) 1.95px, transparent 2.2px) 0 0 / 4.6px 4.6px;
      -webkit-background-clip: text; background-clip: text; color: transparent; font-variant-numeric: tabular-nums;
    }
    .types { font-size: 13px; font-weight: 700; text-transform: uppercase; padding-right: 14px }
    .sub { display: inline-block; margin: 8px 14px 0 0; padding: 4px 9px; font-size: 11px; font-weight: 800; text-transform: uppercase; background: var(--o-yesil); color: var(--o-karbon) }
    .strip.leaky .sub { background: var(--o-turuncu) }
    .bulk { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; border-top: 1.5px solid var(--o-cizgi) }
    .link { background: var(--o-karbon); border: 0; color: var(--o-beyaz); font: 700 11px/1.35 var(--o-mono); text-transform: uppercase; cursor: pointer; padding: 11px 12px; text-align: left }
    .link:hover { background: var(--o-beyaz); color: var(--o-karbon) }
    .bulk .link + .link { border-left: 1.5px solid var(--o-cizgi) }

    /* Orta bölme: yakalananların çizelgesi */
    .body { min-height: 0; background: var(--o-izgara), var(--o-karbon); border-bottom: 1.5px solid var(--o-cizgi) }
    .row { display: grid; grid-template-columns: 72px minmax(0, 1fr) 154px; cursor: pointer; background: var(--o-karbon); border-bottom: 1.5px solid var(--o-cizgi2) }
    .row:hover { background: #1B1B20 }
    .row > div { padding: 9px 14px; border-left: 1.5px solid var(--o-cizgi2); border-right: 1.5px solid var(--o-cizgi2); min-width: 0 }
    .val { font-size: 14px; font-weight: 700; overflow-wrap: anywhere }
    .meta { display: flex; align-items: center; flex-wrap: wrap; gap: 3px 9px; font-size: 11px; color: var(--o-gri); text-transform: uppercase }
    .row.sert .meta > span:first-child { color: var(--o-turuncu); font-weight: 700 }
    .bar { display: inline-flex; gap: 2px }
    .bar i { width: 6px; height: 9px; background: var(--o-sonuk) }
    .bar i.on { background: var(--o-beyaz) }
    .warn { color: var(--o-turuncu); font-weight: 800 }
    .tag { display: flex; align-items: center; gap: 9px; padding: 0 12px; font-size: 12px; font-weight: 700; overflow-wrap: anywhere; line-height: 1.3 }
    .tag::before { content: ''; flex: none; width: 10px; height: 12px; background: var(--o-yesil); clip-path: var(--o-kilit) }
    .row.open .val { color: var(--o-turuncu) }
    .row.open .tag { font-size: 0; background: var(--o-serit) }
    .row.open .tag::before { content: none }

    /* Mekanik şalter: I kilitli, O açık. */
    .row input {
      appearance: none; place-self: center; width: 46px; height: 26px; cursor: pointer;
      display: grid; grid-template-columns: 1fr 1fr; border: 1.5px solid var(--o-cizgi); border-radius: 2px; background: var(--o-karbon);
      font: 800 12px/1 var(--o-mono); color: var(--o-gri);
    }
    .row input::before, .row input::after { display: grid; place-items: center }
    .row input::before { content: 'I' / '' }
    .row input::after { content: 'O' / '' }
    .row input:checked::before { background: var(--o-yesil); color: var(--o-karbon); box-shadow: inset 0 -4px 0 #00A844 }
    .row input:not(:checked)::after { background: var(--o-turuncu); color: var(--o-karbon); box-shadow: inset 0 -4px 0 #A83400 }

    .cnote { padding: 12px 16px; font-size: 11.5px; line-height: 1.55; color: var(--o-gri); background: var(--o-karbon); border-bottom: 1.5px solid var(--o-cizgi) }

    /* Bölme başlıkları */
    summary {
      display: flex; align-items: center; gap: 10px; min-height: 36px; padding: 0 14px; cursor: pointer; list-style: none;
      position: sticky; top: 0; z-index: 1; background: var(--o-karbon); color: var(--o-beyaz); border-bottom: 1.5px solid var(--o-cizgi);
      font-size: 11.5px; font-weight: 700; text-transform: uppercase;
    }
    summary::-webkit-details-marker { display: none }
    summary::before { content: '[+]' / ''; color: var(--o-turuncu) }
    details[open] > summary::before { content: '[-]' / '' }
    summary:hover { background: #1B1B20 }

    /* Uyum: madde numarası + metin çizelgesi */
    .comp { min-height: 0; background: var(--o-karbon); border-bottom: 1.5px solid var(--o-cizgi) }
    .comp .lvl { margin-left: auto; padding: 3px 9px; font-size: 11px; font-weight: 800; border: 1.5px solid var(--o-cizgi) }
    .comp .lvl.yuksek { border-color: var(--o-turuncu); color: var(--o-turuncu) }
    .comp .lvl.kritik, .comp .lvl.yasak { border-color: var(--o-turuncu); background: var(--o-turuncu); color: var(--o-karbon) }
    .comp:not([open]) > summary { border-bottom: 0 }
    .cgroup h5 { padding: 8px 14px; font: 800 11px var(--o-mono); text-transform: uppercase; background: var(--o-beyaz); color: var(--o-karbon) }
    .citem { display: grid; grid-template-columns: 116px minmax(0, 1fr); border-bottom: 1.5px solid var(--o-cizgi2); font-size: 12px }
    .cart { padding: 10px 14px; font-weight: 700; border-right: 1.5px solid var(--o-cizgi2) }
    .cart.hot { background: var(--o-turuncu); color: var(--o-karbon) }
    .ctxt { padding: 10px 14px; color: var(--o-gri) }
    .ctxt b { color: var(--o-beyaz); font-weight: 700 }
    .ev { display: block; margin-top: 3px; font-size: 11px }
    .comp .cnote { border-bottom: 0 }

    /* Sağ bölme: sürekli form çıktısı. Gidecek metin beyaz kağıtta duruyor ki
       siyah şerit gerçekten sansür gibi okunsun. */
    .preview { min-height: 0; border-bottom: 1.5px solid var(--o-cizgi) }
    .preview[open] {
      background:
        radial-gradient(circle, #09090B 3.4px, transparent 3.8px) 0 36px / 26px 20px repeat-y local,
        linear-gradient(90deg, transparent 26px, #B9B9C1 26px 27.5px, transparent 27.5px) local,
        var(--o-beyaz);
      scrollbar-color: #09090B #FFFFFF; color-scheme: light;
    }
    .preview:not([open]) > summary { border-bottom: 0 }
    .out { padding: 14px 18px 22px 42px; color: var(--o-karbon); font-size: 13px; font-weight: 500; line-height: 30px; white-space: pre-wrap; overflow-wrap: anywhere }

    /* ── Sansür şeridi ──
       Genişliği örttüğü değer kadar: gerçek bir karartılmış belgede olduğu
       gibi. Üstüne gelince beş kanatlı panjur açılıp değeri gösteriyor.
       Siyah şerit ad ve yer, turuncu şerit tek başına kimlik belirleyen numara. */
    .ort {
      position: relative; display: inline-block; vertical-align: middle; max-width: 100%; height: 23px; overflow: hidden;
      padding: 0 8px; font-size: 12px; font-weight: 700; line-height: 23px; white-space: nowrap; cursor: help;
      background: var(--o-karbon); color: var(--o-beyaz);
      animation: bas .2s steps(6);
    }
    .ort.sert { background: var(--o-turuncu); color: var(--o-karbon) }
    .ort::before { content: attr(data-ham) / ''; display: block; height: 0; visibility: hidden }
    .ort::after {
      content: attr(data-ham) / ''; position: absolute; inset: 0; padding: 0 6.5px; line-height: 20px;
      background: var(--o-beyaz); color: var(--o-karbon); border: 1.5px solid var(--o-karbon);
      --kanat: linear-gradient(#000 0 0);
      mask: var(--kanat) 0 0 / 100% 0 no-repeat, var(--kanat) 0 25% / 100% 0 no-repeat, var(--kanat) 0 50% / 100% 0 no-repeat, var(--kanat) 0 75% / 100% 0 no-repeat, var(--kanat) 0 100% / 100% 0 no-repeat;
      transition: mask-size .22s steps(6);
    }
    .ort:hover::after { mask-size: 100% 23% }
    @keyframes bas { from { clip-path: inset(0 100% 0 0) } }
    .panel:has(.body input:focus) .ort { animation: none }
    .out .acik { font-weight: 800; padding: 1px 5px; border: 1.5px dashed var(--o-turuncu) }
    .out.leaky { box-shadow: inset 0 7px 0 var(--o-turuncu) }

    /* Panel içi ayarlar */
    .opts { display: none; border-bottom: 1.5px solid var(--o-cizgi); background: var(--o-karbon) }
    .opts.show { display: flex; align-items: stretch; flex-wrap: wrap }
    .opts h4 { display: flex; align-items: center; padding: 0 16px; font: 700 11.5px var(--o-mono); text-transform: uppercase }
    .chips { display: flex }
    .chip { min-height: 42px; padding: 0 16px; border: 0; border-left: 1.5px solid var(--o-cizgi); background: var(--o-karbon); color: var(--o-beyaz); font: 700 12px var(--o-mono); cursor: pointer }
    .chip:last-child { border-right: 1.5px solid var(--o-cizgi) }
    .chip:hover { background: #1B1B20 }
    .chip[aria-pressed="true"] { background: var(--o-beyaz); color: var(--o-karbon) }

    /* Karar tuşları */
    .foot { display: flex; flex-wrap: wrap; align-items: stretch; position: sticky; bottom: 0; z-index: 3; background: var(--o-karbon) }
    .btn {
      min-height: 58px; padding: 0 22px; border: 0; background: var(--o-karbon); color: var(--o-beyaz);
      font: 700 12.5px/1.25 var(--o-mono); text-transform: uppercase; cursor: pointer;
    }
    .btn:hover { background: var(--o-beyaz); color: var(--o-karbon) }
    .btn:active { transform: translateY(3px) }
    .foot .btn { flex: 1 1 auto }
    .foot .ghost { order: 1 }
    .foot .btn:not(.ghost, .primary) { order: 2; border-left: 1.5px solid var(--o-cizgi) }
    .foot .spacer { order: 3; display: none }
    .foot .primary {
      order: 0; flex: 1 0 100%; display: flex; align-items: center; justify-content: center; gap: 14px; border-bottom: 1.5px solid var(--o-cizgi);
      background: var(--o-yesil); color: var(--o-karbon); font-size: 15px; font-weight: 800; box-shadow: inset 0 -6px 0 #00A844; padding-bottom: 6px;
    }
    .foot .primary::before { content: ''; width: 10px; height: 12px; background: var(--o-karbon); clip-path: var(--o-kilit); transform: scale(1.5) }
    .foot .primary:hover { background: #5CFF9D; color: var(--o-karbon) }
    .foot .primary:active { box-shadow: inset 0 -2px 0 #00A844; transform: none; padding-bottom: 2px }
    /* Maskelenen bir şey yokken yeşil "kilitlendi" anlamı yanlış olur. */
    .panel.bos .primary, .panel[data-tur="decode"] .primary { background: var(--o-beyaz); box-shadow: inset 0 -6px 0 #9A9AA3 }
    .panel.bos .primary::before, .panel[data-tur="decode"] .primary::before { content: none }

    :focus-visible { outline: 2px solid currentColor; outline-offset: -7px }
    .row input:focus-visible { outline: 2px solid var(--o-beyaz); outline-offset: 3px }

    @media (max-width: 879px) {
      .head::after { content: none }
      .row { grid-template-columns: 62px minmax(0, 1fr) }
      .row > div { border-right: 0 }
      .tag { grid-column: 1 / -1; padding: 6px 14px; border-top: 1.5px solid var(--o-cizgi2); min-height: 30px }
      summary { position: static }
      .preview[open] { background-attachment: scroll }
    }
    @media (max-width: 560px) { .why, .head::before { border: 0 } .head::before { padding: 0 10px } .why { display: none } }

    /* Geniş ekran: üç bölmeli ızgara. Yeşil tuş kağıdın altında, onunla aynı
       genişlikte: bastığın şey gördüğün metin. */
    @media (min-width: 880px) {
      .panel {
        grid-template-columns: 238px minmax(0, 1.12fr) minmax(0, 1fr);
        grid-template-rows: auto auto 1fr auto auto auto auto;
      }
      .panel::before, .head, .opts, .foot { grid-column: 1 / -1 }
      .panel::before { grid-row: 1 } .head { grid-row: 2 } .opts { grid-row: 6 } .foot { grid-row: 7 }
      .strip { grid-area: 3 / 1 / 6; display: flex; flex-direction: column; align-items: stretch; border-right: 1.5px solid var(--o-cizgi) }
      .strip > div:not(.bulk) { padding: 0 0 14px 16px }
      .count { font-size: 140px; padding: 14px 14px 6px }
      .bulk { margin-top: auto; grid-template-columns: 1fr }
      .bulk .link + .link { border-left: 0; border-top: 1.5px solid var(--o-cizgi) }
      .body { grid-area: 3 / 2 / 6; overflow-y: auto }
      .comp { grid-area: 4 / 2 / 6; overflow-y: auto; max-height: 36vh }
      .panel:has(> .comp) .body { grid-row: 3 / 4; min-height: 118px }
      .preview { grid-area: 3 / 3 / 5; overflow-y: auto; min-height: 118px; border-left: 1.5px solid var(--o-cizgi) }
      /* Not, karar tuşunun hemen üstünde: okunması gereken yer orası. */
      .panel > .cnote { grid-area: 5 / 3; border-left: 1.5px solid var(--o-cizgi) }
      .panel.bos .comp { grid-area: 3 / 1 / 6 / 3; max-height: none }
      .panel.bos .preview { grid-row: 3 / 6 }
      .panel.bos:not(:has(> .comp)) .preview { grid-column: 1 / -1; border-left: 0 }
      .foot { display: grid; grid-template-columns: subgrid }
      .foot .ghost { grid-area: 1 / 1; border-right: 1.5px solid var(--o-cizgi) }
      .foot .btn:not(.ghost, .primary) { grid-area: 1 / 2; justify-self: start; border-left: 0; border-right: 1.5px solid var(--o-cizgi) }
      .foot .btn.primary, .panel.yasak .foot .btn:last-child { grid-area: 1 / 3; justify-self: stretch; border: 0; border-left: 1.5px solid var(--o-cizgi) }
      /* Boş göz: nokta ızgara ve dört köşede artı. */
      .foot .spacer {
        display: block; grid-area: 1 / 2; order: -1;
        --a: linear-gradient(#FFFFFF 0 0) no-repeat;
        background:
          linear-gradient(#FFFFFF 0 0) calc(100% - 14px) 14px / 9px 1.5px no-repeat, linear-gradient(#FFFFFF 0 0) calc(100% - 17.75px) 10.25px / 1.5px 9px no-repeat,
          linear-gradient(#FFFFFF 0 0) calc(100% - 14px) calc(100% - 14px) / 9px 1.5px no-repeat, linear-gradient(#FFFFFF 0 0) calc(100% - 17.75px) calc(100% - 10.25px) / 1.5px 9px no-repeat,
          var(--o-izgara);
      }
      .panel[data-tur="decode"] .foot .spacer { grid-column: 1 / 3 }
    }

    /* Rozet: alana vidalanmış etiket, tıklanınca bariyeri kaldırır */
    .badge {
      position: absolute; z-index: 2147483645;
      display: inline-flex; align-items: stretch; height: 26px; padding: 0; cursor: pointer;
      background: var(--o-karbon); color: var(--o-beyaz); border: 1.5px solid var(--o-cizgi); box-shadow: 3px 3px 0 #000;
      font: 700 11px/1 var(--o-mono); text-transform: uppercase; animation: belir .16s steps(3);
    }
    .badge .dot, .toast .dot {
      flex: none; width: 26px;
      background:
        linear-gradient(#09090B 0 0) 6px 5px / 12px 2px no-repeat, linear-gradient(#09090B 0 0) 4px 50% / 17px 5px no-repeat,
        linear-gradient(#09090B 0 0) 6px calc(100% - 5px) / 8px 2px no-repeat, var(--o-turuncu);
    }
    .badge > span:last-child { align-self: center; padding: 0 10px; white-space: nowrap }
    .badge:hover { background: var(--o-beyaz); color: var(--o-karbon) }
    /* Koruma kapalıyken: aynı yer, belirgin biçimde sönük. Bir şey
       bulunduğu izlenimi vermemeli, yalnızca kapalılığı bildirmeli. */
    .badge.off { color: var(--o-gri); border-color: var(--o-cizgi2); box-shadow: none }
    .badge.off:hover { background: var(--o-karbon); color: var(--o-beyaz) }
    .badge.off .dot { background: repeating-linear-gradient(-45deg, #6F6F7A 0 3px, #09090B 3px 6px) }

    .toast {
      position: fixed; right: 18px; bottom: 18px; z-index: 2147483647;
      display: flex; align-items: stretch; min-height: 44px; max-width: min(460px, calc(100vw - 36px));
      background: var(--o-karbon); color: var(--o-beyaz); border: 1.5px solid var(--o-cizgi); box-shadow: 4px 4px 0 #000;
      font: 700 12.5px/1.45 var(--o-mono); animation: gir .2s steps(5);
    }
    @keyframes gir { from { clip-path: inset(0 0 0 100%) } }
    /* Bariyer açıkken karar tuşunun üstüne binmesin. */
    .toast:has(~ .backdrop), .backdrop ~ .toast { bottom: auto; top: 18px }
    .toast .dot { width: 44px; background: linear-gradient(#09090B 0 0) 0 0 / 0 0 no-repeat, var(--o-yesil); display: grid; place-items: center }
    .toast .dot::before { content: ''; width: 10px; height: 12px; background: var(--o-karbon); clip-path: var(--o-kilit); transform: scale(1.5) }
    .toast.hata .dot { background: var(--o-serit) }
    .toast.hata .dot::before { content: none }
    .toast > span:not(.dot) { padding: 11px 16px; align-self: center }
    .toast .link { flex: none; display: grid; place-items: center; border-left: 1.5px solid var(--o-cizgi); padding: 0 16px }

    @media (min-width: 880px) and (max-width: 1079px) {
      .panel { grid-template-columns: 196px minmax(0, 1.32fr) minmax(0, 1fr) }
      .row { grid-template-columns: 60px minmax(0, 1fr) 132px }
      .row > div { padding: 9px 11px }
      .tag { padding: 0 9px; gap: 7px; font-size: 11px }
    }
    @media (min-width: 880px) and (max-height: 760px) { .count { font-size: 92px } .panel { max-height: 92vh } }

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
        // Host'taki `all: initial` dili de sıfırlıyor; büyük harf "GIDECEK" oluyordu.
        back.lang = LANG;
        const panel = el('div', 'panel');
        panel.setAttribute('role', 'dialog');
        panel.dataset.tur = opts.reason || '';   // yalnızca görünüm için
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
        if (!summary.total) panel.classList.add('bos');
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

        const hamDeger = new Map(opts.findings.map((f) => [f.index, f.value]));
        function render() {
            const masked = ortuMask(opts.text, opts.findings,
                { style: settings.style, kept, labels, adlar: opts.adlar, onceki: opts.onceki });
            // Dilimler giden metnin kendisi; yalnızca renklendiriliyorlar.
            // Birleşimleri masked.text'e eşit, testle de sabit.
            out.replaceChildren(...masked.parcalar.map((p) => {
                if (p.tur === 'duz') return document.createTextNode(p.metin);
                if (p.tur === 'acik') return el('span', 'acik', p.metin);
                const serit = el('span', ORTU_HARD_IDS.includes(p.entity) ? 'ort sert' : 'ort', p.metin);
                serit.dataset.ham = hamDeger.get(p.index) || p.metin;   // panjur açılınca görünen
                return serit;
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
        b.lang = LANG;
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
        t.lang = LANG;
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
