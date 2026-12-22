// Örtü — çok dilli tespit testleri:  node test-lang.js
//
// Kapsam: İspanyolca ve İngilizce ad / yer / kurum / adres / sağlık tespiti,
// İspanyol DNI-NIE, Birleşik Krallık NIN ve ABD SSN doğrulayıcıları, yabancı
// telefon biçimleri, ve üç dilde yanlış-pozitif taraması.
//
// Türkçe davranış test.js'in işi; burada yalnızca yeni dillerin eklenmesiyle
// gelen davranış sınanıyor. İki dosya birlikte, bir dil eklemenin diğerini
// bozmadığını garanti ediyor.

const test = require('node:test');
const assert = require('node:assert/strict');

Object.assign(globalThis,
    require('./engine/dictionaries.js'),
    require('./engine/patterns.js'),
    require('./engine/tokenize.js'));
Object.assign(globalThis, require('./engine/detect.js'));
Object.assign(globalThis, require('./src/policy.js'));

const detect = (text, settings) => ortuDetect(text, {
    enabled: ortuResolveEntities(settings || ORTU_DEFAULTS, ORTU_ALL_ENTITIES),
    threshold: (settings || ORTU_DEFAULTS).threshold,
});
const all = (text) => ortuDetect(text, { enabled: ORTU_ALL_ENTITIES, threshold: 0.4 });
const kinds = (f) => new Set(f.map(x => x.entity));
const hit = (f, entity, value) =>
    f.some(x => x.entity === entity && (value === undefined || x.value === value));

// ─── İspanyolca adlar ───────────────────────────────────────────────────────

test('İspanyolca ad ve soyad yakalanıyor', () => {
    const f = all('El contrato lo firmó María García el lunes.');
    assert.ok(hit(f, 'KISI'), 'María García yakalanmadı');
    assert.ok(f.some(x => x.entity === 'KISI' && /García/.test(x.value)),
        'soyad ada katılmadı');
});

test('İspanyolca ipucu sözcüğü bilinmeyen adı da yakalıyor', () => {
    const f = all('Atentamente, Sr. Txomin Etxeberria');
    assert.ok(hit(f, 'KISI'), 'ipucu sonrası ad yakalanmadı');
});

test('İspanyolca hukuk ipuçları ad olarak işaretliyor', () => {
    for (const s of ['El demandante Joaquín Ruiz no compareció.',
                     'La paciente Nuria Vidal tiene cita el jueves.']) {
        assert.ok(hit(all(s), 'KISI'), s);
    }
});

// ─── İngilizce adlar ────────────────────────────────────────────────────────

test('İngilizce ad ve soyad yakalanıyor', () => {
    const f = all('Please forward the file to Jennifer Caldwell today.');
    assert.ok(hit(f, 'KISI'), 'Jennifer Caldwell yakalanmadı');
});

test('İngilizce ipucu sözcüğü bilinmeyen adı da yakalıyor', () => {
    assert.ok(hit(all('Our client Aoife Ní Bhraonáin signed the NDA.'), 'KISI'));
    assert.ok(hit(all('Witness Bogdan Przybylski gave a statement.'), 'KISI'));
});

// ─── Zayıf adlar: çakışma koruması ──────────────────────────────────────────
//
// Bu dört test korumanın kalbi. Olmadığı hâlde her İngilizce cümle başı
// yanlış alarm üretiyordu.

test('Sıradan sözcükle çakışan ad tek başına yakalanmıyor', () => {
    for (const s of ['Mark the document as confidential.',
                     'Will you review the clause tonight?',
                     'Grace periods apply to late filings.',
                     'May is the deadline month.',
                     'Rosa es un color muy usado en la marca.',
                     'La Cruz Roja publicó el informe.']) {
        assert.equal(hit(all(s), 'KISI'), false, 'yanlış pozitif: ' + s);
    }
});

test('Zayıf ad soyadla birlikte yakalanıyor', () => {
    assert.ok(hit(all('Mark Henderson approved the budget.'), 'KISI'));
    assert.ok(hit(all('Rosa Jiménez presentó la demanda.'), 'KISI'));
});

test('Zayıf ad ipucu sözcüğünden sonra yakalanıyor', () => {
    assert.ok(hit(all('Attendees: Mr. Mark and two colleagues.'), 'KISI'));
    assert.ok(hit(all('La titular Rosa vive en Sevilla.'), 'KISI'));
});

