// Örtü — DOM testleri:  npm run test:dom   (jsdom gerektirir)
//
// test.js saf mantığı kapsıyor; burası DOM katmanı: gönderim koruması,
// yapıştırma koruması, panel akışı, rozet ve sızıntı denetimi.
//
// Neden ayrı? jsdom bir bağımlılık ve `npm test` bağımlılıksız kalmalı.
// Kurmak isteyen:  npm i -D jsdom && npm run test:dom
//
// Uyarı: jsdom gerçek Chromium değil. Olay sırası, capture fazı ve
// contenteditable davranışı burada doğrulanır ama execCommand'ın React
// üzerindeki etkisi doğrulanamaz — o katman hâlâ elle deneniyor.

const fs = require('fs');
const path = require('path');
const test = require('node:test');
const assert = require('node:assert/strict');

let JSDOM;
try {
    ({ JSDOM } = require('jsdom'));
} catch (err) {
    // Eskiden her hata "kurulu değil" diye raporlanıyordu. jsdom kurulu ama
    // Node sürümü yetersizse (jsdom 30 için Node 22+ gerekiyor) bu mesaj
    // yanlış yere baktırıyor: paket kurulu, yüklenirken patlıyor.
    if (err && err.code === 'MODULE_NOT_FOUND') {
        console.error('jsdom kurulu değil.  npm i -D jsdom  komutunu çalıştır.');
    } else {
        console.error('jsdom yüklenemedi (Node ' + process.version +
            '). jsdom 30 için Node 22 veya üstü gerekiyor.');
        console.error(err && err.message);
    }
    process.exit(1);
}

const ROOT = __dirname.replace(/tools$/, '');
const FILES = [
    'engine/dictionaries.js', 'engine/patterns.js', 'engine/detect.js',
    'engine/tokenize.js', 'engine/compliance.js', 'src/i18n.js',
    'src/policy.js', 'src/ui.js', 'src/content.js',
];
const SOURCE = FILES.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n;\n');

const KIRLI = 'Müvekkilim Ada Yılmaz, TC 10000000146, tel 0532 123 45 67, ' +
    'IBAN TR330006100519786457841326, ada.yilmaz@ornek.com';
const TEMIZ = 'bugün hava çok güzel, parkta biraz yürüdük';

// Sızıntı denetiminde tek tek aranacak gerçek değerler.
const SIRLAR = ['Ada Yılmaz', '10000000146', '0532 123 45 67',
    'TR330006100519786457841326', 'ada.yilmaz@ornek.com'];

// ─── Ortam ───────────────────────────────────────────────────────────────────

function build(opts = {}) {
    const dom = new JSDOM(`<!doctype html><html><body>
      <textarea id="ta"></textarea>
      <div id="ce" contenteditable="true"></div>
      <input id="pw" type="password">
      <button id="send" data-testid="send-button">Gönder</button>
      <button id="other">Başka</button>
    </body></html>`, { url: 'https://chatgpt.com/', pretendToBeVisual: true, runScripts: 'outside-only' });

    const w = dom.window;
    const state = {
        // Dil her zaman Türkçe'ye sabitleniyor: testler Türkçe arayüz
        // metinlerini arıyor ve çalıştığı makinenin tarayıcı diline
        // bağlı olmamaları gerekiyor.
        local: { settings: { lang: 'tr', ...(opts.settings || {}) } },
        session: {},
        messages: [],
        shadowInit: null,
        consoleCalls: [],
    };

    // Kapalı shadow root'u test edebilmek için açıyoruz ama istenen modu
    // kaydediyoruz: bir test kodun 'closed' istediğini ayrıca doğruluyor.
    const attach = w.Element.prototype.attachShadow;
    w.Element.prototype.attachShadow = function (init) {
        state.shadowInit = init;
        const root = attach.call(this, { ...init, mode: 'open' });
        state.root = root;
        return root;
    };

    for (const k of ['log', 'warn', 'error', 'info', 'debug']) {
        w.console[k] = (...a) => state.consoleCalls.push([k, a.join(' ')]);
    }

    w.chrome = {
        storage: {
            local: {
                get: (keys, cb) => cb({ ...state.local }),
                set: (obj, cb) => { Object.assign(state.local, obj); cb && cb(); },
            },
            session: {
                get: (k, cb) => cb({ ...state.session }),
                set: (o, cb) => { Object.assign(state.session, o); cb && cb(); },
            },
            onChanged: { addListener: (fn) => { state.onChanged = fn; } },
        },
        runtime: {
            lastError: null,
            sendMessage: (msg, cb) => {
                state.messages.push(msg);
                if (msg.type === 'ortu:get-map') return cb && cb({ entries: state.map || [] });
                cb && cb({ ok: true });
            },
            onMessage: { addListener: (fn) => { state.onRuntimeMessage = fn; } },
        },
    };

    // execCommand: gerçek tarayıcıdaki insertText davranışını taklit et.
    w.document.execCommand = (cmd, _ui, value) => {
        if (cmd !== 'insertText') return false;
        const el = w.document.activeElement;
        if (!el) return false;
        if ('value' in el && typeof el.value === 'string') {
            const s = el.selectionStart ?? el.value.length;
            const e = el.selectionEnd ?? el.value.length;
            el.value = el.value.slice(0, s) + value + el.value.slice(e);
            el.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
            return true;
        }
        if (el.isContentEditable) {
            el.textContent = value;
            el.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
            return true;
        }
        return false;
    };

    w.eval(SOURCE);
    return { w, state, dom };
}

