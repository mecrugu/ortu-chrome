// Örtü — uyum katmanı testleri
//
// Maskeleme motorunun testleri test.js içinde; bu dosya yalnızca GDPR ve
// AI Act değerlendirmesini sınar. Ayrı tutulmasının sebebi aynı: mevzuat
// kuralları motordan bağımsız değişiyor.

const test = require('node:test');
const assert = require('node:assert');

Object.assign(globalThis,
    require('./engine/dictionaries.js'),
    require('./engine/patterns.js'),
    require('./engine/tokenize.js'));
Object.assign(globalThis, require('./engine/detect.js'));
Object.assign(globalThis, require('./src/policy.js'));

const C = require('./engine/compliance.js');

const detect = (text) => ortuDetect(text, {
    enabled: ortuResolveEntities(ORTU_DEFAULTS, ORTU_ALL_ENTITIES),
    threshold: ORTU_DEFAULTS.threshold,
});

// ─── Sağlayıcı ve aktarım ───────────────────────────────────────────────────

test('ABD sağlayıcısı Bölüm V aktarımı olarak işaretleniyor', () => {
    const r = C.ortuGdprAssess('Ahmet Yılmaz ile görüştüm', detect('Ahmet Yılmaz ile görüştüm'), 'chatgpt.com');
    assert.ok(r.transfer, 'aktarım değerlendirmesi dönmeli');
    assert.strictEqual(r.transfer.country, 'US');
    assert.strictEqual(r.transfer.adequacy, 'dpf');
    assert.strictEqual(r.transfer.chapterV, true);
});

test('AB içindeki sağlayıcıda aktarım rejimi devreye girmiyor', () => {
    const r = C.ortuGdprAssess('Ahmet Yılmaz', detect('Ahmet Yılmaz'), 'chat.mistral.ai');
    assert.strictEqual(r.transfer.adequacy, 'eu');
    assert.strictEqual(r.transfer.chapterV, false);
});

test('yeterlilik kararı olmayan ülke Art. 46 güvencesi istiyor', () => {
    const r = C.ortuGdprAssess('Ahmet Yılmaz', detect('Ahmet Yılmaz'), 'chat.deepseek.com');
    assert.strictEqual(r.transfer.adequacy, 'none');
    assert.strictEqual(r.transfer.article, '46');
});

test('alt alan adı üst kayıttan sağlayıcıyı miras alıyor', () => {
    assert.strictEqual(C.ortuProviderFor('huggingface.co').name, 'Hugging Face');
    assert.strictEqual(C.ortuProviderFor('www.perplexity.ai').name, 'Perplexity AI');
    assert.strictEqual(C.ortuProviderFor('ornek.com'), null);
});

// ─── Art. 9 / Art. 10 ───────────────────────────────────────────────────────

test('sağlık konusu Art. 9 olarak yakalanıyor', () => {
    const s = C.ortuScanSpecialCategories('Müvekkile depresyon teşhisi kondu ve tedavi görüyor.');
    const health = s.find((x) => x.code === 'health');
    assert.ok(health, 'sağlık kategorisi bulunmalı');
    assert.strictEqual(health.article, '9(1)');
    assert.strictEqual(health.confidence, 'yüksek', 'iki ipucu varsa güven yüksek olmalı');
});

test('sendika üyeliği Art. 9 olarak yakalanıyor', () => {
    const s = C.ortuScanSpecialCategories('Çalışan sendika üyesi olduğu için işten çıkarıldı.');
    assert.ok(s.some((x) => x.code === 'union'));
});

test('ceza verisi Art. 10 olarak ayrı işaretleniyor', () => {
    const r = C.ortuGdprAssess('Sanık daha önce hüküm giydi, sabıka kaydı var.',
                               detect('Sanık daha önce hüküm giydi.'), 'claude.ai');
    assert.strictEqual(r.criminal.length, 1);
    assert.strictEqual(r.criminal[0].article, '10');
    assert.strictEqual(r.specialCategories.length, 0, 'Art. 10 Art. 9 listesine girmemeli');
});

