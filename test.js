// Örtü — birim testleri:  node test.js
//
// Kapsam: motor doğrulayıcıları, tespit, token round-trip, profil kapsamı,
// ayar göçü, maskeleme stilleri ve depo bütünlüğü (manifest ↔ dosyalar,
// popup.html ↔ popup.js).
//
// DOM katmanı burada test EDİLMEZ; onun için gerçek tarayıcı gerekir. Bu
// dosyanın işi, DOM'suz çalışan her şeyin doğru olduğunu ucuza garantilemek.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

Object.assign(globalThis,
    require('./engine/dictionaries.js'),
    require('./engine/patterns.js'),
    require('./engine/tokenize.js'));
const E = require('./engine/detect.js');
Object.assign(globalThis, E);
const P = require('./src/policy.js');
Object.assign(globalThis, P);

const read = (p) => fs.readFileSync(path.join(__dirname, p), 'utf8');
const detect = (text, settings) => ortuDetect(text, {
    enabled: ortuResolveEntities(settings || ORTU_DEFAULTS, ORTU_ALL_ENTITIES),
    threshold: (settings || ORTU_DEFAULTS).threshold,
});
const kinds = (findings) => new Set(findings.map(f => f.entity));

// ─── Doğrulayıcılar ──────────────────────────────────────────────────────────

test('TC kimlik sağlaması', () => {
    assert.ok(ortuValidTC('10000000146'));
    assert.ok(!ortuValidTC('11111111111'));
    assert.ok(!ortuValidTC('01234567890'), 'ilk hane 0 olamaz');
    assert.ok(!ortuValidTC('123456789'), 'kısa');
});

test('IBAN mod-97', () => {
    assert.ok(ortuValidIBAN('TR330006100519786457841326'));
    assert.ok(ortuValidIBAN('TR33 0006 1005 1978 6457 8413 26'), 'boşluklu hali de geçerli');
    assert.ok(!ortuValidIBAN('TR330006100519786457841327'));
});

test('kart numarası Luhn', () => {
    assert.ok(ortuValidLuhn('4242424242424242'));
    assert.ok(ortuValidLuhn('4242 4242 4242 4242'));
    assert.ok(!ortuValidLuhn('4242424242424243'));
});

test('vergi numarası sağlaması', () => {
    assert.ok(ortuValidVergiNo('1234567808'));
    assert.ok(!ortuValidVergiNo('1234567800'));
});

test('IPv4 aralığı', () => {
    assert.ok(ortuValidIPv4('192.168.1.55'));
    assert.ok(!ortuValidIPv4('999.1.1.1'));
});

// ─── Tespit ──────────────────────────────────────────────────────────────────

test('temiz metinde bulgu yok', () => {
    const f = detect('Bugün hava çok güzel, parkta yürüyüş yaptık ve kahve içtik.');
    assert.equal(f.length, 0);
});

test('kimliklendiriciler yakalanıyor', () => {
    const f = detect('TC 10000000146, IBAN TR330006100519786457841326, ' +
        'tel 0532 123 45 67, posta ada.yilmaz@ornek.com, IP 192.168.1.55');
    const k = kinds(f);
    for (const e of ['TC_KIMLIK', 'IBAN', 'TELEFON', 'EPOSTA', 'IP_ADRESI']) {
        assert.ok(k.has(e), e + ' bulunamadı');
    }
});

test('sağlaması tutan bulgu daha yüksek skor alır', () => {
    const iyi = detect('TC 10000000146').find(f => f.entity === 'TC_KIMLIK');
    const kotu = detect('TC 11111111111').find(f => f.entity === 'TC_KIMLIK');
    assert.ok(iyi.score > kotu.score);
});

test('sağlaması TUTMAYAN yüksek riskli biçimler yine de panele çıkar', () => {
    // Yazım hatalı bir TC ya da IBAN hâlâ kişisel veridir. Varsayılan eşiğin
    // altına düşerse kullanıcı hiç görmez ve veri sessizce sızar.
    for (const t of ['TC 11111111111', 'IBAN TR330006100519786457841327',
        'kart 4242424242424243']) {
        assert.ok(detect(t).length > 0, 'sessizce elendi: ' + t);
    }
});

test('sağlaması tutmayan gürültülü türler elenir', () => {
    // 10 haneli sipariş numarası ve sürüm numarası panelde yer kaplamamalı;
    // gürültü kullanıcıya "hepsini onayla" alışkanlığı kazandırıyor.
    assert.ok(!kinds(detect('sürüm 999.1.1.1')).has('IP_ADRESI'));
    assert.ok(!kinds(detect('sipariş 9999999999')).has('VERGI_NO'));
});

test('telefon kalıbı kart numarasının içinde eşleşmiyor', () => {
    const f = detect('kart 4242424242424243');
    assert.ok(!kinds(f).has('TELEFON'), 'kart numarası telefon diye etiketlendi');
    assert.ok(kinds(f).has('KREDI_KARTI'));
});

test('her bulgunun indisleri değeriyle birebir uyuşur', () => {
    // Bu değişmez bozulursa maskeleme metni yanlış yerden keser ve gerçek veri
    // maskeli metinde kalır. En sessiz sızıntı yolu bu.
    const orneler = [
        'Örnek Mahallesi Çınar Sokak No: 5 Düzce adresinde ikamet ediyor.',
        'Mahallesi. Örnek Mahallesi Çınar Sokak No: 5',
        'Ankara  Belediyesi  Müdürlüğü yazısı geldi',
        'Akdeniz Üniversitesi Hastanesi raporu ekte.',
        'Müvekkilim Ada Yılmaz (TC 10000000146), IBAN TR330006100519786457841326',
        'Sn. Kevork Bezciyan, 34 ABC 123, ada.yilmaz@ornek.com, 0532 123 45 67',
    ];
    for (const t of orneler) {
        for (const f of detect(t)) {
            assert.equal(t.slice(f.start, f.end), f.value, 'indis kayması: ' + f.entity);
        }
    }
});

test('maskeli metinde hiçbir gerçek değer kalmıyor', () => {
    const t = 'Müvekkilim Ada Yılmaz (TC 10000000146), IBAN TR330006100519786457841326, ' +
        'tel 0532 123 45 67, ada.yilmaz@ornek.com';
    const f = detect(t);
    const { text: masked } = ortuMask(t, f, { style: 'token', labels: ORTU_LABELS });
    for (const gizli of f.map(x => x.value)) {
        assert.ok(!masked.includes(gizli), 'sızdı: ' + gizli);
    }
});

test('ad cümle başındaki büyük harfli sözcüğe takılmıyor', () => {
    const f = detect('Müvekkilim Ada Yılmaz ile görüştüm.');
    const kisi = f.find(x => x.entity === 'KISI');
    assert.equal(kisi.value, 'Ada Yılmaz');
});

test('sözlükte olmayan ad ipucundan yakalanıyor', () => {
    const f = detect('Sn. Kevork Bezciyan aradı.');
    assert.ok(f.some(x => x.entity === 'KISI' && x.value.includes('Bezciyan')));
});

test('şehir adı kişi sayılmıyor', () => {
    const f = detect('Ankara Üniversitesi mezunuyum, İzmir merkezde oturuyorum.');
    assert.ok(!f.some(x => x.entity === 'KISI'));
    assert.ok(f.some(x => x.entity === 'YER' || x.entity === 'KURUM'));
});