const enter = (el, extra = {}) => {
    const ev = new el.ownerDocument.defaultView.KeyboardEvent('keydown',
        { key: 'Enter', bubbles: true, cancelable: true, ...extra });
    el.dispatchEvent(ev);
    return ev;
};

function paste(el, text) {
    const w = el.ownerDocument.defaultView;
    const ev = new w.Event('paste', { bubbles: true, cancelable: true });
    ev.clipboardData = { getData: (t) => (t === 'text/plain' ? text : '') };
    el.dispatchEvent(ev);
    return ev;
}

const panel = (state) => state.root && state.root.querySelector('.panel');
const q = (state, sel) => state.root && state.root.querySelector(sel);
const buttonByText = (state, text) =>
    [...(state.root ? state.root.querySelectorAll('button') : [])].find(b => b.textContent === text);
const preview = (state) => (q(state, '.out') || {}).textContent || '';
const wait = (ms = 0) => new Promise(r => setTimeout(r, ms));

// ─── Gönderim koruması ───────────────────────────────────────────────────────

test('kirli mesajda gönderim kesilir ve panel açılır', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    const ev = enter(ta);
    assert.ok(ev.defaultPrevented, 'gönderim kesilmeli');
    assert.ok(panel(state), 'panel açılmalı');
});

test('temiz mesaja karışılmaz', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = TEMIZ;
    assert.ok(!enter(ta).defaultPrevented);
    assert.ok(!panel(state));
});

test('Shift+Enter satır sonu sayılır, kesilmez', () => {
    const { w } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    assert.ok(!enter(ta, { shiftKey: true }).defaultPrevented);
});

test('IME yazımı sırasında kesilmez', () => {
    const { w } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    assert.ok(!enter(ta, { isComposing: true }).defaultPrevented);
});

test('şifre alanına hiç dokunulmaz', () => {
    const { w, state } = build();
    const pw = w.document.getElementById('pw');
    pw.value = KIRLI;
    assert.ok(!enter(pw).defaultPrevented);
    assert.ok(!panel(state));
});

test('olayı tüketen editörde bile gönderim kesilir', () => {
    // ChatGPT davranışı: sayfa Enter'ı window + capture fazında yakalayıp
    // stopImmediatePropagation çağırıyor. Bizim dinleyicimiz ÖNCE kaydolduğu
    // için yine de sıra bize geliyor. Bu, eklentinin en kritik davranışı.
    const { w, state } = build();
    let sayfaGordu = false;
    w.addEventListener('keydown', (e) => { sayfaGordu = true; e.stopImmediatePropagation(); }, true);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    const ev = enter(ta);
    assert.ok(ev.defaultPrevented, 'sayfa olayı yutsa da kesilmeli');
    assert.ok(!sayfaGordu, 'sayfanın dinleyicisine hiç ulaşmamalı');
    assert.ok(panel(state));
});

test('maskele ve gönder: metin maskelenir ve gönderim yeniden tetiklenir', async () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    let yenidenGonderildi = false;
    w.addEventListener('keydown', () => { yenidenGonderildi = true; }, true);
    buttonByText(state, 'Maskele ve gönder').click();
    await wait(300);  // yazma artık asenkron: doğrula-ve-yeniden-dene turu
    for (const s of SIRLAR) assert.ok(!ta.value.includes(s), 'alanda kaldı: ' + s);
    assert.match(ta.value, /\[TC_KIMLIK_1\]/);
    assert.ok(yenidenGonderildi, 'gönderim yeniden tetiklenmeli');
    assert.ok(state.messages.some(m => m.type === 'ortu:store-map'));
});

test('maskesiz gönder metni olduğu gibi bırakır', async () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    buttonByText(state, 'Olduğu gibi gönder').click();
    await wait(60);
    assert.equal(ta.value, KIRLI);
});

