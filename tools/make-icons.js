// Örtü — ikon üretici
//
// Bağımlılık yok: PNG'yi elle kodluyoruz (zlib Node'da hazır). Bir ikon için
// sharp/canvas kurmak, "git clone yeter, build adımı yok" sözünü bozardı.
//
// Çizim: "Örtülü Ö". Mürekkep mavisi zeminde bir halka, iki noktanın yerinde
// bir örtü. Piksel başına 8x8 örnekle yumuşatılıyor; 16 ve 32 pikselde çizgi
// biraz kalın ve kenarları piksele oturuyor ki küçükken de okunsun.

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const OUT = path.join(__dirname, '..', 'icons');
const SIZES = [16, 32, 48, 128];

// dil.css paletiyle aynı: --murekkep, --dugmeyazi.
const MUREKKEP = [46, 58, 134];
const KAGIT = [255, 255, 255];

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

// Bütün ölçüler 1 birimlik kare içinde. Büyük boylarda simgenin kendi oranları
// (20x23'lük çizim), küçüklerde elle oturtulmuş ölçüler.
function olculer(size) {
    if (size === 16) return { kose: 3 / 16, cx: 0.5, cy: 9.5 / 16, dis: 4.5 / 16, ic: 2.25 / 16, x0: 3 / 16, x1: 13 / 16, y0: 2 / 16, y1: 4 / 16, r: 0.03 };
    if (size === 32) return { kose: 7 / 32, cx: 0.5, cy: 19.5 / 32, dis: 7.5 / 32, ic: 4 / 32, x0: 8 / 32, x1: 24 / 32, y0: 6 / 32, y1: 10 / 32, r: 1.2 / 32 };
    const b = 0.62 / 23, ux = 0.5 - 10 * b, uy = 0.5 - 11.1 * b;
    return { kose: 0.22, cx: 0.5, cy: uy + 14.4 * b, dis: 8.2 * b, ic: 5 * b, x0: ux + 1.8 * b, x1: ux + 18.2 * b, y0: uy + 1.2 * b, y1: uy + 5.2 * b, r: 1.3 * b };
}
const yuvarlakta = (x, y, x0, y0, x1, y1, r) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    const dx = Math.max(x0 + r - x, 0, x - (x1 - r)), dy = Math.max(y0 + r - y, 0, y - (y1 - r));
    return dx * dx + dy * dy <= r * r;
};

function draw(size) {
    const px = Buffer.alloc(size * size * 4), o = olculer(size), N = 8;
    for (let j = 0; j < size; j++) {
        for (let i = 0; i < size; i++) {
            let zemin = 0, sekil = 0;
            for (let k = 0; k < N * N; k++) {
                const x = (i + ((k % N) + 0.5) / N) / size, y = (j + (Math.floor(k / N) + 0.5) / N) / size;
                if (!yuvarlakta(x, y, 0, 0, 1, 1, o.kose)) continue;
                zemin++;
                const u = Math.hypot(x - o.cx, y - o.cy);
                if ((u <= o.dis && u >= o.ic) || yuvarlakta(x, y, o.x0, o.y0, o.x1, o.y1, o.r)) sekil++;
            }
            if (!zemin) continue;
            const n = (j * size + i) * 4, t = sekil / zemin;
            for (let c = 0; c < 3; c++) px[n + c] = Math.round(MUREKKEP[c] + (KAGIT[c] - MUREKKEP[c]) * t);
            px[n + 3] = Math.round(255 * zemin / (N * N));
        }
    }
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
