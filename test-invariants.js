// Örtü — değişmez testleri:  node test-invariants.js
//
// Buradaki testler tek tek örnekleri değil, HER metin için doğru olması
// gereken kuralları sınıyor. Birim testleri "şu metinde şunu yakala" der;
// bunlar "maskeledikten sonra geriye hiçbir gerçek değer kalmasın" der.
// Bir tespit kuralı eklerken gözden kaçan sızıntıyı yakalayan ağ budur.

const test = require('node:test');
const assert = require('node:assert/strict');

Object.assign(globalThis,
    require('./engine/dictionaries.js'),
    require('./engine/patterns.js'),
    require('./engine/tokenize.js'));
Object.assign(globalThis, require('./engine/detect.js'));
Object.assign(globalThis, require('./src/policy.js'));

const PROFILLER = ['dar', 'dengeli', 'tumu'];
const STILLER = ['token', 'etiket', 'yildiz'];

const bul = (t, profile) => ortuDetect(t, {
    enabled: ortuResolveEntities({ ...ORTU_DEFAULTS, profile }, ORTU_ALL_ENTITIES),
    threshold: ORTU_DEFAULTS.threshold,
});

// ─── Korpus ─────────────────────────────────────────────────────────────────
//
// Üç dil, farklı alanlar, ve kasıtlı olarak zor kurulmuş cümleler.

const KORPUS = [
    // Türkçe
    'Müvekkilim Ada Yılmaz (TC 10000000146), Örnek Mahallesi Çınar Sokak No: 5 Düzce adresinde ikamet ediyor. IBAN TR330006100519786457841326, tel 0532 123 45 67.',
    'Dr. Mehmet Demir hastanın epilepsi tanısını 12.03.2024 tarihinde koydu. Dosya 2024/1234 E.',
    'Ahmet Kaya ile Ayşe Kaya arasındaki 45.000 TL alacak için İstanbul 3. Asliye Hukuk Mahkemesine başvurduk.',
    'Fatura adresi: Beyoğlu, İstanbul. Vergi no 1234567890. İletişim: info@ornek.com.tr',
    // İspanyolca
    'Mi cliente María García (DNI 12345678Z) vive en Calle Mallorca 182, Barcelona. Teléfono +34 612 345 678, correo maria.garcia@ejemplo.es.',
    'El demandante Joaquín Ruiz padece diabetes y reclama 45.000 EUR a Hera Digital S.L. en el expediente 2024/1234.',
    'La paciente Nuria Vidal, NIE X1234567L, fue trasladada al hospital de Valencia el 3 de marzo.',
    // İngilizce
    'Our client Jennifer Caldwell (NI number AB123456C) lives at 14 Beaumont Street, Manchester. Phone +44 7700 900123, email jennifer.caldwell@example.com.',
    'Northwind Logistics Ltd. disputes the invoice of 45,000 sent to Michael Brennan, SSN 123-45-6789.',
    'The witness Aoife Doyle was treated for asthma at the clinic; her registered office is SW1A 1AA.',
    // Zor kurulmuş
    'Ada Yılmaz ve Ada Yılmaz aynı kişi; ikisi de ada.yilmaz@ornek.com adresini kullanıyor.',
    'María García, María García, María García.',
    'Jennifer Caldwell lives at 14 Beaumont Street with Michael Brennan at 15 Beaumont Street.',
    'TC 10000000146 ve TC 10000000146 iki kez geçiyor.',
    'Tel: 0532 123 45 67 / 0533 987 65 43 / +34 612 345 678',
];

// ─── 1. Eksiksizlik ─────────────────────────────────────────────────────────
//
// En önemli değişmez: maskelenmiş metinde maskelenen hiçbir değer kalmamalı.
// Panelde gördüğünü maskeleyip metinde bırakmak, hiç maskelememekten kötü:
// kullanıcı korunduğunu sanır.

