// Örtü Belge — tespit motorunu yükler.
//
// Motor tarayıcı eklentisiyle aynı dosyalar. Pakette bu klasörün yanında
// (../engine), depoda bir üstte (../../engine) duruyor.
const fs = require('fs');
const path = require('path');

const kok = [path.join(__dirname, '..'), path.join(__dirname, '..', '..')]
    .find((k) => fs.existsSync(path.join(k, 'engine', 'detect.js')));
if (!kok) throw new Error('engine not found');

for (const f of ['engine/dictionaries.js', 'engine/patterns.js', 'engine/tokenize.js',
                 'engine/detect.js', 'src/policy.js', 'src/i18n.js', 'src/belge-ekran.js',
                 'engine/belge-zip.js', 'engine/belge-oku.js', 'engine/belge-maske.js', 'engine/belge-yaz.js']) {
    Object.assign(globalThis, require(path.join(kok, f)));
}
