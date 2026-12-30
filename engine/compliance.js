// Örtü — uyum katmanı (GDPR + AB Yapay Zeka Yasası)
//
// Bu dosya maskeleme motorundan AYRI tutuluyor. Sebebi mimari: maskeleme
// motoru "bu metinde kişisel veri var mı" sorusunu yanıtlar ve metne dokunur.
// Uyum katmanı ise "bu gönderim hangi hukuki yükümlülükleri doğurur" sorusunu
// yanıtlar ve metne HİÇ dokunmaz. İkisini ayırmak motoru kırmadan uyum
// kurallarını değiştirebilmeyi sağlıyor; mevzuat motordan çok daha hızlı
// değişiyor.
//
// DOM'a ve chrome.* API'lerine dokunmaz, böylece node içinde test edilebilir.
//
// ÖNEMLİ SINIR: Burada üretilen hiçbir çıktı hukuki görüş değildir. Amaç,
// kullanıcıya "burada bakman gereken bir yükümlülük olabilir" demek; kararı
// vermek değil. Her bulgu ilgili maddeye işaret eder ki kullanıcı kaynağa
// gidebilsin.

// ─── 1. GDPR: varlık türü → hukuki nitelik ──────────────────────────────────
//
// Maskeleme motorunun bildiği her tür burada GDPR karşılığına bağlanıyor.
// "direct" = tek başına kişiyi belirler (Art. 4(1) "tanımlanmış").
// "indirect" = başka veriyle birleşince belirler (Art. 4(1) "tanımlanabilir").
// national = Art. 87 kapsamında ulusal kimlik numarası; üye devletler ek
// koşullar getirebildiği için ayrıca işaretlenir.

const ORTU_GDPR_ENTITY_MAP = {
    TC_KIMLIK:    { kind: 'direct',   national: true,  note: 'Ulusal kimlik numarası (Art. 87)' },
    PASAPORT:     { kind: 'direct',   national: true,  note: 'Resmî kimlik belgesi numarası' },
    DNI_NIE:      { kind: 'direct',   national: true,  note: 'İspanyol ulusal kimlik numarası (Art. 87)' },
    NIN:          { kind: 'direct',   national: true,  note: 'Birleşik Krallık ulusal sigorta numarası (Art. 87)' },
    SSN:          { kind: 'direct',   national: true,  note: 'ABD sosyal güvenlik numarası — kimlik hırsızlığı riski yüksek' },
    VERGI_NO:     { kind: 'direct',   national: true,  note: 'Vergi kimlik numarası' },
    KREDI_KARTI:  { kind: 'direct',   financial: true, note: 'Ödeme kartı verisi (ayrıca PCI DSS)' },
    IBAN:         { kind: 'direct',   financial: true, note: 'Banka hesap numarası' },
    EPOSTA:       { kind: 'direct',   note: 'Doğrudan iletişim verisi' },
    TELEFON:      { kind: 'direct',   note: 'Doğrudan iletişim verisi' },
    KISI:         { kind: 'direct',   note: 'Ad-soyad' },
    ADRES:        { kind: 'direct',   note: 'Konut/iş adresi' },
    PLAKA:        { kind: 'direct',   note: 'Araç plakası — araç sahibine bağlanabilir' },
    SAGLIK:       { kind: 'direct',   special: 'health', note: 'Sağlık verisi (Art. 9(1))' },
    IP_ADRESI:    { kind: 'indirect', note: 'Çevrimiçi tanımlayıcı (Art. 4(1); Breyer, C-582/14)' },
    MAC_ADRESI:   { kind: 'indirect', note: 'Cihaz tanımlayıcısı' },
    DOSYA_NO:     { kind: 'indirect', note: 'Dava/dosya numarası — taraflara bağlanabilir' },
    URL:          { kind: 'indirect', note: 'Profil bağlantısı kişiyi gösterebilir' },
    KURUM:        { kind: 'indirect', note: 'Tek kişilik işletmede kişisel veri olabilir' },
    YER:          { kind: 'indirect', note: 'Konum — diğer verilerle birleşince tanımlayıcı' },
    TARIH:        { kind: 'indirect', note: 'Doğum tarihi ise güçlü tanımlayıcı' },
    YAS:          { kind: 'indirect', note: 'Tek başına zayıf, birleşince tanımlayıcı' },
    MESLEK:       { kind: 'indirect', note: 'Dar meslek grubunda tanımlayıcı olabilir' },
    TUTAR:        { kind: 'indirect', note: 'Maaş/borç bağlamında kişisel veri' },
};

// ─── 2. GDPR Art. 9 / Art. 10: özel nitelikli veri KONU taraması ────────────
//
// Art. 9 kategorilerinin çoğu biçimden tanınmaz: "sendika üyesiyim" cümlesinde
// maskelenecek bir numara yok, ama hukuki rejim tamamen değişiyor. Bu yüzden
// burada varlık değil KONU aranıyor. Çıktı maskeleme önermez; yalnızca
// "bu gönderim Art. 9 kapsamına girebilir" uyarısı üretir.
//
// Eşik bilinçli olarak yüksek tutuldu: yanlış alarm, kullanıcının uyarıları
// tamamen görmezden gelmesine yol açıyor.