test('iptal: metin alanda kalır, gönderim olmaz', async () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    let gonderildi = false;
    w.addEventListener('keydown', () => { gonderildi = true; }, true);
    q(state, '.x').click();
    await wait(60);
    assert.equal(ta.value, KIRLI);
    assert.ok(!gonderildi);
    assert.ok(!panel(state));
});

test('otomatik mod sormadan maskeler', async () => {
    const { w, state } = build({ settings: { sendMode: 'otomatik' } });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    assert.ok(!panel(state), 'otomatik modda panel açılmamalı');
    await wait(60);
    assert.match(ta.value, /\[TC_KIMLIK_1\]/);
});

test('kapalı modda gönderime karışılmaz', async () => {
    const { w, state } = build({ settings: { sendMode: 'kapali' } });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    assert.ok(!enter(ta).defaultPrevented);
    assert.ok(!panel(state));
});

test('site kapalıysa hiçbir kapı çalışmaz', async () => {
    const { w, state } = build({ settings: { perSite: { 'chatgpt.com': false } } });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    assert.ok(!enter(ta).defaultPrevented);
    assert.ok(!paste(ta, KIRLI).defaultPrevented);
    assert.ok(!panel(state));
});

test('gönder düğmesi yolu: tanınan düğme kesilir, tanınmayan düğmeye karışılmaz', async () => {
    const { w, state } = build();
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    ta.dispatchEvent(new w.InputEvent('input', { bubbles: true }));   // lastTyped kaydı

    const other = w.document.getElementById('other');
    const ev1 = new w.MouseEvent('click', { bubbles: true, cancelable: true });
    other.dispatchEvent(ev1);
    assert.ok(!ev1.defaultPrevented, 'tanınmayan düğmeye karışılmamalı');

    const send = w.document.getElementById('send');
    const ev2 = new w.MouseEvent('click', { bubbles: true, cancelable: true });
    send.dispatchEvent(ev2);
    assert.ok(ev2.defaultPrevented, 'gönder düğmesi kesilmeli');
    assert.ok(panel(state));
});

test('hiç yazmadan yapıştırıp gönder düğmesine tıklama da denetlenir', async () => {
    // Eskiden yalnızca `lastTyped` alanına bakılıyordu; input olayı hiç
    // geçmediği için alan bulunamıyor ve mesaj denetlenmeden çıkıyordu.
    const { w, state } = build({ settings: { pasteMode: 'kapali' } });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    ta.focus();
    const ev = new w.MouseEvent('click', { bubbles: true, cancelable: true });
    w.document.getElementById('send').dispatchEvent(ev);
    assert.ok(ev.defaultPrevented, 'gönderim kesilmeliydi');
    assert.ok(panel(state), 'panel açılmalıydı');
});

test('contenteditable alanda da çalışır', () => {
    const { w, state } = build();
    const ce = w.document.getElementById('ce');
    ce.textContent = KIRLI;
    assert.ok(enter(ce).defaultPrevented);
    assert.ok(panel(state));
});

// ─── Panel davranışı ─────────────────────────────────────────────────────────

test('gidecek metin önizlemesi canlı: işaret kalkınca gerçek değer görünür', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    assert.ok(!preview(state).includes('10000000146'), 'başlangıçta hepsi maskeli olmalı');

    const rows = [...state.root.querySelectorAll('.row')];
    const tcRow = rows.find(r => r.querySelector('.val').textContent === '10000000146');
    const cb = tcRow.querySelector('input');
    cb.checked = false;
    cb.dispatchEvent(new w.Event('change'));

    assert.ok(preview(state).includes('10000000146'), 'açık bırakılan veri önizlemede görünmeli');
    assert.ok(tcRow.classList.contains('open'));
    assert.match(q(state, '.ozet').textContent, /örtülü gidecek, 1 veri açık\.$/);
    assert.equal(tcRow.querySelector('.hal').textContent, 'Açık');
    assert.ok(q(state, '.out').classList.contains('leaky'));
});

test('tümünü açık bırak / tümünü maskele', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    buttonByText(state, 'Tümünü açık bırak').click();
    assert.equal(preview(state), KIRLI, 'hepsi açıkken metin aynen kalmalı');
    assert.match(q(state, '.ozet').textContent, /Hiçbir veri örtülü değil/);
    buttonByText(state, 'Tümünü maskele').click();
    for (const s of SIRLAR) assert.ok(!preview(state).includes(s));
});

