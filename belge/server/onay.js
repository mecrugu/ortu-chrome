// Örtü Belge — yerel onay sayfası.
//
// Belgeyi Claude seçmiyor, dosya sistemine de bakmıyor: kullanıcı belgeyi bu
// sayfaya kendisi bırakıyor, neyin maskelendiğini görüyor, onaylıyor. Onaydan
// önce modele tek karakter gitmez.
//
// Sayfa yalnızca bu bilgisayarda (127.0.0.1) yayınlanıyor, adresinde
// tahmin edilemeyen bir anahtar var, onaydan sonra kapanıyor.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { belgeOku } = require('./oku.js');

const belgeBul = ortuBelgeBul, Oturum = OrtuBelgeOturum;

const SRC = [path.join(__dirname, '..', 'src'), path.join(__dirname, '..', '..', 'src')].find((d) => fs.existsSync(path.join(d, 'belge.css')));
const DOSYALAR = {
    '': ['text/html', path.join(__dirname, 'onay.html')],
    'belge.css': ['text/css', path.join(SRC, 'belge.css')],
    'dil.css': ['text/css', path.join(SRC, 'dil.css')],
    'sans.woff2': ['font/woff2', path.join(SRC, 'sans.woff2')],
    'serif.woff2': ['font/woff2', path.join(SRC, 'serif.woff2')],
    'tablet.svg': ['image/svg+xml', path.join(SRC, 'tablet.svg')],
    'zarf.svg': ['image/svg+xml', path.join(SRC, 'zarf.svg')],
    'belge-ekran.js': ['text/javascript', path.join(SRC, 'belge-ekran.js')],
    'onay-sayfa.js': ['text/javascript', path.join(__dirname, 'onay-sayfa.js')],
};
for (const d of Object.values(DOSYALAR)) d.push(fs.readFileSync(d[1]));
const EN_BUYUK = 40 * 1024 * 1024;
const OMUR = 20 * 60 * 1000;
const DILLER = ['tr', 'en', 'es'];
const TURLER = new Set(['KISI', 'KURUM', 'ADRES', 'DIGER']);

function tarayicidaAc(url) {
    // Adres kabuk üzerinden geçmiyor; argüman olarak veriliyor.
    const [k, a] = process.platform === 'darwin' ? ['open', [url]]
        : process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]]
        : ['xdg-open', [url]];
    return new Promise((ok, hata) => {
        const c = spawn(k, a, { stdio: 'ignore', detached: true });
        c.on('error', hata);
        c.on('spawn', () => { c.unref(); ok(); });
    });
}

const govdeOku = (req, sinir) => new Promise((ok, hata) => {
    const p = []; let n = 0;
    req.on('data', (d) => {
        n += d.length;
        if (n > sinir) { hata(new Error('buyuk')); req.destroy(); } else p.push(d);
    });
    req.on('end', () => ok(Buffer.concat(p)));
    req.on('error', hata);
});

/**
 * Onay sayfasını açar.
 * @returns {Promise<{sonuc: Promise<{durum:'onay'|'vazgec'|'sure'|'acilamadi'}>, url:string, tazele:Function}>}
 */