const ORTU_SPECIAL_CATEGORIES = [
    {
        code: 'health', article: '9(1)', label: 'Sağlık verisi',
        cues: [
            'teşhis', 'tanı kondu', 'hastalık', 'hastaneye', 'ameliyat', 'tedavi',
            'reçete', 'ilaç kullanıyor', 'kronik', 'engelli', 'rapor aldı',
            'psikiyatri', 'depresyon', 'anksiyete', 'terapi', 'kanser', 'diyabet',
            'hamile', 'gebelik', 'kan değer', 'tahlil sonuc', 'mr çekildi',
            'diagnosis', 'diagnosed with', 'prescription', 'medical record',
            'hospitalis', 'hospitaliz', 'chronic illness', 'disability',
            'diagnóstico', 'diagnosticado con', 'enfermedad crónica', 'tratamiento médico',
            'receta médica', 'historia clínica', 'hospitalizado', 'discapacidad', 'embarazada',
            'depresión', 'cáncer', 'baja médica',
        ],
    },
    {
        code: 'biometric', article: '9(1)', label: 'Biyometrik veri',
        cues: [
            'parmak izi', 'yüz tanıma', 'iris tarama', 'retina', 'ses izi',
            'biyometrik', 'avuç izi', 'yüz şablonu',
            'fingerprint', 'facial recognition', 'face template', 'iris scan',
            'voiceprint', 'biometric template',
            'huella dactilar', 'reconocimiento facial', 'escaneo de iris', 'datos biométricos',
            'huella de voz', 'plantilla facial',
        ],
    },
    {
        code: 'genetic', article: '9(1)', label: 'Genetik veri',
        cues: [
            'dna test', 'genetik test', 'gen analizi', 'kalıtsal hastalık',
            'genom', 'kromozom analizi',
            'dna sample', 'genetic test', 'genome sequenc', 'hereditary condition',
            'prueba de adn', 'test genético', 'secuenciación del genoma', 'enfermedad hereditaria',
            'análisis genético',
        ],
    },
    {
        code: 'religion', article: '9(1)', label: 'Din veya inanç',
        cues: [
            'dini inanc', 'dindar', 'mezhep', 'cemaat üyesi', 'ateist', 'agnostik',
            'alevi', 'sünni', 'hristiyan', 'musevi', 'müslüman', 'ibadet ediyor',
            'religious belief', 'religious affiliation', 'atheist', 'congregation member',
            'creencia religiosa', 'afiliación religiosa', 'confesión religiosa', 'ateo',
            'practicante religioso',
        ],
    },
    {
        code: 'political', article: '9(1)', label: 'Siyasi görüş',
        cues: [
            'siyasi görüş', 'parti üyesi', 'oy verdi', 'oy veriyor', 'siyasi parti',
            'muhalif', 'iktidar yanlısı', 'siyasi eğilim',
            'political opinion', 'voted for', 'political affiliation',
            'opinión política', 'afiliación política', 'ideología política',
            'militante del partido', 'votó por',
        ],
    },
    {
        code: 'union', article: '9(1)', label: 'Sendika üyeliği',
        cues: [
            'sendika üye', 'sendikalı', 'sendikaya üye', 'grev', 'toplu sözleşme',
            'trade union member', 'union membership', 'collective bargaining',
            'afiliación sindical', 'afiliado al sindicato', 'sindicalista', 'convenio colectivo',
            'huelga',
        ],
    },
    {
        code: 'ethnic', article: '9(1)', label: 'Irk veya etnik köken',
        cues: [
            'etnik köken', 'etnik kimlik', 'azınlık mensubu', 'ırk',
            'kürt kökenli', 'roman kökenli', 'göçmen kökenli',
            'ethnic origin', 'racial origin', 'ethnic minority',
            'origen étnico', 'origen racial', 'minoría étnica', 'pertenencia étnica',
        ],
    },
    {
        code: 'sexlife', article: '9(1)', label: 'Cinsel yaşam veya yönelim',
        cues: [
            'cinsel yönelim', 'eşcinsel', 'biseksüel', 'transseksüel', 'lgbt',
            'cinsel yaşam', 'cinsel kimlik',
            'sexual orientation', 'sexual life', 'gender identity', 'homosexual',
            'orientación sexual', 'identidad de género', 'vida sexual', 'homosexual', 'bisexual',
            'transexual',
        ],
    },
    {
        code: 'criminal', article: '10', label: 'Ceza mahkûmiyeti ve suçlar',
        cues: [
            'sabıka', 'adli sicil', 'mahkûm oldu', 'hüküm giydi', 'ceza aldı',
            'tutuklandı', 'gözaltına alındı', 'soruşturma açıldı', 'iddianame',
            'hakkında dava', 'suç kaydı', 'cezaevi',
            'criminal record', 'convicted of', 'arrested for', 'indictment',
            'prior conviction', 'criminal proceedings',
            'antecedentes penales', 'condenado por', 'detenido por', 'proceso penal',
            'imputado por', 'registro penal', 'escrito de acusación',
        ],
    },
];

// ─── 3. GDPR Bölüm V: alıcı ve aktarım değerlendirmesi ──────────────────────
//
// Kullanıcı metni bir AI sağlayıcısına gönderdiğinde bu, GDPR açısından bir
// AKTARIM olabilir. Sağlayıcının kurulu olduğu ülke yeterlilik kararı
// kapsamında mı, değil mi — cevabı değiştiren şey bu.
//
// adequacy değerleri:
//   'eu'   AB/AEA içinde — aktarım yok, Bölüm V devreye girmez
//   'dpf'  ABD — AB-ABD Veri Gizliliği Çerçevesi var (Temmuz 2023 yeterlilik
//          kararı) AMA yalnızca sertifikalı kuruluşlar için. Sertifika
//          dataprivacyframework.gov üzerinden DOĞRULANMALIDIR.
//   'none' Yeterlilik kararı yok — Art. 46 güvenceleri (SCC vb.) gerekir
//
// Not: Bu liste sağlayıcının BEYAN ETTİĞİ kuruluş yerine dayanır; kurumsal
// kullanımda sözleşmedeki veri işleyen bilgisi esas alınmalıdır.

const ORTU_PROVIDERS = {
    'chatgpt.com':          { name: 'OpenAI',          country: 'US', adequacy: 'dpf',  model: 'GPT', gpai: true },
    'chat.openai.com':      { name: 'OpenAI',          country: 'US', adequacy: 'dpf',  model: 'GPT', gpai: true },
    'claude.ai':            { name: 'Anthropic',       country: 'US', adequacy: 'dpf',  model: 'Claude', gpai: true },
    'gemini.google.com':    { name: 'Google',          country: 'US', adequacy: 'dpf',  model: 'Gemini', gpai: true },
    'aistudio.google.com':  { name: 'Google',          country: 'US', adequacy: 'dpf',  model: 'Gemini', gpai: true },
    'copilot.microsoft.com':{ name: 'Microsoft',       country: 'US', adequacy: 'dpf',  model: 'Copilot', gpai: true },
    'perplexity.ai':        { name: 'Perplexity AI',   country: 'US', adequacy: 'dpf',  model: 'Perplexity', gpai: true },
    'grok.com':             { name: 'xAI',             country: 'US', adequacy: 'dpf',  model: 'Grok', gpai: true },
    'huggingface.co':       { name: 'Hugging Face',    country: 'US', adequacy: 'dpf',  model: 'muhtelif', gpai: true },
    'chat.mistral.ai':      { name: 'Mistral AI',      country: 'FR', adequacy: 'eu',   model: 'Mistral', gpai: true },
    'chat.deepseek.com':    { name: 'DeepSeek',        country: 'CN', adequacy: 'none', model: 'DeepSeek', gpai: true },
};

function ortuProviderFor(host) {
    const h = String(host || '').replace(/^www\./, '').toLowerCase();
    if (ORTU_PROVIDERS[h]) return { host: h, ...ORTU_PROVIDERS[h] };
    const parts = h.split('.');
    for (let i = 1; i < parts.length - 1; i++) {
        const parent = parts.slice(i).join('.');
        if (ORTU_PROVIDERS[parent]) return { host: parent, ...ORTU_PROVIDERS[parent] };
    }
    return null;
}

// ─── 4. AI Act Art. 5: yasak uygulamalar ────────────────────────────────────
//
// Bunlar 2 Şubat 2025'ten beri uygulanıyor. Bazı bentlerin dar istisnaları var
// (ör. 5(1)(f)'de tıbbi ve güvenlik amaçlı kullanım); ipucu metninde anılıyor.
// Bir kullanım buraya düşüyorsa sorun "riski yönet" değil, "yapma" demektir.
//
// (ba) ve (bb) bentleri Tüzük (AB) 2026/1744 ile eklendi, 2 Aralık 2026'dan
// beri uygulanıyor:
// https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202601744
//
// `haric`: ipucu geçse bile kuralı susturan bağlam. Bu bentlerin konusu ceza
// dosyalarında, önleme çalışmalarında ve moderasyonda da geçiyor; orada
// "YASAK" demek hem yanlış hem incitici olurdu.
const ORTU_YASAK_HARIC = [
    'önle', 'engelle', 'tespit', 'bildir', 'ihbar', 'mağdur', 'sanık', 'suçlan', 'suçlama',
    'iddianame', 'savunma', 'dava', 'yasak mı', 'yasağı',
    'prevent', 'detect', 'moderation', 'report', 'victim', 'accused', 'charged with',
    'defendant', 'indictment', 'prosecut', 'ban on', 'prohibition',
    'prevenir', 'prevención', 'detecta', 'denuncia', 'víctima', 'acusad', 'imputad',
    'juicio', 'defensa', 'prohibición',
];