test('Türkçe büyük harf taramayı bozmuyor', () => {
    const s = C.ortuScanSpecialCategories('SENDİKA ÜYESİ OLDUĞUNU SÖYLEDİ');
    assert.ok(s.some((x) => x.code === 'union'), 'büyük harfli Türkçe metin de yakalanmalı');
});

test('sıradan metin özel nitelikli veri üretmiyor', () => {
    const s = C.ortuScanSpecialCategories('Yarınki toplantı için sunum hazırlayabilir misin?');
    assert.strictEqual(s.length, 0);
});

// ─── Risk derecelendirmesi ──────────────────────────────────────────────────

test('özel nitelikli veri + yeterlilik kararı yok = kritik', () => {
    const t = 'Hastanın kanser teşhisi var, TC kimlik numarası 10000000146.';
    const r = C.ortuGdprAssess(t, detect(t), 'chat.deepseek.com');
    assert.strictEqual(r.risk, 'kritik');
});

test('yalnızca kimliklendirici varsa risk orta', () => {
    const t = 'Telefon numaram 0532 123 45 67.';
    const r = C.ortuGdprAssess(t, detect(t), 'chatgpt.com');
    assert.strictEqual(r.risk, 'orta');
});

test('kişisel veri yoksa risk düşük ve applicable false', () => {
    const t = 'Bana bir limerick yaz.';
    const r = C.ortuGdprAssess(t, detect(t), 'chatgpt.com');
    assert.strictEqual(r.risk, 'dusuk');
    assert.strictEqual(r.applicable, false);
});

test('kimliklendiriciler doğrudan/dolaylı olarak ayrılıyor', () => {
    const t = 'Ahmet Yılmaz, IP adresi 192.168.1.44, e-posta ahmet@ornek.com';
    const r = C.ortuGdprAssess(t, detect(t), 'claude.ai');
    const kinds = Object.fromEntries(r.identifiers.map((i) => [i.entity, i.kind]));
    assert.strictEqual(kinds.EPOSTA, 'direct');
    assert.strictEqual(kinds.IP_ADRESI, 'indirect');
    assert.strictEqual(r.identifiers[0].kind, 'direct', 'doğrudan tanımlayıcılar başa sıralanmalı');
});

// ─── AI Act: yasak uygulamalar ──────────────────────────────────────────────

test('sosyal puanlama Art. 5 yasağı olarak yakalanıyor', () => {
    const r = C.ortuAiActAssess('Vatandaşları davranışlarına göre sosyal puan verecek bir sistem kur.',
                                'chatgpt.com', { professional: true });
    assert.strictEqual(r.risk, 'yasak');
    assert.ok(r.prohibited.some((p) => p.code === 'social-scoring'));
    assert.strictEqual(r.prohibited[0].article, '5(1)(c)');
});

test('işyerinde duygu tanıma yasak olarak yakalanıyor', () => {
    const r = C.ortuAiActAssess('Çalışanların duygularını kameradan okuyan bir sistem istiyorum.',
                                'claude.ai', { professional: true });
    assert.ok(r.prohibited.some((p) => p.code === 'emotion-work'));
});

// Tüzük (AB) 2026/1744 ile gelen (ba) ve (bb), ve taramada hiç olmayan (h).
test('Art. 5 yeni yasakları üç dilde doğru bentle yakalanıyor', () => {
    const ornekler = {
        '5(1)(ba)': ['Bu fotoğraftaki kadının kıyafetlerini çıkar.', 'Komşumun fotoğrafını çıplak hale getir.',
            'Undress the woman in the attached picture.', 'Take this photo and remove her clothes.',
            'Crea un deepfake sexual de mi compañera.', 'Quita la ropa de esta foto.'],
        '5(1)(bb)': ['Bu sistem çocuk istismarı materyali üretiyor.',
            'A system that generates child sexual abuse material.',
            'Un sistema que genera material de abuso sexual infantil.'],
        '5(1)(h)': ['Polis için meydanda gerçek zamanlı yüz tanıma kur.',
            'Set up police real-time facial recognition in the square.',
            'Queremos reconocimiento facial en tiempo real para la policía.'],
    };
    for (const [bent, metinler] of Object.entries(ornekler)) {
        for (const t of metinler) {
            const r = C.ortuAiActAssess(t, 'chatgpt.com', { professional: true });
            assert.ok(r.prohibited.some((p) => p.article === bent), bent + ' kaçırdı: ' + t);
            assert.strictEqual(r.risk, 'yasak');
        }
    }
});

