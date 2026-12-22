// Örtü — küçük ZIP okuyucu/yazıcı. docx bir ZIP; bunun için kütüphane almaya
// değmez. Sıkıştırma tarayıcının ve Node'un ortak CompressionStream'i ile,
// bu yüzden aynı dosya eklentide de Örtü Belge'de de çalışıyor.
(function (kok) {
    'use strict';

    const SINIR = 80 * 1024 * 1024;   // açılmış tek dosya üst sınırı (zip bombası)

    async function akit(veri, akis, sinir) {
        const y = akis.writable.getWriter();
        const yazma = y.write(veri).then(() => y.close());
        yazma.catch(() => { });      // hata okuma tarafından bildiriliyor
        const oku = akis.readable.getReader();
        const parca = [];
        let n = 0;
        for (;;) {
            const { done, value } = await oku.read();
            if (done) break;
            n += value.length;
            if (n > sinir) { oku.cancel().catch(() => { }); throw new Error('buyuk'); }
            parca.push(value);
        }
        await yazma;
        return birlestir(parca, n);
    }

    function birlestir(parca, n = parca.reduce((t, p) => t + p.length, 0)) {
        const out = new Uint8Array(n);
        let k = 0;
        for (const p of parca) { out.set(p, k); k += p.length; }
        return out;
    }

    /** @param {Uint8Array} buf */
    function zipOku(buf) {
        const g = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
        let i = buf.length - 22;
        const alt = Math.max(0, buf.length - 22 - 65535);
        while (i >= alt && g.getUint32(i, true) !== 0x06054b50) i--;
        if (i < alt || i < 0) throw new Error('zip');
        const adet = g.getUint16(i + 10, true);
        let p = g.getUint32(i + 16, true);
        const girdiler = new Map();
        for (let k = 0; k < adet; k++) {
            if (p + 46 > buf.length || g.getUint32(p, true) !== 0x02014b50) throw new Error('zip');
            const adBoy = g.getUint16(p + 28, true);
            girdiler.set(new TextDecoder().decode(buf.subarray(p + 46, p + 46 + adBoy)), {
                sifreli: !!(g.getUint16(p + 8, true) & 1), yontem: g.getUint16(p + 10, true),
                boy: g.getUint32(p + 20, true), yer: g.getUint32(p + 42, true),
            });
            p += 46 + adBoy + g.getUint16(p + 30, true) + g.getUint16(p + 32, true);
        }
        return {
            adlar: [...girdiler.keys()],
            async oku(ad) {
                const x = girdiler.get(ad);
                if (!x) return null;
                if (x.sifreli) throw new Error('sifreli');
                const b = x.yer + 30 + g.getUint16(x.yer + 26, true) + g.getUint16(x.yer + 28, true);
                const veri = buf.slice(b, b + x.boy);
                if (x.yontem === 0) return veri;
                if (x.yontem !== 8) throw new Error('zip');
                try { return await akit(veri, new DecompressionStream('deflate-raw'), SINIR); } catch (e) {
                    throw e.message === 'buyuk' ? e : new Error('zip');
                }
            },
        };
    }

    const TABLO = new Uint32Array(256).map((_, n) => {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        return c >>> 0;
    });
    function crc32(b) {
        let c = 0xffffffff;
        for (let i = 0; i < b.length; i++) c = TABLO[(c ^ b[i]) & 255] ^ (c >>> 8);
        return (c ^ 0xffffffff) >>> 0;
    }

    /** @param {Array<[string, string|Uint8Array]>} dosyalar @returns {Promise<Uint8Array>} */
    async function zipYaz(dosyalar) {
        const govde = [], dizin = [];
        let yer = 0, dizinBoy = 0;
        const tasi = (n, f) => { const b = new Uint8Array(n); f(new DataView(b.buffer)); return b; };
        for (const [ad, icerik] of dosyalar) {
            const isim = new TextEncoder().encode(ad);
            const ham = typeof icerik === 'string' ? new TextEncoder().encode(icerik) : new Uint8Array(icerik);
            const sik = await akit(ham, new CompressionStream('deflate-raw'), Infinity);
            const orta = tasi(26, (d) => {
                d.setUint16(0, 20, true); d.setUint16(2, 0x0800, true); d.setUint16(4, 8, true);
                // Tarih sabit (1980-01-01): dosyaya gereksiz iz bırakmamak için.
                d.setUint16(8, 33, true);
                d.setUint32(10, crc32(ham), true); d.setUint32(14, sik.length, true); d.setUint32(18, ham.length, true);
                d.setUint16(22, isim.length, true);
            });
            govde.push(tasi(4, (d) => d.setUint32(0, 0x04034b50, true)), orta, isim, sik);
            dizin.push(tasi(6, (d) => { d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); }), orta,
                tasi(14, (d) => d.setUint32(10, yer, true)), isim);
            yer += 30 + isim.length + sik.length;
            dizinBoy += 46 + isim.length;
        }
        return birlestir([...govde, ...dizin, tasi(22, (d) => {
            d.setUint32(0, 0x06054b50, true);
            d.setUint16(8, dosyalar.length, true); d.setUint16(10, dosyalar.length, true);
            d.setUint32(12, dizinBoy, true); d.setUint32(16, yer, true);
        })]);
    }

    const disa = { ortuZipOku: zipOku, ortuZipYaz: zipYaz };
    Object.assign(kok, disa);
    if (typeof module !== 'undefined' && module.exports) module.exports = disa;
})(globalThis);