test('Zayıf adlar yine de ad sözlüğünde', () => {
    assert.ok(ORTU_FIRST_NAMES.has('mark'));
    assert.ok(ORTU_WEAK_NAMES.has('mark'));
});

// ─── Yer, kurum, adres, sağlık ──────────────────────────────────────────────

test('İspanyol ve İngiliz şehirleri yer olarak yakalanıyor', () => {
    assert.ok(hit(all('La reunión será en Valladolid.'), 'YER'));
    assert.ok(hit(all('The hearing is in Edinburgh next week.'), 'YER'));
});

test('Şehir adı kişi adı sanılmıyor', () => {
    const f = all('Vivo en Granada desde marzo.');
    assert.equal(hit(f, 'KISI'), false, 'Granada kişi sanıldı');
    assert.ok(hit(f, 'YER'));
});

test('İspanyolca ve İngilizce kurum ekleri yakalanıyor', () => {
    assert.ok(hit(all('El proveedor es Hera Digital S.L.'), 'KURUM'));
    assert.ok(hit(all('The counterparty is Northwind Logistics Ltd.'), 'KURUM'));
    assert.ok(hit(all('Invoice from Brightwater Holdings LLC attached.'), 'KURUM'));
});

test('Kurum eki tek başına kurum sayılmıyor', () => {
    // İngilizce metin bu eski hatayı açığa çıkardı: ek, solunda büyük harfli
    // bir sözcük olmadan da kurum sanılıyordu.
    for (const s of ['Summarise the key holdings of the judgment.',
                     'The corporation tax rate changed in April.',
                     'Holding süresi sözleşmede yazıyor.']) {
        assert.equal(hit(all(s), 'KURUM'), false, 'yanlış pozitif: ' + s);
    }
});

test('Kurum eki sözcük içinde eşleşmiyor', () => {
    for (const s of ['The principal amount is due on Friday.',
                     'There was an incident during the handover.']) {
        assert.equal(hit(all(s), 'KURUM'), false, 'yanlış pozitif: ' + s);
    }
});

test('Kurum değeri metinle birebir aynı', () => {
    const t = 'La factura la emitió Hera Digital S.L. en marzo.';
    for (const f of all(t).filter(x => x.entity === 'KURUM')) {
        assert.equal(f.value, t.slice(f.start, f.end),
            'değer ile indisler uyuşmuyor — maskeleme yanlış yerden keser');
    }
});

test('İspanyolca ve İngilizce adres ipuçları yakalanıyor', () => {
    assert.ok(hit(all('Vive en Calle Mallorca 182, 3º 2ª.'), 'ADRES'));
    assert.ok(hit(all('Deliver to 14 Beaumont Street, Apt 5.'), 'ADRES'));
});

test('Adres soluna cümlenin tamamını katmıyor', () => {
    // İngilizce ve İspanyolcada ipucu sokak adından sonra geliyor ve
    // öncesinde virgül olmayabiliyor. Sınır konmazsa adres cümlenin
    // başından başlıyor, kişi ve kimlik numarası onun içinde kayboluyordu.
    const t = 'Our client Jennifer Caldwell (NI number AB123456C) lives at 14 Beaumont Street, Manchester.';
    const f = all(t);
    const adr = f.find(x => x.entity === 'ADRES');
    assert.ok(adr, 'adres yakalanmadı');
    assert.ok(!/Caldwell|AB123456C|lives/.test(adr.value),
        'adres fazlasını yuttu: ' + adr.value);
    assert.ok(hit(f, 'KISI'), 'kişi adresin içinde kayboldu');
    assert.ok(hit(f, 'NIN'), 'NIN adresin içinde kayboldu');
});

test('Adres cümle sonundaki noktayı aşmıyor', () => {
    // Panel ekran görüntüsünde yakalandı: kuyruk noktayı geçip sonraki
    // cümlenin ilk sözcüğünü ("Teléfono") adrese katıyordu. Sızıntı değil
    // ama kullanıcının metnini bozuyor.
    const adr = all('Vive en Calle Mallorca 182, Barcelona. Teléfono +34 612 345 678.')
        .find(x => x.entity === 'ADRES');
    assert.ok(adr);
    assert.equal(adr.value, 'Calle Mallorca 182, Barcelona');
});