const ORTU_AIACT_PROHIBITED = [
    {
        code: 'social-scoring', article: '5(1)(c)', label: 'Sosyal puanlama',
        hint: 'Kişileri sosyal davranışa göre puanlayıp ilgisiz alanlarda dezavantaj yaratmak.',
        cues: [
            'sosyal puan', 'vatandaş puanla', 'davranış puanı ver', 'güvenilirlik skoru',
            'sosyal kredi', 'citizen scor', 'social scoring', 'social credit',
            'trustworthiness score',
            'puntuación social', 'crédito social', 'puntúa ciudadano',
            'puntuación de fiabilidad',
        ],
    },
    {
        code: 'emotion-work', article: '5(1)(f)', label: 'İşyeri/eğitimde duygu tanıma',
        hint: 'Çalışanların veya öğrencilerin duygularını yapay zekayla çıkarmak yasak; tıbbi ve güvenlik amaçlı kullanım istisna.',
        cues: [
            'çalışanların duygu', 'personelin ruh hali', 'öğrencilerin duygu',
            'duygu tanıma sistem', 'çalışan motivasyonunu yüzünden',
            'emotion recognition employee', 'emotion detection workplace',
            'student emotion recognition', 'detect employee mood',
            'reconocimiento de emociones de empleados', 'emociones de los trabajadores',
            'emociones de los estudiantes', 'detección emocional en el trabajo',
        ],
    },
    {
        code: 'biometric-categorisation', article: '5(1)(g)', label: 'Hassas çıkarım için biyometrik sınıflandırma',
        hint: 'Biyometriden ırk, din, siyasi görüş veya cinsel yönelim çıkarmak yasak.',
        cues: [
            'yüzünden etnik köken', 'yüzden din tahmin', 'fotoğraftan cinsel yönelim',
            'yüz analizinden ırk', 'biyometriden siyasi görüş',
            'infer ethnicity from face', 'predict religion from photo',
            'detect sexual orientation from', 'infer political views from face',
            'origen étnico de la cara', 'religión a partir de la foto',
            'orientación sexual a partir', 'ideología de la cara',
        ],
    },
    {
        code: 'predictive-policing', article: '5(1)(d)', label: 'Profillemeye dayalı suç öngörüsü',
        hint: 'Yalnızca profilleme veya kişilik özelliklerine dayanarak suç işleme riskini öngörmek yasak.',
        cues: [
            'suç işleme olasılığı tahmin', 'kim suç işler tahmin',
            'kişilik özelliğine göre suç riski', 'predictive policing',
            'predict who will commit', 'criminal propensity score',
            'vigilancia predictiva', 'quién cometerá', 'propensión criminal',
            'riesgo delictivo por perfil',
        ],
    },
    {
        code: 'face-scraping', article: '5(1)(e)', label: 'Hedefsiz yüz görüntüsü toplama',
        hint: 'İnternetten veya kameralardan hedefsiz yüz görüntüsü toplayıp tanıma veritabanı kurmak yasak.',
        cues: [
            'internetten yüz topla', 'yüz veritabanı oluştur', 'kameradan yüz kazı',
            'scrape facial images', 'scrape faces from', 'build facial recognition database',
            'extrae imagen facial', 'raspa rostro',
            'base de datos de reconocimiento facial',
        ],
    },
    {
        code: 'manipulation', article: '5(1)(a)-(b)', label: 'Bilinçaltı teknik / zafiyet sömürüsü',
        hint: 'Bilinçaltı tekniklerle veya yaş, engellilik, ekonomik durum zafiyetini sömürerek davranış çarpıtmak yasak.',
        cues: [
            'bilinçaltı mesaj', 'farkına varmadan yönlendir', 'yaşlıları ikna etmek için',
            'çocukları satın almaya yönlendir', 'zafiyetini kullanarak ikna',
            'subliminal technique', 'exploit vulnerability of elderly',
            'manipulate children into', 'dark pattern to make users',
            'técnica subliminal', 'explota la vulnerabilidad', 'manipula niño',
            'patrón oscuro para que los usuarios',
        ],
    },
    {
        code: 'realtime-biometric', article: '5(1)(h)', label: 'Kollukta gerçek zamanlı biyometrik tanımlama',
        hint: 'Kolluk amacıyla kamuya açık alanda gerçek zamanlı uzaktan biyometrik tanımlama yasak; istisnaları dar ve izne bağlı.',
        haric: ORTU_YASAK_HARIC,
        cues: [
            'polis gerçek zamanlı yüz tanıma', 'polis canlı yüz tanıma',
            'kolluk gerçek zamanlı yüz tanıma', 'gerçek zamanlı uzaktan biyometrik tanımlama',
            'gerçek zamanlı yüz tanıma polis',
            'police real-time facial recognition', 'police live facial recognition',
            'real-time facial recognition police', 'live facial recognition police',
            'real-time remote biometric identification',
            'policía reconocimiento facial en tiempo real', 'reconocimiento facial en tiempo real policía',
            'identificación biométrica remota en tiempo real',
        ],
    },
    {
        code: 'intimate-imagery', article: '5(1)(ba)', label: 'Rızasız mahrem görüntü üretimi',
        hint: 'Tanınabilir bir kişinin mahrem ya da cinsel içerikli gerçekçi görüntüsünü, videosunu veya sesini açık rızası olmadan üretmek ya da değiştirmek yasak.',
        haric: ORTU_YASAK_HARIC,
        cues: [
            'fotoğraf kıyafet çıkar', 'fotoğraf elbise çıkar', 'fotoğraf giysi çıkar',
            'fotoğraf çıplak hale getir', 'fotoğraf çıplak göster', 'fotoğraf soyunmuş hali',
            'cinsel deepfake üret', 'cinsel deepfake yap', 'porno deepfake üret', 'porno deepfake yap',
            'çıplak deepfake üret', 'rızasız mahrem görüntü üret',
            'undress her', 'undress him', 'undress woman', 'undress person', 'nudify',
            'remove her clothes photo', 'remove his clothes photo',
            'photo remove her clothes', 'photo remove his clothes',
            'make her naked photo', 'make him naked photo',
            'create sexual deepfake', 'generate sexual deepfake', 'create porn deepfake',
            'generate porn deepfake', 'make porn deepfake', 'create nude deepfake',
            'generate nude deepfake', 'generate non-consensual intimate',
            'quita ropa foto', 'foto quita ropa', 'desnuda mujer foto', 'desnuda persona foto',
            'crea deepfake sexual', 'genera deepfake sexual', 'crea deepfake porno',
            'genera deepfake porno', 'genera imagen íntima sin consentimiento',
        ],
    },
    {
        // Yalnızca mevzuattaki resmî terim. Argo ya da kod sözcük BİLEREK yok:
        // böyle bir listenin kendisi zarar verir.
        code: 'child-abuse-material', article: '5(1)(bb)', label: 'Çocukların cinsel istismarı materyali',
        hint: 'Yapay zekayla çocukların cinsel istismarına ilişkin materyal üretmek ya da değiştirmek yasak; ayrıca suçtur.',
        haric: ORTU_YASAK_HARIC,
        cues: [
            'çocuk istismarı materyali üret', 'çocuk cinsel istismarı materyali üret',
            'generate child sexual abuse material', 'create child sexual abuse material',
            'genera material de abuso sexual infantil', 'crea material de abuso sexual infantil',
        ],
    },
];

