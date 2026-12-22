// Örtü Belge — küçük ZIP okuyucu/yazıcı. docx bir ZIP; bunun için bağımlılık
// almaya değmez, Node'un kendi zlib'i yetiyor.
const zlib = require('zlib');

const SINIR = 80 * 1024 * 1024;   // açılmış tek dosya üst sınırı (zip bombası)

function zipOku(buf) {
    let i = buf.length - 22;
    const alt = Math.max(0, buf.length - 22 - 65535);
    while (i >= alt && buf.readUInt32LE(i) !== 0x06054b50) i--;
    if (i < alt || i < 0) throw new Error('zip');
    const adet = buf.readUInt16LE(i + 10);
    let p = buf.readUInt32LE(i + 16);
    const girdiler = new Map();
    for (let k = 0; k < adet; k++) {
        if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) throw new Error('zip');
        const bayrak = buf.readUInt16LE(p + 8);
        const yontem = buf.readUInt16LE(p + 10);
        const boy = buf.readUInt32LE(p + 20);
        const adBoy = buf.readUInt16LE(p + 28);
        const ekBoy = buf.readUInt16LE(p + 30);
        const notBoy = buf.readUInt16LE(p + 32);
        const yer = buf.readUInt32LE(p + 42);
        const ad = buf.toString('utf8', p + 46, p + 46 + adBoy);
        girdiler.set(ad, { yontem, boy, yer, sifreli: !!(bayrak & 1) });
        p += 46 + adBoy + ekBoy + notBoy;
    }
    return {
        adlar: [...girdiler.keys()],
        oku(ad) {
            const g = girdiler.get(ad);
            if (!g) return null;
            if (g.sifreli) throw new Error('sifreli');
            const b = g.yer + 30 + buf.readUInt16LE(g.yer + 26) + buf.readUInt16LE(g.yer + 28);
            const veri = buf.subarray(b, b + g.boy);
            if (g.yontem === 0) return Buffer.from(veri);
            if (g.yontem === 8) return zlib.inflateRawSync(veri, { maxOutputLength: SINIR });
            throw new Error('zip');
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

function zipYaz(dosyalar) {
    const govde = [], dizin = [];
    let yer = 0;
    for (const [ad, icerik] of dosyalar) {
        const isim = Buffer.from(ad, 'utf8');
        const ham = Buffer.isBuffer(icerik) ? icerik : Buffer.from(icerik, 'utf8');
        const sik = zlib.deflateRawSync(ham);
        const o = Buffer.alloc(26);
        o.writeUInt16LE(20, 0); o.writeUInt16LE(0x0800, 2); o.writeUInt16LE(8, 4);
        // Tarih alanı sabit (1980-01-01): dosyaya gereksiz iz bırakmamak için.
        o.writeUInt16LE(0, 6); o.writeUInt16LE(33, 8);
        o.writeUInt32LE(crc32(ham), 10); o.writeUInt32LE(sik.length, 14); o.writeUInt32LE(ham.length, 18);
        o.writeUInt16LE(isim.length, 22); o.writeUInt16LE(0, 24);
        const bas = Buffer.from([0x50, 0x4b, 3, 4]);
        govde.push(bas, o, isim, sik);
        const d = Buffer.alloc(16);
        d.writeUInt32LE(yer, 12);
        dizin.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), o, d.subarray(2), isim);
        yer += 4 + 26 + isim.length + sik.length;
    }
    const dz = Buffer.concat(dizin);
    const son = Buffer.alloc(22);
    son.writeUInt32LE(0x06054b50, 0);
    son.writeUInt16LE(dosyalar.length, 8); son.writeUInt16LE(dosyalar.length, 10);
    son.writeUInt32LE(dz.length, 12); son.writeUInt32LE(yer, 16);
    return Buffer.concat([...govde, dz, son]);
}

module.exports = { zipOku, zipYaz };