test('Adres içindeki iki nokta kuyruğu bitirmiyor', () => {
    const adr = all('Örnek Mahallesi Çınar Sokak No: 5 Düzce adresinde oturuyor.')
        .find(x => x.entity === 'ADRES');
    assert.ok(adr);
    assert.match(adr.value, /No: 5 Düzce$/);
});

test('İspanyolca adres fiili içine almıyor', () => {
    const adr = all('María García vive en Calle Mallorca 182, Barcelona.')
        .find(x => x.entity === 'ADRES');
    assert.ok(adr);
    assert.ok(!/vive|García/.test(adr.value), 'adres fazlasını yuttu: ' + adr.value);
});

test('Örnek metin her dilde kendi biçimlerini gösteriyor', () => {
    const { ortuT } = require('./src/i18n.js');
    const beklenen = {
        tr: ['KISI', 'TC_KIMLIK', 'ADRES', 'IBAN', 'TELEFON', 'EPOSTA'],
        en: ['KISI', 'NIN', 'ADRES', 'IBAN', 'TELEFON', 'EPOSTA'],
        es: ['KISI', 'DNI_NIE', 'ADRES', 'IBAN', 'TELEFON', 'EPOSTA'],
    };
    for (const [l, want] of Object.entries(beklenen)) {
        const t = ortuT('popup.sample', l);
        assert.notEqual(t, 'popup.sample', l + ' örnek metni yok');
        const got = kinds(detect(t, ORTU_DEFAULTS));
        for (const e of want) {
            assert.ok(got.has(e), l + ' örneğinde ' + e + ' yakalanmıyor');
        }
    }
});

test('Örnek metinler birbirinin kopyası değil', () => {
    const { ortuT } = require('./src/i18n.js');
    const v = ['tr', 'en', 'es'].map(l => ortuT('popup.sample', l));
    assert.equal(new Set(v).size, 3, 'bir dil başka dilin örneğini gösteriyor');
});

test('Birleşik Krallık posta kodu adres olarak yakalanıyor', () => {
    assert.ok(hit(all('Registered office: SW1A 1AA.'), 'ADRES'));
    assert.ok(hit(all('Postcode EC2R8AH on file.'), 'ADRES'));
});

test('İspanyolca ve İngilizce sağlık terimleri yakalanıyor', () => {
    assert.ok(hit(all('El informe menciona diabetes tipo 2.'), 'SAGLIK'));
    assert.ok(hit(all('The claimant was treated for epilepsy.'), 'SAGLIK'));
});

test('İspanyolca ve İngilizce meslekler yakalanıyor', () => {
    const s = { ...ORTU_DEFAULTS, profile: 'tumu' };
    assert.ok(hit(detect('Trabaja como abogada en Madrid.', s), 'MESLEK'));
    assert.ok(hit(detect('She works as a solicitor in Leeds.', s), 'MESLEK'));
});

// ─── İspanyol DNI / NIE ─────────────────────────────────────────────────────

test('Geçerli DNI yakalanıyor', () => {
    // 12345678 % 23 = 14 → "TRWAGMYFPDXBNJZSQVHLCKE"[14] = 'Z'
    assert.ok(ortuValidDniNie('12345678Z'));
    assert.ok(hit(all('Mi DNI es 12345678Z.'), 'DNI_NIE', '12345678Z'));
});

test('Geçerli NIE yakalanıyor', () => {
    // X1234567 → 01234567 % 23 = 14 → 'L'
    assert.ok(ortuValidDniNie('X1234567L'));
    assert.ok(hit(all('NIE: X1234567L'), 'DNI_NIE'));
});

test('Kontrol harfi yanlış DNI reddediliyor', () => {
    assert.equal(ortuValidDniNie('12345678A'), false);
    assert.equal(hit(all('Referencia 12345678A del expediente.'), 'DNI_NIE'), false);
});

test('DNI ayırıcılara dayanıklı', () => {
    assert.ok(ortuValidDniNie('12345678-Z'));
    assert.ok(ortuValidDniNie('12345678 Z'));
});

// ─── Birleşik Krallık NIN ───────────────────────────────────────────────────

test('Geçerli NIN yakalanıyor', () => {
    assert.ok(ortuValidNin('AB123456C'));
    assert.ok(hit(all('NI number AB123456C on the P45.'), 'NIN'));
    assert.ok(hit(all('NINO: JT 60 24 06 B'), 'NIN'), 'boşluklu biçim yakalanmadı');
});

