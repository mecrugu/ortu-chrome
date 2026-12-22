// Eklentinin belge sayfasını gerçek Chrome'da uçtan uca sürer (Playwright gerektirir).
//   EXT=<eklenti klasörü> xvfb-run -a node tools/document-test.js
const { chromium } = require('playwright');
const path = require('path'), os = require('os'), fs = require('fs');
const KOK = path.join(__dirname, '..');
const EXT = process.env.EXT || KOK, CIKTI = process.env.CIKTI || fs.mkdtempSync(path.join(os.tmpdir(), 'ortu-ss-'));
require(path.join(KOK, 'belge', 'server', 'motor.js'));
let kirik = 0;
const ok = (a, s, e = '') => { if (!s) kirik++; console.log((s ? '  ✓ ' : '  ✗ ') + a + (s ? '' : ' → ' + JSON.stringify(e).slice(0, 400))); };
const GIZLI = {
    'kira.docx': ['Ada', 'Yılmaz', 'YILMAZ', 'Göksu', 'BOZDAĞ', '10000000146', 'Bağdat', '6457', '0532', 'Zeynep', 'zeynep.kaya', '2026/1184'],
    'consultancy.docx': ['John', 'Carter', 'CARTER', 'Northwind', 'Beaumont', '7654', '7946', 'Neill'],
    'arrendamiento.pdf': ['Vicenta', 'Ramírez', 'Etxeberria', '12345678Z', 'Alcalá', '0418', '678 654', 'Levante'],
};
(async () => {
    const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'ortu-')), {
        headless: false, acceptDownloads: true, viewport: { width: 1280, height: 860 },
        args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, '--no-sandbox'],
    });
    const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker');
    const id = new URL(sw.url()).host;
    await new Promise((r) => setTimeout(r, 1500));
    const U = `chrome-extension://${id}/src/`;
    const ayar = (s) => sw.evaluate((x) => chrome.storage.local.set({ settings: { enabled: true, onboarded: true, ...x } }), s);

    // Popup'taki düğme sayfayı açıyor.
    await ayar({ lang: 'tr' });
    const pop = await ctx.newPage(); await pop.goto(U + 'popup.html'); await pop.waitForTimeout(300);
    await pop.screenshot({ path: path.join(CIKTI, 'popup.png'), fullPage: true });
    const [acilan] = await Promise.all([ctx.waitForEvent('page'), pop.click('#belge').catch(() => { })]);
    await acilan.waitForLoadState(); ok('popup düğmesi belge sayfasını açıyor', acilan.url() === U + 'belge.html', acilan.url()); await acilan.close();

    for (const [dil, dosya] of [['tr', 'kira.docx'], ['en', 'consultancy.docx'], ['es', 'arrendamiento.pdf']]) {
        await ayar({ lang: dil });
        const p = await ctx.newPage(); const hata = [], istek = [];
        p.on('pageerror', (e) => hata.push(String(e))); p.on('console', (m) => m.type() === 'error' && hata.push(m.text()));
        p.on('request', (r) => istek.push(r.url()));
        await p.goto(U + 'belge.html'); await p.waitForTimeout(300); await p.screenshot({ path: path.join(CIKTI, `sayfa-${dil}-1.png`) });
        await p.setInputFiles('#dosya', path.join(KOK, 'belge/ornekler/taranmis.pdf')); await p.waitForSelector('#hata:not([hidden])'); ok(dil + ': taranmış PDF açıklanıyor', (await p.textContent('#hata')).includes('OCR'));
        await p.setInputFiles('#dosya', path.join(KOK, 'belge/ornekler', dosya)); await p.waitForSelector('#onay:not([hidden])'); await p.waitForTimeout(150);
        await p.screenshot({ path: path.join(CIKTI, `sayfa-${dil}-2.png`) });
        const [ind] = await Promise.all([p.waitForEvent('download'), p.click('#indir')]);
        const yol = await ind.path(); const { metin } = await ortuBelgeOku('a.docx', new Uint8Array(fs.readFileSync(yol)));
        const ekranda = await p.evaluate(() => [...document.querySelectorAll('#metin .kapak')].map((n) => n.textContent));
        ok(dil + ': ekranda görülen yer tutucular dosyadakiyle aynı', ekranda.length > 6 && ekranda.every((j) => metin.includes(j)), ekranda.filter((j) => !metin.includes(j)));
        // Kelimeye tıklamak o değerin geçtiği bütün yerleri açıyor, bir daha tıklamak örtüyor.
        const ham0 = await p.locator('#metin .ort').first().getAttribute('data-ham'); await p.locator('#metin .ort').first().click(); await p.waitForSelector('#durum.acik');
        ok(dil + ': kelimeye tıklayınca açılıyor', (await p.textContent('#metin')).includes(ham0) && await p.locator('#liste .acik').count() === 1); await p.locator('#metin .ort').first().click(); await p.waitForFunction(() => !document.querySelector('#durum.acik'));
        ok(dil + ': bir daha tıklayınca örtülüyor', !(await p.textContent('#metin')).includes(ham0));
        ok(dil + ': indirilen Word dosyasında gerçek değer yok', GIZLI[dosya].every((g) => !metin.includes(g)), GIZLI[dosya].filter((g) => metin.includes(g)));
        ok(dil + ': dosya adı kişisel veri taşımıyor', /^(maskeli-belge|masked-document|documento-enmascarado)\.docx$/.test(ind.suggestedFilename()), ind.suggestedFilename());
        await p.click('#kopya'); await p.waitForTimeout(150); await p.screenshot({ path: path.join(CIKTI, `sayfa-${dil}-3.png`) });
        await p.click('#tCevap'); await p.focus('#cevap'); await p.keyboard.press('Control+V'); await p.waitForTimeout(150); const pano = await p.inputValue('#cevap'); await p.fill('#cevap', ''); await p.click('#tMaske'); ok(dil + ': kopyalanan metin maskeli', pano.includes('[') && GIZLI[dosya].every((g) => !pano.includes(g)), pano.slice(0, 200));

        // Cevap bu sayfada gerçek değerlere dönüyor.
        const kisi = metin.match(/\[(?:KISI|PERSON|PERSONA)_[A-Z]{3}_\d+\]/)[0], ad = { tr: 'Ada Yılmaz', en: 'John Carter', es: 'Vicenta Ramírez Ortega' }[dil];
        await p.click('#tCevap'); await p.fill('#cevap', `# Özet\n\n**${kisi}** imzaladı. ${kisi.replace(/_/g, '\\_')} onayladı. [KISI_ZZZ_7] kim?`); await p.waitForTimeout(200);
        const s = await p.textContent('#sonuc'); ok(dil + ': cevap çözülüyor', s.split(ad).length === 3, s);
        ok(dil + ': tanınmayan yer tutucu söyleniyor', (await p.textContent('#sonucNot')).includes('[KISI_ZZZ_7]'));
        await p.screenshot({ path: path.join(CIKTI, `sayfa-${dil}-4.png`) });
        const [ind2] = await Promise.all([p.waitForEvent('download'), p.click('#sIndir')]);
        ok(dil + ': cevap Word dosyasında gerçek ad var', (await ortuBelgeOku('a.docx', new Uint8Array(fs.readFileSync(await ind2.path())))).metin.includes(ad));

        // Sohbet sayfasında seçip çözme de belge jetonlarını tanıyor.
        const c = await ctx.newPage(); await c.route('**/*', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: `<!doctype html><body><p id=c>Sayın ${kisi}, belgeniz hazır.</p><textarea></textarea>` }));
        await c.goto('https://chatgpt.com/'); await c.waitForTimeout(500); await c.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.getElementById('c')); getSelection().removeAllRanges(); getSelection().addRange(r); });
        await sw.evaluate(async () => { const [t] = await chrome.tabs.query({ url: 'https://chatgpt.com/*' }); chrome.tabs.sendMessage(t.id, { type: 'ortu:decode-selection' }); });
        await c.waitForTimeout(500); await c.screenshot({ path: path.join(CIKTI, `sohbet-${dil}.png`) });
        ok(dil + ': sayfanın kendisi gerçek değeri görmüyor', !(await c.evaluate(() => document.documentElement.outerHTML)).includes(ad)); await c.close();

        ok(dil + ': yalnızca eklentinin kendi dosyaları istendi', istek.every((x) => x.startsWith('chrome-extension://') || x.startsWith('blob:')), istek.filter((x) => !x.startsWith('chrome-extension://')));
        const ag = await p.evaluate(() => fetch('https://example.com/').then(() => 'geçti', () => 'engellendi')); ok(dil + ': güvenlik kuralı dış isteği engelliyor', ag === 'engellendi');
        const h = hata.filter((x) => !/example\.com|Content Security Policy/.test(x)); ok(dil + ': hata yok', !h.length, h); await p.close();
    }
    // Diskte iz kalmıyor; harita silinince eski jeton çözülmüyor.
    const disk = JSON.stringify(await sw.evaluate(() => chrome.storage.local.get(null))); ok('kalıcı depoda belgeden iz yok', !/Yılmaz|Carter|Ramírez|kira/.test(disk), disk);
    const jeton = await sw.evaluate(async () => (await chrome.storage.session.get('belgeHarita')).belgeHarita[0][0]); await sw.evaluate(() => chrome.storage.session.clear());
    const q = await ctx.newPage(); await q.goto(U + 'belge.html'); await q.waitForTimeout(300); await q.click('#tCevap'); await q.fill('#cevap', jeton); await q.waitForTimeout(150); ok('harita silinince çözülmüyor', (await q.textContent('#sonuc')) === jeton);
    await q.setViewportSize({ width: 480, height: 900 }); await q.click('#tMaske'); await q.setInputFiles('#dosya', path.join(KOK, 'belge/ornekler/kira.docx')); await q.waitForSelector('#onay:not([hidden])'); await q.waitForTimeout(100); const t = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok('dar pencerede taşma yok', t <= 0, t); await q.screenshot({ path: path.join(CIKTI, 'sayfa-dar.png') });
    console.log('kırık:', kirik); await ctx.close(); process.exit(kirik ? 1 : 0);
})().catch((e) => { console.log('HATA', e.message); process.exit(1); });
