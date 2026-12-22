// Örtü Belge paketi:  node paketle.js  →  ortu-belge-<sürüm>.mcpb
//
// Pakete giren dosyalar tek tek sayılıyor; testler ve örnekler dışarıda.
const fs = require('fs');
const path = require('path');
const { zipYaz } = require('./server/zip.js');

const B = __dirname, KOK = path.join(B, '..');
const PDF = path.join(B, 'node_modules', 'pdfjs-dist');
const surum = require('./manifest.json').version;

const dosyalar = [
    ['manifest.json', path.join(B, 'manifest.json')],
    ['icon.png', path.join(B, 'icon.png')],
    ['README.md', path.join(B, 'README.md')],
    ['LICENSE', path.join(KOK, 'LICENSE')],
    ...['index.js', 'bagla.js', 'onay.js', 'onay.html', 'maske.js', 'motor.js', 'oku.js', 'yaz.js', 'zip.js'].map((f) => ['server/' + f, path.join(B, 'server', f)]),
    ...['dictionaries.js', 'patterns.js', 'tokenize.js', 'detect.js'].map((f) => ['engine/' + f, path.join(KOK, 'engine', f)]),
    ...['policy.js', 'i18n.js'].map((f) => ['src/' + f, path.join(KOK, 'src', f)]),
    ...['pdf.min.mjs', 'pdf.worker.min.mjs'].map((f) => ['vendor/pdfjs/' + f, path.join(PDF, 'legacy', 'build', f)]),
    ['vendor/pdfjs/LICENSE', path.join(PDF, 'LICENSE')],
];
const cikti = path.join(KOK, `ortu-belge-${surum}.mcpb`);
fs.writeFileSync(cikti, zipYaz(dosyalar.map(([ad, yol]) => [ad, fs.readFileSync(yol)])));
console.log(`${path.basename(cikti)} — ${dosyalar.length} dosya, ${(fs.statSync(cikti).size / 1024).toFixed(0)} KB`);
