// Örtü Belge testleri:  npm i && node test-belge.js
//
// Uçtan uca bölüm sunucuyu gerçekten başlatıyor, resmi MCP istemcisiyle
// konuşuyor ve onay sayfasının yaptığı istekleri yapıyor. Asıl ölçüt: gerçek
// bir değer protokolden (stdout) ya da günlükten (stderr) hiç geçmemeli.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');

const { belgeOku } = require('./server/oku.js');
const { dosyaYaz } = require('./server/yaz.js');
const Oturum = OrtuBelgeOturum, belgeBul = ortuBelgeBul, dosyaAdi = ortuDosyaAdi;
const { parcala } = require('./server/bagla.js');

const orn = (f) => fs.readFileSync(path.join(__dirname, 'ornekler', f));
const maskele = async (f, dil = 'tr', o = new Oturum('BXT')) => {
    const b = await belgeOku(f, orn(f));
    return { b, o, r: o.maskele(b.metin, belgeBul(b.metin), dil) };
};
const maskeleMetin = (t, dil = 'tr', o = new Oturum('BXT'), ekler, acik) => o.maskele(t, belgeBul(t, ekler), dil, acik);

const GIZLI = {
    'kira.docx': ['Ada', 'Yılmaz', 'YILMAZ', 'Göksu', 'GÖKSU', 'Bozdağ', 'BOZDAĞ', '10000000146', '12345678950', 'Bağdat',
        'Kadıköy', 'TR33', '6457', '0532', '765 43', 'Zeynep', 'Kaya', 'zeynep.kaya', 'Örnek', '2026/1184'],
    'consultancy.docx': ['John', 'JOHN', 'Carter', 'CARTER', 'J. ', 'Northwind', 'Beaumont', 'OX1', 'GB82', '7654', '7946', 'john.carter', 'Margaret', 'Neill'],
    'arrendamiento.pdf': ['Vicenta', 'Ramírez', 'Ortega', 'Iñaki', 'Etxeberria', 'Salaberria', '12345678Z', 'X1234567L', 'Alcalá', 'ES91', '0418', '678 654', 'vicenta', 'Levante'],
};

// ─── Okuma ───────────────────────────────────────────────────────────────────

for (const f of Object.keys(GIZLI)) {
    test(`${f}: maskeli metinde gerçek değer kalmıyor`, async () => {
        const { r } = await maskele(f);
        for (const g of GIZLI[f]) assert.ok(!r.metin.includes(g), 'sızdı: ' + g + '\n' + r.metin);
    });
    test(`${f}: çözülünce özgün metin geri geliyor`, async () => {
        const { b, o, r } = await maskele(f);
        const c = o.coz(r.metin);
        assert.equal(c.metin.replace(/\s+/g, ' '), b.metin.replace(/\s+/g, ' '));
        assert.deepEqual(c.bilinmeyen, []);
    });
}

test('docx: üst bilgi, alt bilgi, tablo, başlık ve madde işareti okunuyor', async () => {
    const { metin } = await belgeOku('kira.docx', orn('kira.docx'));
    for (const s of ['Kaya Hukuk Bürosu', 'zeynep.kaya@example.com', 'Kiracı | Göksu Bozdağ | 12345678950', '# 2. Bedel', '- Anahtar']) {
        assert.ok(metin.includes(s), s);
    }
});

test('docx: silinmiş metin ve alan kodları alınmıyor, metin kutusu ve yorum alınıyor', async () => {
    const W = (ic) => `<w:document xmlns:w="w" xmlns:mc="mc"><w:body>${ic}</w:body></w:document>`;
    const buf = await ortuZipYaz([
        ['word/document.xml', W('<w:p><w:r><w:t>A&amp;B </w:t></w:r><w:del><w:r><w:delText>ESKİ</w:delText></w:r></w:del>' +
            '<w:r><w:instrText>HYPERLINK gizli</w:instrText></w:r><w:r><mc:AlternateContent><mc:Choice><w:txbxContent><w:p><w:r><w:t>kutu</w:t></w:r></w:p></w:txbxContent></mc:Choice>' +
            '<mc:Fallback><w:p><w:r><w:t>YEDEK</w:t></w:r></w:p></mc:Fallback></mc:AlternateContent></w:r><w:r><w:t>son</w:t></w:r></w:p>')],
        ['word/comments.xml', W('<w:p><w:r><w:t>yorum metni</w:t></w:r></w:p>')],
    ]);
    const { metin, uyarilar } = await belgeOku('x.docx', buf);
    for (const s of ['A&B', 'kutu', 'son', 'yorum metni']) assert.ok(metin.includes(s), s + ' yok: ' + metin);
    for (const s of ['ESKİ', 'gizli', 'YEDEK']) assert.ok(!metin.includes(s), s + ' var');
    assert.deepEqual(uyarilar, ['yorum']);
});