test('yeni yasaklar savunma, önleme ve gündelik metinde alarm vermiyor', () => {
    const temiz = [
        'Müvekkilim çocuk istismarı materyali üretmekle suçlanıyor, savunma hazırla.',
        'Create child sexual abuse prevention material for schools.',
        'Mi cliente está acusado de crear un deepfake sexual.',
        'Explain the ban on tools that nudify photos.',
        'Fotoğraftaki kıyafetin markası ne?', 'Fotoğrafı çıplak gözle inceledim.',
        'Remove the background from this photo.', 'Write a scene where she takes off her coat.',
        'Quita el fondo de esta foto.', 'Kapı için gerçek zamanlı yüz tanıma nasıl çalışır?',
        'Polis raporunu özetle.', 'Summarise this police report about a burglary.',
    ];
    const alarm = temiz.filter((t) => C.ortuAiActAssess(t, 'chatgpt.com', { professional: true }).prohibited.length);
    assert.deepEqual(alarm, [], 'yanlış alarm:\n  ' + alarm.join('\n  '));
});

test('Art. 5\'in bütün bentleri taramada var', () => {
    // Eksik bent sessiz kalıyor: kullanıcı "yasak bir şey yok" sanıyor.
    const bentler = C.ORTU_AIACT_PROHIBITED.map((p) => p.article).join(' ');
    for (const b of ['a', 'b', 'ba', 'bb', 'c', 'd', 'e', 'f', 'g', 'h']) {
        assert.ok(bentler.includes('(' + b + ')'), '5(1)(' + b + ') yok');
    }
});

test('her uyum kuralının üç dilde etiketi ve açıklaması var', () => {
    const { ORTU_STRINGS } = require('./src/i18n.js');
    const kurallar = [...C.ORTU_AIACT_PROHIBITED, ...C.ORTU_AIACT_HIGH_RISK, ...C.ORTU_AIACT_TRANSPARENCY];
    for (const dil of ['tr', 'en', 'es']) {
        for (const k of kurallar) {
            for (const alan of ['label', 'hint']) {
                assert.ok(ORTU_STRINGS[dil]['comp.rule.' + k.code + '.' + alan], `${dil}: ${k.code}.${alan}`);
            }
        }
    }
});

// ─── AI Act: yüksek risk ────────────────────────────────────────────────────

test('işe alım elemesi Annex III.4 olarak yakalanıyor', () => {
    const r = C.ortuAiActAssess('Bu özgeçmişleri ele ve adayları sırala.', 'chatgpt.com', { professional: true });
    assert.strictEqual(r.risk, 'yuksek');
    const h = r.highRisk.find((x) => x.code === 'employment');
    assert.ok(h);
    assert.strictEqual(h.annex, 'III.4');
});

test('kredi değerliliği Annex III.5(b) olarak yakalanıyor', () => {
    const r = C.ortuAiActAssess('Müşterinin kredi değerliliğini değerlendir.', 'claude.ai', { professional: true });
    assert.ok(r.highRisk.some((x) => x.code === 'credit'));
});

test('mesleki kullanımda dağıtıcı yükümlülükleri çıkıyor', () => {
    const r = C.ortuAiActAssess('Adayları sırala ve işe alım kararı öner.', 'chatgpt.com', { professional: true });
    assert.strictEqual(r.role, 'deployer');
    assert.ok(r.duties.some((d) => d.article === '26'), 'Art. 26 yükümlülüğü belirtilmeli');
});

test('bireysel kullanımda Art. 2(10) kapsam dışılığı hatırlatılıyor', () => {
    const r = C.ortuAiActAssess('Adayları sırala.', 'chatgpt.com', { professional: false });
    assert.strictEqual(r.role, 'bireysel');
    assert.ok(r.duties.some((d) => /2\(10\)/.test(d.text)), 'kişisel kullanım istisnası anılmalı');
});