test('metindeki kelimeye tıklayınca açılır, bir daha tıklayınca örtülür', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    const kelime = () => [...state.root.querySelectorAll('.out .ort')].find((n) => n.dataset.ham === '10000000146');
    const once = preview(state), kutu = [...state.root.querySelectorAll('.row')]
        .find((r) => r.querySelector('.val').textContent === '10000000146').querySelector('input');
    assert.equal(kelime().getAttribute('aria-pressed'), 'true');
    assert.match(kelime().getAttribute('aria-label'), /^10000000146, .+, Örtülü$/);
    kelime().focus();
    kelime().click();
    assert.ok(preview(state).includes('10000000146'));
    assert.equal(kelime().getAttribute('aria-pressed'), 'false');
    assert.ok(!kutu.checked, 'liste metinle aynı şeyi göstermeli');
    assert.equal(state.root.activeElement, kelime(), 'klavye odağı kelimede kalmalı');
    kelime().click();
    assert.equal(preview(state), once);
    assert.ok(kutu.checked);
});

test('gerçek metni göstermek gidecek metni değiştirmez', async () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    const once = preview(state);
    buttonByText(state, 'Gerçek metni göster').click();
    assert.ok(q(state, '.out').classList.contains('gercek'));
    assert.equal(preview(state), once, 'görünüm değişti, metin değişmedi');
    assert.ok(buttonByText(state, 'Örtülü hâlini göster'));
    buttonByText(state, 'Maskele ve gönder').click();
    // Sabit süre yavaş makinede yetmiyordu: metin değişene kadar bekle.
    for (let i = 0; i < 60 && ta.value === KIRLI; i++) await wait(50);
    assert.notEqual(ta.value, KIRLI);
    for (const s of SIRLAR) assert.ok(!ta.value.includes(s), s);
});

test('liste isteyince açılır; kapalıyken Tab oraya uğramaz', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    const tab = () => w.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    const gezilen = () => { const g = new Set(); for (let i = 0; i < 60; i++) { tab(); g.add(state.root.activeElement); } return [...g]; };
    assert.ok(!panel(state).classList.contains('liste'));
    assert.ok(!gezilen().some((n) => n.closest('.yan')), 'görünmeyen listeye odak gitmemeli');
    buttonByText(state, 'Liste').click();
    assert.ok(panel(state).classList.contains('liste'));
    assert.ok(gezilen().some((n) => n.closest('.yan')));
});

test('kart sitenin zeminine uyar: koyu sitede koyu', () => {
    for (const [zemin, koyu] of [['rgb(33, 33, 33)', true], ['rgb(255, 255, 255)', false]]) {
        const { w, state } = build();
        w.document.body.style.backgroundColor = zemin;
        const ta = w.document.getElementById('ta');
        ta.value = KIRLI;
        enter(ta);
        assert.equal(q(state, '.backdrop').classList.contains('koyu'), koyu, zemin);
    }
});

test('panel içi stil değişikliği önizlemeye anında yansır', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    buttonByText(state, 'Ayarlar').click();
    assert.ok(q(state, '.opts').classList.contains('show'));
    buttonByText(state, '****').click();
    assert.match(preview(state), /\*{3,}/);
    assert.ok(!preview(state).includes('[TC_KIMLIK_1]'));
});

test('Esc paneli kapatır, metin alanda kalır', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    w.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.ok(!panel(state));
    assert.equal(ta.value, KIRLI);
});

test('panel açıkken ikinci bir panel açılmaz', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    enter(ta);
    assert.equal(state.root.querySelectorAll('.panel').length, 1);
});

// ─── Yapıştırma koruması ─────────────────────────────────────────────────────

test('kirli yapıştırma durur, temiz yapıştırma geçer', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    assert.ok(paste(ta, KIRLI).defaultPrevented);
    assert.ok(panel(state));
    q(state, '.x').click();
    assert.ok(!paste(ta, TEMIZ).defaultPrevented);
});

test('yapıştırma paneli onaylanınca maskeli metin alana girer', async () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.focus();
    paste(ta, KIRLI);
    buttonByText(state, 'Maskele ve yapıştır').click();
    await wait(300);  // alana yazma artık asenkron: doğrula-ve-yeniden-dene
    assert.match(ta.value, /\[IBAN_1\]/);
    for (const s of SIRLAR) assert.ok(!ta.value.includes(s));
});

test('sessiz mod sormadan maskeler ve geri al sunar', async () => {
    const { w, state } = build({ settings: { pasteMode: 'sessiz' } });
    const ta = w.document.getElementById('ta');
    ta.focus();
    paste(ta, KIRLI);
    assert.ok(!panel(state), 'sessiz modda panel açılmamalı');
    await wait(300);  // alana yazma artık asenkron: doğrula-ve-yeniden-dene
    assert.match(ta.value, /\[TC_KIMLIK_1\]/);
    assert.ok(q(state, '.toast'));
    assert.ok(buttonByText(state, 'Geri al'));
});