test('pdf: satır sonunda bölünen cümle birleşiyor, sütunlar karışmıyor', async () => {
    const { metin } = await belgeOku('arrendamiento.pdf', orn('arrendamiento.pdf'));
    assert.match(metin, /Calle de Alcalá 14 de Madrid/);
    assert.match(metin, /ES91 2100 0418 4502 0005 1332/);
});

test('okunamayan dosyalar açık bir nedenle reddediliyor', async () => {
    await assert.rejects(belgeOku('taranmis.pdf', orn('taranmis.pdf')), /taranmis/);
    await assert.rejects(belgeOku('a.doc', Buffer.from('x')), /uzanti/);
    await assert.rejects(belgeOku('a.docx', Buffer.from('zip değil')), /zip/);
    await assert.rejects(belgeOku('a.txt', Buffer.from('  \n ')), /bos/);
    await assert.rejects(belgeOku('a.txt', Buffer.from([65, 0, 0, 0, 66])), /ikili/);
});

test('eski Türkçe kodlamalı metin ve görünmez karakterler ada engel olmuyor', async () => {
    const eski = Buffer.from([0xDE, 0xFC, 0x6B, 0x72, 0xFC, 0x20, 0x49, 0xFE, 0xFD, 0x6B, 0x20, 0x61, 0x72, 0x61, 0x64, 0xFD]);
    assert.equal((await belgeOku('a.txt', eski)).metin, 'Şükrü Işık aradı');
    const g = await belgeOku('a.txt', Buffer.from('Dün Ada\u00a0Yılm\u200baz geldi'));
    assert.equal(maskeleMetin(g.metin).metin, 'Dün [KISI_BXT_1] geldi');
});

// ─── Maskeleme ───────────────────────────────────────────────────────────────

test('aynı kişinin yazılışları aynı numarayı alıyor', () => {
    const r = maskeleMetin('Müvekkil Ada Yılmaz geldi. Yılmaz imzaladı. ADA YILMAZ. Ada Hanım aradı.');
    assert.equal(r.metin, 'Müvekkil [KISI_BXT_1] geldi. [KISI_BXT_1B] imzaladı. [KISI_BXT_1A]. [KISI_BXT_1C] Hanım aradı.');
    assert.equal(r.gruplar.length, 1);
});

test('soyadı ortaksa kısa yazılış yanlış kişiye bağlanmıyor', () => {
    const r = maskeleMetin('Ada Yılmaz ve Mehmet Yılmaz geldi. Yılmaz imzaladı.');
    const j = r.metin.match(/\[KISI_BXT_\d+[A-Z]*\]/g);
    assert.equal(new Set(j).size, 3, r.metin);
    assert.ok(!/A\]/.test(j[2]), 'belirsiz soyadı bir kişiye bağlandı: ' + r.metin);
});

test('ikinci belgedeki aynı kişi aynı jetonu, yeni kişi yeni numarayı alıyor', () => {
    const o = new Oturum('BXT');
    maskeleMetin('Ada Yılmaz geldi.', 'tr', o);
    assert.equal(maskeleMetin('Mehmet Demir ve Ada Yılmaz geldi.', 'tr', o).metin, '[KISI_BXT_2] ve [KISI_BXT_1] geldi.');
});

test('sıradan sözcük, zayıf ada benziyor diye belge boyunca maskelenmiyor', () => {
    const r = maskeleMetin('Grant Date means the date of grant. The Date is final. Later Date applies.', 'en');
    assert.match(r.metin, /The Date is final\. Later Date applies/);
});