test('adres bloğu tek bulgu olarak toplanıyor', () => {
    const f = detect('Örnek Mahallesi Çınar Sokak No: 5 Düzce adresinde ikamet ediyor.');
    const adres = f.filter(x => x.entity === 'ADRES');
    assert.equal(adres.length, 1);
    assert.ok(adres[0].value.includes('Çınar Sokak'));
});

test('kurum adı soldaki sözcüklerle birlikte alınıyor', () => {
    const f = detect('Akdeniz Üniversitesi Hastanesi raporu ekte.');
    const kurum = f.find(x => x.entity === 'KURUM');
    assert.equal(kurum.value, 'Akdeniz Üniversitesi Hastanesi');
});

test('çakışan bulgular teke iniyor ve uzun olan kazanıyor', () => {
    const f = detect('Örnek Mahallesi Çınar Sokak No: 5 Düzce');
    for (let i = 1; i < f.length; i++) assert.ok(f[i].start >= f[i - 1].end, 'çakışma kaldı');
});

test('eşik altındaki bulgu elenir', () => {
    const yuksek = detect('IP 192.168.1.55', { ...ORTU_DEFAULTS, threshold: 0.95 });
    assert.ok(!kinds(yuksek).has('MESLEK'));
});

// ─── Token ───────────────────────────────────────────────────────────────────

test('aynı değer aynı token\'ı alır', () => {
    const text = 'Ada Yılmaz dedi ki, Ada Yılmaz geldi.';
    const f = detect(text);
    const { text: out } = ortuTokenize(text, f, () => false);
    assert.equal(out.match(/\[KISI_1\]/g).length, 2);
    assert.ok(!out.includes('KISI_2'));
});

test('token round-trip metni geri getirir', () => {
    const text = 'Ada Yılmaz, TC 10000000146, ada.yilmaz@ornek.com';
    const f = detect(text);
    const { text: masked, map } = ortuTokenize(text, f, () => false);
    assert.ok(!masked.includes('10000000146'));
    assert.equal(ortuDecode(masked, map), text);
});

test('token adları ASCII', () => {
    assert.equal(ortuAsciiKey('TC_KIMLIK'), 'TC_KIMLIK');
    assert.equal(ortuAsciiKey('Sağlık Verisi'), 'SAGLIK_VERISI');
    const f = detect('Ada Yılmaz diyabet hastası.');
    const { text: masked } = ortuTokenize('Ada Yılmaz diyabet hastası.', f, () => false);
    assert.ok(/^[\x20-\x7e\p{L}\s.,]*$/u.test(masked));
    assert.ok(!/\[[^\]]*[çğıöşüÇĞİÖŞÜ][^\]]*\]/.test(masked), 'token içinde Türkçe karakter var');
});

test('[KISI_1] ile [KISI_11] karışmıyor', () => {
    const map = new Map([['[KISI_1]', 'Ada'], ['[KISI_11]', 'Zeynep']]);
    assert.equal(ortuDecode('[KISI_11] ve [KISI_1]', map), 'Zeynep ve Ada');
});

test('açık bırakılan bulgu maskelenmez', () => {
    const text = 'Ada Yılmaz, TC 10000000146';
    const f = detect(text);
    const tc = f.find(x => x.entity === 'TC_KIMLIK');
    const { text: out } = ortuTokenize(text, f, (i) => i === tc.index);
    assert.ok(out.includes('10000000146'), 'açık bırakılan veri metinde kalmalı');
    assert.ok(!out.includes('Ada Yılmaz'));
});

test('hasTokens yalnızca token biçimini tanır', () => {
    assert.ok(ortuHasTokens('merhaba [KISI_1]'));
    assert.ok(!ortuHasTokens('merhaba [Ada]'));
});

// ─── Profiller ───────────────────────────────────────────────────────────────

test('kapsam artan sırada: dar ⊂ dengeli ⊂ tumu', () => {
    const dar = ortuResolveEntities({ profile: 'dar' }, ORTU_ALL_ENTITIES);
    const dengeli = ortuResolveEntities({ profile: 'dengeli' }, ORTU_ALL_ENTITIES);
    const tumu = ortuResolveEntities({ profile: 'tumu' }, ORTU_ALL_ENTITIES);
    for (const e of dar) assert.ok(dengeli.has(e), e + ' dengeli profilde eksik');
    for (const e of dengeli) assert.ok(tumu.has(e), e + ' tumu profilinde eksik');
    assert.ok(dar.size < dengeli.size && dengeli.size < tumu.size);
});

test('dar profil isim ve adres maskelemez, adı bunu dürüst anlatır', () => {
    const dar = ortuResolveEntities({ profile: 'dar' }, ORTU_ALL_ENTITIES);
    assert.ok(!dar.has('KISI'));
    assert.ok(!dar.has('ADRES'));
    assert.ok(dar.has('TC_KIMLIK'));
    assert.match(ORTU_PROFILES.dar.hint, /MASKELENMEZ/);
});

test('dengeli profil zayıf niteleyicileri dışarıda bırakır', () => {
    const s = ortuResolveEntities({ profile: 'dengeli' }, ORTU_ALL_ENTITIES);
    for (const e of ORTU_WEAK_ATTRS.concat(ORTU_LOW_SIGNAL)) assert.ok(!s.has(e), e);
    assert.ok(s.has('KISI') && s.has('ADRES') && s.has('SAGLIK'));
});

test('kullanıcının kapattığı tür her profilde kapalı', () => {
    const s = ortuResolveEntities({ profile: 'tumu', disabledEntities: ['EPOSTA'] }, ORTU_ALL_ENTITIES);
    assert.ok(!s.has('EPOSTA'));
});

// ─── Ayar göçü ───────────────────────────────────────────────────────────────

test('eski profil adları taşınır', () => {
    assert.equal(ortuMigrate({ profile: 'guvenli' }).profile, 'dengeli');
    assert.equal(ortuMigrate({ profile: 'hepsi' }).profile, 'tumu');
    assert.equal(ortuMigrate({ profile: 'yok-böyle-bir-şey' }).profile, 'dengeli');
});

test('eski tek "mode" alanı yapıştırmaya taşınır', () => {
    const s = ortuMigrate({ mode: 'sessiz' });
    assert.equal(s.pasteMode, 'sessiz');
    assert.equal(s.mode, undefined);
});

test('tanımsız gönderim kapısı EN GÜVENLİ değerle açılır', () => {
    // Sessizce kapalı kalırsa kullanıcı korunduğunu sanır; bu kabul edilemez.
    assert.equal(ortuMigrate({}).sendMode, 'sor');
    assert.equal(ortuMigrate({ sendMode: 'saçma' }).sendMode, 'sor');
});

test('bozuk değerler varsayılana döner', () => {
    const s = ortuMigrate({ threshold: 9, minLength: -3, disabledEntities: 'x', perSite: 5, style: 'yok' });
    assert.equal(s.threshold, ORTU_DEFAULTS.threshold);
    assert.equal(s.minLength, ORTU_DEFAULTS.minLength);
    assert.deepEqual(s.disabledEntities, []);
    assert.deepEqual(s.perSite, {});
    assert.equal(s.style, 'token');
});

test('göç saf: girdiyi değiştirmez', () => {
    const input = { profile: 'guvenli' };
    ortuMigrate(input);
    assert.equal(input.profile, 'guvenli');
});

