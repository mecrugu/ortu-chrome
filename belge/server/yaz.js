// Örtü Belge — gerçek değerlerle dosya yazar: docx, md, txt.
//
// Var olan hiçbir dosyanın üzerine yazılmaz; ad doluysa sonuna numara eklenir.
require('./motor.js');
const fs = require('fs');
const path = require('path');
const os = require('os');

async function dosyaYaz(klasor, ad, bicim, metin) {
    fs.mkdirSync(klasor, { recursive: true });
    const icerik = bicim === 'docx' ? await ortuDocxYaz(metin) : Buffer.from((bicim === 'txt' ? ortuSadeMetin(metin) : metin).trim() + '\n', 'utf8');
    const kok = ortuDosyaAdi(ad);
    for (let i = 1; i < 1000; i++) {
        const yol = path.join(klasor, `${kok}${i > 1 ? ` (${i})` : ''}.${bicim}`);
        try {
            // wx: dosya varsa hata ver. Önce bakıp sonra yazmak yarışa açık.
            fs.writeFileSync(yol, icerik, { flag: 'wx', mode: 0o600 });
            return yol;
        } catch (e) { if (e.code !== 'EEXIST') throw e; }
    }
    throw new Error('ad');
}

function ciktiKlasoru() {
    const k = process.env.ORTU_CIKTI;
    // Ayar boşsa bazı sürümler "${user_config.…}" yazısını olduğu gibi veriyor.
    if (k && !k.includes('${') && path.isAbsolute(k)) return k;
    return path.join(os.homedir(), 'Downloads');
}

module.exports = { dosyaYaz, ciktiKlasoru };
