// Örtü — ikon üretici
//
// Bağımlılık yok: PNG'yi elle kodluyoruz (zlib Node'da hazır). Bir ikon için
// sharp/canvas kurmak, "git clone yeter, build adımı yok" sözünü bozardı.
//
// Çizim: "Yarım örtü". Ö'nün sol yarısı kâğıtta açık, sağ yarısı mürekkep
// mavisi bir örtünün altında; örtünün kenarında dikişi var. Piksel başına 8x8
// örnekle yumuşatılıyor; 16 ve 32 pikselde kenarlar piksele oturuyor ki
// küçükken de okunsun.

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const OUT = path.join(__dirname, '..', 'icons');
const SIZES = [16, 32, 48, 128];

// dil.css paletiyle aynı: --murekkep, --dikis, --kagit.
const MUREKKEP = [46, 58, 134];
const DIKIS = [133, 146, 227];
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

// Bütün ölçüler 64 birimlik kare içinde; 16 pikselde 4 birim bir piksel.
// halka: merkez, dış ve iç yarıçap. nokta: merkez ve yarıçap. dikis: iki kenarı.
function olculer(size) {
    if (size === 16) return { kose: 12, halka: [32, 40, 16, 8], nokta: [24, 12, 4.8], dikis: [32, 36] };
    if (size === 32) return { kose: 14, halka: [32, 40, 16, 8.5], nokta: [24, 13, 5], dikis: [32, 36] };
    return { kose: 14, halka: [32, 39, 16.8, 9.2], nokta: [24, 13, 4.8], dikis: [33, 37] };
}

function renk(x, y, o) {
    // Karonun yuvarlak köşesi.
    const dx = Math.max(o.kose - x, 0, x - (64 - o.kose)), dy = Math.max(o.kose - y, 0, y - (64 - o.kose));
    if (dx * dx + dy * dy > o.kose * o.kose) return null;
    if (x >= o.dikis[1]) return MUREKKEP;
    if (x >= o.dikis[0]) return DIKIS;
    const u = Math.hypot(x - o.halka[0], y - o.halka[1]);
    if (u <= o.halka[2] && u >= o.halka[3]) return MUREKKEP;
    return Math.hypot(x - o.nokta[0], y - o.nokta[1]) <= o.nokta[2] ? MUREKKEP : KAGIT;
}

function draw(size) {
    const px = Buffer.alloc(size * size * 4), o = olculer(size), N = 8;
    for (let j = 0; j < size; j++) {
        for (let i = 0; i < size; i++) {
            let dolu = 0;
            const top = [0, 0, 0];
            for (let k = 0; k < N * N; k++) {
                const r = renk((i + ((k % N) + 0.5) / N) / size * 64, (j + (Math.floor(k / N) + 0.5) / N) / size * 64, o);
                if (!r) continue;
                dolu++;
                for (let c = 0; c < 3; c++) top[c] += r[c];
            }
            if (!dolu) continue;
            const n = (j * size + i) * 4;
            for (let c = 0; c < 3; c++) px[n + c] = Math.round(top[c] / dolu);
            px[n + 3] = Math.round(255 * dolu / (N * N));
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