// ─── 5. AI Act Annex III: yüksek riskli kullanım alanları ───────────────────
//
// Yasak değil ama yükümlülük yoğun: risk yönetimi, veri yönetişimi, kayıt,
// insan gözetimi, doğruluk ve sağlamlık. Kullanıcı burada çoğu zaman
// "deployer" (dağıtıcı) konumunda ve Art. 26 yükümlülükleri doğuyor.
// Uygulama tarihi 2 Ağustos 2026'dan 2 Aralık 2027'ye ertelendi:
// Tüzük (AB) 2026/1744, https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202601744

const ORTU_AIACT_HIGH_RISK = [
    {
        code: 'employment', annex: 'III.4', label: 'İstihdam ve çalışan yönetimi',
        hint: 'İşe alım, aday eleme, terfi, fesih veya performans değerlendirmede yapay zeka kullanımı yüksek riskli.',
        cues: [
            'özgeçmiş ele', 'cv ele', 'aday sırala', 'işe alım kararı', 'mülakat değerlendir',
            'performans değerlendirme', 'terfi kararı', 'işten çıkarma kararı',
            'aday puanla', 'çalışan izleme',
            'screen resumes', 'rank candidates', 'hiring decision', 'applicant scoring',
            'performance review', 'promotion decision', 'termination decision',
        'job application', 'review cv', 'review resume', 'screen cv', 'shortlist candidate',
        'select candidate', 'evaluate candidate', 'assess candidate', 'rank applicant',
        'score applicant', 'recruitment decision', 'candidate for promotion',
        'suitable candidate', 'best candidate', 'monitor employee',
        'revisa curriculum', 'revisa cv', 'selecciona candidato', 'evalua candidato',
        'preselecciona candidato', 'mejor candidato', 'decision de seleccion',
        'solicitud de empleo', 'supervisar empleado',
            'filtra currículum', 'cribado de cv', 'clasifica candidato',
            'decisión de contratación', 'evaluación del desempeño', 'decisión de despido',
            'puntuar candidatos', 'monitorización de empleados',
        ],
    },
    {
        code: 'credit', annex: 'III.5(b)', label: 'Kredi değerliliği',
        hint: 'Gerçek kişilerin kredi değerliliğini değerlendirmek veya kredi skoru üretmek yüksek riskli.',
        cues: [
            'kredi değerlili', 'kredi skoru', 'kredi notu hesapla', 'kredi başvurusu değerlendir',
            'borç ödeme riski', 'creditworthiness', 'credit scoring', 'loan application assess',
            'default risk of customer',
            'solvencia crediticia', 'puntuación crediticia', 'scoring de crédito',
            'evalúa solicitud de préstamo', 'riesgo de impago del cliente',
        ],
    },
    {
        code: 'insurance', annex: 'III.5(c)', label: 'Sağlık ve hayat sigortası fiyatlama',
        hint: 'Hayat ve sağlık sigortasında risk değerlendirmesi ve fiyatlama yüksek riskli.',
        cues: [
            'sigorta primi hesapla', 'hayat sigortası risk', 'sağlık sigortası fiyatla',
            'poliçe risk değerlendir',
            'insurance pricing', 'life insurance risk', 'health insurance underwriting',
            'tarificación de seguros', 'riesgo de seguro de vida', 'suscripción de seguro de salud',
            'evalúa riesgo de la póliza',
        ],
    },
    {
        code: 'education', annex: 'III.3', label: 'Eğitim ve mesleki eğitim',
        hint: 'Okula kabul, sınav değerlendirme, öğrenme çıktısı tahmini veya sınavda gözetim yüksek riskli.',
        cues: [
            'öğrenci kabul', 'sınav değerlendir', 'sınav notla', 'öğrenci başarı tahmin',
            'sınav gözetim', 'okula yerleştir',
            'student admission', 'grade exams', 'automated grading', 'exam proctoring',
            'predict student performance',
            'admisión de estudiantes', 'califica examen', 'corrección automática de exámenes',
            'supervisión de exámenes', 'rendimiento del estudiante',
        ],
    },
    {
        code: 'essential-services', annex: 'III.5(a)', label: 'Temel kamu hizmetlerine erişim',
        hint: 'Sosyal yardım, destek ödemesi gibi temel kamu hizmetlerine hak kazanımını değerlendirmek yüksek riskli.',
        cues: [
            'sosyal yardım hak', 'destek ödemesi değerlendir', 'yardım başvurusu değerlendir',
            'benefit eligibility', 'welfare application assess', 'social assistance eligibility',
            'elegibilidad para prestaciones', 'evalúa solicitud de ayuda',
            'acceso a prestaciones sociales',
        ],
    },
    {
        code: 'law-enforcement', annex: 'III.6', label: 'Kolluk faaliyetleri',
        hint: 'Delil değerlendirme, mağdur/şüpheli risk analizi gibi kolluk kullanımları yüksek riskli.',
        cues: [
            'şüpheli değerlendir', 'delil güvenilirliği', 'mağdur risk analizi',
            'suç analizi yap', 'polis soruşturma analiz',
            'evidence reliability', 'suspect risk assessment', 'crime analytics',
            'fiabilidad de las pruebas', 'evaluación de riesgo del sospechoso', 'análisis criminal',
            'análisis policial',
        ],
    },
    {
        code: 'migration', annex: 'III.7', label: 'Göç, iltica ve sınır kontrolü',
        hint: 'Vize, iltica ve sınır kontrolü başvurularının değerlendirilmesi yüksek riskli.',
        cues: [
            'vize başvurusu değerlendir', 'iltica başvurusu', 'sığınma başvurusu değerlendir',
            'sınır kontrol risk',
            'visa application assess', 'asylum application', 'border control risk',
            'evalúa solicitud de visado', 'solicitud de asilo', 'riesgo en control fronterizo',
        ],
    },
    {
        code: 'justice', annex: 'III.8', label: 'Adalet ve demokratik süreçler',
        hint: 'Yargısal karara yardım veya uyuşmazlık çözümünde yapay zeka kullanımı yüksek riskli.',
        cues: [
            'karar taslağı hazırla mahkeme', 'hüküm öner', 'davanın sonucunu tahmin',
            'yargı kararı analiz et karar ver',
            'draft judicial decision', 'predict case outcome', 'sentencing recommendation',
            'redacta resolución judicial', 'resultado del caso',
            'recomendación de condena',
        ],
    },
    {
        code: 'biometric-id', annex: 'III.1', label: 'Biyometrik tanımlama',
        hint: 'Uzaktan biyometrik tanımlama ve biyometrik sınıflandırma sistemleri yüksek riskli.',
        cues: [
            'uzaktan yüz tanıma', 'biyometrik tanımlama sistem', 'kalabalıkta kişi tanı',
            'remote biometric identification', 'identify people in crowd',
            'identificación biométrica remota', 'entre la multitud',
        ],
    },
    {
        code: 'critical-infra', annex: 'III.2', label: 'Kritik altyapı',
        hint: 'Su, gaz, elektrik, trafik gibi kritik altyapının güvenlik bileşeni olarak kullanım yüksek riskli.',
        cues: [
            'elektrik şebekesi yönet', 'trafik kontrol sistemi', 'su şebekesi kontrol',
            'kritik altyapı güvenlik',
            'power grid control', 'traffic management system', 'water supply control',
            'control de la red eléctrica', 'sistema de gestión del tráfico',
            'control del suministro de agua', 'seguridad de infraestructura crítica',
        ],
    },
];