test('D, F, I, Q, U, V harfli NIN önekleri reddediliyor', () => {
    // Bu harfler hiç verilmiyor. HMRC örneklerinde geçen "QQ123456A" de
    // gerçek bir numara değil, bu yüzden yakalanmaması doğru.
    for (const bad of ['QQ123456A', 'DA123456A', 'IV123456A']) {
        assert.equal(ortuValidNin(bad), false, bad);
    }
});

test('Verilmeyen NIN öneki reddediliyor', () => {
    for (const bad of ['BG123456A', 'GB123456A', 'ZZ123456A', 'NK123456A']) {
        assert.equal(ortuValidNin(bad), false, bad);
    }
});

test('Son harfi A-D dışında olan NIN reddediliyor', () => {
    assert.equal(ortuValidNin('AB123456E'), false);
});

// ─── ABD SSN ────────────────────────────────────────────────────────────────

test('Geçerli SSN yakalanıyor', () => {
    assert.ok(hit(all('SSN 123-45-6789 for payroll.'), 'SSN', '123-45-6789'));
});

test('Geçersiz SSN blokları yakalanmıyor', () => {
    for (const bad of ['000-45-6789', '666-45-6789', '900-45-6789',
                       '123-00-6789', '123-45-0000']) {
        assert.equal(hit(all('Ref ' + bad + ' noted.'), 'SSN'), false, bad);
    }
});

test('Ayırıcısız dokuz hane SSN sanılmıyor', () => {
    assert.equal(hit(all('Order number 123456789 shipped.'), 'SSN'), false);
});

// ─── Yabancı telefon biçimleri ──────────────────────────────────────────────

test('Uluslararası biçimli numaralar yakalanıyor', () => {
    for (const s of ['Llámame al +34 612 345 678.',
                     'Reach me on +44 7700 900123.',
                     'Call +1 415 555 0132.']) {
        assert.ok(hit(all(s), 'TELEFON'), s);
    }
});

test('İspanya, Birleşik Krallık ve ABD yerel biçimleri yakalanıyor', () => {
    assert.ok(hit(all('Teléfono 612 34 56 78 para citas.'), 'TELEFON'));
    assert.ok(hit(all('Ring 0161 496 0233 before noon.'), 'TELEFON'));
    assert.ok(hit(all('Fax 415-555-0132 is retired.'), 'TELEFON'));
});

test('Türk numaraları bozulmadı', () => {
    assert.ok(hit(all('Numaram 0532 123 45 67.'), 'TELEFON'));
    assert.ok(hit(all('Ara: +90 532 123 45 67'), 'TELEFON'));
});

// ─── Profil ve etiket bütünlüğü ─────────────────────────────────────────────

test('Yeni kimlikler dar profilde ve etiketli', () => {
    for (const e of ['DNI_NIE', 'NIN', 'SSN']) {
        assert.ok(ORTU_ALL_ENTITIES.includes(e), e + ' varlık listesinde yok');
        assert.ok(ORTU_LABELS[e], e + ' etiketi yok');
        assert.ok(ORTU_HARD_IDS.includes(e), e + ' dar profilde yok');
    }
});

test('Yeni kimlikler her üç dilde adlandırılmış', () => {
    const { ortuT } = require('./src/i18n.js');
    for (const e of ['DNI_NIE', 'NIN', 'SSN']) {
        for (const l of ['tr', 'en', 'es']) {
            const v = ortuT('entity.' + e, l);
            assert.notEqual(v, 'entity.' + e, e + ' / ' + l + ' çevirisi eksik');
        }
    }
});

test('Yeni kimlikler dar profille maskeleniyor', () => {
    const s = { ...ORTU_DEFAULTS, profile: 'dar' };
    assert.ok(hit(detect('DNI 12345678Z y SSN 123-45-6789.', s), 'DNI_NIE'));
    assert.ok(hit(detect('DNI 12345678Z y SSN 123-45-6789.', s), 'SSN'));
});

test('Yeni kimlikler GDPR değerlendirmesinde ulusal kimlik sayılıyor', () => {
    const C = require('./engine/compliance.js');
    for (const e of ['DNI_NIE', 'NIN', 'SSN']) {
        const m = C.ORTU_GDPR_ENTITY_MAP[e];
        assert.ok(m, e + ' GDPR haritasında yok');
        assert.equal(m.kind, 'direct', e + ' doğrudan tanımlayıcı değil');
        assert.equal(m.national, true, e + ' ulusal kimlik işaretli değil');
    }
});