test('maskelenen hiçbir değer metinde kalmıyor', () => {
    const sizan = [];
    for (const profile of PROFILLER) {
        for (const stil of STILLER) {
            for (const t of KORPUS) {
                const f = bul(t, profile);
                if (!f.length) continue;
                const { text: maskeli } = ortuMask(t, f, { style: stil, labels: ORTU_LABELS });
                for (const x of f) {
                    // Çok kısa değerler ("5") başka bağlamda doğal olarak
                    // geçebilir; anlamlı uzunluktakileri denetliyoruz.
                    if (x.value.length < 5) continue;
                    if (maskeli.includes(x.value)) {
                        sizan.push(`[${profile}/${stil}] ${x.entity}=${JSON.stringify(x.value)}\n      metin: ${JSON.stringify(maskeli.slice(0, 90))}`);
                    }
                }
            }
        }
    }
    assert.deepEqual(sizan, [], 'maskelemeden sonra metinde kalan değerler:\n  ' + sizan.join('\n  '));
});

test('maskelenmiş metinde yeniden tarama bir şey bulmuyor', () => {
    const kalan = [];
    for (const profile of PROFILLER) {
        for (const t of KORPUS) {
            const f = bul(t, profile);
            if (!f.length) continue;
            const { text: maskeli } = ortuMask(t, f, { style: 'token', labels: ORTU_LABELS });
            const tekrar = bul(maskeli, profile);
            if (tekrar.length) {
                kalan.push(`[${profile}] ${tekrar.map(x => x.entity + ':' + JSON.stringify(x.value)).join(', ')}\n      ${JSON.stringify(maskeli.slice(0, 90))}`);
            }
        }
    }
    assert.deepEqual(kalan, [], 'maskeli metinde hâlâ tespit var:\n  ' + kalan.join('\n  '));
});

// ─── 2. Tersinirlik ─────────────────────────────────────────────────────────

test('maskele → çöz özgün metni birebir geri veriyor', () => {
    for (const profile of PROFILLER) {
        for (const t of KORPUS) {
            const f = bul(t, profile);
            const { text: maskeli, map } = ortuMask(t, f, { style: 'token' });
            assert.equal(ortuDecode(maskeli, map), t,
                `[${profile}] geri çevrilemedi: ${JSON.stringify(t.slice(0, 60))}`);
        }
    }
});

test('aynı değer her yerde aynı jetonu alıyor', () => {
    const t = 'María García, María García y María García.';
    const { text: maskeli, map } = ortuMask(t, bul(t, 'dengeli'), { style: 'token' });
    const jetonlar = maskeli.match(/\[[A-Z0-9_]+_\d+\]/g) || [];
    assert.ok(jetonlar.length >= 3, 'üç geçiş de maskelenmeli: ' + maskeli);
    assert.equal(new Set(jetonlar).size, 1, 'aynı değer farklı jeton aldı: ' + maskeli);
    assert.equal(map.size, 1, 'harita gereksiz büyüdü');
});

test('çözme uzun jetonu kısa jetonla karıştırmıyor', () => {
    // [KISI_1] ile [KISI_11] aynı önekle başlıyor; sıralama yanlışsa
    // [KISI_11] önce [KISI_1] olarak çözülür ve metne "1" sızar.
    const map = new Map([['[KISI_1]', 'Ada'], ['[KISI_11]', 'Zeynep']]);
    assert.equal(ortuDecode('[KISI_1] ve [KISI_11]', map), 'Ada ve Zeynep');
});

// ─── 3. İndis doğruluğu ─────────────────────────────────────────────────────
//
// Maskeleme indislerle kesiyor. value ile text.slice(start,end) ayrışırsa
// metin yanlış yerden kesilir ve komşu veri sızar.

