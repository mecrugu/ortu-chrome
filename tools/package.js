// Chrome Web Store paketi:  node tools/package.js
//
// Mağazaya YALNIZCA eklentinin çalışması için gereken dosyalar gider.
// node_modules, testler, koşum takımları, changelog'lar ve docs/ dışarıda
// kalır — hem paket küçülür hem inceleme yüzeyi daralır.
//
// Chrome "_" ile başlayan ad kabul etmiyor (_locales tek istisna), bu yüzden
// paketlenecek dosyalar tek tek sayılıyor, klasör süpürülmüyor.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
const CIKTI = path.join(ROOT, `ortu-${manifest.version}.zip`);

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
const bg = fs.readFileSync(path.join(ROOT, manifest.background.service_worker), 'utf8');
for (const m of bg.matchAll(/importScripts\(([^)]*)\)/g)) {
    for (const q of m[1].matchAll(/['"]\/?([^'"]+)['"]/g)) girenler.add(q[1]);
}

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

fs.rmSync(CIKTI, { force: true });
execFileSync('zip', ['-q', '-X', CIKTI, ...liste], { cwd: ROOT });

const boyut = fs.statSync(CIKTI).size;
console.log(`${path.basename(CIKTI)} — ${liste.length} dosya, ${(boyut / 1024).toFixed(1)} KB\n`);
for (const f of liste) console.log('  ' + f);