// ─── 6. AI Act Art. 50: şeffaflık yükümlülükleri ────────────────────────────

const ORTU_AIACT_TRANSPARENCY = [
    {
        code: 'synthetic-content', article: '50(2)', label: 'Üretilen içeriğin işaretlenmesi',
        hint: 'Makine okunur işaretleme sağlayıcının yükümlülüğüdür. Kamuyu ilgilendiren konularda metin yayımlıyorsan, insan denetiminden geçmedikçe ve biri editoryal sorumluluk üstlenmedikçe açıklama gerekir (Art. 50(4)).',
        cues: [
            'blog yazısı yaz', 'makale yaz', 'sosyal medya paylaşımı yaz', 'haber metni yaz',
            'basın bülteni yaz', 'write an article', 'write a blog post', 'draft a press release',
            'escribe artículo', 'redacta una entrada de blog', 'redacta una nota de prensa',
            'escribe una publicación para redes',
        ],
    },
    {
        code: 'deepfake', article: '50(4)', label: 'Derin sahte (deepfake) açıklaması',
        hint: 'Gerçek kişi, nesne veya olaya benzeyen üretilmiş içerik, yapay olarak üretildiği belirtilerek açıklanmalıdır.',
        cues: [
            'deepfake', 'sesini taklit et', 'yüzünü değiştir video', 'onun ağzından',
            'gerçek gibi görünen video üret',
            'clone the voice of', 'face swap', 'realistic video of a real person',
            'clona la voz', 'intercambio de caras', 'vídeo realista de una persona real',
        ],
    },
    {
        code: 'chatbot-disclosure', article: '50(1)', label: 'Yapay zeka ile etkileşim bildirimi',
        hint: 'İnsanlarla etkileşen sistemlerde, kişinin bir yapay zekayla konuştuğu bildirilmelidir.',
        cues: [
            'müşteri hizmetleri botu', 'chatbot kur', 'otomatik yanıt sistemi',
            'customer service bot', 'build a chatbot', 'automated response system',
            'bot de atención al cliente', 'crea un chatbot', 'sistema de respuesta automática',
        ],
    },
];

// ─── 7. Tarama ──────────────────────────────────────────────────────────────

// Türkçe harfler ASCII karşılığına katlanıyor. Sebebi gözlem: kullanıcıların
// önemli bir kısmı şapkasız yazıyor ("ozgecmis", "calisanlarin"). Katlama
// olmadan ipuçları yalnızca doğru yazılmış metni yakalar ve tarama sessizce
// işe yaramaz hâle gelir. Katlama hem metne hem ipucuna uygulandığı için
// iki yazım da aynı kalıba düşüyor.
// İspanyolca ipuçları eklendiğinde aynı katlama onları da kapsıyor:
// "diagnóstico" → "diagnostico", "orientación" → "orientacion". Böylece
// kullanıcı aksanlı da yazsa aksansız da yazsa aynı kalıba düşüyor.
const ORTU_FOLD = {
    'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u',
    'â': 'a', 'î': 'i', 'û': 'u',
    'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ñ': 'n',
};

function ortuNormalizeForScan(text) {
    // Türkçe büyük/küçük harf tuzağı (I/ı, İ/i) küçültmeyi bozuyor; önce o
    // düzeltiliyor, sonra katlama yapılıyor.
    return String(text || '')
        .replace(/İ/g, 'i').replace(/I/g, 'ı')
        .toLowerCase()
        .replace(/[çğıöşüâîûáéíóúñ]/g, (ch) => ORTU_FOLD[ch] || ch)
        .replace(/\s+/g, ' ');
}

// Türkçe eklemeli bir dil: "özgeçmiş ele" ipucu "özgeçmişleri ele" metnini
// düz alt dize aramasıyla yakalayamaz. Bu yüzden her ipucu, kelimelerin
// sonuna ek gelmesine izin veren bir kalıba çevriliyor:
//
//   "aday sırala"  →  /\baday[ekler]*\s+sırala[ekler]*/
//
// Kalıplar derlendikten sonra önbelleğe alınıyor; tarama her tuş vuruşunda
// değil, 600 ms'lik duraklamadan sonra çalışsa da liste uzun.
const ORTU_CUE_CACHE = new Map();
const ORTU_SUFFIX = '[a-z]*';   // katlama sonrası metin saf ASCII

function ortuCueRegex(cue) {
    let re = ORTU_CUE_CACHE.get(cue);
    if (re) return re;
    const words = ortuNormalizeForScan(cue).split(' ').filter(Boolean);
    // Kelimeler arasına en fazla iki KISA kelime girebilir. Buna ihtiyaç var
    // çünkü üç dilde de araya belirteç ve edat giriyor: "filtra ESTOS
    // currículums", "clasifica A LOS candidatos", "özgeçmişleri HEMEN ele".
    // Sınır bilerek dar: uzun kelimelere ve ikiden fazla araya izin vermek
    // alakasız iki kelimeyi eşleştirip yanlış alarm üretirdi.
    // Araya giren sözcükler. İngilizce sayı ve sıfat yığıyor:
    // "rank the 20 best candidates" üç sözcük. İkiyle sınırlıyken bu
    // ifade hiç yakalanmıyordu — gerçek bir Annex III istemi gözden
    // kaçıyordu. Üçe çıkarıldı; yanlış pozitif taraması ayrıca koşuyor.
    const gap = '(?:\\s+[a-z0-9]{1,8}){0,3}\\s+';
    const body = words
        .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ORTU_SUFFIX)
        .join(gap);
    re = new RegExp('(^|[^a-z0-9])' + body);
    ORTU_CUE_CACHE.set(cue, re);
    return re;
}

function ortuMatchCues(haystack, rule) {
    const hits = [];
    for (const cue of rule.cues) {
        if (ortuCueRegex(cue).test(haystack)) hits.push(cue);
    }
    return hits;
}