test('her tespitin değeri indisleriyle birebir uyuşuyor', () => {
    for (const profile of PROFILLER) {
        for (const t of KORPUS) {
            for (const f of bul(t, profile)) {
                assert.equal(f.value, t.slice(f.start, f.end),
                    `[${profile}] ${f.entity}: değer ${JSON.stringify(f.value)} ≠ dilim ${JSON.stringify(t.slice(f.start, f.end))}`);
            }
        }
    }
});

test('tespitler sıralı ve örtüşmüyor', () => {
    const sorun = [];
    for (const profile of PROFILLER) {
        for (const t of KORPUS) {
            const f = bul(t, profile);
            for (let i = 1; i < f.length; i++) {
                if (f[i].start < f[i - 1].start) {
                    sorun.push(`[${profile}] sıra bozuk: ${f[i - 1].entity} → ${f[i].entity}`);
                } else if (f[i].start < f[i - 1].end) {
                    // Örtüşen tespitte ortuTokenize ikincisini ATLIYOR; atlanan
                    // tespit maskelenmeden metinde kalır. Örtüşme varsa
                    // eksiksizlik testi de düşmeli, ama kaynağı burada görünsün.
                    sorun.push(`[${profile}] örtüşme: ${f[i - 1].entity}(${f[i - 1].start}-${f[i - 1].end}) ` +
                        `ile ${f[i].entity}(${f[i].start}-${f[i].end}) · ${JSON.stringify(t.slice(0, 60))}`);
                }
            }
        }
    }
    assert.deepEqual(sorun, [], 'tespit aralıklarında sorun:\n  ' + sorun.join('\n  '));
});

// ─── 4. Kararlılık ──────────────────────────────────────────────────────────

test('maskelemek ikinci kez bir şeyi değiştirmiyor', () => {
    for (const t of KORPUS) {
        const f1 = bul(t, 'dengeli');
        const bir = ortuMask(t, f1, { style: 'token' }).text;
        const iki = ortuMask(bir, bul(bir, 'dengeli'), { style: 'token' }).text;
        assert.equal(iki, bir, 'ikinci maskeleme metni değiştirdi: ' + JSON.stringify(bir.slice(0, 70)));
    }
});

test('tutulan tespit metinde kalıyor, tutulmayan kalmıyor', () => {
    const t = KORPUS[0];
    const f = bul(t, 'dengeli');
    assert.ok(f.length >= 2, 'test için en az iki tespit gerek');
    const tutulan = new Set([f[0].index !== undefined ? f[0].index : 0]);
    const { text: maskeli } = ortuMask(t, f, { style: 'token', kept: tutulan });
    assert.ok(maskeli.includes(f[0].value), 'tutulan değer metinden silinmiş');
    for (const x of f.slice(1)) {
        if (x.value.length < 5) continue;
        assert.ok(!maskeli.includes(x.value), 'tutulmayan değer kaldı: ' + x.value);
    }
});

test('boş ve tespitsiz metin olduğu gibi kalıyor', () => {
    for (const t of ['', '   ', 'Bu metinde kişisel veri yok.', 'No personal data here.']) {
        const f = bul(t, 'tumu');
        assert.equal(ortuMask(t, f, { style: 'token' }).text, t);
    }
});

// ─── 5. Rastgele üretim ─────────────────────────────────────────────────────
//
// Elle yazılmış korpus, yazarın aklına gelen durumları kapsıyor. Asıl
// sızıntılar akla gelmeyen bitişiklerde çıkıyor: adın hemen ardından gelen
// adres, iki kimliğin yan yana gelmesi, araya giren noktalama. Bu yüzden
// parçaları rastgele birleştirip aynı değişmezleri yüzlerce metinde
// sınıyoruz. Tohum sabit: bir hata bulunduğunda yeniden üretilebilsin.

