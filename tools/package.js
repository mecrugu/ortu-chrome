// Mağaza paketleri:  node tools/package.js
//
//   ortu-<sürüm>.zip          Chrome Web Store
//   ortu-firefox-<sürüm>.zip  addons.mozilla.org
//
// Kod ortak, yalnızca manifest farklı; Firefox'unki burada üretiliyor.
// Mağazaya YALNIZCA eklentinin çalışması için gereken dosyalar gider.
// node_modules, testler, koşum takımları, changelog'lar ve docs/ dışarıda
// kalır — hem paket küçülür hem inceleme yüzeyi daralır.
//
// Chrome "_" ile başlayan ad kabul etmiyor (_locales tek istisna), bu yüzden
// paketlenecek dosyalar tek tek sayılıyor, klasör süpürülmüyor.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));

// Chrome manifest'inden Firefox manifest'i. İzinler ve site listesi aynen
// kalıyor (test-invariants.js bunu denetliyor).
function firefoxManifest(m) {
    const f = structuredClone(m);
    delete f.minimum_chrome_version;
    // Firefox'ta service worker yok. background.js'in importScripts ile aldığı
    // dosyalar burada sırayla veriliyor.
    f.background = { scripts: [...arkaPlanBagimli(m), m.background.service_worker] };
    f.browser_specific_settings = {
        gecko: {
            // Mağazaya bir kez yüklendikten sonra DEĞİŞTİRİLEMEZ.
            id: 'ortu@mecrugu.github.io',
            strict_min_version: '142.0',
            // Örtü hiçbir veri toplamıyor ve göndermiyor. Mozilla bu beyanı şart koşuyor.
            data_collection_permissions: { required: ['none'] },
        },
    };
    return f;
}

function arkaPlanBagimli(m) {
    const bg = fs.readFileSync(path.join(ROOT, m.background.service_worker), 'utf8');
    return [...bg.matchAll(/importScripts\(([^)]*)\)/g)]
        .flatMap((x) => [...x[1].matchAll(/['"]\/?([^'"]+)['"]/g)].map((q) => q[1]));
}

module.exports = { firefoxManifest };
if (require.main !== module) return;

// Manifest'in adını andığı her dosya + ikonlar + diller.
const girenler = new Set(['manifest.json']);

for (const cs of manifest.content_scripts || []) for (const f of cs.js || []) girenler.add(f);
if (manifest.background && manifest.background.service_worker) girenler.add(manifest.background.service_worker);
if (manifest.action && manifest.action.default_popup) girenler.add(manifest.action.default_popup);
for (const v of Object.values((manifest.action && manifest.action.default_icon) || {})) girenler.add(v);
for (const v of Object.values(manifest.icons || {})) girenler.add(v);

// Manifest'te adı geçmeyen ama çalışma anında yüklenenler.
for (const f of ['src/popup.js', 'src/welcome.html', 'src/welcome.js',
                 'engine/compliance.js', 'src/i18n.js',
                 'src/belge.html', 'src/belge.css', 'src/dil.css', 'src/tablet.svg', 'src/zarf.svg',
                 'src/sans.woff2', 'src/sans-OFL.txt', 'src/serif.woff2', 'src/serif-OFL.txt',
                 // belge.js bunları adla yüklüyor, sayfada <script> olarak geçmiyorlar.
                 'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs', 'vendor/pdfjs/LICENSE']) girenler.add(f);

// background.js importScripts ile ne yüklüyorsa o da girmeli.
for (const f of arkaPlanBagimli(manifest)) girenler.add(f);

// popup.html ve welcome.html'in çağırdığı betikler. Yollar sayfaya göre
// göreli olabiliyor ("../engine/detect.js") ya da kök göreli ("/src/i18n.js");
// ikisi de depo köküne çevriliyor.
for (const sayfa of ['src/popup.html', 'src/welcome.html', 'src/belge.html']) {
    const h = fs.readFileSync(path.join(ROOT, sayfa), 'utf8');
    for (const m of h.matchAll(/<script src="([^"]+)"/g)) {
        const ham = m[1];
        const mutlak = ham.startsWith('/')
            ? path.join(ROOT, ham)
            : path.resolve(path.dirname(path.join(ROOT, sayfa)), ham);
        girenler.add(path.relative(ROOT, mutlak));
    }
}

for (const dil of fs.readdirSync(path.join(ROOT, '_locales'))) {
    girenler.add(`_locales/${dil}/messages.json`);
}

const liste = [...girenler].sort();
const eksik = liste.filter((f) => !fs.existsSync(path.join(ROOT, f)));
if (eksik.length) {
    console.error('Bu dosyalar yok:\n  ' + eksik.join('\n  '));
    process.exit(1);
}

function paketle(cikti, kok) {
    fs.rmSync(cikti, { force: true });
    execFileSync('zip', ['-q', '-X', cikti, ...liste], { cwd: kok });
    console.log(`${path.basename(cikti)} — ${liste.length} dosya, ${(fs.statSync(cikti).size / 1024).toFixed(1)} KB`);
}

paketle(path.join(ROOT, `ortu-${manifest.version}.zip`), ROOT);

// Firefox: aynı dosyalar geçici klasöre, üstüne kendi manifest'i.
const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'ortu-fx-'));
for (const f of liste) {
    fs.mkdirSync(path.dirname(path.join(gecici, f)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, f), path.join(gecici, f));
}
fs.writeFileSync(path.join(gecici, 'manifest.json'), JSON.stringify(firefoxManifest(manifest), null, 2) + '\n');
paketle(path.join(ROOT, `ortu-firefox-${manifest.version}.zip`), gecici);
fs.rmSync(gecici, { recursive: true });

console.log('\n' + liste.map((f) => '  ' + f).join('\n'));