async function onayAc(oturum, { ac = tarayicidaAc } = {}) {
    const anahtar = crypto.randomBytes(24).toString('hex');
    let belge = null;          // { metin, uyarilar, tur, ad }
    let secim = { ekler: [], acik: [] };
    let dil = 'en', bitti = false, coz, gorulme = 0;
    const sonuc = new Promise((r) => { coz = r; });

    const goster = () => {
        const bul = belgeBul(belge.metin, secim.ekler);
        // Kopya üzerinde: vazgeçilen belgenin adları oturum haritasına girmez.
        const m = oturum.kopya().maskele(belge.metin, bul, dil, new Set(secim.acik));
        return ortuBelgeGorunum(m, { ...belge, ekler: secim.ekler, dil });
    };

    const bitir = (s) => {
        if (bitti) return;
        bitti = true;
        clearTimeout(sayac);
        belge = null; secim = { ekler: [], acik: [] };
        coz(s);
        // Son yanıt tarayıcıya ulaşsın diye kısa bir pay.
        setTimeout(() => { sunucu.close(); sunucu.closeAllConnections?.(); }, 400).unref();
    };

    const sunucu = http.createServer(async (req, res) => {
        const port = sunucu.address()?.port;
        const yaz = (kod, tur, govde, ek = {}) => {
            res.writeHead(kod, {
                'Content-Type': tur, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
                'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Cross-Origin-Resource-Policy': 'same-origin', ...ek,
            });
            res.end(govde);
        };
        const json = (kod, o) => yaz(kod, 'application/json; charset=utf-8', JSON.stringify(o));
        try {
            // Başka bir sitenin 127.0.0.1'e çözülen adresiyle gelmesin (DNS rebinding).
            if (req.headers.host !== `127.0.0.1:${port}`) return yaz(403, 'text/plain', '');
            const parca = req.url.split('?')[0].split('/');
            const verilen = Buffer.from(parca[1] || ''), gercek = Buffer.from(anahtar);
            if (verilen.length !== gercek.length || !crypto.timingSafeEqual(verilen, gercek)) return yaz(404, 'text/plain', '');
            const yol = parca[2] || '';
            if (req.method === 'GET' && Object.hasOwn(DOSYALAR, yol)) {
                const [tur, , icerik] = DOSYALAR[yol];
                return yaz(200, tur.startsWith('font/') ? tur : tur + '; charset=utf-8', icerik, {
                    'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
                });
            }
            // Özel başlık başka bir sayfadan ön onaysız gönderilemiyor.
            if (req.method !== 'POST' || req.headers['x-ortu'] !== '1' ||
                (req.headers.origin && req.headers.origin !== `http://127.0.0.1:${port}`)) return yaz(403, 'text/plain', '');
            if (bitti) return json(410, { hata: 'bitti' });
            if (DILLER.includes(req.headers['x-ortu-dil'])) dil = req.headers['x-ortu-dil'];
            gorulme = yol === 'kapandi' ? 0 : Date.now();
            if (yol === 'nabiz' || yol === 'kapandi') return json(200, {});
            if (yol === 'durum') return json(200, { veri: belge ? goster() : null });

            if (yol === 'dosya') {
                const ad = decodeURIComponent(req.headers['x-ortu-ad'] || '');
                const buf = await govdeOku(req, EN_BUYUK);
                const b = await belgeOku(ad, buf);
                belge = { ...b, ad };
                secim = { ekler: [], acik: [] };
                return json(200, goster());
            }
            const g = JSON.parse((await govdeOku(req, 1024 * 1024)).toString('utf8') || '{}');
            if (yol === 'vazgec') { json(200, {}); return bitir({ durum: 'vazgec' }); }
            if (!belge) return json(409, { hata: 'belge' });
            if (yol === 'secim' || yol === 'onay') {
                secim = {
                    acik: (Array.isArray(g.acik) ? g.acik : []).map(String).slice(0, 5000),
                    ekler: (Array.isArray(g.ekler) ? g.ekler : []).slice(0, 500)
                        .map((e) => ({ deger: String(e.deger || '').slice(0, 300).trim(), tur: TURLER.has(e.tur) ? e.tur : 'DIGER' }))
                        .filter((e) => e.deger.length > 1),
                };
                if (yol === 'secim') return json(200, goster());
                const bul = belgeBul(belge.metin, secim.ekler);
                const m = oturum.maskele(belge.metin, bul, dil, new Set(secim.acik));
                const s = { durum: 'onay', metin: m.metin, tur: belge.tur,
                    maskeli: m.gruplar.filter((x) => !x.acik).length, uyarilar: belge.uyarilar };
                json(200, {});
                return bitir(s);
            }
            return yaz(404, 'text/plain', '');
        } catch (e) {
            // Yalnızca bilinen kısa kodlar dönüyor; hata metni belge içeriği taşıyabilir.
            const kod = ['uzanti', 'taranmis', 'sifreli', 'bos', 'buyuk', 'uzun', 'ikili', 'docx', 'zip', 'pdf', 'pdfjs'].find((k) => e && e.message === k);
            if (!res.headersSent) json(422, { hata: kod || 'okunamadi' }); else res.end();
        }
    });
    const sayac = setTimeout(() => bitir({ durum: 'sure' }), OMUR);
    sayac.unref();
    await new Promise((ok, hata) => { sunucu.once('error', hata); sunucu.listen(0, '127.0.0.1', ok); });
    const url = `http://127.0.0.1:${sunucu.address().port}/${anahtar}/`;
    try { await ac(url); } catch { bitir({ durum: 'acilamadi' }); }
    gorulme = Date.now();
    return {
        sonuc, url,
        // Sayfa kapatıldıysa yeniden aç. Arka plandaki sekme dakikada bir haber
        // verebildiği için eşik geniş.
        async tazele() { if (!bitti && Date.now() - gorulme > 90000) { gorulme = Date.now(); await ac(url).catch(() => {}); } },
    };
}

module.exports = { onayAc, tarayicidaAc, Oturum };