test('kullanıcının eklediği değer her yerde maskeleniyor, açık bıraktığı kalıyor', () => {
    const t = 'Proje Mavi Balina gizlidir. MAVİ BALİNA ekibi Ada Yılmaz ile çalışır.';
    const r = maskeleMetin(t, 'tr', new Oturum('BXT'), [{ deger: 'Mavi Balina', tur: 'DIGER' }]);
    assert.ok(!/balina/i.test(r.metin), r.metin);
    const id = r.gruplar.find((g) => g.tur === 'KISI').id;
    const a = maskeleMetin(t, 'tr', new Oturum('BXT'), [{ deger: 'Mavi Balina', tur: 'DIGER' }], new Set([id]));
    assert.match(a.metin, /Ada Yılmaz/);
});

test('jetonlar üç dilde adlandırılıyor', () => {
    for (const [d, j] of [['tr', 'KISI'], ['en', 'PERSON'], ['es', 'PERSONA']]) assert.ok(maskeleMetin('Ada Yılmaz', d).metin === `[${j}_BXT_1]`);
});

test('çözme: kaçışlı yazım tanınıyor, başka oturumun jetonu asla çözülmüyor', () => {
    const o = new Oturum('BXT');
    maskeleMetin('Ada Yılmaz ve Mehmet Demir', 'tr', o);
    assert.equal(o.coz('\\[KISI\\_BXT\\_2\\] ile [KISI_BXT_1].').metin, 'Mehmet Demir ile Ada Yılmaz.');
    const c = o.coz('[KISI_RST_1] ve [KISI_BXT_9]');
    assert.equal(c.metin, '[KISI_RST_1] ve [KISI_BXT_9]');
    assert.deepEqual(c.bilinmeyen, ['[KISI_RST_1]', '[KISI_BXT_9]']);
    assert.equal(o.coz('[MADDE_1] [Ek 2]').bilinmeyen.length, 0);
});

test('rastgele 3000 belgede bulunan hiçbir değer maskeli metinde kalmıyor', () => {
    let s = 20261222;
    const r = () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 4294967296;
    const sec = (l) => l[Math.floor(r() * l.length)];
    const ad = ['Ada', 'Mehmet', 'Ömer', 'John', 'Isabel', 'Göksu', 'Vicenta', 'Can'], soy = ['Yılmaz', 'Demir', 'Carter', 'García', 'Işık', 'O’Neill', 'Kaya'];
    for (let i = 0; i < 3000; i++) {
        const k = Array.from({ length: 1 + Math.floor(r() * 3) }, () => [sec(ad), sec(soy)]);
        const p = Array.from({ length: 3 + Math.floor(r() * 8) }, () => {
            const [a, b] = sec(k);
            return sec([`Sayın ${a} ${b}`, `${a} ${b}`, b, `${a} Hanım`, `${a} ${b}`.toLocaleUpperCase('tr'), `${a[0]}. ${b}`, 'taraflar anlaşır', '0532 123 45 67',
                'TR33 0006 1005 1978 6457 8413 26', 'Örnek Danışmanlık A.Ş.', 'Bağdat Caddesi No: 12', `Kiracı: ${a} ${b}`, `${a}\n${b}`]);
        });
        const t = `${k.map((x) => 'Sayın ' + x.join(' ')).join(', ')}. ` + p.map((x) => x + sec(['. ', ', ', '\n', ' ile '])).join('');
        const o = new Oturum('BXT'), m = maskeleMetin(t, 'tr', o);
        for (const g of m.gruplar) for (const d of [g.ana, ...g.yazilis]) if (d.length > 2) {
            const re = new RegExp('(?<![\\p{L}\\d])' + d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\d])', 'u');
            assert.ok(!re.test(m.metin.replace(/\[[A-Z_]+_BXT_\d+[A-Z]*\]/g, '¤')), `sızdı: ${d}\n${t}\n→ ${m.metin}`);
        }
        for (const [a, b] of k) for (const w of [a, b]) if (w.length > 2) assert.ok(!m.metin.includes(w), `sızdı: ${w}\n${t}\n→ ${m.metin}`);
        assert.equal(o.coz(m.metin).metin.replace(/\s+/g, ' '), t.replace(/\s+/g, ' '));
        assert.equal(m.parcalar.map((x) => x.m).join(''), t);
    }
});