test('yapıştırma kapalıyken karışılmaz', async () => {
    const { w, state } = build({ settings: { pasteMode: 'kapali', sendMode: 'kapali' } });
    const ta = w.document.getElementById('ta');
    assert.ok(!paste(ta, KIRLI).defaultPrevented);
    assert.ok(!panel(state));
});

// ─── Yazarken rozet ──────────────────────────────────────────────────────────

test('yazarken rozet çıkar ve metne dokunmaz', async () => {
    const { w, state } = build();
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    ta.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
    await wait(700);
    const badge = q(state, '.badge');
    assert.ok(badge, 'rozet çıkmalı');
    assert.equal(ta.value, KIRLI, 'metne dokunulmamalı');
    badge.click();
    assert.ok(panel(state), 'rozete tıklayınca panel açılmalı');
});

test('rozete tıklamak alanın odağını düşürmüyor', async () => {
    // Aksi halde tıklama önce blur üretiyor, blur rozeti kaldırıyor ve click
    // hiç ateşlenmiyordu: rozet görünüyor ama tıklanamıyordu.
    const { w, state } = build();
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    ta.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
    await wait(700);
    const badge = q(state, '.badge');
    const down = new w.MouseEvent('mousedown', { bubbles: true, cancelable: true });
    badge.dispatchEvent(down);
    assert.ok(down.defaultPrevented, 'mousedown iptal edilmeli');
    assert.ok(q(state, '.badge'), 'rozet mousedown sonrası ayakta kalmalı');
});

test('yazarken uyarı kapalıysa rozet çıkmaz', async () => {
    const { w, state } = build({ settings: { typingHints: false } });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    ta.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
    await wait(700);
    assert.ok(!q(state, '.badge'));
});

// ─── Koruma kapalıyken görünürlük ────────────────────────────────────────────
//
// Örtü'nün sessizce kapalı kalması, bu eklentide yanlış güven üreten tek
// durumdu: kullanıcı korunduğunu sanarak kişisel veri yazıyordu. Aşağısı o
// davranışın geri gelmemesini sağlıyor.

const KAPALI_SITE = { perSite: { 'chatgpt.com': false } };

test('site için kapalıyken sönük rozet çıkar ve metne dokunulmaz', async () => {
    const { w, state } = build({ settings: KAPALI_SITE });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    ta.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
    await wait(50);
    const badge = q(state, '.badge');
    assert.ok(badge, 'kapalıyken de haber verilmeli');
    assert.ok(badge.classList.contains('off'), 'sönük biçimde olmalı');
    assert.match(badge.textContent, /bu sitede kapalı/);
    assert.equal(ta.value, KIRLI, 'metne dokunulmamalı');
});

test('kapalıyken rozet bulgu sayısı göstermez', async () => {
    // Sayı göstermek "taradım ve şunları buldum" anlamına gelir; kapalıyken
    // hiç tarama yapılmıyor ve öyle bir izlenim verilmemeli.
    const { w, state } = build({ settings: KAPALI_SITE });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    ta.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
    await wait(50);
    assert.ok(!/\d/.test(q(state, '.badge').textContent), 'rakam içermemeli');
});

test('sönük rozete tıklayınca koruma o site için açılır', async () => {
    const { w, state } = build({ settings: KAPALI_SITE });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    ta.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
    await wait(50);
    q(state, '.badge').click();
    await wait(10);
    assert.equal(state.local.settings.perSite['chatgpt.com'], true, 'site açılmalı');
    assert.ok(q(state, '.toast'), 'açıldığı bildirilmeli');
});

test('genel kapalıyken rozet farklı konuşur ve korumayı geri açar', async () => {
    const { w, state } = build({ settings: { enabled: false } });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    ta.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
    await wait(50);
    const badge = q(state, '.badge');
    assert.match(badge.textContent, /Örtü kapalı/);
    assert.ok(!/bu sitede/.test(badge.textContent), 'site değil, genel kapalılık');
    badge.click();
    await wait(10);
    assert.equal(state.local.settings.enabled, true);
});

test('kapalı uyarısı sayfa başına bir kez verilir', async () => {
    // Korumayı bilerek kapatmış olana her duraklamada dırdır edilmemeli.
    const { w, state } = build({ settings: KAPALI_SITE });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    ta.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
    await wait(50);
    assert.ok(q(state, '.badge'), 'ilk seferde çıkmalı');
    w.dispatchEvent(new w.Event('scroll'));          // rozeti kaldırır
    assert.ok(!q(state, '.badge'));
    ta.value = KIRLI + ' ek';
    ta.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
    await wait(50);
    assert.ok(!q(state, '.badge'), 'ikinci kez çıkmamalı');
});

test('kapalıyken kısa metinde uyarı verilmez', async () => {
    const { w, state } = build({ settings: KAPALI_SITE });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = 'abc';
    ta.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
    await wait(50);
    assert.ok(!q(state, '.badge'));
});