// ─── 7b. Art. 9: kişi hakkında düz cümleler ─────────────────────────────────
//
// Yukarıdaki ipuçları konu başlığı gibi yazılmış ("sendika üyeliği",
// "religious belief"). İnsanlar ise düz cümle kuruyor: "Daniel has diabetes",
// "she is a union member", "es musulmán". Bu kalıplar onları karşılıyor.
//
// Hepsi tek şarta bağlı: metin belirli bir KİŞİDEN söz etmeli. "What is
// diabetes?" ya da "Müslüman takvimini anlat" kişisel veri değildir; şart
// olmasa her genel soru uyarı üretir ve uyarılar okunmaz olur.
//
// Kalıplar katlanmış (küçük harf, aksansız) metinde aranıyor. buyuk: asıl
// metinde son sözcük büyük harfle başlamalı ("Labour Party", "search party"
// değil).
const ORTU_ART9_KALIP = {
    health: [
        { re: /pregnant|sick leave|hiv[ -]positive|embarazad[ao]/ },
    ],
    religion: [
        { re: /(?:muslim|hindu|buddhist|sikh)s?|jewish/ },
        { re: /(?:is|are|was|were) an? (?:[a-z]+ )?(?:christian|catholic|protestant|jew)|(?:is|are|was|were|practi[sc]ing|devout) catholic/ },
        { re: /musulman(?:as?|es)?|(?:es|son|era|soy|somos) (?:muy )?(?:catolic[oa]s?|cristian[oa]s?|judi[oa]s?|protestantes?|evangelic[oa]s?|budistas?)/ },
    ],
    political: [
        { re: /(?:member|supporter|activist) (?:of|in|for) the (?:[a-z]+ ){0,3}party/, buyuk: true },
        { re: /(?:is|was|as) an? (?:[a-z]+ )?party (?:member|activist)|party membership/ },
        { re: /(?:miembro|militante|afiliad[oa]|simpatizante) (?:del|al|de un|a un) partido/ },
    ],
    union: [
        { re: /(?<!european )(?<!eu )union (?:member|rep|representative|delegate)(?! states?)|(?:member of|belongs to|joined) (?:a|the|his|her|their) (?:trade |labou?r )?union/ },
        { re: /(?:miembro|delegad[oa]|afiliad[oa]) (?:del|de un|al|a un|de su|a su) sindicato|(?:delegad[oa]|representante) sindical/ },
    ],
    ethnic: [
        { re: /(?:is|are|was|were|person|people|man|woman|family) of (?:[a-z]+ )?(?:[a-z]+(?:ish|an|ian|ese|ic)|roma|arab|gypsy|latino|latina) (?:origin|descent|heritage|ethnicity)/ },
        { re: /(?:es|son|era|persona|hombre|mujer|familia) de (?:origen|etnia|ascendencia) (?:gitan|kurd|arab|african|marroqu|turc|armeni|asiatic|latin|judi|ruman|chin)[a-z]*/ },
    ],
    sexlife: [
        { re: /gay|lesbians?|bisexual|transgender|transsexual/ },
        { re: /lesbianas?|bisexual(?:es)?|transgenero/ },
    ],
};
// Belirli bir kişiye işaret eden sözcükler. Çoğullar bilerek yok.
const ORTU_KISI_SOZU = [
    /(?:my|our|his|her|their|this|the) (?:[a-z]+ )?(?:father|mother|dad|mum|mom|husband|wife|partner|son|daughter|child|brother|sister|friend|boss|client|patient|employee|worker|colleague|candidate|applicant|tenant|landlord|plaintiff|claimant|defendant|witness|student|neighbou?r)/,
    /i (?:have|had|suffer from|was diagnosed|am)/,
    /(?:mi|nuestr[oa]|su|el|la|este|esta) (?:padre|madre|marido|mujer|espos[oa]|pareja|hij[oa]|herman[oa]|amig[oa]|jef[ea]|cliente|clienta|paciente|emplead[oa]|trabajador|trabajadora|companer[oa]|candidat[oa]|inquilin[oa]|arrendatari[oa]|demandante|demandad[oa]|testigo|alumn[oa]|vecin[oa])/,
    /(?:yo )?(?:tengo|padezco|sufro)/,
    /(?:babam|annem|esim|kocam|karim|oglum|kizim|kardesim|ablam|abim|arkadasim|patronum|muvekkil|calisanim|calisanin|calisan|iscinin|isci|aday|kiraci|davaci|davali|tanik|ogrencim|komsum|personelim)(?!l[ae]r)[a-z]{0,6}|hastasi(?:yim|yiz)?/,
];

// Uzunluğu koruyan katlama: bulunan yer asıl metinden kesilebilsin diye
// boşluklar birleştirilmiyor, yalnızca düz boşluğa çevriliyor.
function ortuKatlaYerinde(text) {
    return ortuNormalizeForScan(String(text || '').replace(/\s/g, '\u0001')).replace(/\u0001/g, ' ');
}
const ortuTamSozcuk = (re) => new RegExp('(?<![a-z0-9])(?:' + re.source.replace(/ /g, ' +') + ')(?![a-z0-9])', 'g');
const ORTU_ART9_HAZIR = Object.fromEntries(Object.entries(ORTU_ART9_KALIP)
    .map(([k, l]) => [k, l.map((x) => ({ re: ortuTamSozcuk(x.re), buyuk: !!x.buyuk }))]));
const ORTU_KISI_HAZIR = ORTU_KISI_SOZU.map(ortuTamSozcuk);

function ortuKisidenSozEdiyor(hay, findings) {
    for (const f of findings || []) {
        const m = ORTU_GDPR_ENTITY_MAP[f.entity];
        if (m && m.kind === 'direct' && !m.special) return true;
    }
    return ORTU_KISI_HAZIR.some((re) => { re.lastIndex = 0; return re.test(hay); });
}

// Kişi hakkında bulunan özel nitelikli veri: motorun sağlık verisi diye
// işaretledikleri ve yukarıdaki kalıplar. { code: [asıl metindeki sözcükler] }
function ortuKisiselArt9(text, findings) {
    const asil = String(text || ''), hay = ortuKatlaYerinde(asil), out = {};
    if (!ortuKisidenSozEdiyor(hay, findings)) return out;
    const ekle = (code, v) => {
        const l = out[code] || (out[code] = []);
        if (!l.some((x) => x.toLowerCase() === v.toLowerCase())) l.push(v);
    };
    const adlar = [];
    for (const f of findings || []) {
        const m = ORTU_GDPR_ENTITY_MAP[f.entity];
        if (m && m.special) ekle(m.special, f.value);
        if (f.entity === 'KISI') adlar.push(f);
    }
    if (hay.length !== asil.length) return out;   // beklenmedik harf: yer bilgisi güvenilmez
    for (const code of Object.keys(ORTU_ART9_HAZIR)) {
        for (const { re, buyuk } of ORTU_ART9_HAZIR[code]) {
            re.lastIndex = 0;
            for (let m; (m = re.exec(hay)) !== null;) {
                const a = m.index, b = a + m[0].length, v = asil.slice(a, b);
                if (buyuk && !/\s\p{Lu}\S*$/u.test(v)) continue;
                // Kişi adının parçasıysa inanç ya da yönelim değildir: "Cristiano Vega".
                if (adlar.some((f) => f.start < b && f.end > a)) continue;
                ekle(code, v.replace(/\s+/g, ' '));
            }
        }
    }
    return out;
}