// ─── Yanlış-pozitif taraması ────────────────────────────────────────────────
//
// Bir dil eklemenin bedeli yanlış alarmdır. Bu test, üç dilde kişisel veri
// içermeyen sıradan isteklerde hiçbir şeyin yakalanmadığını garanti ediyor.

const BENIGN = [
    // Türkçe
    'Bu metni daha kısa ve anlaşılır hale getir.',
    'Python ile bir CSV dosyasını nasıl okurum?',
    'Şu paragrafın özetini üç maddede çıkar.',
    // İspanyolca
    'Resume este artículo en cinco puntos claros.',
    '¿Cómo puedo ordenar una lista en Python?',
    'Traduce la frase al inglés y explica la gramática.',
    'Explica la diferencia entre un contrato civil y uno mercantil.',
    'Dame ideas para el nombre de una aplicación de notas.',
    // İngilizce
    'Summarise this article in five clear bullet points.',
    'How do I sort a list of dictionaries in Python?',
    'Rewrite the paragraph in a more formal register.',
    'Explain the difference between a licence and an assignment.',
    'Draft a short agenda for a weekly engineering meeting.',
    'What are the trade-offs between REST and GraphQL?',
    'Will the build break if I bump the minor version?',
];

test('Zararsız istekler üç dilde de yanlış alarm üretmiyor', () => {
    const problems = [];
    for (const s of BENIGN) {
        const f = detect(s, ORTU_DEFAULTS);
        if (f.length) problems.push(s + ' → ' + [...kinds(f)].join(',') +
            ' (' + f.map(x => x.value).join(' | ') + ')');
    }
    assert.deepEqual(problems, [], 'yanlış pozitifler:\n' + problems.join('\n'));
});

test('Zararsız istekler en geniş profilde de temiz', () => {
    const s = { ...ORTU_DEFAULTS, profile: 'tumu', threshold: 0.4 };
    const problems = [];
    for (const t of BENIGN) {
        const f = detect(t, s);
        if (f.length) problems.push(t + ' → ' + f.map(x => x.entity + ':' + x.value).join(', '));
    }
    assert.deepEqual(problems, [], 'yanlış pozitifler:\n' + problems.join('\n'));
});

// ─── İpucu sözcüğüyle gelen kimlikler ve küçük harfli adlar ─────────────────
//
// Gerçek kullanımdan geldi. Kullanıcı Gemini ve ChatGPT'de şunu denedi ve
// hiçbir şey maskelenmedi:
//   "tengo una clienta vicenta ramirez con dni 45676545L y telefono 678654567"
// Üç ayrı sebep vardı: ad sözlüğünde "vicenta" yoktu, motor yalnızca büyük
// harfli dizileri tarıyordu, ve DNI ile telefon biçim sağlamasına takılıyordu
// (DNI'nin kontrol harfi gerçekten yanlıştı, telefon ayırıcısızdı).

test('ipucu sözcüğü varsa sağlaması tutmayan kimlik de yakalanıyor', () => {
    // 45676545L geçersiz bir DNI (doğru harf V). Ama kullanıcı "dni" demiş:
    // niyet açık, maskelemek gerekiyor.
    assert.ok(hit(all('con dni 45676545L'), 'DNI_NIE', '45676545L'));
    assert.ok(hit(all('tel: 678654567'), 'TELEFON', '678654567'));
    assert.ok(hit(all('mi tel es 678654567'), 'TELEFON'));
    assert.ok(hit(all('TC kimlik numarası 10000000146'), 'TC_KIMLIK'));
    assert.ok(hit(all('pasaporte U1234567'), 'PASAPORT'));
});

test('ipucu sözcüğü rakamsız metni kimlik sanmıyor', () => {
    for (const s of ['telefono y direccion del cliente',
                     'tel para consultas generales',
                     'kimlik bilgileri gizli tutulur',
                     'el precio es 45000 euros',
                     'la version 2 del documento']) {
        const f = all(s);
        assert.equal(f.some(x => ['DNI_NIE', 'TELEFON', 'TC_KIMLIK', 'PASAPORT'].includes(x.entity)),
            false, 'yanlış pozitif: ' + s + ' → ' + f.map(x => x.entity).join(','));
    }
});

