// Örtü Belge paketi:  node paketle.js  →  ortu-belge-<sürüm>.mcpb
//
// Pakete giren dosyalar tek tek sayılıyor; testler ve örnekler dışarıda.
const fs = require('fs');
const path = require('path');
require('./server/motor.js');

const B = __dirname, KOK = path.join(B, '..');
const surum = require('./manifest.json').version;

const dosyalar = [
    ['manifest.json', path.join(B, 'manifest.json')],
    ['icon.png', path.join(B, 'icon.png')],
    ['README.md', path.join(B, 'README.md')],
    ['LICENSE', path.join(KOK, 'LICENSE')],
    ...['index.js', 'bagla.js', 'onay.js', 'onay.html', 'onay-sayfa.js', 'motor.js', 'oku.js', 'yaz.js'].map((f) => ['server/' + f, path.join(B, 'server', f)]),
    ...['dictionaries.js', 'patterns.js', 'tokenize.js', 'detect.js',
        'belge-zip.js', 'belge-oku.js', 'belge-maske.js', 'belge-yaz.js'].map((f) => ['engine/' + f, path.join(KOK, 'engine', f)]),
    ...['policy.js', 'i18n.js', 'belge-ekran.js', 'dil.css', 'belge.css', 'tablet.svg', 'zarf.svg', 'sans.woff2', 'sans-OFL.txt', 'serif.woff2', 'serif-OFL.txt'].map((f) => ['src/' + f, path.join(KOK, 'src', f)]),
    ...['pdf.min.mjs', 'pdf.worker.min.mjs', 'LICENSE'].map((f) => ['vendor/pdfjs/' + f, path.join(KOK, 'vendor', 'pdfjs', f)]),
];
const cikti = path.join(KOK, `ortu-belge-${surum}.mcpb`);
ortuZipYaz(dosyalar.map(([ad, yol]) => [ad, fs.readFileSync(yol)])).then((b) => {
    fs.writeFileSync(cikti, b);
    console.log(`${path.basename(cikti)} — ${dosyalar.length} dosya, ${(b.length / 1024).toFixed(0)} KB`);
});
