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
    * { box-sizing: border-box; margin: 0; padding: 0; }

    /* Renkler host'a değil iç öğelere yazılıyor: host sayfanın DOM'unda durur
       ve sayfanın kendi CSS'i oradaki değişkenleri ezebilir. İçerideki öğelere
       ulaşamaz.
       Her renk tek bir anlam taşır:
         jade  korundu / maskelenecek
         ochre ağır: kimlik numarası, ya da açık gidecek veri
         slate uyum notu — tespit değil, hatırlatma
         clay  durduruldu / yasak. Başka hiçbir yerde kullanılmaz. */
    .backdrop, .badge, .toast {
      --o-ink: #15161B; --o-raise: #1C1E25; --o-well: #101116;
      --o-line: #272A33; --o-edge: #3A3E4A;
      --o-fg: #E8EAEF; --o-fg2: #C9CDD6; --o-mut: #9AA1AD;
      --o-jade: #6FC3A2; --o-jade-ink: #0B2C22; --o-jade-hi: #86D1B3;
      --o-ochre: #E3A95C; --o-ochre-bg: #35291A;
      --o-slate: #86A6D6; --o-slate-bg: #1A2130; --o-slate-line: #2C3A55;
      --o-clay: #EC8672; --o-clay-line: #6B3329;
      --o-strip: #2A2F3A; --o-off: #6B707E;
      --o-ui: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      --o-mono: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
      --o-voice: ui-serif, "New York", Georgia, "Times New Roman", serif;
    }

    .backdrop {
      position: fixed; inset: 0; z-index: 2147483646;
      background: rgba(10, 11, 14, .6);
      display: grid; place-items: center;
      font-family: var(--o-ui);
      animation: fade .12s ease-out;
    }
    @keyframes fade { from { opacity: 0 } to { opacity: 1 } }

    /* Ayrımı gölge değil halka yapıyor: bilinmeyen bir arka planda gölge
       kaybolur, 1 piksellik kenar kaybolmaz. */
    .panel {
      width: min(560px, calc(100vw - 32px));
      max-height: min(720px, calc(100vh - 48px));
      display: flex; flex-direction: column;
      background: var(--o-ink); color: var(--o-fg);
      border: 1px solid var(--o-edge); border-radius: 10px;
      box-shadow: 0 24px 60px rgba(0,0,0,.45);
      overflow: hidden; color-scheme: dark;
      animation: ser .12s ease-out;
    }
    @keyframes ser { from { transform: translateY(-6px) } to { transform: none } }
    @media (prefers-reduced-motion: reduce) { .backdrop, .panel { animation: none } }

    .head {
      display: flex; align-items: center; gap: 9px;
      padding: 12px 16px; border-bottom: 1px solid var(--o-line);
    }
    .brand { font-family: var(--o-voice); font-size: 17px; font-weight: 500; line-height: 1.2 }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--o-jade); flex: none }
    .panel.yasak .head .dot { background: var(--o-clay) }
    .head .why { font-size: 12.5px; color: var(--o-mut); padding-top: 2px }
    .x {
      margin-left: auto; background: none; border: 0; color: var(--o-mut);
      font-size: 15px; line-height: 1; cursor: pointer;
      min-width: 28px; min-height: 28px; border-radius: 6px;
    }
    .x:hover { background: var(--o-raise); color: var(--o-fg) }

    .strip {
      display: flex; align-items: center; gap: 12px;
      padding: 11px 16px; border-bottom: 1px solid var(--o-line);
    }
    .count {
      font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums;
      min-width: 24px; color: var(--o-jade);
    }
    .strip.leaky .count, .strip.leaky .sub { color: var(--o-ochre) }
    .strip .types { font-size: 13px; }
    .strip .sub { font-size: 12px; color: var(--o-mut); margin-top: 1px }
    .bulk { margin-left: auto; display: flex; gap: 4px; flex: none }
    @media (max-width: 480px) { .bulk { flex-direction: column; align-items: flex-end; gap: 0 } }
    .link {
      font: inherit; background: none; border: 0; color: var(--o-slate); font-size: 12px;
      cursor: pointer; padding: 4px 6px; border-radius: 5px; white-space: nowrap;
    }
    .link:hover { background: var(--o-raise) }

    /* min-height: 0 şart. Flex çocuğunun varsayılan min-height'i auto olduğu
       için liste uzunken panel max-height'ini aşıyor ve alt sıra (gönder
       düğmeleri) ekranın dışında kalıyordu. Alt sınır iki satırlık: uyum
       bölümü açıkken kısa pencerede liste tek satıra düşüyordu. */
    .body { flex: 1 1 auto; min-height: min(108px, 18vh); overflow-y: auto; padding: 4px 0; }

    .row {
      display: grid; grid-template-columns: 18px minmax(0, 1fr) auto;
      gap: 11px; align-items: start; padding: 8px 16px;
      cursor: pointer;
    }
    .row + .row { border-top: 1px solid var(--o-raise) }
    .row input { margin-top: 2px; accent-color: var(--o-jade); width: 15px; height: 15px; cursor: pointer }
    /* Kullanıcıdan "bu numara doğru mu" diye bakması isteniyor: 0/O ve 1/l
       ancak tek aralıklı yazıda ayrılıyor. */
    .val {
      font-family: var(--o-mono);
      font-size: 13px; word-break: break-word; line-height: 1.45;
    }
    .row.open .val { text-decoration: line-through; color: var(--o-mut) }
    .meta { font-size: 11.5px; color: var(--o-mut); margin-top: 3px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap }
    .warn { color: var(--o-ochre); font-weight: 600 }
    .bar { display: inline-flex; gap: 2px }
    .bar i { width: 9px; height: 4px; border-radius: 1px; background: var(--o-edge) }
    .bar i.on { background: var(--o-mut) }

    /* Maskelenen değer, üzeri örtülmüş bir şerit gibi görünür. Şeridin içindeki
       metin gidecek olanın birebir aynısıdır; süs için kısaltılmaz. */
    .tag, .ort {
      font-family: var(--o-mono); font-size: 11.5px;
      color: var(--o-fg); background: var(--o-strip);
      padding: 2px 7px; border-radius: 4px;
    }
    .tag { white-space: nowrap; margin-top: 1px }
    .ort { box-decoration-break: clone; -webkit-box-decoration-break: clone }
    .sert .tag, .ort.sert { color: var(--o-ochre); background: var(--o-ochre-bg) }
    .row.open .tag { visibility: hidden }
    .acik { color: var(--o-ochre); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px }

    .preview, .comp { border-top: 1px solid var(--o-line); flex: none }
    .preview > summary, .comp > summary {
      list-style: none; cursor: pointer; padding: 10px 16px;
      font-size: 12.5px; color: var(--o-fg2); display: flex; gap: 7px; align-items: center;
    }
    .preview > summary::-webkit-details-marker, .comp > summary::-webkit-details-marker { display: none }
    .preview > summary::before, .comp > summary::before { content: '▸'; color: var(--o-mut); font-size: 11px }
    .preview[open] > summary::before, .comp[open] > summary::before { content: '▾' }
    .out {
      margin: 0 16px 14px; padding: 10px 13px;
      border: 1px solid var(--o-line); border-radius: 8px;
      background: var(--o-well); color: var(--o-fg2);
      max-height: min(170px, 17vh); overflow-y: auto;
      font-size: 12.5px; line-height: 1.8; white-space: pre-wrap; word-break: break-word;
    }
    .out.leaky { border-color: var(--o-ochre) }

    /* Uyum bölümü — GDPR ve AI Act bulguları. Maskeleme listesinden görsel
       olarak ayrılıyor çünkü burada kullanıcıdan bir seçim beklenmiyor;
       bilgilendirme var. Renk yalnızca derece için, tek taşıyıcı değil:
       her satırda madde numarası da yazıyor. */
    .comp[open] { overflow-y: auto; flex: 0 1 auto; min-height: 96px }
    .comp .lvl {
      margin-left: auto; font-size: 11px;
      padding: 2px 9px; border-radius: 999px;
      border: 1px solid var(--o-slate-line); color: var(--o-slate);
    }
    .comp .lvl.yuksek   { color: var(--o-ochre); border-color: #6B4F2A }
    .comp .lvl.kritik,
    .comp .lvl.yasak    { color: var(--o-clay); border-color: var(--o-clay-line) }
    .cgroup { padding: 0 16px 10px }
    .cgroup h5 { font-size: 12px; color: var(--o-mut); margin: 6px 0 4px; font-weight: 500 }
    .citem {
      display: flex; gap: 10px; align-items: flex-start;
      padding: 7px 0; border-top: 1px solid var(--o-raise);
    }
    .citem:first-of-type { border-top: 0 }
    .cart {
      flex: none; font-family: var(--o-mono);
      font-size: 11px; padding: 2px 7px; border-radius: 4px;
      background: var(--o-slate-bg); color: var(--o-slate); white-space: nowrap;
    }
    .cart.hot { color: var(--o-clay); background: #2E1D1A }
    .ctxt { font-size: 12.5px; color: var(--o-fg2); line-height: 1.5 }
    .ctxt b { color: var(--o-fg); font-weight: 600 }
    .ctxt .ev { color: var(--o-mut); font-size: 11.5px }
    .cnote { margin: 10px 16px; font-size: 12px; color: var(--o-mut); line-height: 1.5; flex: none }
    .comp .cnote { margin-top: 2px }

    .foot {
      display: flex; align-items: center; gap: 8px; flex: none;
      padding: 12px 16px; border-top: 1px solid var(--o-line);
    }
    .btn {
      font: inherit; font-size: 13px; padding: 8px 14px; border-radius: 8px; min-height: 36px;
      border: 1px solid var(--o-edge); background: transparent; color: var(--o-fg); cursor: pointer;
    }
    .btn:hover { background: var(--o-raise) }
    .btn.primary { background: var(--o-jade); border-color: var(--o-jade); color: var(--o-jade-ink); font-weight: 600 }
    .btn.primary:hover { background: var(--o-jade-hi) }
    .btn.ghost { border-color: transparent; color: var(--o-mut) }
    .spacer { flex: 1 }

    /* Kısa pencerede üç ayrı kaydırma alanı yerine tek kaydırma: düğmeler altta
       sabit kalır, hiçbir bölüm bir satıra sıkışmaz. */
    @media (max-height: 700px) {
      .panel { overflow-y: auto }
      .body, .comp[open] { flex: none; min-height: 0; overflow: visible }
      .out { max-height: none }
      .head { position: sticky; top: 0; z-index: 1; background: var(--o-ink) }
      .foot { position: sticky; bottom: 0; background: var(--o-ink) }
    }

    .opts { padding: 12px 16px; border-top: 1px solid var(--o-line); display: none; flex: none }
    .opts.show { display: block }
    .opts h4 { font-size: 12px; color: var(--o-mut); margin-bottom: 7px; font-weight: 500 }
    .chips { display: flex; flex-wrap: wrap; gap: 6px }
    .chip {
      font-family: var(--o-mono); font-size: 12px; padding: 6px 12px; border-radius: 999px;
      border: 1px solid var(--o-edge); background: transparent; color: var(--o-fg2); cursor: pointer;
    }
    .chip[aria-pressed="true"] { background: var(--o-fg); border-color: var(--o-fg); color: var(--o-ink) }

    .x:focus-visible, .link:focus-visible, .btn:focus-visible, .chip:focus-visible,
    .badge:focus-visible, .row input:focus-visible, summary:focus-visible {
      outline: 2px solid var(--o-jade); outline-offset: 2px;
    }
    summary:focus-visible { outline-offset: -2px }

    /* Rozet: alana yapışık, tıklanınca paneli açar */
    .badge {
      position: absolute; z-index: 2147483645;
      display: inline-flex; align-items: center; gap: 7px;
      padding: 5px 11px; border-radius: 999px; cursor: pointer;
      background: var(--o-ink); color: var(--o-fg); border: 1px solid var(--o-edge);
      font: 500 12px/1.3 var(--o-ui);
      box-shadow: 0 4px 14px rgba(0,0,0,.3);
    }
    .badge .dot { width: 6px; height: 6px }
    .badge.sert .dot { background: var(--o-ochre) }
    /* Koruma kapalıyken: aynı yer, belirgin biçimde sönük. Bir şey
       bulunduğu izlenimi vermemeli, yalnızca kapalılığı bildirmeli. */
    .badge.off { color: var(--o-mut); border-color: var(--o-line); box-shadow: none }
    .badge.off .dot { background: transparent; border: 1.5px solid var(--o-off); width: 7px; height: 7px }

    .toast {
      position: fixed; right: 18px; bottom: 18px; z-index: 2147483647;
      display: flex; align-items: center; gap: 10px;
      max-width: min(440px, calc(100vw - 36px));
      padding: 11px 14px; border-radius: 10px;
      background: var(--o-ink); color: var(--o-fg); border: 1px solid var(--o-edge);
      font: 13px/1.45 var(--o-ui);
      box-shadow: 0 12px 32px rgba(0,0,0,.4);
    }
    .toast .dot { width: 7px; height: 7px }
    .toast.hata { border-color: var(--o-clay-line) }
    .toast.hata .dot { background: var(--o-clay) }
    .toast .link { flex: none }
  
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