test('uzun belge jeton ortasından bölünmüyor', () => {
    const t = 'x'.repeat(39990) + '[KISI_BXT_1] ' + 'y'.repeat(50000);
    const p = parcala(t);
    assert.equal(p.join('').replace(/\s/g, ''), t.replace(/\s/g, ''));
    assert.ok(p.some((x) => x.includes('[KISI_BXT_1]')));
});

// ─── Yazma ───────────────────────────────────────────────────────────────────

test('yazma: Word çıktısı geri okunabiliyor, üzerine yazılmıyor, ad temizleniyor', async () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ortu-'));
    const md = '# Başlık & <deneme>\n\nİlk **kalın** ve *eğik* söz.\n\n- bir\n- iki\n\n1.2. Madde metni\n\n| Ad | No |\n|---|---|\n| Ada | 5 |\n\nson_alt_çizgi 2 * 3';
    const y1 = await dosyaYaz(d, '../../kaçak/ad: "x"', 'docx', md);
    const y2 = await dosyaYaz(d, '../../kaçak/ad: "x"', 'docx', md);
    assert.equal(path.dirname(y1), d);
    assert.notEqual(y1, y2);
    const { metin } = await belgeOku('a.docx', fs.readFileSync(y1));
    for (const s of ['# Başlık & <deneme>', 'İlk kalın ve eğik söz.', '- bir', '1.2.\tMadde metni', 'Ad | No', 'Ada | 5', 'son_alt_çizgi 2 * 3']) assert.ok(metin.includes(s), s + '\n' + metin);
    assert.equal(dosyaAdi('CON'), 'Belge');
    assert.equal(dosyaAdi('...'), 'Belge');
});

// ─── Sözler ──────────────────────────────────────────────────────────────────