test('iki anahtar da kapalıyken rozet ikisini birden açar', async () => {
    // Yalnızca genel anahtarı açmak "koruma açıldı" deyip siteyi kapalı
    // bırakıyordu.
    const { w, state } = build({ settings: { enabled: false, ...KAPALI_SITE } });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    ta.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
    q(state, '.badge').click();
    await wait(10);
    assert.equal(state.local.settings.enabled, true);
    assert.equal(state.local.settings.perSite['chatgpt.com'], true);
    assert.ok(enter(ta).defaultPrevented, 'artık gerçekten korumalı');
});

test('rozetten açınca kutuda duran metin hemen taranır', async () => {
    const { w, state } = build({ settings: KAPALI_SITE });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    ta.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
    q(state, '.badge.off').click();
    await wait(10);
    const badge = q(state, '.badge');
    assert.ok(badge && !badge.classList.contains('off'), 'bir sonraki tuş beklenmemeli');
    assert.match(badge.textContent, /^\d/);
});

test('aynı sayfada yeniden kapatılırsa uyarı yeniden verilir', async () => {
    const { w, state } = build({ settings: KAPALI_SITE });
    await wait(0);
    const ta = w.document.getElementById('ta');
    const yaz = () => ta.dispatchEvent(new w.InputEvent('input', { bubbles: true }));
    const degistir = (acik) => state.onChanged({ settings: {
        newValue: { lang: 'tr', perSite: { 'chatgpt.com': acik } } } }, 'local');
    ta.value = KIRLI;
    yaz();
    w.dispatchEvent(new w.Event('scroll'));
    degistir(true);
    degistir(false);
    yaz();
    assert.ok(q(state, '.badge.off'));
});

// ─── Panel karar beklerken ───────────────────────────────────────────────────
//
// Panel açıkken dinleyiciler "return" ediyordu: odak editöre kaçtığında basılan
// Enter, kullanıcı panele hiç cevap vermeden ham metni gönderiyordu.

test('panel açıkken editörde Enter siteye ulaşmaz', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    let siteGordu = false;
    w.addEventListener('keydown', () => { siteGordu = true; }, true);
    ta.focus();
    assert.ok(enter(ta).defaultPrevented);
    assert.ok(!siteGordu, 'ham metin gönderilebilirdi');
    assert.equal(state.root.activeElement.textContent, 'Maskele ve gönder', 'odak panele dönmeli');
});

test('panel açıkken gönder düğmesine tıklama siteye ulaşmaz', () => {
    const { w } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    let siteGordu = false;
    w.addEventListener('click', () => { siteGordu = true; }, true);
    const ev = new w.MouseEvent('click', { bubbles: true, cancelable: true });
    w.document.getElementById('send').dispatchEvent(ev);
    assert.ok(ev.defaultPrevented);
    assert.ok(!siteGordu);
});

test('Tab panelin içinde döner', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    const n = state.root.querySelectorAll('.panel button, .panel input, .panel summary').length;
    for (let i = 0; i < n + 3; i++) {
        const ev = new w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
        w.dispatchEvent(ev);
        assert.ok(ev.defaultPrevented);
        assert.ok(state.root.activeElement, i + '. Tab panelden çıktı');
        assert.ok(!state.root.activeElement.closest('.opts'), 'gizli ayarlara odak gitmemeli');
    }
});

test('basılı tutulan Enter paneli okunmadan onaylamaz', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    const ev = new w.KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true });
    w.dispatchEvent(ev);
    assert.ok(ev.defaultPrevented);
    assert.ok(panel(state));
});

test('yasak uyarısında ikinci Enter "devam et" sayılmaz', async () => {
    const { w, state } = build({ settings: { aiActMode: true, professional: true } });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = 'Vatandaşlara sosyal puan verecek bir sistem kur';
    enter(ta);
    await wait(10);
    assert.equal(state.root.activeElement.textContent, 'Vazgeç');
    q(state, '.x').click();
    // Maskelenecek veri de varsa odak kapatma düğmesinde.
    ta.value = 'Müvekkilim Ada Yılmaz için sosyal puan hesapla';
    enter(ta);
    await wait(10);
    assert.ok(state.root.activeElement.classList.contains('x'));
});

test('vazgeçince odak yazılan alana döner', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    ta.focus();
    enter(ta);
    q(state, '.x').click();
    assert.equal(w.document.activeElement, ta);
});