test('göç iç içe nesneleri paylaştırmaz', () => {
    // ORTU_DEFAULTS sığ yayılıyor. Kopyalanmazsa ayarı olmayan her çağrı AYNI
    // perSite nesnesini alır ve bir sitede yapılan kapatma her yere sızar.
    const a = ortuMigrate({});
    const b = ortuMigrate({});
    a.perSite['claude.ai'] = false;
    a.disabledEntities.push('EPOSTA');
    assert.deepEqual(b.perSite, {});
    assert.deepEqual(b.disabledEntities, []);
    assert.deepEqual(ORTU_DEFAULTS.perSite, {});
});

// ─── Koruma özeti ────────────────────────────────────────────────────────────

test('koruma özeti her durumu ayırt eder', () => {
    assert.equal(ortuProtectionSummary({ enabled: false }).level, 'kapali');
    assert.equal(ortuProtectionSummary({ sendMode: 'kapali', pasteMode: 'kapali' }).level, 'kapali');
    assert.equal(ortuProtectionSummary({ sendMode: 'sor', pasteMode: 'kapali' }).level, 'kismi');
    assert.equal(ortuProtectionSummary({ sendMode: 'kapali', pasteMode: 'sor' }).level, 'kismi');
    assert.equal(ortuProtectionSummary({}).level, 'tam');
    assert.match(ortuProtectionSummary({ sendMode: 'otomatik' }).text, /otomatik/);
});

test('yalnızca yapıştırma açıkken uyarı açık sözlü', () => {
    const t = ortuProtectionSummary({ sendMode: 'kapali', pasteMode: 'sor' }).text;
    assert.match(t, /denetlenmiyor/);
});

// ─── Site kapsamı ────────────────────────────────────────────────────────────

test('host ayrıştırma', () => {
    assert.equal(ortuHostOf('https://www.perplexity.ai/search?q=1'), 'perplexity.ai');
    assert.equal(ortuHostOf('bozuk'), '');
});

test('site açık/kapalı ve üst alan adı mirası', () => {
    const s = { ...ORTU_DEFAULTS, perSite: { 'claude.ai': false, 'google.com': false } };
    assert.ok(!ortuSiteEnabled(s, 'claude.ai'));
    assert.ok(!ortuSiteEnabled(s, 'gemini.google.com'), 'üst alan adı kaydı miras alınmalı');
    assert.ok(ortuSiteEnabled(s, 'chatgpt.com'));
    assert.ok(!ortuSiteEnabled({ ...s, enabled: false }, 'chatgpt.com'), 'ana şalter her şeyi kapatır');
});

// ─── Karışma kararı ──────────────────────────────────────────────────────────

test('kısa metne karışılmaz ama eşik sızıntı yapmaz', () => {
    assert.ok(!ortuShouldIntercept('abc', [{}], ORTU_DEFAULTS));
    // minLength en kısa kimliklendiriciden büyük olmamalı: "a@b.co" 6 karakter.
    assert.ok(ORTU_DEFAULTS.minLength <= 6);
    const kisa = 'a@b.co';
    assert.ok(ortuShouldIntercept(kisa, detect(kisa), ORTU_DEFAULTS));
});

test('bulgu yoksa karışılmaz', () => {
    assert.ok(!ortuShouldIntercept('uzun ama temiz bir cümle', [], ORTU_DEFAULTS));
});

// ─── Özet ────────────────────────────────────────────────────────────────────

test('özet gruplaması ve kısa metin', () => {
    const text = 'Ada Yılmaz ve Mehmet Demir, TC 10000000146';
    const s = ortuSummarize(detect(text), ORTU_LABELS);
    assert.equal(s.total, 3);
    assert.equal(s.groups[0].label, 'Kişi');
    assert.equal(s.groups[0].count, 2);
    assert.match(ortuGroupText(s.groups, 1), /^2 Kişi \+1$/);
});

// ─── Maskeleme stilleri ──────────────────────────────────────────────────────

test('üç stil de veriyi metinden çıkarır', () => {
    const text = 'Ada Yılmaz, TC 10000000146';
    const f = detect(text);
    for (const style of Object.keys(ORTU_STYLES)) {
        const { text: out } = ortuMask(text, f, { style, labels: ORTU_LABELS });
        assert.ok(!out.includes('10000000146'), style + ' sızdırdı');
        assert.ok(!out.includes('Ada Yılmaz'), style + ' sızdırdı');
    }
});

test('etiket stili okunur, yıldız stili tür sızdırmaz', () => {
    const text = 'Ada Yılmaz geldi';
    const f = detect(text);
    assert.match(ortuMask(text, f, { style: 'etiket', labels: ORTU_LABELS }).text, /<Kişi>/);
    assert.match(ortuMask(text, f, { style: 'yildiz' }).text, /^\*+ geldi$/);
});

test('yalnızca token stili geri çevrilebilir harita üretir', () => {
    const text = 'Ada Yılmaz geldi';
    const f = detect(text);
    assert.ok(ortuMask(text, f, { style: 'token' }).map.size > 0);
    assert.equal(ortuMask(text, f, { style: 'etiket' }).map.size, 0);
    assert.equal(ortuMask(text, f, { style: 'yildiz' }).map.size, 0);
});

test('yıldız maskesi uzunluk sızdırmaz', () => {
    assert.equal(ortuStarMask('a'.repeat(60)).length, 12);
    assert.ok(ortuStarMask('ab').length >= 3);
});

// ─── Depo bütünlüğü ──────────────────────────────────────────────────────────

const manifest = JSON.parse(read('manifest.json'));
const pkg = JSON.parse(read('package.json'));

test('manifest ile package.json sürümleri aynı', () => {
    assert.equal(manifest.version, pkg.version);
});

test('manifest\'te adı geçen her dosya var', () => {
    const files = [
        manifest.background.service_worker,
        manifest.action.default_popup,
        ...manifest.content_scripts[0].js,
        ...Object.values(manifest.icons),
    ];
    for (const f of files) assert.ok(fs.existsSync(path.join(__dirname, f)), f + ' yok');
});

test('content script document_start ve tek çerçevede', () => {
    const cs = manifest.content_scripts[0];
    // Sayfa kendi Enter dinleyicisini kaydetmeden önce kaydolmak zorundayız.
    assert.equal(cs.run_at, 'document_start');
    assert.equal(cs.all_frames, false);
});

test('<all_urls> istenmiyor', () => {
    const perms = JSON.stringify(manifest.host_permissions);
    assert.ok(!perms.includes('<all_urls>'));
    assert.ok(manifest.host_permissions.every(p => p.startsWith('https://')));
});

test('yükleme sırası bağımlılıkları karşılıyor', () => {
    const js = manifest.content_scripts[0].js;
    const at = (f) => js.indexOf(f);
    assert.ok(at('engine/dictionaries.js') < at('engine/detect.js'));
    assert.ok(at('engine/patterns.js') < at('engine/detect.js'));
    assert.ok(at('src/policy.js') < at('src/ui.js'));
    assert.ok(at('src/ui.js') < at('src/content.js'));
});

test('service worker ile manifest aynı dosya listesini kullanıyor', () => {
    // Dinamik kayıt eksik dosyayla yapılırsa ek sitelerde eklenti sessizce ölür.
    const bg = read('src/background.js');
    for (const f of manifest.content_scripts[0].js) assert.ok(bg.includes(f), f + ' background.js listesinde yok');
});