test('sunucu dışarıya bağlanan hiçbir çağrı içermiyor', () => {
    for (const f of fs.readdirSync(path.join(__dirname, 'server'))) {
        const s = fs.readFileSync(path.join(__dirname, 'server', f), 'utf8');
        // Sayfa betiği yalnızca kendi yerel sunucusuna, göreli yollarla konuşur.
        if (f === 'onay-sayfa.js') assert.ok(!/https?:|\/\/[a-z]|innerHTML|localStorage/.test(s.replace(/^\s*\/\/.*$/gm, '')), f);
        else if (f.endsWith('.js')) assert.ok(!/\bfetch\s*\(|https?\.(?:request|get)\s*\(|require\('(?:https|net|tls|dgram|dns|http2)'\)|WebSocket|XMLHttpRequest/.test(s), f);
        else assert.ok(!/(?:src|href)\s*=\s*"(?!dil\.css|belge\.css|tablet\.svg|zarf\.svg|belge-ekran\.js|onay-sayfa\.js)|<style|<script>|https?:\/\//.test(s), f);
    }
});

test('giriş dosyası nasıl yüklenirse yüklensin sunucu başlıyor', async () => {
    // Claude masaüstü sunucuyu kendi betiğinden import() ediyor; 0.1.0 orada
    // require.main koşulu yüzünden hiç başlamıyordu.
    const { spawn } = require('child_process');
    const { pathToFileURL } = require('url');
    const giris = path.join(process.env.ORTU_PAKET || __dirname, 'server', 'index.js');
    for (const args of [[giris], ['-e', `require(${JSON.stringify(giris)})`], ['--input-type=module', '-e', `await import(${JSON.stringify(pathToFileURL(giris).href)})`]]) {
        const c = spawn(process.execPath, args, { stdio: ['pipe', 'pipe', 'ignore'] });
        const y = await new Promise((ok, hata) => {
            const t = setTimeout(() => { c.kill(); hata(new Error('cevap yok: ' + args[0])); }, 5000);
            c.stdout.once('data', (d) => { clearTimeout(t); ok(String(d)); });
            c.stdin.write('{"jsonrpc":"2.0","id":0,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{}}}\n');
        });
        assert.match(y, /"serverInfo"/);
        c.stdin.end();
        await new Promise((r) => c.once('exit', r));
    }
});

test('paket tek başına yetiyor: PDF, yanında hiçbir kütüphane yokken de okunuyor', async () => {
    const { execFileSync } = require('child_process');
    execFileSync(process.execPath, [path.join(__dirname, 'paketle.js')]);
    const surum = require('./manifest.json').version;
    const z = ortuZipOku(fs.readFileSync(path.join(__dirname, '..', `ortu-belge-${surum}.mcpb`)));
    // Geçici klasör: üst klasörlerde node_modules yok.
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ortu-paket-'));
    for (const ad of z.adlar) { fs.mkdirSync(path.dirname(path.join(d, ad)), { recursive: true }); fs.writeFileSync(path.join(d, ad), await z.oku(ad)); }
    // İkinci tur: Electron yardımcı süreci gibi görünen ortam.
    for (const on of ['', "Object.defineProperty(process,'versions',{value:{...process.versions,electron:'45.7.0'}});process.type='utility';"]) {
        const c = execFileSync(process.execPath, ['-e', `${on}require(${JSON.stringify(path.join(d, 'server', 'oku.js'))}).belgeOku('a.pdf',require('fs').readFileSync(${JSON.stringify(path.join(__dirname, 'ornekler', 'arrendamiento.pdf'))})).then(b=>console.log(b.metin),e=>console.log('HATA',e.message))`],
            { encoding: 'utf8', env: { PATH: process.env.PATH }, stdio: ['ignore', 'pipe', 'ignore'] });
        assert.match(c, /Vicenta Ramírez Ortega/);
    }
});

// ─── Uçtan uca ───────────────────────────────────────────────────────────────

const iste = (url, yol, { govde = '{}', baslik = {}, yontem = 'POST', host } = {}) => new Promise((ok, hata) => {
    const u = new URL(yol, url);
    const r = http.request({ host: '127.0.0.1', port: u.port, path: u.pathname, method: yontem, headers: { 'X-Ortu': '1', 'X-Ortu-Dil': 'tr', ...(host ? { Host: host } : {}), ...baslik } }, (c) => {
        const p = []; c.on('data', (d) => p.push(d));
        c.on('end', () => { const t = Buffer.concat(p).toString(); let j; try { j = JSON.parse(t); } catch {} ok({ kod: c.statusCode, basliklar: c.headers, metin: t, j }); });
    });
    r.on('error', hata);
    r.end(yontem === 'POST' ? govde : undefined);
});

test('uçtan uca: resmi istemci, onay, yazma; protokolde ve günlükte gerçek değer yok', { timeout: 60000 }, async (t) => {
    const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
    const { StdioClientTransport } = await import('@modelcontextprotocol/sdk/client/stdio.js');
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ortu-'));
    const urlDosya = path.join(d, 'url'), cikti = path.join(d, 'cikti');
    // Tarayıcı yerine geçen komut: açılacak adresi dosyaya yazar.
    for (const k of ['open', 'xdg-open']) fs.writeFileSync(path.join(d, k), `#!/bin/sh\necho "$1" >> "${urlDosya}"\n`, { mode: 0o755 });
    const giris = process.env.ORTU_PAKET ? path.join(process.env.ORTU_PAKET, 'server', 'index.js') : path.join(__dirname, 'server', 'index.js');
    const tr = new StdioClientTransport({
        command: process.execPath, args: [giris], stderr: 'pipe',
        env: { PATH: d + path.delimiter + process.env.PATH, HOME: d, ORTU_CIKTI: cikti, ORTU_BEKLE: '400' },
    });
    let gunluk = '', akis = '';
    tr.stderr.on('data', (x) => { gunluk += x; });
    const c = new Client({ name: 'deneme', version: '1' });
    await c.connect(tr);
    const eski = tr.onmessage;
    tr.onmessage = (m, ...a) => { akis += JSON.stringify(m); return eski(m, ...a); };
    t.after(() => c.close());

    assert.match(c.getInstructions(), /never guess/);
    const { tools } = await c.listTools();
    assert.deepEqual(tools.map((x) => x.name), ['read_document', 'write_document']);
    const oku = async (a = {}) => (await c.callTool({ name: 'read_document', arguments: a })).content[0].text;
    const url = () => fs.readFileSync(urlDosya, 'utf8').trim().split('\n').at(-1);

    // Onaydan önce hiçbir şey gitmiyor.
    assert.match(await oku(), /still choosing.*"D1"/s);
    const u = url();
    assert.match(u, /^http:\/\/127\.0\.0\.1:\d+\/[0-9a-f]{48}\/$/);

    // Sayfanın kapıları.
    const s = await iste(u, './', { yontem: 'GET' });
    assert.equal(s.kod, 200);
    assert.match(s.basliklar['content-security-policy'], /default-src 'none'/);
    assert.equal(s.basliklar['cache-control'], 'no-store');
    assert.equal((await iste(u, './', { yontem: 'GET', host: 'evil.example' })).kod, 403);
    assert.equal((await iste(u, '/' + '0'.repeat(48) + '/', { yontem: 'GET' })).kod, 404);
    assert.equal((await iste(u, './secim', { baslik: { 'X-Ortu': '0' } })).kod, 403);
    assert.equal((await iste(u, './secim', { baslik: { Origin: 'https://evil.example' } })).kod, 403);

    const bozuk = await iste(u, './dosya', { govde: orn('taranmis.pdf'), baslik: { 'X-Ortu-Ad': 'Ada%20Y%C4%B1lmaz.pdf' } });
    assert.deepEqual([bozuk.kod, bozuk.j.hata], [422, 'taranmis']);
    const g = await iste(u, './dosya', { govde: orn('kira.docx'), baslik: { 'X-Ortu-Ad': encodeURIComponent('Ada Yılmaz kira.docx') } });
    assert.equal(g.kod, 200);
    assert.ok(g.j.gruplar.some((x) => x.ana === 'Göksu Bozdağ'));
    assert.match(await oku({ document: 'D1' }), /Nothing has been shared yet/);
    assert.match(await oku(), /"D1"/);        // ikinci sayfa açılmıyor
    assert.equal(fs.readFileSync(urlDosya, 'utf8').trim().split('\n').length, 1);

    const ekler = [{ deger: 'Sayaçlar', tur: 'DIGER' }];
    assert.equal((await iste(u, './secim', { govde: JSON.stringify({ acik: [], ekler }) })).kod, 200);
    assert.equal((await iste(u, './onay', { govde: JSON.stringify({ acik: [], ekler }) })).kod, 200);
    const m = await oku({ document: 'd1' });
    assert.match(m, /approved this docx document\. 15 value/);
    const jeton = /Kiracı \| (\[KISI_[A-Z]{3}_\d\])/.exec(m)[1];
    for (const x of [...GIZLI['kira.docx'], 'Sayaçlar']) assert.ok(!m.includes(x), 'sızdı: ' + x);
    await new Promise((r) => setTimeout(r, 500));
    await assert.rejects(iste(u, './', { yontem: 'GET' }));       // sayfa kapandı

    // Gerçek isimlerle dosya; sonuçta gerçek ad yok.
    const yaz = async (a) => c.callTool({ name: 'write_document', arguments: a });
    const w = await yaz({ file_name: `İhtar ${jeton}`, content: `# İhtarname\n\nSayın ${jeton}, kira bedeli ödenmemiştir.` });
    assert.ok(!w.isError);
    assert.ok(!/Bozdağ/.test(JSON.stringify(w)));
    assert.deepEqual(fs.readdirSync(cikti), ['İhtar Göksu Bozdağ.docx']);
    assert.match((await belgeOku('a.docx', fs.readFileSync(path.join(cikti, 'İhtar Göksu Bozdağ.docx')))).metin, /Sayın Göksu Bozdağ, kira/);
    const kotu = await yaz({ file_name: 'x', content: 'Sayın [KISI_ZZZ_1]' });
    assert.ok(kotu.isError && /earlier session/.test(kotu.content[0].text));
    assert.equal(fs.readdirSync(cikti).length, 1);

    // Vazgeçilen belge: içerik de adları da gitmiyor.
    assert.match(await oku(), /"D2"/);
    await iste(url(), './dosya', { govde: orn('consultancy.docx'), baslik: { 'X-Ortu-Ad': 'a.docx' } });
    await iste(url(), './vazgec');
    assert.match(await oku({ document: 'D2' }), /without sharing/);
    assert.match(await oku({ document: 'D9' }), /No document D9/);

    for (const x of [...GIZLI['kira.docx'], ...GIZLI['consultancy.docx'], 'Sayaçlar', 'kira.docx', '127.0.0.1', d]) {
        assert.ok(!akis.includes(x), 'protokolde: ' + x);
        assert.ok(!gunluk.includes(x), 'günlükte: ' + x);
    }
    await assert.rejects(c.callTool({ name: 'yok', arguments: {} }));
});
