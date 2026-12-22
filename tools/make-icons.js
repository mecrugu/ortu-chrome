// Örtü — ikon üretici
//
// Bağımlılık yok: PNG'yi elle kodluyoruz (zlib Node'da hazır). Bir ikon için
// sharp/canvas kurmak, "git clone yeter, build adımı yok" sözünü bozardı.
//
// Çizim: turuncu plaka üstünde üç satır yazı, ortadaki sansür şeridiyle
// kapatılmış. Kenarlar piksele oturuyor, 16 pikselde de keskin kalıyor.

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const OUT = path.join(__dirname, '..', 'icons');
const SIZES = [16, 32, 48, 128];

// ui.js paletiyle aynı: --o-karbon, --o-turuncu.
const KARBON = [9, 9, 11];
const TURUNCU = [255, 79, 0];

function crc32(buf) {
    let c, table = [];
    for (let n = 0; n < 256; n++) {
        c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
        table[n] = c >>> 0;
    }
    let crc = 0xFFFFFFFF;
    for (const b of buf) crc = table[(crc ^ b) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
}

function png(size, pixels) {
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(size, 0);
    ihdr.writeUInt32BE(size, 4);
    ihdr[8] = 8;    // bit derinliği
    ihdr[9] = 6;    // RGBA
    const raw = Buffer.alloc(size * (size * 4 + 1));
    for (let y = 0; y < size; y++) {
        raw[y * (size * 4 + 1)] = 0;   // filtre: none
        pixels.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
    }
    return Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        chunk('IHDR', ihdr),
        chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
        chunk('IEND', Buffer.alloc(0)),
    ]);
}

function draw(size) {
    const px = Buffer.alloc(size * size * 4);
    const r = (oran) => Math.round(size * oran);
    const kutu = (x0, y0, x1, y1, [k, y, m]) => {
        for (let j = y0; j < y1; j++) {
            for (let i = x0; i < x1; i++) {
                const n = (j * size + i) * 4;
                px[n] = k; px[n + 1] = y; px[n + 2] = m; px[n + 3] = 255;
            }
        }
    };
    const ince = Math.max(2, r(0.09)), kalin = Math.max(4, r(0.25));
    const kenar = r(0.19), orta = Math.round((size - kalin) / 2);
    kutu(0, 0, size, size, TURUNCU);
    kutu(kenar, r(0.19), size - kenar, r(0.19) + ince, KARBON);          // üst satır
    kutu(r(0.08), orta, size - r(0.08), orta + kalin, KARBON);           // sansür şeridi
    kutu(kenar, size - r(0.19) - ince, r(0.6), size - r(0.19), KARBON);  // yarım kalan satır
    return px;
}

fs.mkdirSync(OUT, { recursive: true });
// Belge bağlayıcısının simgesi (Claude masaüstü 512 istiyor).
fs.writeFileSync(path.join(__dirname, '..', 'belge', 'icon.png'), png(512, draw(512)));

for (const size of SIZES) {
    const file = path.join(OUT, `icon${size}.png`);
    fs.writeFileSync(file, png(size, draw(size)));
    console.log('yazıldı', path.relative(process.cwd(), file));
}