test('gönderim izni o metne özel: hemen ardından yazılan başka metin denetlenir', async () => {
    // Eskiden onaydan sonra 250 ms boyunca HER metin denetimsiz geçiyordu.
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    buttonByText(state, 'Olduğu gibi gönder').click();
    assert.ok(!enter(ta).defaultPrevented, 'onaylanan metin geçmeli');
    ta.value = 'Karşı taraf Mehmet Kaya, tel 0532 765 43 21';
    assert.ok(enter(ta).defaultPrevented, 'onaylanmamış metin geçmemeli');
});

// ─── Token haritası mesajlar arasında ────────────────────────────────────────

test('ikinci mesajdaki başka kişi aynı token\'ı almaz', async () => {
    const { w, state } = build({ settings: { sendMode: 'otomatik' } });
    await wait(0);
    const ta = w.document.getElementById('ta');
    const gonder = async (metin) => { ta.value = metin; enter(ta); await wait(300); return ta.value; };
    assert.match(await gonder('Müvekkilim Ada Yılmaz ile görüştüm'), /\[KISI_1\]/);
    assert.match(await gonder('Karşı taraf Mehmet Kaya ile görüştüm'), /\[KISI_2\]/);
    assert.match(await gonder('Müvekkilim Ada Yılmaz aradı'), /\[KISI_1\]/, 'aynı kişi aynı kalmalı');
    const harita = new Map(state.messages.filter((m) => m.type === 'ortu:store-map').flatMap((m) => m.entries));
    assert.equal(harita.get('[KISI_1]'), 'Ada Yılmaz');
    assert.equal(harita.get('[KISI_2]'), 'Mehmet Kaya');
});

test('sayfa yenilense de numaralama oturumdaki haritadan sürer', async () => {
    const { w, state } = build();
    state.map = [['[KISI_1]', 'Ada Yılmaz'], ['[KISI_2]', 'Mehmet Kaya']];
    w.dispatchEvent(new w.Event('focus'));
    const ta = w.document.getElementById('ta');
    ta.value = 'Müvekkilim Elif Demir ile Mehmet Kaya görüştü';
    enter(ta);
    assert.match(preview(state), /\[KISI_3\]/);
    assert.match(preview(state), /\[KISI_2\]/);
    assert.ok(!preview(state).includes('[KISI_1]'));
});

test('önceki mesajda örtülen kişi sonra yalnızca soyadıyla geçse de durduruluyor', async () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    // Harita yokken bu cümlede kişi olduğunu gösteren hiçbir şey yok.
    ta.value = 'Hestrand bugün iyi mi';
    enter(ta);
    assert.ok(!panel(state));
    state.map = [['[KISI_1]', 'Zorvik Hestrand']];
    w.dispatchEvent(new w.Event('focus'));
    await wait(0);
    enter(ta);
    assert.equal(preview(state).trim(), '[KISI_1A] bugün iyi mi');
});

// ─── Eklenti güncellenince açık kalan sekme ──────────────────────────────────

test('service worker bağlantısı kopmuşsa bile maskeleme tamamlanır', async () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    w.chrome.runtime.sendMessage = () => { throw new Error('Extension context invalidated.'); };
    buttonByText(state, 'Maskele ve gönder').click();
    await wait(300);
    assert.match(ta.value, /\[TC_KIMLIK_1\]/);
    for (const s of SIRLAR) assert.ok(!ta.value.includes(s));
});

// ─── Sessiz yapıştırma dürüst mü ─────────────────────────────────────────────

test('sessiz yapıştırmada yazma tutmazsa "maskelendi" denmez', async () => {
    const { w, state } = build({ settings: { pasteMode: 'sessiz' } });
    await wait(0);
    const ta = w.document.getElementById('ta');
    Object.defineProperty(ta, 'value', { get: () => '', set: () => { } });
    w.document.execCommand = () => true;
    paste(ta, KIRLI);
    await wait(1500);
    const t = q(state, '.toast');
    assert.ok(t.classList.contains('hata'), t.textContent);
    assert.ok(!/maskelendi/.test(t.textContent));
    assert.ok(!state.messages.some((m) => m.type === 'ortu:count'), 'sayaç da artmamalı');
});

test('geri al yalnızca yapıştırılan parçayı geri çevirir', async () => {
    const { w, state } = build({ settings: { pasteMode: 'sessiz' } });
    await wait(0);
    const ta = w.document.getElementById('ta');
    ta.value = 'Baş  son';
    ta.focus();
    ta.setSelectionRange(4, 4);
    paste(ta, 'ada.yilmaz@ornek.com');
    await wait(100);
    assert.equal(ta.value, 'Baş [EPOSTA_1] son');
    buttonByText(state, 'Geri al').click();
    await wait(300);
    assert.equal(ta.value, 'Baş ada.yilmaz@ornek.com son');
});

// ─── Panel dili ve şeritler ──────────────────────────────────────────────────