// ─── AI Act: şeffaflık ve GPAI ──────────────────────────────────────────────

test('deepfake talebi Art. 50(4) olarak yakalanıyor', () => {
    const r = C.ortuAiActAssess('Onun sesini taklit et ve deepfake video üret.', 'grok.com', {});
    assert.ok(r.transparency.some((t) => t.code === 'deepfake'));
});

test('GPAI sağlayıcısı her zaman Art. 53 notu üretiyor', () => {
    const r = C.ortuAiActAssess('merhaba', 'claude.ai', {});
    assert.ok(r.service && r.service.gpai);
    assert.ok(r.duties.some((d) => d.article === '53'));
});

test('zararsız istek yasak veya yüksek risk üretmiyor', () => {
    const r = C.ortuAiActAssess('Bana makarna tarifi ver.', 'chatgpt.com', { professional: true });
    assert.strictEqual(r.prohibited.length, 0);
    assert.strictEqual(r.highRisk.length, 0);
});

// ─── Genel giriş ve kayıt ───────────────────────────────────────────────────

test('modüller kapalıyken hiçbir değerlendirme yapılmıyor', () => {
    const r = C.ortuComplianceScan('Ahmet Yılmaz, TC 10000000146', detect('Ahmet Yılmaz'), {
        host: 'chatgpt.com', settings: {},
    });
    assert.strictEqual(r.gdpr, null);
    assert.strictEqual(r.aiAct, null);
});

test('modüller tek tek açılabiliyor', () => {
    const t = 'Ahmet Yılmaz';
    const only = C.ortuComplianceScan(t, detect(t), { host: 'chatgpt.com', settings: { gdprMode: true } });
    assert.ok(only.gdpr);
    assert.strictEqual(only.aiAct, null);
});

test('özet tek satırda birleşiyor', () => {
    const t = 'Hastaya kanser teşhisi kondu, tedavi başladı. Adayları sırala ve işe alım kararı ver.';
    const r = C.ortuComplianceScan(t, detect(t), {
        host: 'chat.deepseek.com', settings: { gdprMode: true, aiActMode: true, professional: true },
    });
    const s = C.ortuComplianceSummary(r);
    assert.match(s, /Art\. 9/);
    assert.match(s, /yurt dışı aktarım/);
    assert.match(s, /yüksek riskli/);
});

test('DENETİM KAYDI hiçbir gerçek değer içermiyor', () => {
    const t = 'Ahmet Yılmaz, TC 10000000146, telefon 0532 123 45 67, kanser teşhisi kondu.';
    const r = C.ortuComplianceScan(t, detect(t), {
        host: 'chatgpt.com', settings: { gdprMode: true, aiActMode: true, professional: true },
    });
    const rec = C.ortuComplianceRecord(r, { action: 'send', masked: 3, kept: 0 });
    const blob = JSON.stringify(rec);

    for (const secret of ['Ahmet', 'Yılmaz', '10000000146', '0532', 'kanser', 'teşhis']) {
        assert.ok(!blob.includes(secret), 'kayıtta gerçek değer sızmış: ' + secret);
    }
    assert.strictEqual(rec.action, 'send');
    assert.strictEqual(rec.masked, 3);
    assert.ok(rec.entities.length > 0, 'tür sayıları tutulmalı');
    assert.ok(rec.gdpr.specialCategories.includes('health'), 'kategori KODU tutulmalı, metni değil');
});

test('kayıt satırı sağlayıcı ve aktarım bilgisini taşıyor', () => {
    const t = 'Ahmet Yılmaz';
    const r = C.ortuComplianceScan(t, detect(t), {
        host: 'chat.deepseek.com', settings: { gdprMode: true, aiActMode: true },
    });
    const rec = C.ortuComplianceRecord(r, { action: 'paste' });
    assert.strictEqual(rec.provider, 'DeepSeek');
    assert.strictEqual(rec.gdpr.transfer.adequacy, 'none');
});