test('ipucu sözcüğünden sonra küçük harfli ad yakalanıyor', () => {
    const f = all('tengo una clienta vicenta ramirez que vino ayer');
    const kisi = f.find(x => x.entity === 'KISI');
    assert.ok(kisi, 'küçük harfli ad yakalanmadı');
    assert.equal(kisi.value, 'vicenta ramirez', 'soyad alınmadı: ' + kisi.value);
});

test('ipucu sözcüğünden sonra sıradan sözcük ad sanılmıyor', () => {
    for (const s of ['mi cliente quiere saber el precio',
                     'el cliente no ha respondido',
                     'müvekkil bugün gelmedi',
                     'the client asked for a copy',
                     'mi cliente es una empresa grande']) {
        assert.equal(hit(all(s), 'KISI'), false, 'yanlış pozitif: ' + s);
    }
});

test('ipucu olmadan küçük harfli ad yakalanmıyor', () => {
    // Her küçük harfli sözcüğü ada bakmak yanlış alarm patlatır; bu yüzden
    // küçük harfli yol yalnızca ipucu sözcüğünden sonra açılıyor.
    assert.equal(hit(all('ayer vino vicenta y se fue'), 'KISI'), false);
});

test('kullanıcının bildirdiği metin baştan sona maskeleniyor', () => {
    const t = 'tengo una clienta vicenta ramirez con dni 45676545L y telefono 678654567';
    const f = detect(t, ORTU_DEFAULTS);
    const turler = kinds(f);
    for (const e of ['KISI', 'DNI_NIE', 'TELEFON']) {
        assert.ok(turler.has(e), e + ' yakalanmadı');
    }
    const maskeli = ortuMask(t, f, { style: 'token' }).text;
    for (const deger of ['vicenta', 'ramirez', '45676545L', '678654567']) {
        assert.ok(!maskeli.includes(deger), 'metinde kaldı: ' + deger);
    }
});

// ─── 0.7.2: yaygın adlar, aksansız ve büyük harfli yazım, etiketli adlar ────

test('en sık kullanılan adlar üç dilde de tanınıyor', () => {
    const adlar = {
        tr: ['Ömer', 'Uğur', 'Süleyman', 'Abdullah', 'Bülent', 'Hülya', 'Kübra', 'Şükrü', 'Çiğdem', 'Seda'],
        en: ['John', 'Donald', 'Ian', 'Betty', 'Melissa', 'Sophie', 'Louise', 'Neil', 'Joe', 'Maria'],
        es: ['Iván', 'Isabel', 'Inés', 'Ignacio', 'Irene', 'Jordi', 'Míriam', 'Lorena', 'Laia', 'Iker'],
    };
    for (const l of Object.keys(adlar)) for (const ad of adlar[l]) {
        assert.ok(hit(all('Dün ' + ad + ' Arslan ile'), 'KISI', ad + ' Arslan'), l + ': ' + ad);
    }
});

test('aksansız ve baştan sona büyük harfli adlar kaçmıyor', () => {
    for (const ad of ['Ayse Yilmaz', 'Omer Sahin', 'Ugur Biricik', 'Jose Garcia', 'Ines Lopez',
                      'DAVID SMITH', 'MICHAEL BROWN', 'ISABEL GARCÍA', 'İSMAİL KAYA', 'ISMAIL KAYA']) {
        assert.ok(hit(all('İmza ' + ad + '.'), 'KISI', ad), ad);
    }
});

test('"Av." avukat unvanı adres sanılmıyor, avenida adres kalıyor', () => {
    assert.ok(hit(all('Av. Zeynep Kaya imzalar'), 'KISI', 'Zeynep Kaya'));
    assert.ok(hit(all('Av. Göksu Arslan imzalar'), 'KISI', 'Göksu Arslan'));
    assert.equal(hit(all('Av. Zeynep Kaya, Örnek Danışmanlık A.Ş. adına'), 'ADRES'), false);
    assert.ok(hit(all('vive en Av. Diagonal 123, Barcelona'), 'ADRES'));
    assert.ok(hit(all('Av. de la Constitución 5'), 'ADRES', 'Av. de la Constitución 5'));
    assert.ok(hit(all('vive en la calle de Alcalá 14 de Madrid'), 'ADRES', 'calle de Alcalá 14 de Madrid'));
});