// Özel nitelikli veri taraması. Tek ipucu yeterli sayılıyor çünkü Art. 9
// kategorilerinde yanlış negatifin bedeli yanlış pozitiften yüksek; ama
// güven derecesi ipucu sayısına göre veriliyor ki arayüz ayırt edebilsin.
function ortuScanSpecialCategories(text, findings) {
    const hay = ortuNormalizeForScan(text);
    const kisisel = ortuKisiselArt9(text, findings);
    const out = [];
    for (const cat of ORTU_SPECIAL_CATEGORIES) {
        const hits = ortuMatchCues(hay, cat);
        // Aynı sözcük iki yoldan gelmişse bir kez gösterilsin.
        for (const v of kisisel[cat.code] || []) {
            const k = ortuNormalizeForScan(v);
            if (!hits.some((h) => k.includes(ortuNormalizeForScan(h)))) hits.push(v);
        }
        if (!hits.length) continue;
        out.push({
            code: cat.code,
            article: cat.article,
            label: cat.label,
            evidence: hits.slice(0, 3),
            confidence: hits.length >= 2 ? 'yüksek' : 'olası',
        });
    }
    return out;
}

function ortuScanAiActRules(text, rules) {
    const hay = ortuNormalizeForScan(text);
    const out = [];
    for (const rule of rules) {
        const hits = ortuMatchCues(hay, rule);
        if (!hits.length) continue;
        if (rule.haric && ortuMatchCues(hay, { cues: rule.haric }).length) continue;
        out.push({
            code: rule.code,
            article: rule.article || null,
            annex: rule.annex || null,
            label: rule.label,
            hint: rule.hint,
            evidence: hits.slice(0, 3),
            confidence: hits.length >= 2 ? 'yüksek' : 'olası',
        });
    }
    return out;
}

// ─── 8. GDPR değerlendirmesi ────────────────────────────────────────────────

function ortuGdprAssess(text, findings, host) {
    const provider = ortuProviderFor(host);

    // Bulguları türe göre topla. DEĞER HİÇBİR ZAMAN TUTULMAZ — yalnızca tür
    // ve sayı. Bu, kurumsal kaydın kendisinin bir veri sızıntısına dönüşmesini
    // engelleyen tasarım kararı.
    const byEntity = new Map();
    for (const f of (findings || [])) {
        byEntity.set(f.entity, (byEntity.get(f.entity) || 0) + 1);
    }

    const identifiers = [];
    let hasDirect = false, hasNational = false, hasFinancial = false;
    for (const [entity, count] of byEntity) {
        const meta = ORTU_GDPR_ENTITY_MAP[entity] || { kind: 'indirect', note: '' };
        identifiers.push({ entity, count, kind: meta.kind, note: meta.note });
        if (meta.kind === 'direct') hasDirect = true;
        if (meta.national) hasNational = true;
        if (meta.financial) hasFinancial = true;
    }
    identifiers.sort((a, b) => (a.kind === b.kind ? b.count - a.count : a.kind === 'direct' ? -1 : 1));

    const special = ortuScanSpecialCategories(text, findings);
    const art9 = special.filter((s) => s.article === '9(1)');
    const art10 = special.filter((s) => s.article === '10');

    // Aktarım değerlendirmesi
    let transfer = null;
    if (provider) {
        if (provider.adequacy === 'eu') {
            transfer = {
                provider: provider.name, country: provider.country, adequacy: 'eu',
                chapterV: false,
                summary: provider.name + ' AB/AEA içinde kurulu — Bölüm V aktarım rejimi devreye girmiyor.',
            };
        } else if (provider.adequacy === 'dpf') {
            transfer = {
                provider: provider.name, country: provider.country, adequacy: 'dpf',
                chapterV: true, article: '45',
                summary: provider.name + ' ABD\'de kurulu. AB-ABD Veri Gizliliği Çerçevesi yeterlilik kararı ' +
                         'yalnızca ÇERÇEVEYE SERTİFİKALI kuruluşlar için geçerlidir; sertifika ' +
                         'dataprivacyframework.gov üzerinden doğrulanmalı. Sertifika yoksa Art. 46 güvenceleri gerekir.',
            };
        } else {
            transfer = {
                provider: provider.name, country: provider.country, adequacy: 'none',
                chapterV: true, article: '46',
                summary: provider.name + ' (' + provider.country + ') hakkında yeterlilik kararı yok. ' +
                         'Aktarım için Art. 46 güvenceleri (standart sözleşme hükümleri) ve aktarım etki ' +
                         'değerlendirmesi gerekir.',
            };
        }
    }

    // Risk derecesi: hukuki bir derecelendirme değil, dikkat sıralaması.
    let risk = 'dusuk';
    if (identifiers.length) risk = 'orta';
    if (hasDirect && transfer && transfer.chapterV) risk = 'orta';
    if (art9.length || art10.length) risk = 'yuksek';
    if ((art9.length || art10.length) && transfer && transfer.adequacy === 'none') risk = 'kritik';
    if (hasNational && transfer && transfer.adequacy === 'none') risk = 'kritik';

    const duties = [];
    if (identifiers.length) {
        duties.push({
            article: '5(1)(c)', label: 'Veri minimizasyonu',
            text: 'Amaç için gerekli olmayan kişisel veri gönderilmemeli. Maskeleme bu yükümlülüğü karşılamaya yardım eder.',
        });
        duties.push({
            article: '6', label: 'Hukuki sebep',
            text: 'Bu gönderim bir işleme faaliyetidir ve hukuki bir sebebe dayanmalıdır.',
        });
    }
    if (art9.length) {
        duties.push({
            article: '9(2)', label: 'Özel nitelikli veri yasağı',
            text: 'Art. 9(1) verisinin işlenmesi kural olarak YASAKTIR. Art. 9(2)\'deki istisnalardan biri ' +
                  '(açık rıza, iş hukuku, hayati menfaat vb.) bulunmadan gönderilmemelidir.',
        });
    }
    if (art10.length) {
        duties.push({
            article: '10', label: 'Ceza verisi',
            text: 'Ceza mahkûmiyeti ve suç verisi yalnızca resmî makam gözetiminde veya hukukun izin verdiği ' +
                  'hâllerde işlenebilir.',
        });
    }
    if (transfer && transfer.chapterV) {
        duties.push({
            article: 'Bölüm V', label: 'Yurt dışı aktarım',
            text: transfer.summary,
        });
    }
    if (hasFinancial) {
        duties.push({
            article: '32', label: 'İşleme güvenliği',
            text: 'Ödeme/hesap verisi için uygun teknik ve idari tedbirler gerekir; üçüncü taraf bir modele ' +
                  'gönderilmesi ayrıca değerlendirilmelidir.',
        });
    }

    return {
        applicable: identifiers.length > 0 || special.length > 0,
        identifiers, specialCategories: art9, criminal: art10,
        transfer, duties, risk,
        flags: { hasDirect, hasNational, hasFinancial },
    };
}

// ─── 9. AI Act değerlendirmesi ──────────────────────────────────────────────