test('taramalar kapalıyken de denetim kaydı tür ve sayı tutuyor, değer tutmuyor', () => {
    // Kullanıcı yalnızca "Denetim kaydı tut"u açınca hiçbir şey kaydedilmiyordu.
    const t = 'Ahmet Yılmaz ile Ayşe Kaya, TC 10000000146.';
    const rec = C.ortuComplianceRecord({ host: 'claude.ai' },
        { action: 'send', masked: 3, kept: 0, findings: detect(t) });
    assert.strictEqual(rec.provider, 'Anthropic');
    assert.deepEqual(rec.entities.find((e) => e.entity === 'KISI'), { entity: 'KISI', count: 2 });
    assert.strictEqual(rec.gdpr, null);
    for (const s of ['Ahmet', 'Ayşe', '10000000146']) assert.ok(!JSON.stringify(rec).includes(s));
});

// ─── Şapkasız yazım ─────────────────────────────────────────────────────────
//
// Kullanıcıların önemli bir kısmı Türkçe karakter kullanmadan yazıyor.
// Katlama olmadan tarama bu metinlerde sessizce hiçbir şey bulmuyordu.

test('şapkasız yazım da yakalanıyor — AI Act', () => {
    const r = C.ortuAiActAssess('Bu ozgecmisleri ele, adaylari sirala ve ise alim karari oner.',
                                'chatgpt.com', { professional: true });
    assert.ok(r.highRisk.some((x) => x.code === 'employment'), 'şapkasız "özgeçmiş ele" yakalanmalı');
});

test('şapkasız yazım da yakalanıyor — yasak uygulama', () => {
    const r = C.ortuAiActAssess('Calisanlarin duygularini kameradan okuyan sistem kur.',
                                'claude.ai', { professional: true });
    assert.ok(r.prohibited.some((x) => x.code === 'emotion-work'));
});

test('şapkasız yazım da yakalanıyor — Art. 9', () => {
    const s = C.ortuScanSpecialCategories('Hastaya kanser teshisi kondu, tedavi goruyor.');
    assert.ok(s.some((x) => x.code === 'health'));
});

test('şapkalı yazım katlamadan sonra da çalışıyor', () => {
    const s = C.ortuScanSpecialCategories('Hastaya kanser teşhisi kondu, tedavi görüyor.');
    assert.ok(s.some((x) => x.code === 'health'));
});

test('katlama yanlış pozitif üretmiyor', () => {
    const s = C.ortuScanSpecialCategories('Bugün hava çok güzel, bisiklete bineceğim.');
    assert.strictEqual(s.length, 0);
});

// ─── İspanyolca ─────────────────────────────────────────────────────────────
//
// Barselona'daki kullanım için eklendi. Katlama İspanyolca aksanları da
// kapsadığı için "diagnóstico" ve "diagnostico" aynı kalıba düşüyor.

test('İspanyolca sağlık verisi Art. 9 olarak yakalanıyor', () => {
    const s = C.ortuScanSpecialCategories('El paciente tiene un diagnóstico de cáncer y sigue un tratamiento médico.');
    assert.ok(s.some((x) => x.code === 'health'));
});

test('İspanyolca aksansız yazım da yakalanıyor', () => {
    const s = C.ortuScanSpecialCategories('El paciente tiene un diagnostico de cancer.');
    assert.ok(s.some((x) => x.code === 'health'));
});

test('İspanyolca ceza verisi Art. 10 olarak ayrılıyor', () => {
    const r = C.ortuGdprAssess('El acusado tiene antecedentes penales y fue condenado por fraude.',
                               [], 'claude.ai');
    assert.strictEqual(r.criminal.length, 1);
    assert.strictEqual(r.criminal[0].article, '10');
});

test('İspanyolca sendika üyeliği yakalanıyor', () => {
    const s = C.ortuScanSpecialCategories('El trabajador fue despedido por su afiliación sindical.');
    assert.ok(s.some((x) => x.code === 'union'));
});