test('"Kimlik No:" yakındaki adrese karışmıyor', () => {
    const f = all('Ada Yılmaz (T.C. Kimlik No: 10000000146), Bağdat Caddesi No: 12 Kadıköy');
    assert.ok(hit(f, 'TC_KIMLIK', '10000000146'));
    assert.ok(f.some(x => x.entity === 'ADRES' && x.value.startsWith('Bağdat Caddesi')));
});

test('İspanyol telefonunun yaygın yazılışları', () => {
    for (const t of ['678 654 567', '678-654-567', '93 412 34 56', '0044 20 7946 0958']) {
        assert.ok(hit(all('llámame al ' + t + ' mañana'), 'TELEFON', t), t);
        assert.ok(hit(all('Tel. ' + t), 'TELEFON', t), 'Tel. ' + t);
    }
    assert.ok(hit(all('teléfono 678654567'), 'TELEFON', '678654567'));
    for (const t of ['678 654 567 €', '678 654 567 TL', '1 678 654 567', '678 654 567 890', '678 654 567 euros']) {
        assert.equal(hit(all('importe ' + t), 'TELEFON'), false, t);
    }
});

test('etiketten sonra gelen ad sözlükte olmasa da yakalanıyor', () => {
    const orn = [['Kiracı: Göksu Bozdağ', 'Göksu Bozdağ'], ['Adı Soyadı: Xerin Tanrıkulu', 'Xerin Tanrıkulu'],
        ['Tenant: Oluwaseun Adeyemi', 'Oluwaseun Adeyemi'], ['Fdo.: Txema Goikoetxea', 'Txema Goikoetxea'],
        ['Signed: J. Carter', 'J. Carter'], ['İşveren: Av. Göksu Bozdağ', 'Göksu Bozdağ']];
    for (const [t, ad] of orn) assert.ok(hit(all(t), 'KISI', ad), t);
    for (const t of ['Tenant: See Schedule 2', 'Buyer: Not Applicable', 'Alıcı: Bkz. Ek 2', 'Name: The Company',
                     'Kiracı Taşınmazı korur', 'Alıcı: İstanbul']) {
        assert.equal(hit(all(t), 'KISI'), false, 'yanlış pozitif: ' + t);
    }
});

test('yeni adlar sıradan cümlede yanlış alarm vermiyor', () => {
    for (const s of ['Metin aşağıda verilmiştir.', 'Yaşar kalması için', 'Engin deneyim aranır.', 'Can güvenliği esastır.',
                     'Zafer hakkı saklıdır.', 'Güneş battı.', 'Çağrı merkezi aranır.', 'KİRA SÖZLEŞMESİ', 'GENEL HÜKÜMLER',
                     'Sue for damages.', 'Dean of the faculty.', 'Jordan is a country.', 'Christian values.',
                     'IN NO EVENT WILL ANY COPYRIGHT HOLDER BE LIABLE', 'Sol y sombra.', 'Rosario de la aurora.', 'Julio de 2026.']) {
        assert.equal(hit(all(s), 'KISI'), false, 'yanlış pozitif: ' + s);
    }
});

test('kesme işaretli soyadı bölünmüyor, Türkçe ek adın dışında kalıyor', () => {
    assert.ok(hit(all('Dün Margaret O’Neill geldi'), 'KISI', 'Margaret O’Neill'));
    assert.ok(hit(all('Dün Ada Yılmaz’ın evi'), 'KISI', 'Ada Yılmaz'));
    assert.ok(hit(all('ADA YILMAZ’IN EVİ'), 'KISI', 'ADA YILMAZ'));
});

test('kurum adı önceki cümlenin son sözcüğünü yutmuyor, kısaltmalar kalıyor', () => {
    const f = all('Sayın Göksu Kaya. Örnek Danışmanlık A.Ş. adına');
    assert.ok(hit(f, 'KISI', 'Göksu Kaya'));
    assert.ok(hit(f, 'KURUM', 'Örnek Danışmanlık A.Ş.'));
    assert.ok(hit(all('Yıldız Gıda San. Tic. Ltd. Şti. kaydı'), 'KURUM'));
    assert.ok(hit(all('dosya Kaya Hukuk Bürosu elinde'), 'KURUM', 'Kaya Hukuk Bürosu'));
});
