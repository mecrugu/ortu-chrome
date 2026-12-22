// Örtü'yü GERÇEK editör kütüphaneleriyle sınar.
//
// Asıl soru: eklenti maskelenmiş metni editörün İÇ MODELİNE işliyor mu?
// Yalnızca DOM'a yazarsa site eski metni gönderir ve kullanıcı fark etmez.
// Sahte bir <textarea> bu hatayı hiç göstermez.
const { chromium } = require('playwright');
const path = require('path'); const os = require('os'); const fs = require('fs');
const EXT = path.resolve(__dirname, 'ext');
const ED  = path.resolve(__dirname, 'editors');
const PAGE = fs.readFileSync(path.join(ED, 'page.html'), 'utf8');

const EDITORS = [
  { origin: 'https://chatgpt.com/', file: 'pm.js',  ad: 'ChatGPT benzeri / ProseMirror' },
  { origin: 'https://claude.ai/',   file: 'lex.js', ad: 'Claude benzeri / Lexical' },
  { origin: 'https://gemini.google.com/', file: 'quill.js', ad: 'Gemini benzeri / Quill' },
];
const METIN = 'Mi cliente María García (DNI 12345678Z) vive en Calle Mallorca 182, Barcelona. Teléfono +34 612 345 678.';
const GERCEK = /María García|12345678Z|612 345 678|Mallorca/;

let kirik = 0;
const ok = (ad, iyi, ek) => { console.log(`  ${iyi ? '✓' : '✗'} ${ad}${ek ? ' → ' + ek : ''}`); if (!iyi) kirik++; };

async function ayarla(sw, patch) {
  await sw.evaluate(async (p) => {
    await chrome.storage.local.set({ settings: Object.assign({
      enabled: true, lang: 'es', profile: 'dengeli', pasteMode: 'sor', sendMode: 'sor',
      style: 'token', threshold: 0.4, minLength: 6, typingHints: false,
      disabledEntities: [], perSite: {},
      gdprMode: false, aiActMode: false, professional: false, auditLog: false,
    }, p) });
  }, patch);
}

async function sayfaAc(ctx, { origin, file }) {
  const bundle = fs.readFileSync(path.join(ED, 'dist', file), 'utf8');
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.text().includes('ORTUDBG')) console.log('    ' + m.text()); });
  await page.route('**/*', (r) => {
    const u = r.request().url();
    if (u === origin || u === origin.slice(0, -1)) {
      return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8',
        // İşlev şart: Quill paketi "$&" gibi replace kalıpları içeriyor.
        body: PAGE.replace('<script src="BUNDLE"></script>', () => `<script>${bundle}</script>`) });
    }
    return r.abort();
  });
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  return { page, errs };
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ortu-ed-'));
  const ctx = await chromium.launchPersistentContext(dir, {
    headless: false,
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, '--no-sandbox'],
  });
  let sw = ctx.serviceWorkers()[0];
  if (!sw) sw = await ctx.waitForEvent('serviceworker');

  for (const ed of EDITORS) {
    console.log(`\n═══ ${ed.ad} ═══`);

    // ── A. "Sor" kipi: gönderim durmalı ──────────────────────────────────
    await ayarla(sw, { sendMode: 'sor' });
    let { page, errs } = await sayfaAc(ctx, ed);
    ok('editör yüklendi', await page.evaluate(() => typeof window.__model === 'function'));
    await page.click('[contenteditable="true"]');
    await page.keyboard.type(METIN, { delay: 1 });
    await page.waitForTimeout(500);
    const yazilan = await page.evaluate(() => window.__model());
    ok('yazılan metin editör modeline girdi', yazilan.includes('María García'), JSON.stringify(yazilan.slice(0, 40)));
    await page.click('[data-testid=send-button]');
    await page.waitForTimeout(1200);
    ok('panel gönderimi durdurdu', await page.evaluate(() => window.__sent) === null);
    await page.screenshot({ path: `ed-${ed.file}-panel.png` });
    // Panel kapalı gölge kökünün içinde; dışarıdaki barındırıcı kalsa da
    // zararsız (position:static). Asıl ölçüt: sayfanın ortası yine
    // tıklanabilir mi, yani örtü kalktı mı.
    const kapali = () => page.evaluate(() => {
      const n = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      return !(n && n.hasAttribute && n.hasAttribute('data-ortu'));
    });
    const acikti = !(await kapali());
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    const escKapatti = acikti && await kapali();
    ok('panel Escape ile kapandı', escKapatti);
    await page.close();

    // ── B. "Otomatik" kipi: gerçek yazma yolu ────────────────────────────
    await ayarla(sw, { sendMode: 'otomatik' });
    ({ page, errs } = await sayfaAc(ctx, ed));
    await page.click('[contenteditable="true"]');
    await page.keyboard.type(METIN, { delay: 1 });
    await page.waitForTimeout(500);
    await page.click('[data-testid=send-button]');
    await page.waitForTimeout(1600);

    const model = await page.evaluate(() => window.__model());
    const dom   = await page.evaluate(() => document.querySelector('[contenteditable="true"]').innerText);
    const giden = await page.evaluate(() => window.__sent);

    ok('maskeli metin editör MODELİNE işledi', /\[PERSONA_1\]|\[DNI_NIE_1\]/.test(model), JSON.stringify(model.slice(0, 60)));
    ok('modelde gerçek veri kalmadı', !GERCEK.test(model));
    ok('DOM ile model tutarlı', dom.trim() === model.trim());
    ok('site maskeli metni aldı', giden !== null && !GERCEK.test(giden), JSON.stringify(String(giden).slice(0, 60)));
    ok('js hatası yok', errs.length === 0, errs.join(' | '));
    await page.screenshot({ path: `ed-${ed.file}-sonuc.png` });
    await page.close();

    // ── C. Enter yolu: odak editörden hiç çıkmıyor ──────────────────────
    ({ page, errs } = await sayfaAc(ctx, ed));
    await page.click('[contenteditable="true"]');
    await page.keyboard.type(METIN, { delay: 1 });
    await page.waitForTimeout(500);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1600);
    const modelE = await page.evaluate(() => window.__model());
    const gidenE = await page.evaluate(() => window.__sent);
    ok('[Enter] maskeli metin modele işledi', /\[PERSONA_1\]|\[DNI_NIE_1\]/.test(modelE), JSON.stringify(modelE.slice(0, 55)));
    ok('[Enter] site maskeli metni aldı', gidenE !== null && !GERCEK.test(gidenE), JSON.stringify(String(gidenE).slice(0, 55)));
    await page.close();
  }

  await ctx.close();
  console.log(`\nkırık adım: ${kirik}`);
  process.exit(kirik ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR:', e.message); process.exit(1); });