// ─── Gizlilik denetimleri ────────────────────────────────────────────────────

test('panel KAPALI shadow root içinde', () => {
    // Açık root olsaydı sayfa panelde görünen kişisel veriyi okuyabilirdi.
    assert.match(read('src/ui.js'), /attachShadow\(\{\s*mode:\s*'closed'\s*\}\)/);
});

test('şifre alanına dokunulmuyor', () => {
    assert.match(read('src/content.js'), /type === 'password'/);
});

test('hiçbir kaynak dosya konsola yazmıyor', () => {
    // Konsol, kişisel verinin en kolay sızdığı yer; tools/ dışında yasak.
    for (const f of ['src/content.js', 'src/ui.js', 'src/policy.js', 'src/popup.js',
        'src/background.js', 'engine/detect.js', 'engine/tokenize.js']) {
        assert.ok(!/console\.(log|warn|error|info|debug)/.test(read(f)), f + ' konsola yazıyor');
    }
});

test('ağ isteği yapan çağrı yok', () => {
    for (const f of ['src/content.js', 'src/ui.js', 'src/policy.js', 'src/popup.js',
        'src/background.js', 'engine/detect.js']) {
        assert.ok(!/\bfetch\(|XMLHttpRequest|navigator\.sendBeacon/.test(read(f)), f + ' ağ isteği içeriyor');
    }
});

test('kalıcı depoya yalnızca ayar, sayaç ve ek site yazılıyor', () => {
    const src = read('src/background.js') + read('src/content.js') + read('src/popup.js');
    const keys = [...src.matchAll(/storage\.local\.set\(\{\s*([A-Za-z]+)/g)].map(m => m[1]);
    for (const k of keys) {
        // auditLog 0.3.0'te eklendi: kullanıcının açıkça açtığı, İÇERİK
        // BARINDIRMAYAN kurumsal denetim kaydı. İçerik taşımadığı
        // test-compliance.js içindeki ayrı bir testle doğrulanıyor.
        assert.ok(['settings', 'maskedTotal', 'extraSites', 'auditLog'].includes(k),
            'beklenmeyen kalıcı anahtar: ' + k);
    }
});

test('token haritası oturum belleğinde tutuluyor', () => {
    const bg = read('src/background.js');
    assert.match(bg, /storage\.session\.set/);
    assert.ok(!/storage\.local\.set\(\{\s*\[?mapKey/.test(bg), 'harita diske yazılıyor');
});

// ─── Popup bütünlüğü ─────────────────────────────────────────────────────────

test('popup.js\'in aradığı her id popup.html\'de var', () => {
    const html = read('src/popup.html');
    const js = read('src/popup.js');
    const ids = new Set([...js.matchAll(/\$\('([A-Za-z]+)'\)/g)].map(m => m[1]));
    for (const id of ids) assert.ok(html.includes('id="' + id + '"'), 'eksik id: ' + id);
});

test('popup [hidden] kuralını yazar stiliyle geri getiriyor', () => {
    // .row { display: flex } tarayıcının [hidden] kuralını eziyor; bu satır
    // olmadan gizlenmesi gereken alanlar her zaman görünür.
    assert.match(read('src/popup.html'), /<link rel="stylesheet" href="dil\.css">/);
    assert.match(read('src/dil.css'), /\[hidden\]\s*\{\s*display:\s*none\s*!important/);
});

test('popup gerekli betikleri doğru sırada yüklüyor', () => {
    const html = read('src/popup.html');
    const order = ['dictionaries.js', 'patterns.js', 'detect.js', 'tokenize.js', 'policy.js', 'popup.js'];
    let pos = -1;
    for (const f of order) {
        const at = html.indexOf(f);
        assert.ok(at > pos, f + ' yanlış sırada');
        pos = at;
    }
});

test('arayüz metinlerinde tire yerine düzgün noktalama', () => {
    // Uzun tire, kopyalanan metinde ve ekran okuyucuda sorun çıkarıyordu.
    const ui = read('src/ui.js');
    const texts = [...ui.matchAll(/el\('[a-z]+', [^,]+, '([^']*)'\)/g)].map(m => m[1]);
    for (const t of texts) assert.ok(!t.includes('--'), 'çift tire: ' + t);
});

// ─── Gizlilik politikasının iddialarını koruyan testler ──────────────────────
//
// PRIVACY.md "Örtü hiçbir ağ isteği yapmaz" diyor ve mağaza formundaki
// "hiçbir veri toplanmıyor" beyanı buna dayanıyor. Bir iddia ne kadar
// güçlüyse testle korunması o kadar gerekli: yarın eklenen tek bir fetch
// satırı politikayı sessizce yanlış hâle getirir ve bunu kimse fark etmez.

const ORTU_JS = () => {
    const out = [];
    for (const d of ['src', 'engine']) {
        for (const f of fs.readdirSync(path.join(__dirname, d))) {
            if (f.endsWith('.js')) out.push(d + '/' + f);
        }
    }
    return out;
};

// Yorumlar ayıklanıyor: bu dosyalarda ağ API'lerinden KAÇINILDIĞINI anlatan
// yorumlar var ve onlar ihlal değil.
const ortuYorumsuz = (src) => src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');

test('yayımlanan hiçbir dosyada ağ çağrısı yok', () => {
    const yasak = [
        [/\bfetch\s*\(/, 'fetch()'],
        [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
        [/\bWebSocket\b/, 'WebSocket'],
        [/\bEventSource\b/, 'EventSource'],
        [/\bsendBeacon\s*\(/, 'sendBeacon()'],
        [/importScripts\s*\(\s*['"`]https?:/, 'uzaktan importScripts'],
    ];
    const ihlal = [];
    for (const f of ORTU_JS()) {
        const src = ortuYorumsuz(read(f));
        for (const [re, ad] of yasak) if (re.test(src)) ihlal.push(f + ' → ' + ad);
    }
    assert.deepEqual(ihlal, [], 'ağ çağrısı bulundu — PRIVACY.md yanlış olur:\n  ' + ihlal.join('\n  '));
});

test('popup uzak kaynak yüklemiyor', () => {
    const html = read('src/popup.html').replace(/<!--[\s\S]*?-->/g, '');
    assert.ok(!/https?:\/\//.test(html), 'popup.html uzak bir adres içeriyor');
});

test('eklenti sayfalarında dışarı bağlantı güvenlik kuralıyla kapalı', () => {
    const csp = JSON.parse(read('manifest.json')).content_security_policy.extension_pages;
    for (const k of ["connect-src 'none'", "script-src 'self'", "object-src 'none'"]) assert.ok(csp.includes(k), k);
});

test('paketteki pdf.js, Mozilla\'nın yayımladığı dosyanın aynısı', () => {
    // pdfjs-dist 5.4.624, legacy/build. Sürüm yükseltilince özetler de değişir;
    // elle dokunulmuş bir kütüphane fark edilmeden pakete girmesin.
    const ozet = (f) => require('crypto').createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'vendor/pdfjs', f))).digest('hex');
    assert.equal(ozet('pdf.min.mjs'), '246b088f414359637e6403753a1e815caa4bd20e9c645be4b5ef4c89f405aafa');
    assert.equal(ozet('pdf.worker.min.mjs'), '88b29a656ecf0b104c2ef1b620be099c523be2a57f27fbb8a42bdac6b8c9a4c0');
});

test('belge sayfası: betikler yerinde, satır içi betik yok, aranan her id var', () => {
    const html = read('src/belge.html');
    const betikler = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => path.join('src', m[1]));
    assert.equal((html.match(/<script/g) || []).length, betikler.length, 'satır içi betik var');
    for (const b of betikler) assert.ok(fs.existsSync(path.join(__dirname, b)), b);
    // Maskeleme modülü yüklenirken sözlükleri ve karar katmanını kullanıyor.
    const sira = (f) => betikler.indexOf(f);
    assert.ok(sira('engine/dictionaries.js') < sira('engine/belge-maske.js') && sira('src/policy.js') < sira('engine/belge-maske.js'));
    for (const f of ['src/belge.js', 'src/belge-ekran.js']) {
        for (const m of read(f).matchAll(/\$\('([a-zA-Z]+)'\)/g)) assert.ok(html.includes('id="' + m[1] + '"'), f + ': ' + m[1]);
    }
});

test('belge metni sayfaya hiçbir zaman HTML olarak yazılmıyor', () => {
    for (const f of ['src/belge.js', 'src/belge-ekran.js']) assert.ok(!/innerHTML|insertAdjacentHTML|outerHTML|document\.write/.test(ortuYorumsuz(read(f))), f);
});

test('sohbette çözme, belge jetonlarını da tanıyor', () => {
    for (const j of ['[KISI_1]', '[KISI_BXT_1]', '[KISI_BXT_1A]', '[PERSON_BXT_12AB]']) assert.ok(ortuHasTokens('Sayın ' + j), j);
    const h = new Map([['[KISI_BXT_1]', 'Ada Yılmaz'], ['[KISI_BXT_1A]', 'Yılmaz'], ['[KISI_BXT_11]', 'Can']]);
    assert.equal(ortuDecode('[KISI_BXT_1A], [KISI_BXT_11], [KISI_BXT_1]', h), 'Yılmaz, Can, Ada Yılmaz');
});

test('belgelerdeki site sayısı manifest ile aynı', () => {
    // Site eklenip belge güncellenmezse mağaza beyanı yanlış olur.
    const n = (JSON.parse(read('manifest.json')).host_permissions || []).length;
    for (const dosya of ['PRIVACY.md', 'STORE-LISTING.md']) {
        assert.ok(read(dosya).includes(n + ' yapay zeka sitesi'),
            `${dosya} "${n} yapay zeka sitesi" demiyor (manifestte ${n} site var)`);
    }
});

test('gizlilik politikası güncel sürümü gösteriyor', () => {
    const v = JSON.parse(read('manifest.json')).version;
    assert.ok(read('PRIVACY.md').includes('**Sürüm:** ' + v),
        'PRIVACY.md sürümü manifest ile uyuşmuyor (manifest: ' + v + ')');
});

test('yayımlanan gizlilik sayfası üç dilde de güncel sürümü gösteriyor', () => {
    // Mağazaya verilen URL bu sayfa. Sürüm geride kalırsa kullanıcı eski
    // politikayı okur; üç dil ayrı ayrı denetleniyor çünkü biri unutulabilir.
    const v = JSON.parse(read('manifest.json')).version;
    const sayfa = read('docs/index.html');
    for (const kalip of ['Sürüm ' + v, 'Version ' + v, 'Versión ' + v]) {
        assert.ok(sayfa.includes(kalip), 'docs/index.html "' + kalip + '" demiyor');
    }
});

test('yayımlanan gizlilik sayfası dış kaynak yüklemiyor', () => {
    // Politikanın kendisi "hiçbir ağ isteği yok" diyor; onu anlatan sayfanın
    // bir CDN'den yazı tipi çekmesi çelişki olurdu.
    const sayfa = read('docs/index.html').replace(/<!--[\s\S]*?-->/g, '');
    const uzak = sayfa.match(/(?:src|href)\s*=\s*["']https?:\/\/[^"']+/g) || [];
    assert.deepEqual(uzak, [], 'uzak kaynak: ' + uzak.join(', '));
});

// ─── İlk açılış sayfası ──────────────────────────────────────────────────────

test('welcome.js\'in aradığı her id welcome.html\'de var', () => {
    const html = read('src/welcome.html');
    const js = read('src/welcome.js');
    const idler = new Set([...js.matchAll(/\$\('([a-zA-Z]+)'\)/g)].map(m => m[1]));
    for (const id of idler) {
        assert.ok(html.includes('id="' + id + '"'), 'welcome.html\'de yok: ' + id);
    }
});

test('welcome.html gerekli betikleri doğru sırada yüklüyor', () => {
    const html = read('src/welcome.html');
    const sira = [...html.matchAll(/<script src="\/([^"]+)"/g)].map(m => m[1]);
    const beklenen = ['src/i18n.js', 'engine/dictionaries.js', 'engine/patterns.js',
        'engine/tokenize.js', 'engine/detect.js', 'src/policy.js', 'src/welcome.js'];
    assert.deepEqual(sira, beklenen, 'betik sırası motorun yüklenme sırasına uymuyor');
});

test('koruma özeti siteye bakar: site kapalıysa "korunuyor" demez', () => {
    // Popup, Örtü'nün kapalı olduğu Gemini'de bile "Yapıştırma ve gönderim
    // korunuyor" yazıyordu; sorun iki oturum boyunca bu yüzden bulunamadı.
    const s = { ...ORTU_DEFAULTS, perSite: { 'gemini.google.com': false } };
    assert.equal(ortuProtectionSummary(s, { host: 'chatgpt.com', kapsamda: true }).level, 'tam');
    assert.equal(ortuProtectionSummary(s, { host: 'gemini.google.com', kapsamda: true }).key, 'status.siteOff');
    assert.equal(ortuProtectionSummary(s, { host: 'ornek.com', kapsamda: false }).key, 'status.notCovered');
    assert.equal(ortuProtectionSummary({ ...s, enabled: false }, { host: 'gemini.google.com' }).key, 'status.off');
});

test('token numarası önceki haritadan ve metindeki token\'lardan sürer', () => {
    const maskele = (t, onceki) => ortuMask(t, detect(t), { onceki });
    const ilk = maskele('Müvekkilim Ada Yılmaz geldi');
    const ikinci = maskele('Müvekkilim Elif Demir geldi', ilk.map);
    assert.match(ikinci.text, /\[KISI_2\]/);
    // Haritada olmasa da metinde duran bir token'ın numarası doludur.
    assert.match(maskele('[KISI_4] ile müvekkilim Elif Demir geldi').text, /^\[KISI_4\].*\[KISI_5\]/);
});

test('token adları seçili dilde, ASCII, benzersiz ve geri çevrilebilir', () => {
    const { ortuTokenNames } = require('./src/i18n.js');
    const { ortuDecode, ortuAsciiKey } = require('./engine/tokenize.js');
    const t = 'Müvekkilim Ada Yılmaz, TC 10000000146, tel 0532 123 45 67, ada@ornek.com, ' +
        'Çınar Sokak No: 5 Düzce, IBAN TR330006100519786457841326, 2024/1234 E.';
    const hepsi = { ...ORTU_DEFAULTS, profile: 'tumu' };
    for (const dil of ['tr', 'en', 'es']) {
        const adlar = ortuTokenNames(dil);
        const son = ORTU_ALL_ENTITIES.map((e) => adlar[e] || ortuAsciiKey(e));
        assert.equal(new Set(son).size, son.length, dil + ': iki tür aynı adı paylaşıyor');
        for (const a of son) assert.match(a, /^[A-Z][A-Z0-9_]*[A-Z]$/, dil + ': ' + a);
        const m = ortuMask(t, detect(t, hepsi), { adlar });
        assert.equal(ortuDecode(m.text, m.map), t);
        // İkinci geçiş token'ları yeni veri sanmamalı.
        assert.equal(ortuMask(m.text, detect(m.text, hepsi), { adlar }).text, m.text, dil);
    }
    assert.match(ortuMask(t, detect(t), { adlar: ortuTokenNames('en') }).text, /\[PERSON_1\].*\[TURKISH_ID_1\]/);
});

test('maskeli metnin dilimleri birleşince metnin kendisi çıkar', () => {
    const t = 'Müvekkilim Ada Yılmaz, TC 10000000146, tel 0532 123 45 67.';
    const f = detect(t);
    for (const style of Object.keys(ORTU_STYLES)) {
        for (const kept of [[], [0], f.map((_, i) => i)]) {
            const m = ortuMask(t, f, { style, kept });
            assert.equal(m.parcalar.map((p) => p.metin).join(''), m.text);
        }
    }
});

// ─── Örtü dili ───────────────────────────────────────────────────────────────
//
// Palet iki yerde duruyor: sayfaların ortak dosyası (dil.css) ve sitenin içinde
// açılan kart (ui.js). Kart dosyayı yükleyemiyor, çünkü siteye dosya açılmıyor.

const CSS_DOSYALARI = ['src/ui.js', 'src/dil.css', 'src/popup.html', 'src/welcome.html', 'src/belge.css'];
const paletler = (dosya, on) => {
    const css = read(dosya).replace(/\/\*[\s\S]*?\*\//g, '');
    const [acik, koyu] = dosya === 'src/ui.js'
        ? [css.match(/\.backdrop, \.badge, \.toast \{([^}]+)\}/)[1], css.match(/\n    \.koyu \{([^}]+)\}/)[1]]
        : [css.match(/\n:root \{([^}]+)\}/)[1], css.match(/prefers-color-scheme: dark\) \{\s*:root \{([^}]+)\}/)[1]];
    return [acik, koyu].map((b) => Object.fromEntries([...b.matchAll(/--([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})\b/g)]
        .map((m) => [m[1].replace(on, ''), m[2].toUpperCase()])));
};

test('kartın paleti sayfalarınkiyle aynı, açıkta da koyuda da', () => {
    const [ua, uk] = paletler('src/ui.js', /^o-/), [da, dk] = paletler('src/dil.css', /^$/);
    assert.deepEqual(ua, da);
    assert.deepEqual(uk, dk);
    assert.deepEqual(Object.keys(ua).sort(), Object.keys(uk).sort(), 'koyu palette eksik renk var');
});

test('arayüz renkleri okunur: metin/zemin kontrastı en az 4,5', () => {
    const isik = (h) => {
        const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
            .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const oran = (a, b) => {
        const [x, y] = [isik(a), isik(b)].sort((m, n) => n - m);
        return (x + 0.05) / (y + 0.05);
    };
    // Metin yalnızca bu zeminlerin üstünde duruyor; hiçbiri yarı saydam değil.
    const ciftler = [
        ['metin', 'kagit'], ['metin', 'masa'], ['metin', 'secili'], ['kursun', 'kagit'], ['kursun', 'masa'], ['kursun', 'secili'],
        ['murekkep', 'kagit'], ['murekkep', 'masa'], ['murekkep', 'secili'], ['dugmeyazi', 'murekkep'], ['dugmeyazi', 'murekkep2'],
        ['ortuyazi', 'ortu'], ['bloknotyazi', 'bloknot'], ['bloknotyazi', 'masa'], ['kalem', 'kagit'], ['kalem', 'kalemzemin'],
    ];
    for (const [ad, v] of paletler('src/dil.css', /^$/).map((v, i) => [i ? 'koyu' : 'açık', v])) {
        for (const [on, arka] of ciftler) {
            assert.ok(v[on] && v[arka], ad + ': tanımsız renk ' + on + '/' + arka);
            assert.ok(oran(v[on], v[arka]) >= 4.5, `${ad}: ${on} / ${arka} = ${oran(v[on], v[arka]).toFixed(2)}`);
        }
    }
});

test('Örtü dilinin kuralları: bağıran harf, daktilo yazısı, bulanık gölge ve palet dışı renk yok', () => {
    for (const dosya of CSS_DOSYALARI) {
        const ham = read(dosya).replace(/\/\*[\s\S]*?\*\//g, '');
        const css = dosya.endsWith('.html') ? ham.match(/<style>([\s\S]*?)<\/style>/)[1]
            : dosya === 'src/ui.js' ? ham.match(/const CSS = `([\s\S]*?)`;/)[1] : ham;
        // Büyük harfe çevirme Türkçe ve İngilizce karışınca "SETTİNGS" üretiyor.
        assert.ok(!/text-transform/.test(css), dosya + ': büyük harf dönüşümü');
        assert.ok(!/monospace|gradient\(|backdrop-filter|filter:/.test(css), dosya + ': dile ait olmayan süs');
        for (const m of css.matchAll(/box-shadow:\s*([^;}]+)/g)) {
            assert.match(m[1].trim(), /^inset 0 (0 0 1px|-2px 0) \S+$/, `${dosya}: gölge ${m[1]}`);
        }
        // Renk yalnızca palet tanımında yazılıyor, kuralların içinde değil.
        const kurallar = css.replace(/--[a-z0-9-]+:\s*[^;]+;/g, '');
        assert.deepEqual(kurallar.match(/#[0-9A-Fa-f]{3,8}\b(?=[\s;,)}])/g) || [], [], dosya + ': palet dışı renk');
    }
});

test('örtülü ile açık yalnızca renkle ayrılmıyor', () => {
    // Renk görmeyen kullanıcı da neyin açık gideceğini görebilmeli.
    for (const dosya of ['src/ui.js', 'src/dil.css']) {
        const css = read(dosya);
        const kural = (s) => css.slice(css.indexOf(s)).match(/\{([^}]+)\}/)[1];
        assert.match(kural('.kapak {'), /box-shadow: inset 0 -2px 0/, dosya + ': dikiş çizgisi');
        assert.ok(!/box-shadow/.test(kural('.ort.acik {')), dosya + ': açık kelimede dikiş olmamalı');
    }
});

test('popup her koruma durumunu tanıyor; korunmuyorken sıradan görünmüyor', () => {
    const css = read('src/popup.html');
    // Popup'a gelebilen her durum ya "tam" ya da burada ayrıca gösterilenlerden biri.
    const seviyeler = new Set([...read('src/policy.js').matchAll(/level: '(\w+)'/g)].map((m) => m[1]));
    assert.deepEqual([...seviyeler].sort(), ['disarida', 'kapali', 'kismi', 'tam']);
    for (const s of ['disarida', 'kapali', 'kismi']) assert.match(css, new RegExp('\\.durum\\.' + s + '\\b'), s);
});

test('simge: yarım örtü her yerde aynı, üstü çizgili O hiçbir yerde yok', () => {
    // Üstü çizgili O başkasının markası; 1.2.1'de bırakıldı.
    const yol = /M18 22\.2A16\.8 16\.8 0 1 0 18 55\.8V48\.1A9\.2 9\.2 0 1 1 18 29\.9ZM22 0H35A14 14 0 0 1 49 14V50A14 14 0 0 1 35 64H22Z/;
    for (const f of ['src/ui.js', 'src/popup.html', 'src/welcome.html', 'src/belge.html', 'belge/server/onay.html']) {
        const s = fs.readFileSync(path.join(__dirname, f), 'utf8');
        assert.match(s, yol, f);
        assert.match(s, /dikis/, f);
        assert.ok(!/cy(?:="|: )14\.4/.test(s), `${f}: eski simge`);
    }
    // Üretilen ikonlar güncel: sağ yarı mürekkep, sol kenar kâğıt.
    for (const f of ['icons/icon16.png', 'icons/icon32.png', 'icons/icon48.png', 'icons/icon128.png', 'belge/icon.png']) {
        const b = fs.readFileSync(path.join(__dirname, f)), en = b.readUInt32BE(16);
        const ham = require('node:zlib').inflateSync(b.subarray(b.indexOf('IDAT') + 4, b.indexOf('IEND') - 8));
        const renk = (x, y) => [...ham.subarray(Math.floor(y * en) * (en * 4 + 1) + 1 + Math.floor(x * en) * 4, Math.floor(y * en) * (en * 4 + 1) + 5 + Math.floor(x * en) * 4)];
        assert.deepEqual(renk(0.8, 0.5), [46, 58, 134, 255], f);
        assert.deepEqual(renk(0.05, 0.5), [255, 255, 255, 255], f);
    }
});

test('zarflı tablet: resimler yerelde, dış adres ve betik taşımıyor', () => {
    for (const f of ['src/tablet.svg', 'src/zarf.svg']) {
        const svg = read(f).replace('http://www.w3.org/2000/svg', '');
        assert.ok(!/https?:|<script|href=|on\w+=/.test(svg), f);
        assert.match(svg, /prefers-color-scheme:dark/, f + ': koyu görünümü yok');
    }
    for (const f of ['src/welcome.html', 'src/belge.html', 'belge/server/onay.html']) {
        for (const r of ['tablet.svg', 'zarf.svg']) assert.ok(read(f).includes(r), f + ': ' + r);
    }
});

test('kart açılırken gelen tıklama karar vermiyor', () => {
    // Kart gönder düğmesinin durduğu yere geliyor; çift tıklamanın ikinci tıkı
    // bir düğmeye ya da kelimeye düşmemeli.
    const css = read('src/ui.js');
    assert.match(css, /\.panel > \* \{ animation: kilitli \.5s step-end \}/);
    assert.match(css, /@keyframes kilitli \{ from \{ pointer-events: none \} \}/);
    assert.match(css, /\.panel > \* \{ animation-duration: \.5s !important \}/, 'hareketi azalt açıkken de sürmeli');
});

test('gömülü yazı tipi dosyanın aynısı, siteye açılmıyor ve lisansı yanında', () => {
    const veri = read('src/yazi.js').match(/ORTU_YAZI_VERI = '([A-Za-z0-9+/=]+)'/)[1];
    assert.ok(Buffer.from(veri, 'base64').equals(fs.readFileSync(path.join(__dirname, 'src/sans.woff2'))),
        'node tools/make-font.js çalıştır');
    for (const f of ['src/sans-OFL.txt', 'src/serif-OFL.txt']) assert.match(read(f), /SIL OPEN FONT LICENSE Version 1\.1/i);
    assert.equal(JSON.parse(read('manifest.json')).web_accessible_resources, undefined);
});

test('her i18n anahtarı üç dilde de var', () => {
    // Nokta atışı testler yerine genel kural: Türkçe'ye eklenen her anahtar
    // İngilizce ve İspanyolca'da da bulunmalı. Aksi halde o dildeki kullanıcı
    // ham anahtar adını görüyor ve bunu kimse fark etmiyor.
    const { ORTU_STRINGS } = require('./src/i18n.js');
    const trAnahtarlar = Object.keys(ORTU_STRINGS.tr);
    assert.ok(trAnahtarlar.length > 150, 'anahtar sayısı beklenenden az');
    for (const dil of ['en', 'es']) {
        const eksik = trAnahtarlar.filter(k => !(k in ORTU_STRINGS[dil]));
        assert.deepEqual(eksik, [], dil + ' dilinde eksik: ' + eksik.join(', '));
        const fazla = Object.keys(ORTU_STRINGS[dil]).filter(k => !(k in ORTU_STRINGS.tr));
        assert.deepEqual(fazla, [], dil + ' dilinde karşılıksız: ' + fazla.join(', '));
    }
});

test('welcome.html\'deki her i18n anahtarı üç dilde de var', () => {
    const html = read('src/welcome.html');
    const anahtarlar = [...html.matchAll(/data-i18n(?:-html)?="([^"]+)"/g)].map(m => m[1]);
    assert.ok(anahtarlar.length >= 10, 'çevrilecek metin beklenenden az');
    const { ortuT } = require('./src/i18n.js');
    const eksik = [];
    for (const k of anahtarlar) {
        for (const l of ['tr', 'en', 'es']) {
            if (ortuT(k, l) === k) eksik.push(l + ':' + k);
        }
    }
    assert.deepEqual(eksik, [], 'çevirisi eksik: ' + eksik.join(', '));
});

test('tanıtım yalnızca sıfırdan kurulumda açılıyor', () => {
    // Paketlenmemiş eklenti her açılışta reason='install' ile gelir.
    // Yalnızca sebebe bakan bir kontrol, eklentiyi yeniden yükleyen
    // kullanıcıyı her seferinde karşılama sayfasına düşürürdü.
    const bg = read('src/background.js');
    assert.match(bg, /!settings\s*&&\s*details\s*&&\s*details\.reason === 'install'/,
        'ilk kurulum ölçütü hem ayarın yokluğuna hem sebebe bakmalı');
    assert.match(bg, /if \(!ilkKurulum\) migrated\.onboarded = true/,
        'mevcut kullanıcı onboarded sayılmalı');
});

test('onboarded ayarı varsayılanda kapalı ve boolean\'a çekiliyor', () => {
    assert.equal(ORTU_DEFAULTS.onboarded, false);
    assert.equal(ortuMigrate({ onboarded: 'evet' }).onboarded, false, 'boolean\'a çekilmeli');
    assert.equal(ortuMigrate({ onboarded: true }).onboarded, true);
});

test('mağaza metin sınırları aşılmıyor', () => {
    // Chrome Web Store yüklemeyi reddediyor: açıklama en çok 132, ad en çok
    // 45 karakter. Manifest __MSG_extDesc__ kullandığı için sınır her dil
    // dosyasında ayrı ayrı geçerli ve biri unutulursa yükleme son anda
    // düşüyor. İlk denemede üç dilin üçü de aşıyordu.
    const SINIR = { extName: 45, extDesc: 132 };
    const asan = [];
    for (const dil of fs.readdirSync(path.join(__dirname, '_locales'))) {
        const m = JSON.parse(read(`_locales/${dil}/messages.json`));
        for (const [anahtar, enfazla] of Object.entries(SINIR)) {
            const n = (m[anahtar] && m[anahtar].message || '').length;
            if (n > enfazla) asan.push(`${dil}/${anahtar}: ${n} > ${enfazla}`);
        }
    }
    assert.deepEqual(asan, [], 'mağaza sınırı aşıldı:\n  ' + asan.join('\n  '));
});

test('"tanık", "tanıdık" ve "asma kilit" sağlık verisi sanılmıyor', () => {
    const saglik = (t) => ortuDetect(t, { enabled: ORTU_ALL_ENTITIES }).filter((f) => f.entity === 'SAGLIK').map((f) => f.value);
    for (const t of ['Tanıkların ifadesi alındı.', 'Tanıdık bir avukat aradı.', 'Tanıtım metnini yaz.', 'Onu tanıyorum.',
        'Asma kilit aldım.', 'This tool aids the team.', 'Use a thin brush stroke.']) {
        assert.deepEqual(saglik(t), [], t);
    }
    assert.deepEqual(saglik('Kanser tanısı kondu.'), ['Kanser', 'tanısı']);
    assert.deepEqual(saglik('Tiene asma.'), ['asma']);
    assert.deepEqual(saglik('She had a stroke.'), ['stroke']);
    assert.deepEqual(saglik('He has aids.'), ['aids']);
});

// ─── Arka plan: gizli pencere ────────────────────────────────────────────────
//
// Mozilla "gizli oturum verisi saklanamaz" diyor ve kullanıcının beklediği de bu.
// background.js sahte bir chrome ile gerçekten çalıştırılıyor.

function arkaPlan() {
    const vm = require('node:vm');
    const depo = { local: {}, session: {} }, dinleyici = {}, rozet = [];
    let pencereler = [{ id: 1, incognito: false }];
    const olay = (ad) => ({ addListener: (f) => { dinleyici[ad] = f; } });
    const alan = (ad) => ({
        get: async (k) => {
            const hepsi = structuredClone(depo[ad]);
            if (k == null) return hepsi;
            return Object.fromEntries([].concat(k).filter((x) => x in hepsi).map((x) => [x, hepsi[x]]));
        },
        set: async (o) => { Object.assign(depo[ad], structuredClone(o)); },
        remove: async (k) => { for (const x of [].concat(k)) delete depo[ad][x]; },
        clear: async () => { depo[ad] = {}; },
    });
    const chrome = {
        runtime: { onInstalled: olay('kurulum'), onStartup: olay('acilis'), onMessage: olay('mesaj') },
        storage: { local: alan('local'), session: alan('session'), onChanged: olay('degisim') },
        contextMenus: { onClicked: olay('menu') }, commands: { onCommand: olay('kisayol') },
        permissions: { onAdded: olay('izinEk'), onRemoved: olay('izinCik') },
        windows: { onRemoved: olay('pencere'), getAll: async () => pencereler },
        action: { setBadgeText: (o) => rozet.push(o), setBadgeBackgroundColor() {}, setBadgeTextColor() {} },
    };
    vm.runInNewContext(read('src/background.js'),
        { chrome, console, structuredClone });
    return {
        depo, rozet,
        soyle: (msg, incognito) => new Promise((r) => dinleyici.mesaj(msg, { tab: { id: 7, incognito } }, r)),
        pencere: async (liste, kapanan) => { pencereler = liste; await dinleyici.pencere(kapanan); },
    };
}

test('gizli pencereden diske hiçbir şey yazılmıyor', async () => {
    const a = arkaPlan();
    await a.soyle({ type: 'ortu:audit', rec: { ts: 1, host: 'claude.ai' } }, true);
    await a.soyle({ type: 'ortu:count', n: 3 }, true);
    await a.soyle({ type: 'ortu:store-map', host: 'claude.ai', entries: [['[KISI_1]', 'Ada Yılmaz']] }, true);
    assert.deepEqual(a.depo.local, {});
    assert.equal(a.depo.session['gizli:toplam'], 3);
    assert.equal(a.rozet.at(-1).tabId, 7, 'gizli sayaç bütün pencerelerin rozetine yazıldı');

    await a.soyle({ type: 'ortu:audit', rec: { ts: 1, host: 'claude.ai' } }, false);
    await a.soyle({ type: 'ortu:count', n: 2 }, false);
    assert.equal(a.depo.local.auditLog.length, 1);
    assert.equal(a.depo.local.maskedTotal, 2);
});

test('gizli pencerenin haritası normal pencereden görünmüyor, pencereyle birlikte gidiyor', async () => {
    const a = arkaPlan();
    const oku = async (gizli) => (await a.soyle({ type: 'ortu:get-map', host: 'claude.ai', belge: true }, gizli)).entries.map((e) => e[1]);
    await a.soyle({ type: 'ortu:store-map', host: 'claude.ai', entries: [['[KISI_1]', 'Ada Yılmaz']] }, true);
    await a.soyle({ type: 'ortu:store-map', host: 'claude.ai', entries: [['[KISI_1]', 'Can Demir']] }, false);
    a.depo.session['gizli:belgeHarita'] = [['[KISI_ABC_1]', 'Ece Kaya']];
    assert.deepEqual(await oku(false), ['Can Demir']);
    assert.deepEqual(await oku(true), ['Ada Yılmaz', 'Ece Kaya']);

    await a.pencere([{ id: 1, incognito: false }, { id: 3, incognito: true }], 2);
    assert.deepEqual(await oku(true), ['Ada Yılmaz', 'Ece Kaya'], 'başka gizli pencere açıkken silindi');
    await a.pencere([{ id: 1, incognito: false }], 3);
    assert.deepEqual(Object.keys(a.depo.session), ['map:claude.ai']);
});

// ─── Firefox paketi ──────────────────────────────────────────────────────────

test('Firefox manifest\'i Chrome\'unkinden yalnızca gereken yerde ayrılıyor', () => {
    const { firefoxManifest } = require('./tools/package.js');
    const f = firefoxManifest(manifest);
    const fark = [...new Set([...Object.keys(manifest), ...Object.keys(f)])]
        .filter((k) => JSON.stringify(manifest[k]) !== JSON.stringify(f[k])).sort();
    assert.deepEqual(fark, ['background', 'browser_specific_settings', 'minimum_chrome_version']);
    // Firefox'ta importScripts yok: aynı dosyalar aynı sırada manifest'te olmalı.
    assert.deepEqual(f.background, { scripts: ['src/i18n.js', 'src/policy.js', 'src/background.js'] });
    const g = f.browser_specific_settings.gecko;
    assert.equal(g.id, 'ortu@mecrugu.github.io', 'kimlik mağazaya yüklendikten sonra değişemez');
    assert.deepEqual(g.data_collection_permissions, { required: ['none'] });
});

test('koruma özeti: tarayıcı izni kapalıysa ve adres okunamıyorsa "korunuyor" demiyor', () => {
    const s = { ...ORTU_DEFAULTS };
    assert.equal(ortuProtectionSummary(s, { host: 'chatgpt.com', kapsamda: false, izinYok: true }).key, 'status.izinYok');
    assert.equal(ortuProtectionSummary(s, { host: '', kapsamda: false }).key, 'status.notCovered');
});