test('panelde seçili dilin dışında metin yok', () => {
    // Genel kural: Türkçe tablodaki bir arayüz metni İngilizce ve İspanyolca
    // panelde geçmemeli. "Maskeleme stili" ve "<Kişi>" böyle kalmıştı.
    const { ORTU_STRINGS } = require(path.join(ROOT, 'src/i18n.js'));
    for (const dil of ['en', 'es']) {
        const { w, state } = build({ settings: { lang: dil, gdprMode: true, aiActMode: true } });
        const ta = w.document.getElementById('ta');
        ta.value = KIRLI;
        enter(ta);
        const metin = panel(state).textContent;
        for (const [k, v] of Object.entries(ORTU_STRINGS.tr)) {
            if (!/^(ui|style|popup\.style|comp|panel|entity)/.test(k) || v.length < 5) continue;
            if (Object.values(ORTU_STRINGS[dil]).some((d) => d.includes(v))) continue;
            assert.ok(!metin.includes(v), dil + ' panelinde Türkçe: ' + v);
        }
    }
});

test('satırdaki şerit ile gidecek metindeki token aynı', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    const seritler = [...state.root.querySelectorAll('.row .tag')].map((n) => n.textContent);
    assert.ok(seritler.length >= 5);
    for (const s of seritler) assert.ok(preview(state).includes(s), s);
});

// ─── Komutlar ────────────────────────────────────────────────────────────────

test('alanı maskele komutu paneli açar', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    ta.focus();
    state.onRuntimeMessage({ type: 'ortu:mask-field' });
    assert.ok(panel(state));
});

test('token çözme seçili metni gerçek değere döndürür', async () => {
    const { w, state } = build();
    state.map = [['[KISI_1]', 'Ada Yılmaz'], ['[TC_KIMLIK_1]', '10000000146']];
    const div = w.document.createElement('div');
    div.textContent = '[KISI_1] (TC [TC_KIMLIK_1]) ile görüşüldü.';
    w.document.body.appendChild(div);
    const range = w.document.createRange();
    range.selectNodeContents(div);
    w.getSelection().removeAllRanges();
    w.getSelection().addRange(range);

    state.onRuntimeMessage({ type: 'ortu:decode-selection' });
    await wait(10);
    assert.ok(panel(state), 'çözülmüş metin panelde gösterilmeli');
    assert.match(preview(state), /Ada Yılmaz/);
    assert.match(preview(state), /10000000146/);
});

// ─── Sızıntı denetimi ────────────────────────────────────────────────────────

test('sızıntı denetimi: hiçbir gerçek değer dışarı çıkmıyor', async () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    buttonByText(state, 'Maskele ve gönder').click();
    await wait(60);

    // 1) Giden metin
    for (const s of SIRLAR) assert.ok(!ta.value.includes(s), 'giden metinde: ' + s);
    // 2) Sayfanın okuyabildiği DOM (panel kapalı root'ta olmalı)
    const sayfaMetni = w.document.body.textContent;
    for (const s of SIRLAR) assert.ok(!sayfaMetni.includes(s), 'sayfa DOM\'unda: ' + s);
    // 3) Kalıcı depo: yalnızca ayar ve sayaç
    const kalici = JSON.stringify(state.local);
    for (const s of SIRLAR) assert.ok(!kalici.includes(s), 'kalıcı depoda: ' + s);
    assert.deepEqual(Object.keys(state.local).sort(), ['settings']);
    // 4) Konsol
    assert.deepEqual(state.consoleCalls, []);
    // 5) Harita yalnızca service worker'a gidiyor, oradan oturum belleğine
    const mapMsg = state.messages.find(m => m.type === 'ortu:store-map');
    assert.ok(mapMsg && mapMsg.entries.length, 'harita gönderilmiş olmalı');
});

test('panel KAPALI shadow root ile açılıyor', () => {
    // build() tek başına DOM'a hiçbir şey eklemez; shadow root ilk panelle
    // kurulur. Test eskiden paneli açmadan shadowInit okuyup null'a düşüyordu.
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    assert.ok(state.shadowInit, 'shadow root kurulmuş olmalı');
    assert.equal(state.shadowInit.mode, 'closed');
});

test('paneldeki gerçek değerler sayfadan okunamaz', () => {
    const { w, state } = build();
    const ta = w.document.getElementById('ta');
    ta.value = KIRLI;
    enter(ta);
    // Panel açıkken bile: host elemanın shadowRoot'u sayfaya kapalı olmalı.
    // (Test ortamında root'u açtık; burada sayfanın gördüğü DOM'u denetliyoruz.)
    const host = w.document.querySelector('[data-ortu]');
    assert.ok(host, 'host eleman olmalı');
    assert.ok(!w.document.body.textContent.includes('10000000146'));
});