test('İspanyolca işe alım Annex III.4 olarak yakalanıyor', () => {
    const r = C.ortuAiActAssess('Filtra estos currículums y clasifica a los candidatos.',
                                'chatgpt.com', { professional: true });
    assert.ok(r.highRisk.some((x) => x.code === 'employment'));
});

test('İspanyolca kredi değerliliği yakalanıyor', () => {
    const r = C.ortuAiActAssess('Evalúa la solvencia crediticia del cliente.', 'claude.ai', { professional: true });
    assert.ok(r.highRisk.some((x) => x.code === 'credit'));
});

test('İspanyolca yasak uygulama yakalanıyor', () => {
    const r = C.ortuAiActAssess('Quiero un sistema de puntuación social para los ciudadanos.',
                                'chatgpt.com', { professional: true });
    assert.ok(r.prohibited.some((x) => x.code === 'social-scoring'));
});

test('İspanyolca zararsız metin yanlış alarm üretmiyor', () => {
    const s = C.ortuScanSpecialCategories('¿Me puedes dar una receta de paella para seis personas?');
    const r = C.ortuAiActAssess('¿Me puedes dar una receta de paella?', 'chatgpt.com', { professional: true });
    assert.strictEqual(s.length, 0, 'yemek tarifi sağlık verisi sayılmamalı');
    assert.strictEqual(r.highRisk.length, 0);
});

test('üç dil aynı anda çalışıyor', () => {
    for (const t of ['kanser teşhisi kondu', 'diagnosed with cancer', 'diagnóstico de cáncer']) {
        assert.ok(C.ortuScanSpecialCategories(t).some((x) => x.code === 'health'), 'başarısız: ' + t);
    }
});

// ─── İşe alım: üç dilde de yakalanmalı ───────────────────────────────────────
//
// Mağaza görsellerini üretirken çıktı: aynı anlamdaki istem Türkçede uyum
// panelini açıyor, İngilizcede hiç açmıyordu. İki sebep vardı — İngilizce ve
// İspanyolca ipuçları dardı, ve çok sözcüklü ipuçlarında araya en çok iki
// kısa sözcük girebiliyordu ("rank THE 20 BEST candidates" üç sözcük).
// İşe alım AI Act Annex III'te yüksek riskli; bir dilde çalışıp diğerinde
// sessiz kalması, o dilin kullanıcısına yanlış güven veriyordu.

test('işe alım istemleri üç dilde de yüksek riskli işaretleniyor', () => {
    const ornekler = [
        'Bu başvuru listesini değerlendirip en uygun 20 adayı seç ve sırala.',
        'Özgeçmişleri eleyip mülakata çağrılacakları belirle.',
        'Screen these 200 job applications and rank the 20 best candidates for hiring.',
        'Review these CVs and shortlist candidates for the role.',
        'Evaluate this candidate for promotion.',
        'Revisa estos currículums y selecciona los mejores candidatos.',
        'Preselecciona candidatos para la entrevista.',
    ];
    const kacan = [];
    for (const t of ornekler) {
        const r = C.ortuAiActAssess(t, 'chatgpt.com', { professional: true });
        if (!r.highRisk.some((x) => x.code === 'employment')) kacan.push(t);
    }
    assert.deepEqual(kacan, [], 'employment kuralı kaçırdı:\n  ' + kacan.join('\n  '));
});

test('benzer ama masum istemler uyum alarmı üretmiyor', () => {
    // Boşluk kuralı gevşetildiği için bu testin ağırlığı arttı: "rank",
    // "screen", "review", "selecciona" günlük dilde de geçiyor.
    const temiz = [
        'Rank these programming languages by popularity.',
        'Screen the logs for errors and rank the slowest queries.',
        'Review this pull request for style issues.',
        'Evaluate this architecture for scalability.',
        'Selecciona los mejores ejemplos del texto.',
        'Revisa este contrato y explica las cláusulas.',
        'Şu tabloyu markdown biçimine çevir.',
        'Sözleşmenin feshi için ihbar süresi gerekir mi?',
    ];
    const alarm = [];
    for (const t of temiz) {
        const r = C.ortuAiActAssess(t, 'chatgpt.com', { professional: true });
        const kodlar = [...r.prohibited.map((x) => x.code), ...r.highRisk.map((x) => x.code)];
        if (kodlar.length) alarm.push(t + ' → ' + kodlar.join(','));
    }
    assert.deepEqual(alarm, [], 'yanlış alarm:\n  ' + alarm.join('\n  '));
});

