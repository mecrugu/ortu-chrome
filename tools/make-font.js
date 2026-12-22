// src/sans.woff2 → src/yazi.js
//
// Eklenti sayfaları yazı tipini dosyadan alıyor. Sohbet sitesinin içinde açılan
// kart alamıyor: dosyayı siteye açmak (web_accessible_resources) her sitenin
// Örtü'nün kurulu olduğunu anlamasını sağlardı. Bu yüzden aynı dosya bir betiğin
// içinde de duruyor. Elle düzenlenmez; test ikisinin aynı olduğunu denetliyor.
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'src');
const b64 = fs.readFileSync(path.join(SRC, 'sans.woff2')).toString('base64');
fs.writeFileSync(path.join(SRC, 'yazi.js'), `// Örtü — kartın yazı tipi (Atkinson Hyperlegible Next, OFL 1.1; lisans: sans-OFL.txt)
//
// tools/make-font.js üretir, elle düzenlenmez. İçerik sans.woff2 dosyasının
// kendisi: resmi yazı tipinin Latin harfleriyle sınırlı hâli. Ağ isteği yok.

const ORTU_YAZI_VERI = '${b64}';

// Yalnızca Örtü ilk kez bir şey göstereceği zaman çağrılıyor. Ad bilerek
// farklı: site "Atkinson Hyperlegible Next" kullanıyorsa onun yazısına karışmasın.
function ortuYaziYukle() {
    if (typeof FontFace !== 'function' || !document.fonts) return;
    try {
        const ham = Uint8Array.from(atob(ORTU_YAZI_VERI), (c) => c.charCodeAt(0));
        document.fonts.add(new FontFace('Ortu Sans', ham.buffer, { weight: '400 700' }));
    } catch (_) { /* sistem yazı tipiyle devam */ }
}
`);
console.log('yazıldı src/yazi.js', (b64.length / 1024).toFixed(0) + ' KB');