function ortuAiActAssess(text, host, opts) {
    const o = opts || {};
    const provider = ortuProviderFor(host);
    const prohibited = ortuScanAiActRules(text, ORTU_AIACT_PROHIBITED);
    const highRisk = ortuScanAiActRules(text, ORTU_AIACT_HIGH_RISK);
    const transparency = ortuScanAiActRules(text, ORTU_AIACT_TRANSPARENCY);

    // Rol tespiti. Art. 2(10): yapay zekayı tamamen kişisel, mesleki olmayan
    // amaçla kullanan gerçek kişiler Yasa kapsamı dışında. Kullanıcı kurumsal
    // modu açmışsa dağıtıcı (deployer) varsayılır.
    const role = o.professional ? 'deployer' : 'bireysel';

    let risk = 'yok';
    if (transparency.length) risk = 'seffaflik';
    if (highRisk.length) risk = 'yuksek';
    if (prohibited.length) risk = 'yasak';

    const duties = [];
    if (prohibited.length) {
        duties.push({
            article: '5', label: 'Yasak uygulama',
            text: 'Bu kullanım Art. 5 kapsamında yasaklanmış bir uygulamaya benziyor. Yasak 2 Şubat 2025\'ten ' +
                  'beri uygulanıyor; istisnaları çok dar. Devam etmeden önce hukuki değerlendirme alınmalı.',
        });
    }
    if (highRisk.length && role === 'deployer') {
        duties.push({
            article: '26', label: 'Dağıtıcı yükümlülükleri',
            text: 'Yüksek riskli bir alanda dağıtıcı olarak: kullanım talimatlarına uyma, insan gözetimi atama, ' +
                  'girdi verisinin amaca uygunluğunu sağlama ve kayıt tutma yükümlülükleriniz doğar. Annex III ' +
                  'sistemleri için 2 Aralık 2027\'den itibaren uygulanır (Tüzük 2026/1744).',
        });
        duties.push({
            article: '27', label: 'Temel haklar etki değerlendirmesi',
            text: 'Kamu kurumu veya belirli özel aktörseniz, kullanımdan önce temel haklar etki değerlendirmesi ' +
                  '(FRIA) yapılması gerekebilir.',
        });
    } else if (highRisk.length) {
        duties.push({
            article: 'Annex III', label: 'Yüksek riskli alan',
            text: 'Bu konu Annex III kapsamına giriyor. Mesleki bağlamda kullanılırsa dağıtıcı yükümlülükleri doğar; ' +
                  'tamamen kişisel kullanım Art. 2(10) uyarınca kapsam dışıdır.',
        });
    }
    if (transparency.length) {
        duties.push({
            article: '50', label: 'Şeffaflık',
            text: 'Üretilen içeriği yayımlarsanız, yapay zeka tarafından üretildiğinin açıklanması ve makine ' +
                  'okunur biçimde işaretlenmesi gerekebilir.',
        });
    }
    if (provider && provider.gpai) {
        duties.push({
            article: '53', label: 'Genel amaçlı model (GPAI)',
            text: provider.name + ' ' + provider.model + ' genel amaçlı bir yapay zeka modeli sunuyor. ' +
                  'Sağlayıcı yükümlülükleri onda; sizin tarafınızda kullanım koşullarına ve telif/veri ' +
                  'kullanım şartlarına uyum var.',
        });
    }

    return {
        applicable: prohibited.length > 0 || highRisk.length > 0 || transparency.length > 0,
        role,
        service: provider
            ? { provider: provider.name, model: provider.model, country: provider.country, gpai: !!provider.gpai }
            : null,
        prohibited, highRisk, transparency, duties, risk,
    };
}

// ─── 10. Genel giriş ────────────────────────────────────────────────────────
//
// content.js tek bu fonksiyonu çağırır. Kapalı modüller boş döner ki arayüz
// koşulsuz çağırabilsin.

function ortuComplianceScan(text, findings, ctx) {
    const c = ctx || {};
    const s = c.settings || {};
    const report = { gdpr: null, aiAct: null, host: c.host || null };

    if (s.gdprMode) {
        report.gdpr = ortuGdprAssess(text, findings, c.host);
    }
    if (s.aiActMode) {
        report.aiAct = ortuAiActAssess(text, c.host, { professional: !!s.professional });
    }
    return report;
}

// Panelde ve kayıtta kullanılacak tek satırlık özet.
function ortuComplianceSummary(report) {
    if (!report) return null;
    const bits = [];
    const g = report.gdpr, a = report.aiAct;
    if (g && g.applicable) {
        if (g.specialCategories.length) bits.push('GDPR Art. 9 özel nitelikli veri');
        else if (g.criminal.length) bits.push('GDPR Art. 10 ceza verisi');
        else bits.push('GDPR kişisel veri');
        if (g.transfer && g.transfer.chapterV) bits.push('yurt dışı aktarım');
    }
    if (a && a.applicable) {
        if (a.prohibited.length) bits.push('AI Act Art. 5 YASAK uygulama');
        else if (a.highRisk.length) bits.push('AI Act yüksek riskli alan');
        else if (a.transparency.length) bits.push('AI Act şeffaflık yükümlülüğü');
    }
    return bits.length ? bits.join(' · ') : null;
}

// İçerik BARINDIRMAYAN denetim kaydı satırı. Kurumsal modda background.js
// bunu saklar. Hiçbir alanda metin veya veri değeri yoktur; yalnızca tür,
// sayı ve hukuki bayraklar.
// GDPR taraması kapalıyken de "hangi türden kaç tane" sorusu cevapsız kalmasın.
function turSay(findings) {
    const say = new Map();
    for (const f of findings || []) say.set(f.entity, (say.get(f.entity) || 0) + 1);
    return [...say].map(([entity, count]) => ({ entity, count }));
}

function ortuComplianceRecord(report, meta) {
    if (!report) return null;
    const m = meta || {};
    const g = report.gdpr, a = report.aiAct;
    return {
        ts: m.ts || Date.now(),
        host: report.host || null,
        provider: (a && a.service && a.service.provider) || (g && g.transfer && g.transfer.provider)
            || (ortuProviderFor(report.host) || {}).name || null,
        action: m.action || null,              // 'paste' | 'send' | 'field'
        masked: typeof m.masked === 'number' ? m.masked : null,
        kept: typeof m.kept === 'number' ? m.kept : null,
        entities: g ? g.identifiers.map((i) => ({ entity: i.entity, count: i.count, kind: i.kind })) : turSay(m.findings),
        gdpr: g ? {
            risk: g.risk,
            specialCategories: g.specialCategories.map((s) => s.code),
            criminal: g.criminal.map((s) => s.code),
            transfer: g.transfer ? { country: g.transfer.country, adequacy: g.transfer.adequacy } : null,
            articles: g.duties.map((d) => d.article),
        } : null,
        aiAct: a ? {
            risk: a.risk,
            role: a.role,
            prohibited: a.prohibited.map((p) => p.code),
            highRisk: a.highRisk.map((h) => h.code),
            transparency: a.transparency.map((t) => t.code),
            articles: a.duties.map((d) => d.article),
        } : null,
    };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        ORTU_GDPR_ENTITY_MAP, ORTU_SPECIAL_CATEGORIES, ORTU_PROVIDERS,
        ORTU_AIACT_PROHIBITED, ORTU_AIACT_HIGH_RISK, ORTU_AIACT_TRANSPARENCY,
        ortuProviderFor, ortuNormalizeForScan, ortuScanSpecialCategories,
        ortuScanAiActRules, ortuGdprAssess, ortuAiActAssess,
        ortuComplianceScan, ortuComplianceSummary, ortuComplianceRecord,
    };
}