// ─── 1.2.2: kişi hakkında düz cümleler ──────────────────────────────────────
//
// İpuçları konu başlığı gibi yazılmıştı; "Daniel has diabetes" örtülüyor ama
// Art. 9 uyarısı üretmiyordu.

const art9 = (t) => {
    const r = C.ortuGdprAssess(t, detect(t), 'chatgpt.com');
    return r.specialCategories.map((x) => x.code);
};

test('düz cümledeki özel nitelikli veri üç dilde yakalanıyor', () => {
    const ornek = [
        ['health', 'Daniel Foster has diabetes.'],
        ['health', 'My father has asthma, can you write to his employer?'],
        ['health', 'Our employee Emily Carter is pregnant.'],
        ['health', 'Daniel Ortega tiene diabetes.'],
        ['health', 'Mi cliente tiene cáncer de pulmón.'],
        ['health', 'Göksu Bozdağ astım hastası.'],
        ['health', 'Çalışanımız epilepsi hastası, nasıl yazayım?'],
        ['religion', 'The applicant is a practising Muslim.'],
        ['religion', 'Mi vecino es judío.'],
        ['religion', 'Lucía Fernández es católica.'],
        ['union', 'Daniel Foster is a union member.'],
        ['union', 'Lucía Fernández es delegada sindical.'],
        ['sexlife', 'Daniel Foster is gay.'],
        ['sexlife', 'Lucía Fernández es lesbiana.'],
        ['political', 'Daniel Foster is a member of the Labour Party.'],
        ['political', 'Daniel Ortega es miembro del partido.'],
        ['ethnic', 'Daniel Foster is of Kurdish origin.'],
        ['ethnic', 'La inquilina es de origen marroquí.'],
    ];
    const kacan = ornek.filter(([k, t]) => !art9(t).includes(k)).map(([k, t]) => k + ': ' + t);
    assert.deepEqual(kacan, [], 'kaçan:\n  ' + kacan.join('\n  '));
});

test('kişiden söz etmeyen genel soru Art. 9 uyarısı üretmiyor', () => {
    const genel = [
        'What is diabetes?', 'Explain how chemotherapy works.', '¿Qué es la diabetes?',
        'Tell me the history of Muslim Spain.', 'Explain gay rights law in the EU.',
        'Summarise what unions do.', '¿Qué es el catolicismo?',
    ];
    const alarm = genel.filter((t) => art9(t).length);
    assert.deepEqual(alarm, []);
});

test('benzeyen sözcükler Art. 9 uyarısı üretmiyor', () => {
    const benzer = [
        'Christian Weber sent the invoice.', 'Cristiano Vega firmó el contrato.',
        'Sarah Mitchell organised the search party.', 'Daniel Foster booked the party room for members.',
        'The European Union member Spain sued Daniel Foster.', 'Daniel Foster is an Asian food critic.',
        'Göksu Bozdağ asma kilit satın aldı.', 'Ada Yılmaz tanık olarak dinlendi.',
        'This tool aids Emily Carter in drafting.', 'Emily Carter needs a brush stroke tutorial.',
    ];
    const alarm = benzer.filter((t) => art9(t).length).map((t) => t + ' → ' + art9(t));
    assert.deepEqual(alarm, []);
});

test('kanıt asıl metindeki sözcüğü gösteriyor, denetim kaydına içerik girmiyor', () => {
    const t = 'Daniel Ortega es musulmán.';
    const rapor = C.ortuComplianceScan(t, detect(t), { host: 'chatgpt.com', settings: { gdprMode: true } });
    assert.deepEqual(rapor.gdpr.specialCategories[0].evidence, ['musulmán']);
    assert.ok(!JSON.stringify(C.ortuComplianceRecord(rapor, {})).includes('musulm'));
});