const PARCA = [
    'Ada Yılmaz', 'María García', 'Jennifer Caldwell', 'Mehmet Demir', 'Joaquín Ruiz',
    '10000000146', '12345678Z', 'AB123456C', '123-45-6789', 'X1234567L',
    'TR330006100519786457841326', 'ES9121000418450200051332', 'GB33BUKB20201555555555',
    '0532 123 45 67', '+34 612 345 678', '+44 7700 900123', '415-555-0132',
    'ada.yilmaz@ornek.com', 'maria.garcia@ejemplo.es', 'jennifer@example.com',
    'Örnek Mahallesi Çınar Sokak No: 5', 'Calle Mallorca 182', '14 Beaumont Street',
    'Hera Digital S.L.', 'Northwind Logistics Ltd.', 'Örnek A.Ş.',
    'İstanbul', 'Barcelona', 'Manchester', 'SW1A 1AA',
    '2024/1234 E.', 'epilepsi', 'diabetes', 'asthma', '45.000 TL', 'avukat',
];
const BAG = [
    ' ', ', ', '. ', ' ve ', ' y ', ' and ', ' (', ') ', ' — ', '\n', ': ', '; ',
    ' ile ', ' en ', ' at ', ' / ',
];

// Küçük, tekrarlanabilir rastgelelik (mulberry32).
function rastgele(tohum) {
    let a = tohum >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function uret(r) {
    const n = 2 + Math.floor(r() * 6);
    let s = '';
    for (let i = 0; i < n; i++) {
        s += PARCA[Math.floor(r() * PARCA.length)];
        if (i < n - 1) s += BAG[Math.floor(r() * BAG.length)];
    }
    return s;
}

test('rastgele 2500 metinde hiçbir değer sızmıyor', () => {
    const r = rastgele(20261209);
    const sizan = [];
    for (let i = 0; i < 2500 && sizan.length < 5; i++) {
        const t = uret(r);
        const profile = PROFILLER[i % PROFILLER.length];
        const f = bul(t, profile);
        if (!f.length) continue;
        const { text: maskeli } = ortuMask(t, f, { style: 'token' });
        for (const x of f) {
            if (x.value.length < 5) continue;
            if (maskeli.includes(x.value)) {
                sizan.push(`[${profile}] ${x.entity}=${JSON.stringify(x.value)}\n      özgün : ${JSON.stringify(t)}\n      maskeli: ${JSON.stringify(maskeli)}`);
                break;
            }
        }
    }
    assert.deepEqual(sizan, [], 'sızan değerler:\n  ' + sizan.join('\n  '));
});

test('rastgele 2500 metinde maskele → çöz birebir dönüyor', () => {
    const r = rastgele(778899);
    const bozuk = [];
    for (let i = 0; i < 2500 && bozuk.length < 5; i++) {
        const t = uret(r);
        const profile = PROFILLER[i % PROFILLER.length];
        const f = bul(t, profile);
        const { text: maskeli, map } = ortuMask(t, f, { style: 'token' });
        const geri = ortuDecode(maskeli, map);
        if (geri !== t) bozuk.push(`[${profile}]\n      özgün: ${JSON.stringify(t)}\n      geri  : ${JSON.stringify(geri)}`);
    }
    assert.deepEqual(bozuk, [], 'geri çevrilemeyenler:\n  ' + bozuk.join('\n  '));
});

test('rastgele 2500 metinde indisler ve aralıklar tutarlı', () => {
    const r = rastgele(135791);
    const sorun = [];
    for (let i = 0; i < 2500 && sorun.length < 5; i++) {
        const t = uret(r);
        const f = bul(t, PROFILLER[i % PROFILLER.length]);
        for (let k = 0; k < f.length; k++) {
            if (f[k].value !== t.slice(f[k].start, f[k].end)) {
                sorun.push(`indis kayması ${f[k].entity} · ${JSON.stringify(t)}`);
                break;
            }
            if (k && f[k].start < f[k - 1].end) {
                sorun.push(`örtüşme ${f[k - 1].entity}+${f[k].entity} · ${JSON.stringify(t)}`);
                break;
            }
        }
    }
    assert.deepEqual(sorun, [], 'aralık sorunları:\n  ' + sorun.join('\n  '));
});
