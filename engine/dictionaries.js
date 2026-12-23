// Örtü — sözlükler
//
// Motorun kural tabanlı kısmı biçimden tanınan verileri (TC, IBAN, telefon)
// yakalar. Ad, yer ve kurum ise biçimden tanınmaz; burada tutulan sözlükler ve
// ipucu sözcükleri o boşluğu doldurur.
//
// Sözlükler bilerek küçük ve denetlenebilir. Büyük bir ad listesi recall'ı
// yükseltir ama yanlış alarmı da yükseltir; kapsamı büyütmek isteyen
// ORTU_FIRST_NAMES setine ekleme yapar, geri kalan mantık aynı kalır.

const ORTU_FIRST_NAMES = new Set([
    'ada', 'adem', 'ahmet', 'ali', 'alper', 'arda', 'asya', 'aslı', 'ayşe', 'aylin',
    'ayla', 'aynur', 'bahar', 'barış', 'batuhan', 'berk', 'berkay', 'beril', 'betül',
    'bilge', 'burak', 'buse', 'büşra', 'canan', 'cem', 'cemal', 'ceren', 'cihan',
    'defne', 'deniz', 'derya', 'dilek', 'doğan', 'duygu', 'ebru', 'ece', 'eda',
    'efe', 'elif', 'emel', 'emin', 'emine', 'emre', 'enes', 'eren', 'esra', 'ezgi',
    'fatih', 'fatma', 'ferhat', 'feride', 'figen', 'filiz', 'furkan', 'gamze',
    'gizem', 'gökhan', 'gül', 'gülay', 'gülsüm', 'günay', 'hakan', 'halil', 'hande',
    'hasan', 'hatice', 'hüseyin', 'ibrahim', 'ilker', 'ilknur', 'irem', 'ismail',
    'kaan', 'kadir', 'kemal', 'kerem', 'kıvanç', 'levent', 'leyla', 'mahmut',
    'melek', 'melis', 'meltem', 'meral', 'merve', 'mehmet', 'mert', 'mine', 'murat',
    'mustafa', 'müge', 'naz', 'nazlı', 'nehir', 'nesrin', 'nihal', 'nur', 'nuray',
    'okan', 'oğuz', 'onur', 'orhan', 'osman', 'ozan', 'özge', 'özgür', 'özlem',
    'pelin', 'pınar', 'rabia', 'ramazan', 'recep', 'rüya', 'sabri', 'sadık',
    'salih', 'sema', 'selin', 'selim', 'serap', 'serkan', 'sevgi', 'sevil', 'sibel',
    'sinem', 'sinan', 'songül', 'suat', 'şafak', 'şebnem', 'şenol', 'şeyma',
    'tarık', 'tolga', 'tuba', 'tuğba', 'tuğçe', 'ufuk', 'umut', 'utku', 'ülkü',
    'ümit', 'veli', 'volkan', 'yağmur', 'yasemin', 'yavuz', 'yiğit', 'yusuf',
    'zehra', 'zeynep', 'ziya',
]);

// Ad ipucu veren sözcükler: sözlükte olmayan adları da yakalamayı sağlar.
// "Müvekkilim Ada Yılmaz" → sözlükten; "Sn. Kevork Bezciyan" → ipucundan.
const ORTU_NAME_CUES = [
    'sayın', 'sn', 'bay', 'bayan', 'müvekkil', 'müvekkilim', 'müvekkili',
    'davacı', 'davalı', 'sanık', 'mağdur', 'tanık', 'hasta', 'öğrenci',
    'adı', 'ismi', 'adına', 'imzalayan', 'yetkili', 'kişi', 'dr', 'av', 'prof',
];

// 81 il. Yer tespitinin çekirdeği; ilçe ve mahalle adları adres bloğu
// kuralıyla (mahallesi/sokak/cadde ipuçları) yakalanır.
const ORTU_CITIES = new Set([
    'adana', 'adıyaman', 'afyonkarahisar', 'ağrı', 'aksaray', 'amasya', 'ankara',
    'antalya', 'ardahan', 'artvin', 'aydın', 'balıkesir', 'bartın', 'batman',
    'bayburt', 'bilecik', 'bingöl', 'bitlis', 'bolu', 'burdur', 'bursa',
    'çanakkale', 'çankırı', 'çorum', 'denizli', 'diyarbakır', 'düzce', 'edirne',
    'elazığ', 'erzincan', 'erzurum', 'eskişehir', 'gaziantep', 'giresun',
    'gümüşhane', 'hakkari', 'hatay', 'ığdır', 'ısparta', 'istanbul', 'izmir',
    'kahramanmaraş', 'karabük', 'karaman', 'kars', 'kastamonu', 'kayseri',
    'kilis', 'kırıkkale', 'kırklareli', 'kırşehir', 'kocaeli', 'konya', 'kütahya',
    'malatya', 'manisa', 'mardin', 'mersin', 'muğla', 'muş', 'nevşehir', 'niğde',
    'ordu', 'osmaniye', 'rize', 'sakarya', 'samsun', 'siirt', 'sinop', 'sivas',
    'şanlıurfa', 'şırnak', 'tekirdağ', 'tokat', 'trabzon', 'tunceli', 'uşak',
    'van', 'yalova', 'yozgat', 'zonguldak',
]);

// Kurum adının SONUNDA duran sözcükler. "Akdeniz Üniversitesi", "Yılmaz İnşaat
// A.Ş." — soldaki büyük harfli sözcükler kuruma dahil edilir.
const ORTU_ORG_TAILS = [
    'a.ş.', 'a.ş', 'anonim şirketi', 'ltd. şti.', 'ltd. şti', 'ltd şti',
    'limited şirketi', 'üniversitesi', 'fakültesi', 'hastanesi', 'kliniği',
    'bakanlığı', 'belediyesi', 'müdürlüğü', 'başkanlığı', 'kaymakamlığı',
    'valiliği', 'mahkemesi', 'noterliği', 'bankası', 'holding', 'vakfı',
    'derneği', 'kooperatifi', 'okulu', 'lisesi', 'ortaokulu', 'ilkokulu',
    'enstitüsü', 'odası', 'birliği', 'sendikası', 'ajansı',
];

// Adres bloğunun parçaları. Bir cümlede bunlardan biri geçiyorsa çevresindeki
// metin adres olarak toplanır.
const ORTU_ADDRESS_CUES = [
    'mahallesi', 'mahalle', 'mah.', 'mah', 'sokak', 'sokağı', 'sok.', 'sk.',
    'caddesi', 'cadde', 'cad.', 'cd.', 'bulvarı', 'bulvar', 'blv.', 'apartmanı',
    'apt.', 'sitesi', 'blok', 'daire', 'kat', 'no:', 'no.',
];

// Sağlık ve KVKK açısından özel nitelikli veriye işaret eden sözcükler.
// Tek başlarına kimlik değil ama kişiyle birleşince en hassas veri bunlar.
const ORTU_HEALTH_TERMS = [
    'kanser', 'tümör', 'diyabet', 'şeker hastalığı', 'hipertansiyon', 'astım',
    'depresyon', 'anksiyete', 'şizofreni', 'bipolar', 'epilepsi', 'hepatit',
    'hiv', 'aids', 'alzheimer', 'parkinson', 'ms hastalığı', 'kemoterapi',
    'ameliyat', 'engelli raporu', 'sağlık raporu', 'reçete', 'teşhis', 'tanı',
];

// Ekran adı → kullanıcıya gösterilen etiket. Panelde ve önizlemede bu görünür.
const ORTU_LABELS = {
    KISI: 'Kişi',
    TC_KIMLIK: 'TC Kimlik',
    VERGI_NO: 'Vergi No',
    PASAPORT: 'Pasaport',
    TELEFON: 'Telefon',
    EPOSTA: 'E-posta',
    IBAN: 'IBAN',
    KREDI_KARTI: 'Kart No',
    PLAKA: 'Plaka',
    IP_ADRESI: 'IP Adresi',
    MAC_ADRESI: 'MAC Adresi',
    ADRES: 'Adres',
    YER: 'Yer',
    KURUM: 'Kurum',
    SAGLIK: 'Sağlık Verisi',
    DOSYA_NO: 'Dosya No',
    URL: 'Bağlantı',
    TARIH: 'Tarih',
    TUTAR: 'Tutar',
    YAS: 'Yaş',
    MESLEK: 'Meslek',
    DNI_NIE: 'DNI/NIE',
    NIN: 'UK NIN',
    SSN: 'US SSN',
};

// Motorun bildiği bütün türler. policy.js profilleri bunun üzerinden kurar.
const ORTU_ALL_ENTITIES = Object.keys(ORTU_LABELS);


// ─── Çok dilli genişletme: İspanyolca ve İngilizce ──────────────────────────
//
// Yukarıdaki Türkçe listelere DOKUNULMUYOR, üzerlerine ekleniyor. Tespit
// mantığı dile bağımlı değil; yalnızca bu sözlükleri okuyor. Bu yüzden bir
// dil eklemek motor kodunu hiç değiştirmiyor.
//
// Listeler dosyanın SONUNDA genişletiliyor, çünkü detect.js bu dizilerden
// kendi düzenli ifadelerini modül yüklenirken kuruyor; o an listeler tam
// olmalı.

const ORTU_NAMES_ES_EN = [
     'adriana', 'alberto', 'alejandro', 'alfonso', 'alicia', 'almudena', 'ana', 'andrea', 'andrés',
     'antonia', 'antonio', 'arturo', 'beatriz', 'belén', 'camila', 'carla', 'carlos', 'carmen',
     'carolina', 'claudia', 'cristian', 'cristina', 'daniel', 'daniela', 'david', 'diego',
     'eduardo', 'elena', 'elisa', 'elvira', 'emilia', 'emilio', 'enrique', 'ernesto', 'esteban',
     'esther', 'eva', 'federico', 'felipe', 'fernando', 'francisco', 'gabriel', 'gonzalo',
     'gregorio', 'guillermo', 'gustavo', 'hugo', 'ignacio', 'inés', 'irene', 'isabel', 'javier',
     'jesús', 'joaquín', 'jorge', 'josefa', 'josé', 'juan', 'juana', 'julia', 'julián', 'laura',
     'leticia', 'lorenzo', 'lourdes', 'lucas', 'lucía', 'luis', 'luisa', 'manuel', 'manuela',
     'marcela', 'marcos', 'margarita', 'mariano', 'mario', 'marta', 'martín', 'maría', 'mateo',
     'mercedes', 'miguel', 'montserrat', 'mónica', 'natalia', 'nicolás', 'noelia', 'nuria', 'olga',
     'pablo', 'patricia', 'patricio', 'paula', 'pedro', 'rafael', 'ramón', 'raquel', 'raúl',
     'ricardo', 'roberto', 'rocío', 'rodrigo', 'rubén', 'salvador', 'samuel', 'sandra', 'santiago',
     'sara', 'sebastián', 'sergio', 'silvia', 'sofía', 'susana', 'teresa', 'tomás', 'valeria',
     'verónica', 'vicente', 'virginia', 'yolanda', 'álvaro', 'ángela', 'óscar', 'aaron', 'abigail',
     'adam', 'adrian', 'alan', 'albert', 'alexander', 'alice', 'amanda', 'amelia', 'amy', 'andrew',
     'angela', 'anna', 'anthony', 'barbara', 'beatrice', 'benjamin', 'bernard', 'bethany',
     'beverly', 'brian', 'bridget', 'bruce', 'caleb', 'caroline', 'catherine', 'charles',
     'charlotte', 'chloe', 'christine', 'christopher', 'claire', 'colin', 'craig', 'damian',
     'daniel', 'darren', 'david', 'deborah', 'denise', 'dennis', 'derek', 'diana', 'dominic',
     'donna', 'dorothy', 'douglas', 'dylan', 'edward', 'eleanor', 'elizabeth', 'ellen', 'elliot',
     'emily', 'emma', 'eric', 'erica', 'ethan', 'evan', 'fiona', 'francis', 'frederick', 'gareth',
     'gavin', 'geoffrey', 'george', 'gerald', 'gillian', 'gordon', 'graham', 'gregory', 'hannah',
     'harold', 'harriet', 'harry', 'heather', 'helen', 'henry', 'howard', 'isaac', 'isabella',
     'jacob', 'jacqueline', 'james', 'jane', 'janet', 'jason', 'jeffrey', 'jennifer', 'jeremy',
     'jerome', 'jessica', 'joanna', 'jonathan', 'joseph', 'joshua', 'judith', 'julian', 'karen',
     'katherine', 'kathleen', 'keith', 'kenneth', 'kevin', 'kimberly', 'lauren', 'lawrence',
     'leonard', 'liam', 'linda', 'lisa', 'lucas', 'lucy', 'lydia', 'malcolm', 'marcus', 'margaret',
     'marilyn', 'martha', 'martin', 'mary', 'matthew', 'maurice', 'megan', 'melanie', 'michael',
     'michelle', 'nancy', 'naomi', 'natalie', 'nathan', 'nicholas', 'nicola', 'nigel', 'noah',
     'norman', 'oliver', 'olivia', 'oscar', 'owen', 'pamela', 'patricia', 'patrick', 'paul',
     'pauline', 'penelope', 'peter', 'philip', 'phoebe', 'rachel', 'ralph', 'raymond', 'rebecca',
     'reginald', 'richard', 'robert', 'roger', 'ronald', 'rosemary', 'russell', 'ryan', 'samantha',
     'samuel', 'sarah', 'scott', 'sean', 'sharon', 'sheila', 'shirley', 'simon', 'sophia',
     'stanley', 'stephanie', 'stephen', 'steven', 'stuart', 'susan', 'sylvia', 'terence',
     'theodore', 'theresa', 'thomas', 'timothy', 'trevor', 'tyler', 'valerie', 'vanessa',
     'veronica', 'vincent', 'vivian', 'walter', 'warren', 'wayne', 'wendy', 'william', 'yvonne',
     'zachary',
];
for (const n of ORTU_NAMES_ES_EN) ORTU_FIRST_NAMES.add(n);

// Sıradan sözcüklerle çakışan adlar: "Mark the document", "Will you...",
// "Rosa es un color". Bunlar ad listesinde ama tek başlarına yakalanmazlar;
// detect.js bir ipucu sözcüğü ya da ardından gelen soyadı arıyor. Bu ayrım
// olmadan İngilizce metinde her cümle başı yanlış alarm üretiyordu.
const ORTU_WEAK_NAMES = new Set([
     'alba', 'amparo', 'angel', 'april', 'archer', 'art', 'august', 'aurora', 'autumn', 'azucena',
     'baker', 'belle', 'bill', 'blanca', 'brook', 'carter', 'chance', 'charity', 'chase', 'clara',
     'cliff', 'concepción', 'consuelo', 'cooper', 'cruz', 'crystal', 'daisy', 'dale', 'dawn',
     'destiny', 'dolores', 'don', 'drew', 'duke', 'earl', 'encarna', 'esperanza', 'estrella',
     'faith', 'fisher', 'ford', 'forest', 'frank', 'gene', 'glen', 'gloria', 'grace', 'grant',
     'harmony', 'hazel', 'heath', 'honor', 'hope', 'hunter', 'iris', 'jack', 'jade', 'joy', 'june',
     'justice', 'lily', 'luz', 'mar', 'mark', 'mason', 'max', 'may', 'melody', 'mercy', 'milagros',
     'miles', 'nick', 'nieves', 'parker', 'pat', 'paz', 'pearl', 'perla', 'pilar', 'ray', 'reed',
     'reyes', 'rich', 'river', 'rob', 'rosa', 'rose', 'ruby', 'serenity', 'sky', 'skye', 'soledad',
     'star', 'stone', 'summer', 'sunny', 'tanner', 'taylor', 'trinity', 'van', 'victoria', 'violet',
     'violeta', 'wade', 'walker', 'will',
]);
for (const n of ORTU_WEAK_NAMES) ORTU_FIRST_NAMES.add(n);

// Zayıf bir adın önündeki bu sözcükler onu cins ada çeviriyor.
const ORTU_WEAK_BLOCKERS = new Set([
    'la', 'el', 'los', 'las', 'un', 'una', 'unos', 'unas', 'del', 'al', 'su', 'sus',
    'the', 'a', 'an', 'this', 'that', 'these', 'those', 'any', 'no', 'each', 'every',
    'bu', 'şu', 'o', 'bir', 'her',
]);

const ORTU_CITIES_ES_EN = [
     'aberdeen', 'albacete', 'alcalá', 'alicante', 'almería', 'atlanta', 'auckland', 'austin',
     'badajoz', 'badalona', 'barcelona', 'belfast', 'bilbao', 'birmingham', 'boston', 'brighton',
     'brisbane', 'bristol', 'burgos', 'cambridge', 'cardiff', 'cartagena', 'castellón', 'ceuta',
     'chicago', 'coruña', 'coventry', 'cuenca', 'cáceres', 'cádiz', 'córdoba', 'dallas', 'denver',
     'donostia', 'dublin', 'edinburgh', 'elche', 'fuenlabrada', 'getafe', 'gijón', 'girona',
     'glasgow', 'granada', 'houston', 'huelva', 'huesca', 'jerez', 'leeds', 'leganés', 'leicester',
     'león', 'liverpool', 'lleida', 'logroño', 'london', 'lugo', 'madrid', 'manchester', 'marbella',
     'melbourne', 'melilla', 'miami', 'montreal', 'murcia', 'málaga', 'móstoles', 'newcastle',
     'nottingham', 'ourense', 'oviedo', 'oxford', 'palencia', 'palma', 'pamplona', 'philadelphia',
     'phoenix', 'pontevedra', 'sabadell', 'salamanca', 'santander', 'seattle', 'segovia', 'sevilla',
     'sheffield', 'soria', 'sydney', 'tarragona', 'terrassa', 'teruel', 'toledo', 'toronto',
     'valencia', 'valladolid', 'vancouver', 'vigo', 'vitoria', 'wellington', 'zamora', 'zaragoza',
     'ávila',
];
for (const c of ORTU_CITIES_ES_EN) ORTU_CITIES.add(c);

ORTU_NAME_CUES.push(
     'sr', 'sr.', 'sra', 'sra.', 'srta', 'don', 'doña', 'd.', 'dña.', 'cliente', 'clienta', 'demandante',
     'demandado', 'denunciante', 'testigo', 'paciente', 'titular', 'firmante', 'representado',
     'interesado', 'mr', 'mr.', 'mrs', 'mrs.', 'ms', 'ms.', 'miss', 'dr', 'dr.', 'prof', 'prof.',
     'sir', 'madam', 'client', 'plaintiff', 'defendant', 'claimant', 'respondent', 'witness',
     'patient', 'applicant', 'signatory',
);

ORTU_ORG_TAILS.push(
     's.l.', 's.l', 's.a.', 's.a', 's.l.u.', 's.a.u.', 's.coop.', 'sociedad limitada',
     'sociedad anónima', 'ltd', 'ltd.', 'limited', 'llc', 'l.l.c.', 'inc', 'inc.', 'incorporated',
     'plc', 'p.l.c.', 'llp', 'corp', 'corp.', 'corporation', 'gmbh', 'b.v.', 'n.v.', 's.a.s.',
     'sarl',
);

ORTU_ADDRESS_CUES.push(
     'calle', 'c/', 'avenida', 'avda', 'avda.', 'av.', 'plaza', 'pza', 'paseo', 'carrer', 'camino',
     'carretera', 'ctra', 'polígono', 'urbanización', 'escalera', 'bloque', 'portal',
     'código postal', 'street', 'st.', 'road', 'rd.', 'avenue', 'ave.', 'lane', 'boulevard', 'blvd',
     'apartment', 'apt', 'suite', 'po box', 'postcode',
);

ORTU_ORG_TAILS.push('hukuk bürosu', 'avukatlık bürosu', 'avukatlık ortaklığı', 'hukuk danışmanlık');

ORTU_HEALTH_TERMS.push(
     'cáncer', 'tumor', 'diabetes', 'hipertensión', 'asma', 'depresión', 'ansiedad',
     'esquizofrenia', 'epilepsia', 'vih', 'sida', 'hepatitis', 'alzhéimer', 'párkinson',
     'quimioterapia', 'diálisis', 'discapacidad', 'embarazo', 'trasplante', 'infarto', 'ictus',
     'cancer', 'tumour', 'hypertension', 'asthma', 'depression', 'anxiety', 'schizophrenia',
     'epilepsy', 'hiv', 'aids', 'alzheimer', 'parkinson', 'chemotherapy', 'dialysis', 'disability',
     'pregnancy', 'miscarriage', 'transplant', 'stroke',
     'multiple sclerosis', 'esclerosis múltiple', 'multipl skleroz',
);

// detect.js kendi meslek listesini tutuyor; oradan okunuyor.
const ORTU_OCCUPATIONS_ES_EN = [
     'abogado', 'abogada', 'médico', 'médica', 'enfermero', 'enfermera', 'profesor', 'profesora',
     'ingeniero', 'ingeniera', 'contable', 'policía', 'juez', 'jueza', 'farmacéutico', 'arquitecto',
     'conductor', 'estudiante', 'jubilado', 'autónomo', 'lawyer', 'attorney', 'solicitor',
     'barrister', 'physician', 'nurse', 'teacher', 'engineer', 'accountant', 'judge', 'prosecutor',
     'pharmacist', 'architect', 'student', 'retired', 'freelancer',
];

// Gerçek kullanımda eksik çıkanlar: İspanyolca'da sık ama ilk listede
// olmayan adlar.
const ORTU_NAMES_ES_EK = [
    'agustina', 'amalia', 'angeles', 'asuncion', 'aurelio', 'aurora', 'benita', 'bernarda',
    'bernardo', 'casilda', 'casimiro', 'catalina', 'cayetana', 'celestino', 'cipriano',
    'consuelo', 'dionisia', 'domingo', 'dorotea', 'eladio', 'eleuterio', 'eloisa', 'emiliano',
    'engracia', 'escolastica', 'eugenia', 'eulalia', 'eusebio', 'faustino', 'felicidad',
    'felisa', 'fidel', 'filomena', 'florencio', 'florentina', 'francisca', 'fructuosa',
    'genaro', 'gerardo', 'gertrudis', 'gregoria', 'herminia', 'hilario', 'honorio', 'hortensia',
    'ildefonsa', 'isidoro', 'jacinta', 'jacinto', 'jeronimo', 'josefina', 'leandro', 'leocadio',
    'leoncio', 'leonor', 'lucrecia', 'ludivina', 'magdalena', 'marcelino', 'margarita',
    'martina', 'matilde', 'melchor', 'micaela', 'modesta', 'natividad', 'nicanor', 'nieves',
    'obdulia', 'olalla', 'pascual', 'pascuala', 'petra', 'pilar', 'primitivo', 'prudencio',
    'purificacion', 'ramona', 'remedios', 'remigio', 'rosalia', 'rufina', 'rufino', 'sagrario',
    'salome', 'saturnina', 'saturnino', 'sebastian', 'segunda', 'serafina', 'severina',
    'severino', 'teodora', 'teodoro', 'timoteo', 'tomasa', 'tomasina', 'trinidad', 'urbana',
    'valentin', 'valentina', 'venancio', 'vicenta', 'vicente', 'victoriano', 'visitacion',
];
for (const n of ORTU_NAMES_ES_EK) ORTU_FIRST_NAMES.add(n);

// 0.7.2: yaygın adlar. İlk listeler dar kalmıştı; "Ömer", "Uğur", "John" gibi
// en sık adlar bile yoktu ve bu adlar maskelenmeden gidiyordu.
const ORTU_NAMES_EK = [
    'göksu', 'ömer', 'süleyman', 'abdullah', 'bekir', 'musa', 'sedat', 'ersin', 'erkan', 'cengiz',
    'bülent', 'tuncay', 'cüneyt', 'şükrü', 'selçuk', 'turgut', 'haluk', 'tamer', 'taner',
    'soner', 'caner', 'koray', 'eymen', 'göktuğ', 'uğur', 'uğurcan', 'cemil', 'celal',
    'necati', 'nihat', 'nevzat', 'nuri', 'sami', 'tahsin', 'tayfun', 'turan', 'vedat', 'yunus',
    'zeki', 'meryem', 'şerife', 'hanife', 'havva', 'zeliha', 'fadime', 'hacer', 'rukiye',
    'sevim', 'hülya', 'zübeyde', 'kübra', 'seda', 'nurcan', 'aysel', 'aysun', 'ayten',
    'belgin', 'berna', 'burcu', 'cansu', 'çiğdem', 'didem', 'dilara', 'feyza', 'funda',
    'gülşen', 'gülten', 'ilayda', 'jale', 'mehtap', 'mualla', 'münevver', 'naciye', 'neslihan',
    'nilgün', 'nurten', 'oya', 'reyhan', 'sabiha', 'semra', 'senem', 'serpil', 'suna', 'tülay',
    'türkan', 'ümmühan', 'vildan', 'yeliz', 'zerrin', 'abdulkadir', 'abdurrahman', 'alperen',
    'aykut', 'aytaç', 'bora', 'buğra', 'cihat', 'çağatay', 'çağlar', 'çağrı', 'devrim',
    'doğukan', 'emrah', 'ercan', 'ergin', 'erhan', 'ersan', 'ertan', 'ertuğrul', 'evren',
    'fahri', 'faruk', 'fikret', 'fuat', 'gürkan', 'habib', 'hamza', 'haydar', 'hikmet',
    'hilmi', 'hulusi', 'idris', 'ihsan', 'ilhan', 'ilyas', 'irfan', 'ishak', 'kamil', 'kazım',
    'kenan', 'kürşat', 'lütfi', 'mazhar', 'mesut', 'mithat', 'muammer', 'muharrem', 'muhammed',
    'muhammet', 'mücahit', 'münir', 'müslüm', 'naci', 'nazım', 'necdet', 'necmettin', 'nejat',
    'numan', 'oktay', 'okay', 'ömür', 'rasim', 'refik', 'remzi', 'rıdvan', 'rıfat', 'rıza',
    'sefa', 'semih', 'serdar', 'serhat', 'sezer', 'sezgin', 'sıtkı', 'şaban', 'şakir', 'şenay',
    'şükran', 'tarkan', 'tekin', 'timur', 'turhan', 'vehbi', 'yakup', 'yalçın', 'yasin',
    'yener', 'zekai', 'zekeriya', 'alev', 'arzu', 'asuman', 'ayça', 'ayfer', 'aynur',
    'ayşegül', 'ayşenur', 'aytül', 'başak', 'begüm', 'behiye', 'belma', 'berrak', 'beyza',
    'birgül', 'cemile', 'damla', 'döne', 'duru', 'emsal', 'ender', 'esin', 'eylem', 'fulya',
    'gaye', 'gökçe', 'gülay', 'gülbahar', 'gülcan', 'güler', 'gülnur', 'gülseren', 'gülşah',
    'güzin', 'habibe', 'halime', 'handan', 'hayriye', 'hediye', 'huriye', 'ışıl', 'ışık',
    'jülide', 'kezban', 'makbule', 'mediha', 'melahat', 'melike', 'meliha', 'mukaddes',
    'nadide', 'nadire', 'nagihan', 'nalan', 'nazan', 'nazife', 'nazmiye', 'necla', 'nermin',
    'nevin', 'nimet', 'nuriye', 'nurhan', 'nurgül', 'nursel', 'oylum', 'perihan', 'pervin',
    'pınar', 'ruken', 'safiye', 'saliha', 'satı', 'selda', 'selma', 'semiha', 'serra',
    'sevcan', 'sevinç', 'sıla', 'simge', 'şaziye', 'şengül', 'şermin', 'tansu', 'tijen',
    'tuana', 'tülin', 'ülker', 'zeynel', 'zümrüt', 'azra', 'miray', 'zümra', 'ecrin', 'defne',
    'hiranur', 'john', 'donald', 'gary', 'larry', 'justin', 'brandon', 'jerry', 'kyle', 'carl',
    'arthur', 'terry', 'joe', 'jesse', 'bryan', 'billy', 'willie', 'roy', 'eugene', 'logan',
    'louis', 'bobby', 'johnny', 'bradley', 'charlie', 'leo', 'neil', 'ian', 'betty', 'ashley',
    'melissa', 'cynthia', 'brenda', 'nicole', 'debra', 'carolyn', 'maria', 'diane', 'julie',
    'joyce', 'ruth', 'kelly', 'christina', 'evelyn', 'cheryl', 'janice', 'ann', 'anne',
    'kathryn', 'frances', 'judy', 'doris', 'danielle', 'kayla', 'alexis', 'lori', 'sophie',
    'louise', 'gemma', 'tracy', 'aidan', 'alistair', 'angus', 'barry', 'bradford', 'callum',
    'cameron', 'clive', 'connor', 'dean', 'declan', 'desmond', 'duncan', 'elaine', 'ella',
    'ellie', 'erin', 'esme', 'eva', 'evie', 'florence', 'freya', 'geraldine', 'giles', 'gwen',
    'hugh', 'imogen', 'isla', 'ivy', 'jamie', 'jill', 'jodie', 'josephine', 'katie', 'kate',
    'kieran', 'kirsty', 'kirk', 'lee', 'leah', 'lewis', 'luke', 'maisie', 'maureen', 'millie',
    'mohammed', 'muhammad', 'molly', 'neville', 'patsy', 'peggy', 'poppy', 'priya', 'raj',
    'rupert', 'ross', 'sally', 'sebastian', 'shaun', 'sienna', 'stella', 'stewart', 'sue',
    'suzanne', 'tessa', 'theo', 'tim', 'tina', 'toby', 'tom', 'tony', 'tristan', 'ursula',
    'vera', 'zoe', 'alison', 'alex', 'ben', 'bob', 'chris', 'dan', 'dave', 'ed', 'greg',
    'jeff', 'jim', 'jon', 'josh', 'kim', 'matt', 'mike', 'phil', 'rick', 'ron', 'sam', 'steve',
    'ted', 'wendell', 'jose', 'raul', 'ivan', 'ismael', 'aitor', 'josep', 'jordi', 'xavier',
    'xavi', 'hector', 'iker', 'marc', 'concepcion', 'encarnacion', 'rosario', 'lorena',
    'nerea', 'miriam', 'celia', 'lidia', 'fatima', 'ariadna', 'laia', 'mireia', 'oriol',
    'pere', 'adela', 'agata', 'alejandra', 'amaya', 'amalio', 'andreu', 'anselmo', 'araceli',
    'ariel', 'arnau', 'asier', 'bartolome', 'begoña', 'berta', 'bruno', 'candela', 'cayetano',
    'cecilia', 'cesar', 'clemente', 'cosme', 'cristobal', 'damaso', 'debora', 'delfina',
    'edgar', 'edurne', 'eloy', 'encarni', 'ester', 'eugenio', 'fabian', 'fabiola', 'felix',
    'fermin', 'gerard', 'german', 'ginés', 'gisela', 'gorka', 'horacio', 'humberto', 'ibai',
    'idoia', 'ignasi', 'ikerne', 'ingrid', 'iñaki', 'iñigo', 'isaias', 'isidro', 'itziar',
    'izan', 'jacobo', 'jairo', 'jonatan', 'jordina', 'julio', 'karina', 'leire', 'leonardo',
    'leopoldo', 'lola', 'lucas', 'macarena', 'maite', 'manel', 'manolo', 'marcelo', 'marcial',
    'maribel', 'marisa', 'marisol', 'marta', 'mauricio', 'maximo', 'mikel', 'milagros',
    'moises', 'montse', 'nadia', 'nahia', 'narciso', 'nestor', 'nicolasa', 'norberto',
    'octavio', 'olivia', 'pau', 'paulina', 'paulino', 'pep', 'pepa', 'pepe', 'quim', 'ramiro',
    'rebeca', 'reinaldo', 'roger', 'roque', 'samanta', 'sandro', 'sonia', 'tamara', 'tania',
    'teo', 'tatiana', 'unai', 'urko', 'valentin', 'vanesa', 'walter', 'ximena', 'yago',
    'yaiza', 'zulema', 'monica', 'veronica', 'lucia', 'sofia', 'ines', 'rocio', 'angela',
    'alvaro', 'andres', 'joaquin', 'nicolas', 'ruben', 'ramon', 'tomas', 'agustin', 'victor',
    'jaime', 'joan',
];
for (const n of ORTU_NAMES_EK) ORTU_FIRST_NAMES.add(n);

// Aynı zamanda sıradan sözcük (ya da soyadı) olanlar: "Metin aşağıdadır",
// "Christian values". Yanında soyadı ya da ipucu yoksa ad sayılmaz.
const ORTU_WEAK_EK = [
    'can', 'ela', 'ata', 'alp', 'tuna', 'inci', 'ipek', 'lale', 'hale', 'hilal', 'doruk',
    'poyraz', 'rüzgar', 'yaşar', 'metin', 'sultan', 'şeref', 'zafer', 'şule', 'gonca',
    'yıldız', 'kader', 'sevda', 'erdem', 'engin', 'şahin', 'saadet', 'seher', 'çınar',
    'toprak', 'güneş', 'kaya', 'yılmaz', 'demir', 'devrim', 'evren', 'ışık', 'duru', 'damla',
    'alev', 'simge', 'hediye', 'nimet', 'sıla', 'başak', 'ömür', 'berrak', 'eylem', 'sevinç',
    'tekin', 'ender', 'duygu', 'asli', 'gaye', 'çağrı', 'ergin', 'emsal', 'hikmet', 'mesut',
    'kamil', 'satı', 'christian', 'randy', 'austin', 'jordan', 'carol', 'jean', 'joan',
    'amber', 'brittany', 'madison', 'lee', 'dean', 'ross', 'kirk', 'ivy', 'poppy', 'olive',
    'florence', 'sue', 'ella', 'rick', 'ed', 'ted', 'sam', 'dan', 'kim', 'raj', 'ruth',
    'logan', 'cameron', 'stella', 'rosario', 'sol', 'pau', 'pere', 'lola', 'teo', 'cesar',
    'angel', 'jon', 'ariel', 'clemente', 'julio', 'marcial', 'maximo', 'candela', 'narciso',
];
for (const n of ORTU_WEAK_EK) { ORTU_WEAK_NAMES.add(n); ORTU_FIRST_NAMES.add(n); }

// 1.2.0: listeler Türkçe, İngilizce ve İspanyolca adlarla kurulmuştu; Kürtçe,
// Ermenice, Arapça, Afrika, Asya ve Doğu Avrupa adlarının çoğu maskelenmeden
// gidiyordu. Kimin korunacağını hangi topluluktan geldiği belirlememeli.
// test-adlar.js her topluluk için yakalama oranını ayrı ayrı ölçüyor.
const ORTU_NAMES_TOPLULUK = [
    // Kürtçe, Zazaca
    'baran', 'rojda', 'azad', 'berfin', 'welat', 'zelal', 'dilan', 'rojin', 'ciwan', 'bawer',
    'zozan', 'helin', 'jiyan', 'mizgin', 'sidar', 'şoreş', 'hevi', 'nupelda', 'delal', 'agit',
    'ferhad', 'siyabend', 'viyan', 'zerya', 'xece', 'kawa', 'brusk', 'renas', 'rohat', 'rezan',
    'berivan', 'gülistan', 'hazal', 'perwin', 'beritan', 'şilan', 'tekoşin', 'havin', 'avaşin',
    'lorin', 'arjin', 'zilan', 'ronahi', 'rozerin', 'bejna', 'bahoz', 'egit', 'şivan', 'hejar',
    'rojhat', 'rojbin', 'berzan', 'mahsun', 'şeyhmus', 'abdulselam', 'abdulbaki', 'abdulvahap',
    'serhad', 'roni', 'ronya', 'nujin', 'newal', 'zinar', 'xebat', 'berxwedan', 'gulan',
    'sinemxan', 'zeyneb', 'feleknas', 'cemşid', 'halis', 'hıdır', 'xıdır', 'munzur', 'baver',
    'mirza', 'rewşen', 'zinê',
    // Ermenice, Rumca, Süryanice, Sefarad
    'vartan', 'aram', 'arat', 'sarkis', 'hrant', 'agop', 'hagop', 'artin', 'bedros', 'boğos',
    'garabet', 'garo', 'krikor', 'kirkor', 'mıgırdiç', 'nubar', 'ohannes', 'hovhannes', 'levon',
    'dikran', 'tigran', 'zaven', 'zareh', 'vahe', 'vahan', 'kevork', 'karnik', 'setrak',
    'avedis', 'misak', 'rupen', 'anahit', 'arşaluys', 'hripsime', 'nıvart', 'siranuş', 'takuhi',
    'talin', 'lusin', 'araksi', 'maral', 'natali', 'karin', 'lerna', 'verjin', 'zabel',
    'yervant', 'armen', 'hayk', 'yorgo', 'yorgos', 'giorgos', 'kostas', 'kosta', 'niko',
    'nikos', 'dimitri', 'dimitris', 'yannis', 'giannis', 'stavros', 'panayot', 'vasilis',
    'thanasis', 'christos', 'spyros', 'eleni', 'katina', 'despina', 'ioanna', 'anastasia',
    'vasiliki', 'angeliki', 'evangelia', 'kyriaki', 'marika', 'fotini', 'paraskevi', 'moris',
    'nesim', 'izak', 'yakov', 'moşe', 'moshe', 'avram', 'jak', 'viktor', 'raşel', 'rebeka',
    'suzi', 'viki', 'beki', 'süzet', 'mordo', 'nisim', 'eli', 'shlomo', 'avi', 'noa', 'yael',
    'tamar', 'rivka', 'chaim', 'menachem', 'itai', 'yuhanon', 'circis', 'işo', 'febronia',
    'melke', 'şabo',
    // Arapça
    'ahmad', 'mahmoud', 'mohamed', 'mohammad', 'mohamad', 'abdul', 'abdel', 'abdou', 'hussein',
    'husain', 'youssef', 'yousef', 'yousuf', 'khaled', 'khalid', 'walid', 'tariq', 'tarek',
    'zaid', 'zayd', 'jamal', 'kamal', 'nabil', 'hicham', 'hisham', 'latif', 'majid', 'reda',
    'soufiane', 'zakaria', 'ayoub', 'anas', 'mehdi', 'mahdi', 'amine', 'driss', 'abdellah',
    'abdallah', 'mustapha', 'brahim', 'noureddine', 'karima', 'naima', 'fatiha', 'zineb',
    'hafsa', 'salma', 'imane', 'houda', 'huda', 'souad', 'latifa', 'malika', 'hanane', 'loubna',
    'meriem', 'oumaima', 'chaimae', 'ghita', 'hajar', 'siham', 'asmae', 'sanae', 'nawal',
    'jamila', 'aicha', 'aisha', 'khadija', 'zahra', 'zainab', 'zaynab', 'maryam', 'rahma',
    'safa', 'marwa', 'rana', 'rasha', 'reem', 'layla', 'leila', 'lina', 'omar', 'osama',
    'usama', 'rachid', 'rashid', 'samir', 'samira', 'karim', 'yassine', 'yasser', 'adel',
    'ashraf', 'amal', 'amina', 'amira', 'ammar', 'basma', 'bassam', 'dina', 'dalia', 'fadi',
    'farid', 'farida', 'fouad', 'ghassan', 'hadi', 'haifa', 'hamdi', 'hamid', 'hanan', 'hani',
    'hassan', 'hatem', 'hayat', 'hiba', 'ihab', 'jalal', 'kareem', 'khalil', 'lamia', 'leen',
    'lubna', 'maha', 'mansour', 'marwan', 'mona', 'mounir', 'mourad', 'moussa', 'nada', 'nader',
    'nadir', 'najib', 'naser', 'nasser', 'nizar', 'noor', 'nour', 'noura', 'omaima', 'ossama',
    'qasim', 'raed', 'raja', 'rami', 'randa', 'rania', 'ridwan', 'riyad', 'saad', 'sabrina',
    'saleh', 'salim', 'salah', 'salwa', 'samer', 'sameh', 'sawsan', 'shadi', 'sherif',
    'shireen', 'soraya', 'sulaiman', 'taha', 'talal', 'waleed', 'wafa', 'wael', 'wissam',
    'yahya', 'yazan', 'yousra', 'zaki', 'ziad',
    // Farsça, Afganistan
    'reza', 'hossein', 'hosein', 'amir', 'mehran', 'farhad', 'behnam', 'behrouz', 'babak',
    'dariush', 'kourosh', 'shirin', 'parisa', 'nasrin', 'shahram', 'siavash', 'arash', 'kaveh',
    'navid', 'omid', 'saeed', 'golnaz', 'laleh', 'niloufar', 'nazanin', 'farzad', 'farzaneh',
    'fereshteh', 'masoud', 'mojtaba', 'morteza', 'vahid', 'zabihullah', 'najibullah',
    'habibullah', 'zarifa', 'shabnam', 'ehsan', 'hamed', 'mohsen', 'pouya', 'sepideh',
    'setareh',
    // Batı Afrika
    'oluwaseun', 'oluwatobi', 'oluwafemi', 'oluwaseyi', 'olumide', 'olusegun', 'olufemi',
    'olayinka', 'adebayo', 'adewale', 'adeola', 'ademola', 'adesola', 'ayodele', 'ayomide',
    'babatunde', 'babajide', 'bolanle', 'bukola', 'damilola', 'folake', 'folasade', 'funmilayo',
    'ibukun', 'kehinde', 'taiwo', 'temitope', 'titilayo', 'tolulope', 'yetunde', 'abiodun',
    'abimbola', 'omotola', 'opeyemi', 'morenike', 'segun', 'tunde', 'femi', 'seyi', 'wale',
    'simisola', 'chinedu', 'chidi', 'chioma', 'chinonso', 'chukwuemeka', 'chukwudi', 'emeka',
    'ifeanyi', 'ikenna', 'kelechi', 'nkechi', 'ngozi', 'obinna', 'adaeze', 'amaka', 'amarachi',
    'ebele', 'ifeoma', 'nnamdi', 'nneka', 'nwando', 'obioma', 'okechukwu', 'onyeka', 'uche',
    'uchenna', 'ugochi', 'ugochukwu', 'uzoma', 'chiamaka', 'chibuike', 'chukwuma', 'aminu',
    'garba', 'danjuma', 'halima', 'hauwa', 'murtala', 'shehu', 'usman', 'yakubu', 'abubakar',
    'aliyu', 'bashir', 'bello', 'hadiza', 'lawal', 'nasiru', 'salisu', 'suleiman', 'umaru',
    'kwame', 'kofi', 'kwaku', 'kwabena', 'kwasi', 'kojo', 'kobina', 'akosua', 'abena', 'adwoa',
    'afua', 'akua', 'efua', 'yaa', 'ekow', 'fiifi', 'amadou', 'mamadou', 'aminata', 'fatou',
    'fatoumata', 'ousmane', 'oumar', 'ibrahima', 'modou', 'cheikh', 'abdoulaye', 'aissatou',
    'mariama', 'mariam', 'seydou', 'souleymane', 'boubacar', 'issa', 'idrissa', 'kadiatou',
    'khady', 'lamine', 'ndeye', 'pape', 'binta', 'bintou', 'djibril', 'demba', 'moustapha',
    'alioune', 'babacar', 'assane', 'astou', 'coumba', 'penda', 'sekou', 'siaka', 'drissa',
    'bakary', 'salif', 'yacouba',
    // Doğu ve Güney Afrika
    'abebe', 'almaz', 'bekele', 'berhanu', 'dawit', 'eyob', 'girma', 'hailu', 'hiwot', 'kebede',
    'mulugeta', 'solomon', 'tadesse', 'tesfaye', 'tigist', 'yohannes', 'abdi', 'abdirahman',
    'ayaan', 'faduma', 'fartun', 'hodan', 'ifrah', 'mohamud', 'nimco', 'sahra', 'warsame',
    'wanjiru', 'njeri', 'wambui', 'kamau', 'mwangi', 'otieno', 'achieng', 'akinyi', 'atieno',
    'njoroge', 'nyambura', 'odhiambo', 'ochieng', 'kiprono', 'thabo', 'sipho', 'nomvula',
    'lindiwe', 'thandiwe', 'themba', 'zanele', 'nkosana', 'bongani', 'mandla', 'nthabiseng',
    'palesa', 'lerato', 'tendai', 'tatenda', 'farai', 'rudo', 'chipo', 'tafadzwa',
    // Güney Asya
    'aarav', 'aditi', 'aditya', 'ajay', 'akash', 'akshay', 'amit', 'amrita', 'ananya', 'anil',
    'anita', 'anjali', 'ankit', 'ankita', 'anup', 'aparna', 'arjun', 'arun', 'arvind', 'ashok',
    'ashish', 'ashwin', 'bhavna', 'chandra', 'deepa', 'deepak', 'deepika', 'devika', 'dinesh',
    'divya', 'ganesh', 'gaurav', 'gayatri', 'geeta', 'girish', 'gopal', 'gurpreet', 'harish',
    'harpreet', 'hemant', 'indira', 'ishaan', 'jagdish', 'jaspreet', 'jaya', 'jyoti', 'kabir',
    'kalpana', 'karthik', 'kartik', 'kavita', 'kiran', 'kishore', 'krishna', 'kunal', 'lakshmi',
    'lalit', 'madhav', 'madhuri', 'mahesh', 'manish', 'manisha', 'manjeet', 'manoj', 'meena',
    'meera', 'mohan', 'mohit', 'mukesh', 'nandini', 'narayan', 'naveen', 'neha', 'nikhil',
    'nilesh', 'nisha', 'nitin', 'pankaj', 'pooja', 'prabhu', 'pradeep', 'prakash', 'pranav',
    'prasad', 'prashant', 'preeti', 'priyanka', 'radha', 'rahul', 'rajan', 'rajesh', 'rajiv',
    'rakesh', 'ramesh', 'ravi', 'rekha', 'ritu', 'rohan', 'rohit', 'sachin', 'sandeep',
    'sangeeta', 'sanjay', 'sanjeev', 'santosh', 'sarita', 'satish', 'seema', 'shankar',
    'sharmila', 'shivani', 'shreya', 'shruti', 'siddharth', 'simran', 'smita', 'sneha',
    'srinivas', 'subhash', 'sudha', 'sudhir', 'sujata', 'sukhdeep', 'suman', 'sunil', 'sunita',
    'suresh', 'sushma', 'swati', 'usha', 'varun', 'venkatesh', 'vidya', 'vijay', 'vikas',
    'vikram', 'vimal', 'vinay', 'vineet', 'vinod', 'vishal', 'vivek', 'yash', 'yogesh', 'imran',
    'farhan', 'faisal', 'fahad', 'asif', 'aamir', 'ayesha', 'bushra', 'faiza', 'farah', 'fawad',
    'ghulam', 'haris', 'hina', 'humaira', 'iqbal', 'javed', 'junaid', 'kamran', 'kashif',
    'mehwish', 'naeem', 'nadeem', 'naveed', 'nazia', 'nida', 'noman', 'rehan', 'rizwan',
    'rubina', 'saba', 'sadia', 'saima', 'salman', 'shabana', 'shahid', 'shazia', 'shoaib',
    'tahir', 'tasneem', 'wajid', 'waqar', 'waseem', 'yasmin', 'yasmeen', 'zahid', 'zeeshan',
    'zubair', 'anisur', 'fahmida', 'habibur', 'jahangir', 'kamrul', 'mizanur', 'mominul',
    'mahbub', 'rafiqul', 'rahima', 'sharmin', 'shahidul', 'shafiqul', 'sumon', 'tanvir',
    'tanzila', 'bishnu', 'dilshan', 'nimal', 'nuwan', 'sanduni', 'thilini', 'tharindu', 'ruwan',
    // Doğu ve Güneydoğu Asya
    'wei', 'xiaoling', 'xiaoming', 'xiaohong', 'xiaoyu', 'jing', 'ying', 'hao', 'tao', 'lei',
    'hui', 'qiang', 'jian', 'xin', 'ming', 'feng', 'rui', 'ting', 'xia', 'mei', 'lihua',
    'zhiwei', 'jiahui', 'yifan', 'zihan', 'yuxuan', 'haoran', 'minghui', 'guoqiang', 'weiming',
    'hiroshi', 'takeshi', 'kenji', 'yuki', 'haruto', 'aiko', 'akira', 'naoki', 'satoshi',
    'keiko', 'yoko', 'sakura', 'kaori', 'takashi', 'makoto', 'daichi', 'shinji', 'ichiro',
    'noriko', 'yumi', 'midori', 'tomoko', 'kazuo', 'masato', 'ryota', 'shota', 'haruki',
    'kenta', 'yusuke', 'ayumi', 'hanako', 'jiho', 'minjun', 'seoyeon', 'jiwoo', 'minseo',
    'hyunwoo', 'seojun', 'dohyun', 'jihoon', 'yuna', 'sooyoung', 'eunji', 'hyejin', 'jisoo',
    'minji', 'jimin', 'taehyung', 'sungmin', 'youngho', 'kyungsoo', 'haeun', 'minh', 'thuy',
    'linh', 'huong', 'trang', 'phuong', 'thao', 'hieu', 'duc', 'tuan', 'quang', 'khanh', 'ngoc',
    'hien', 'nhung', 'tien', 'thanh', 'hai', 'lien', 'quynh', 'nguyet', 'budi', 'dewi', 'siti',
    'agus', 'putri', 'wayan', 'ketut', 'somchai', 'malee', 'nattapong', 'siriporn',
    // Lehçe, Çekçe, Macarca
    'agnieszka', 'aleksandra', 'andrzej', 'bartosz', 'beata', 'bogumił', 'dariusz', 'dominika',
    'dorota', 'elżbieta', 'ewa', 'ewelina', 'grzegorz', 'jacek', 'jakub', 'jarosław',
    'jaroslaw', 'jerzy', 'justyna', 'karolina', 'katarzyna', 'krystyna', 'krzysztof', 'łukasz',
    'lukasz', 'maciej', 'magda', 'małgorzata', 'malgorzata', 'marcin', 'marek', 'mariusz',
    'mateusz', 'michał', 'michal', 'monika', 'paweł', 'pawel', 'piotr', 'przemysław',
    'przemyslaw', 'radosław', 'radoslaw', 'rafał', 'rafal', 'renata', 'sławomir', 'slawomir',
    'stanisław', 'stanislaw', 'sylwia', 'szymon', 'tadeusz', 'tomasz', 'urszula', 'wiesław',
    'wiktoria', 'wioletta', 'wojciech', 'zbigniew', 'zofia', 'zuzanna', 'jiří', 'jaroslav',
    'jitka', 'josef', 'kateřina', 'lenka', 'lukáš', 'miroslav', 'ondřej', 'petr', 'radek',
    'stanislav', 'štěpán', 'vaclav', 'vojtěch', 'zdeněk', 'zuzana', 'andrás', 'attila',
    'balázs', 'béla', 'csaba', 'dóra', 'ferenc', 'gábor', 'gergely', 'györgy', 'gyula',
    'ildikó', 'istván', 'jános', 'józsef', 'judit', 'katalin', 'krisztina', 'lászló', 'levente',
    'miklós', 'orsolya', 'réka', 'sándor', 'szabolcs', 'szilvia', 'tamás', 'tibor', 'tímea',
    'zoltán', 'zsolt', 'zsófia', 'zsuzsanna',
    // Ukraynaca, Rusça
    'oleksandr', 'oleksii', 'oleksiy', 'olena', 'olha', 'oksana', 'svitlana', 'tetiana',
    'tetyana', 'iryna', 'nataliya', 'nataliia', 'yulia', 'yuliia', 'kateryna', 'khrystyna',
    'mykola', 'mykhailo', 'volodymyr', 'vladimir', 'vasyl', 'andrii', 'andriy', 'andrei',
    'andrey', 'dmytro', 'dmitry', 'dmitriy', 'serhii', 'sergii', 'sergei', 'sergey', 'yuri',
    'yuriy', 'yurii', 'bohdan', 'bogdan', 'ihor', 'igor', 'maksym', 'maxim', 'maksim', 'nikita',
    'nikolai', 'nikolay', 'aleksandr', 'alexey', 'aleksei', 'alexei', 'anatoly', 'anatolii',
    'boris', 'evgeny', 'yevhen', 'evgeniya', 'ekaterina', 'galina', 'irina', 'larisa',
    'ludmila', 'lyudmila', 'nadezhda', 'nina', 'pavel', 'ruslan', 'svetlana', 'valentyna',
    'valeriy', 'viktoriia', 'viktoria', 'vitaliy', 'vitalii', 'vyacheslav', 'yana', 'yaroslav',
    'yelena', 'zinaida', 'anastasiia', 'artem', 'denys', 'timofey', 'vadim',
    // Rumence, Bulgarca, Balkanlar
    'alexandru', 'andreea', 'anca', 'catalin', 'claudiu', 'constantin', 'corina', 'cosmin',
    'dragos', 'dumitru', 'emil', 'florin', 'gabriela', 'gheorghe', 'horia', 'iulia', 'iulian',
    'ioana', 'ionela', 'ionut', 'laurentiu', 'liviu', 'loredana', 'lucian', 'madalina',
    'marian', 'mariana', 'marius', 'mihaela', 'mihai', 'mircea', 'mirela', 'nicoleta', 'ovidiu',
    'petru', 'radu', 'raluca', 'razvan', 'roxana', 'simona', 'sorin', 'stefan', 'teodor',
    'tudor', 'vasile', 'viorel', 'vlad', 'borislav', 'boyan', 'dimitar', 'desislava', 'emiliya',
    'georgi', 'hristo', 'ivanka', 'ivaylo', 'kalin', 'krasimir', 'lyubomir', 'petar', 'plamen',
    'radoslav', 'rumen', 'stoyan', 'todor', 'tsvetan', 'vasil', 'veselin', 'yordan', 'zdravko',
    'aleksandar', 'bojan', 'branko', 'dejan', 'dragan', 'dragana', 'dušan', 'goran', 'gordana',
    'ivana', 'jelena', 'jovan', 'jovana', 'luka', 'marko', 'milica', 'milos', 'mirko', 'mladen',
    'nebojsa', 'nemanja', 'nenad', 'nikola', 'predrag', 'radovan', 'sanja', 'senad', 'slobodan',
    'snezana', 'srdjan', 'stevan', 'tijana', 'vesna', 'vladan', 'zeljko', 'zoran', 'zlatan',
    'amra', 'almir', 'edin', 'emina', 'jasmina', 'lejla', 'agron', 'albana', 'arben', 'ardian',
    'artan', 'besnik', 'blerim', 'blerta', 'dritan', 'edlira', 'endrit', 'erion', 'fatmir',
    'ilir', 'luan', 'majlinda', 'valon', 'vjosa', 'xhevdet', 'giorgi', 'davit', 'irakli',
    'levan', 'zurab', 'ketevan', 'andrius', 'jonas', 'kristina', 'vytautas', 'janis', 'ilze',
    // Batı ve Kuzey Avrupa
    'pierre', 'jacques', 'françois', 'françoise', 'philippe', 'michel', 'alain', 'christophe',
    'laurent', 'stéphane', 'sébastien', 'julien', 'thierry', 'olivier', 'frédéric', 'guillaume',
    'antoine', 'mathieu', 'matthieu', 'romain', 'benoît', 'cédric', 'fabien', 'arnaud',
    'quentin', 'clément', 'baptiste', 'étienne', 'gaël', 'loïc', 'yves', 'nathalie', 'isabelle',
    'sylvie', 'sandrine', 'véronique', 'céline', 'aurélie', 'élodie', 'émilie', 'camille',
    'amélie', 'delphine', 'brigitte', 'monique', 'geneviève', 'colette', 'odile', 'maëlle',
    'margaux', 'océane', 'hans', 'klaus', 'jürgen', 'günther', 'günter', 'wolfgang', 'dieter',
    'manfred', 'uwe', 'helmut', 'heinz', 'horst', 'bernd', 'rainer', 'matthias', 'andreas',
    'thorsten', 'torsten', 'sven', 'jens', 'lars', 'jörg', 'ralf', 'karsten', 'florian',
    'tobias', 'maximilian', 'moritz', 'niklas', 'renate', 'helga', 'sabine', 'susanne', 'heike',
    'birgit', 'katrin', 'kerstin', 'silke', 'anke', 'ulrike', 'jutta', 'annette', 'greta',
    'heidi', 'friedrich', 'heinrich', 'johann', 'ludwig', 'ulrich', 'volker', 'werner',
    'wilhelm', 'giovanni', 'giuseppe', 'francesco', 'luca', 'marco', 'matteo', 'alessandro',
    'stefano', 'paolo', 'davide', 'simone', 'riccardo', 'giulia', 'chiara', 'francesca',
    'giorgia', 'alessia', 'paola', 'giovanna', 'caterina', 'enrico', 'fabrizio', 'gianluca',
    'giacomo', 'massimo', 'pietro', 'salvatore', 'umberto', 'vincenzo', 'ilaria', 'ludovica',
    'bianca', 'ginevra', 'joão', 'paulo', 'tiago', 'thiago', 'diogo', 'gonçalo', 'duarte',
    'catarina', 'joana', 'larissa', 'rafaela', 'vitória', 'luana', 'caio', 'vinícius',
    'matheus', 'henrique', 'murilo', 'otávio', 'juliana', 'luciana', 'fernanda', 'bruna',
    'thaís', 'nuno', 'jeroen', 'joost', 'maarten', 'pieter', 'sander', 'willem', 'wouter',
    'bram', 'daan', 'sanne', 'femke', 'anouk', 'marijke', 'lieke', 'erik', 'björn', 'anders',
    'magnus', 'olaf', 'olav', 'nils', 'gunnar', 'sigrid', 'astrid', 'solveig', 'henrik',
    'mikael', 'johan', 'kjell', 'ulf', 'annika', 'freja', 'søren', 'soren', 'mette', 'kirsten',
    'aino', 'matti', 'juha', 'jukka', 'pekka', 'timo', 'tuula', 'eero',
    // Latin Amerika
    'yesenia', 'wilmer', 'nayeli', 'jhon', 'dayana', 'edison', 'yuliana', 'brayan', 'itzel',
    'jhonatan', 'yadira', 'yamileth', 'yamila', 'yanet', 'yaneth', 'yeison', 'jeison', 'leidy',
    'maicol', 'stiven', 'estefany', 'estefania', 'dayron', 'duvan', 'edwin', 'elkin', 'fredy',
    'freddy', 'geovanny', 'giovanny', 'hernan', 'janeth', 'jefferson', 'jenny', 'keyla',
    'lizbeth', 'lizeth', 'marlon', 'marleny', 'marisela', 'maritza', 'mayra', 'milena',
    'mireya', 'nelson', 'noemi', 'nubia', 'omaira', 'oswaldo', 'osvaldo', 'rigoberto',
    'rosalba', 'saray', 'selene', 'tito', 'vilma', 'viviana', 'waldo', 'xiomara', 'yeimi',
    'zoila', 'zulma', 'citlali', 'xochitl', 'cuauhtemoc', 'atahualpa', 'nayra', 'quetzalli',
    'lupita', 'eulogio', 'fulgencio', 'nemesio', 'efrain', 'eduviges', 'elvia', 'enriqueta',
    'gladys', 'graciela', 'griselda', 'hilda', 'irma', 'ligia', 'magaly', 'mirta', 'mirtha',
    'myriam', 'nelly', 'nidia', 'ofelia', 'oneida', 'orfelina', 'rosaura', 'teresita',
    'zenaida',
    // İspanya
    'aitana', 'enzo', 'triana', 'ainhoa', 'ainara', 'naiara', 'uxue', 'nekane', 'garazi',
    'oihane', 'eneko', 'julen', 'xabier', 'andoni', 'koldo', 'jokin', 'beñat', 'aritz', 'martí',
    'biel', 'roc', 'queralt', 'meritxell', 'neus', 'aina', 'uxía', 'sabela', 'brais', 'xoán',
    'antía', 'iria', 'breixo',
    // Türkçe
    'emir', 'yağız', 'miraç', 'asaf', 'alparslan', 'kağan', 'berke', 'oğuzhan', 'sude', 'nisa',
    'nisanur', 'esila', 'eslem', 'mira', 'cenk', 'ege', 'ekin', 'gözde', 'haldun', 'harun',
    'hazan', 'ismet', 'kerim', 'mahir', 'melih', 'merih', 'mina', 'neşe', 'nil', 'oğulcan',
    'orçun', 'öykü', 'özgün', 'pakize', 'polat', 'sarp', 'tamay', 'tuğrul', 'tuncer', 'türker',
    'utkan', 'yekta', 'züleyha', 'alya', 'asel', 'lena', 'masal',
    // Türkçe
    'müzeyyen', 'kutay', 'ferhan', 'belkıs', 'tayyip', 'hüsniye', 'nurdan', 'yasemen', 'rüstem',
    'cavit', 'nebahat', 'gülnihal', 'bedriye', 'feridun', 'zekiye', 'muzaffer', 'nilay', 'nurettin',
    'rahime', 'remziye', 'sabahat', 'saime', 'sevgül', 'süheyla', 'turgay', 'yurdagül', 'cevdet',
    'ergün', 'gülizar', 'kadriye', 'leman', 'mürüvvet', 'neriman', 'neziha', 'özcan', 'rahmi',
    'raziye', 'sebahattin', 'sedef', 'selahattin', 'selami', 'sezai', 'sezen', 'sunay', 'timuçin',
    'ümmü', 'veysel', 'yeşim', 'yıldıray', 'zülfü',
    // Kürtçe
    'xezal', 'xezala', 'nurhak', 'şervan', 'reşo', 'dilbirin', 'sozdar', 'şehriban', 'seyithan',
    'evindar', 'hogir', 'bermal', 'dijwar', 'ferzende', 'kendal', 'mîran', 'mirhat', 'nurşin', 'şêrko',
    'xelat', 'jînda', 'arjen', 'cegerxwin', 'hêja', 'kejal', 'laşer', 'mendo', 'merdan', 'nalin',
    'pelda', 'sefkan', 'şiyar', 'tirêj', 'zerdeşt',
    // Ermeni, Rum, Yahudi, Süryani
    'arpi', 'stelyo', 'viktorya', 'şemun', 'knar', 'sevan', 'rober', 'fofo', 'tuma', 'arto', 'aruş',
    'aznif', 'hacop', 'hermine', 'karun', 'manuşak', 'markar', 'melkon', 'murad', 'nazaret', 'parseh',
    'sirarpi', 'sirun', 'tatyos', 'vahram', 'vartuhi', 'zepür', 'apostolos', 'athanasios', 'kyriakos',
    'lefter', 'stavro', 'yani', 'baruh', 'eliya', 'estreya', 'lizet', 'mişel', 'moiz', 'roza',
    'salamon', 'suzan', 'vitali', 'yusef', 'gevriye', 'işoh', 'ninve', 'saliba',
    // Arapça
    'anwar', 'tawfiq', 'ruqayya', 'ruqaya', 'nourhan', 'ghada', 'yahia', 'bouchra', 'abdelkader',
    'laila', 'najat', 'othman', 'rabab', 'ramzi', 'rida', 'tahar', 'wassim', 'yacine', 'yasmina',
    'younes', 'abdelaziz', 'abdelhamid', 'abdelilah', 'abdellatif', 'abdelmajid', 'abdelrahman',
    'abdessamad', 'abdulaziz', 'abdulkarim', 'abdulrahman', 'adnan', 'aymen', 'bilal', 'haitham',
    'hatim', 'jaafar', 'lotfi', 'mokhtar', 'moncef', 'mounia', 'mouna', 'oussama', 'rachida', 'rafik',
    'ridha', 'saida', 'sofiane', 'touria', 'yassin',
    // Afrika
    'olabisi', 'chukwudum', 'efosa', 'khadim', 'ebenezer', 'zainabu', 'lanre', 'nkiruka', 'bintu',
    'mawuli', 'adebola', 'adekunle', 'afia', 'amara', 'bamidele', 'chidinma', 'chika', 'ebuka',
    'gbenga', 'ikechukwu', 'kodjo', 'kossi', 'koffi', 'kunle', 'maimouna', 'ogechi', 'olamide',
    'oluwadamilare', 'rokia', 'somto', 'yemi',
    // Güney Asya
    'nasreen', 'tejas', 'mridula', 'harbhajan', 'shaheen', 'roshni', 'ishrat', 'venkat', 'lalitha',
    'naseem', 'bikram', 'abhishek', 'alok', 'anand', 'anushka', 'aravind', 'archana', 'arnav',
    'arpita', 'asma', 'chitra', 'danish', 'darshan', 'dhruv', 'dilip', 'fatema', 'govind', 'jayesh',
    'kajal', 'kamala', 'kapil', 'kavya', 'lata', 'malini', 'padma', 'pallavi', 'parvati', 'pratik',
    'rani', 'rishi', 'rukhsana', 'saira', 'sameer', 'sanjana', 'saurabh', 'shanti', 'shilpa', 'shweta',
    'sonali', 'sourav', 'sumit', 'surendra', 'tanvi', 'tarun', 'vasudha',
    // Doğu ve Güneydoğu Asya
    'donghyun', 'dongwook', 'jihye', 'jiyoung', 'minho', 'seohyun', 'seungmin', 'seunghoon', 'sangwoo',
    'sunghoon', 'soojin', 'yejin', 'yeji', 'younghee', 'eunjung', 'hayoon', 'hyunjoo', 'junho',
    'junseo', 'taeyang', 'woojin', 'zhihao', 'shuang', 'kiyoshi', 'ayaka', 'meiling', 'quoc',
    'guangming', 'xiaoli', 'xiaowei', 'xiaoyan', 'jianguo', 'jianhua', 'jingyi', 'jinping', 'junjie',
    'lijuan', 'meilin', 'mingyu', 'ruoxi', 'shaohua', 'shuyi', 'siyu', 'tingting', 'wenjing', 'xinyi',
    'xinyu', 'xiuying', 'yichen', 'yingying', 'yuhan', 'yuting', 'zhenyu', 'zhiqiang', 'ziyi', 'akari',
    'akiko', 'asuka', 'chiyo', 'daiki', 'eiji', 'emiko', 'fumiko', 'haruka', 'hideki', 'hikaru',
    'hinata', 'hiroko', 'isamu', 'itsuki', 'izumi', 'junko', 'kaito', 'kazuki', 'koji', 'kumiko',
    'mariko', 'masako', 'michiko', 'miho', 'minoru', 'mitsuko', 'miyuki', 'naoko', 'natsumi', 'nobuo',
    'osamu', 'reiko', 'riku', 'sachiko', 'satoko', 'setsuko', 'shigeru', 'shiori', 'shun', 'sota',
    'susumu', 'tadashi', 'taichi', 'takahiro', 'taro', 'toshio', 'tsubasa', 'wakana', 'yoshiko',
    'yoshio', 'yosuke', 'yukiko', 'yumiko', 'yuto', 'bich', 'cuong', 'giang', 'hanh', 'hoang', 'khoa',
    'kien', 'loan', 'ngan', 'oanh', 'phuc', 'toan', 'trinh', 'trung', 'truong', 'tung', 'tuyet',
    'uyen', 'viet', 'vinh', 'xuan', 'maricel', 'jomar', 'jhun', 'rodel', 'rowena', 'marites', 'analyn',
    'arnel', 'crisanto', 'danilo', 'efren', 'erlinda', 'imelda', 'jocelyn', 'joselito', 'liezl',
    'luzviminda', 'marivic', 'nenita', 'renato', 'rogelio', 'putu', 'nyoman', 'bambang', 'joko',
    'lestari', 'ratna', 'rini', 'suharto', 'sulastri', 'susilo', 'wahyu', 'yuni', 'aung', 'htet',
    'khin', 'kyaw', 'myint', 'thein', 'thida', 'somsak', 'supaporn',
    // Doğu Avrupa, Balkanlar
    'kristijan', 'sławomira', 'vlasta', 'liudmyla', 'gennady', 'csilla', 'octavian', 'zdravka',
    'hrvoje', 'ainars', 'emese', 'zdzisław', 'bożena', 'danuta', 'grażyna', 'halina', 'iwona',
    'jadwiga', 'jolanta', 'kazimierz', 'leszek', 'lucyna', 'marzena', 'mieczysław', 'mirosław',
    'ryszard', 'wiesław', 'witold', 'włodzimierz', 'alina', 'borys', 'halyna', 'larysa', 'liubov',
    'lyudmyla', 'mariia', 'nadiia', 'oleh', 'pavlo', 'petro', 'arkady', 'denis', 'grigory',
    'konstantin', 'ksenia', 'mikhail', 'oleg', 'pyotr', 'valery', 'vasily', 'veronika', 'vladislav',
    'yegor', 'zoya', 'aurel', 'camelia', 'ciprian', 'dorin', 'ileana', 'ilie', 'nicolae', 'rodica',
    'silviu', 'stefania', 'branka', 'danijela', 'darko', 'ivica', 'katarina', 'ljiljana', 'marija',
    'mirjana', 'radmila', 'ratko', 'saša', 'slavica', 'suzana', 'tihomir', 'ernő', 'ilona', 'imre',
    'margit', 'mihály', 'piroska', 'bohumil', 'dagmar', 'eliška', 'františek', 'jaromír', 'karel',
    'květa', 'libor', 'lubomír', 'lucie', 'markéta', 'miluše', 'miroslava', 'oldřich', 'otakar',
    'pavla', 'radim', 'růžena', 'šárka', 'vladimíra', 'zdeňka', 'agim', 'drita', 'edona', 'flamur',
    'liridon', 'luljeta', 'mimoza', 'shpresa', 'valmira',
    // Latin Amerika
    'yurani', 'nohemi', 'yuleisy', 'wilfrido', 'anahi', 'deivid', 'rosmery', 'heriberto', 'luzmila',
    'edinson', 'zoraida', 'adalberto', 'alcides', 'alirio', 'anabel', 'arcelia', 'arnulfo', 'baudilio',
    'berenice', 'betzabé', 'briceida', 'briseida', 'clodomiro', 'dagoberto', 'darío', 'deisy',
    'deyanira', 'diosdado', 'edilberto', 'eduvigis', 'eleazar', 'eneida', 'erika', 'ermelinda',
    'evangelina', 'everardo', 'fanny', 'fidelina', 'filemón', 'filiberto', 'florinda', 'froilán',
    'gilberto', 'glenda', 'heidy', 'herlinda', 'hermelinda', 'idalia', 'ignacia', 'ildefonso',
    'ivonne', 'jazmín', 'jeferson', 'jesenia', 'jhoana', 'johana', 'johanna', 'katiuska', 'leonel',
    'lida', 'lisandro', 'luciano', 'maricela', 'maryuri', 'mayerly', 'melisa', 'melquiades',
    'miguelina', 'nilda', 'odalys', 'rodolfo', 'rolando', 'rosenda', 'saúl', 'silvestre', 'sindy',
    'teófilo', 'ubaldo', 'virgilio', 'wilfredo', 'wilmar', 'wilman', 'yamile', 'yanira', 'yazmín',
    'yenny', 'yesica', 'yineth', 'yulieth',
    // İspanya
    'inmaculada', 'ainoa', 'crispulo', 'itxaso', 'pepi', 'abelardo', 'adolfo', 'amaia', 'arantxa',
    'artur', 'benito', 'borja', 'carlota', 'carme', 'casandra', 'desiderio', 'enric', 'ferran',
    'francesc', 'guillem', 'imanol', 'isidora', 'jaume', 'josune', 'juanjo', 'lluís', 'matías',
    'maties', 'mercè', 'miren', 'paqui', 'plácido', 'raimundo', 'salvadora', 'sergi', 'sonsoles',
    'zacarías',
    // İngilizce
    'terrence', 'rosalind', 'philippa', 'dwayne', 'shauna', 'maeve', 'clifford', 'tamsin', 'agnes',
    'alastair', 'alfred', 'allan', 'annabel', 'archie', 'arnold', 'aubrey', 'audrey', 'belinda',
    'bernadette', 'beverley', 'brendan', 'bronwyn', 'byron', 'caitlin', 'calvin', 'candace',
    'cassandra', 'charlene', 'clarence', 'colleen', 'constance', 'courtney', 'derrick', 'doreen',
    'edith', 'edmund', 'eileen', 'elijah', 'elsie', 'franklin', 'gertrude', 'glenn', 'graeme',
    'gwendolyn', 'hayley', 'herbert', 'hilary', 'jake', 'jared', 'jasmine', 'jenna', 'joanne', 'joel',
    'kerry', 'kristen', 'latoya', 'laurence', 'leroy', 'lindsay', 'lorraine', 'madeleine', 'marie',
    'marjorie', 'marlene', 'marvin', 'matilda', 'maxine', 'meredith', 'mildred', 'mitchell', 'moira',
    'muriel', 'myra', 'natasha', 'nathaniel', 'phillip', 'phyllis', 'priscilla', 'randall', 'rhys',
    'roderick', 'rodney', 'roland', 'rory', 'roxanne', 'shane', 'shelley', 'siobhan', 'stacey',
    'tabitha', 'tanya', 'todd', 'tracey', 'travis', 'tyrone', 'vernon', 'wilfred', 'winifred',
    'winston', 'yvette',
];
for (const n of ORTU_NAMES_TOPLULUK) ORTU_FIRST_NAMES.add(n);
for (const n of [
    'adel', 'alexander', 'alma', 'alya', 'amal', 'andrea', 'angel', 'ani', 'arun', 'asel',
    'asif', 'aziz', 'bello', 'berk', 'bernard', 'bianca', 'blessing', 'bram', 'camille',
    'carla', 'cem', 'chandra', 'chelsea', 'clement', 'colette', 'constantin', 'cuma', 'demba',
    'deniz', 'diyar', 'edison', 'edwin', 'efe', 'ege', 'ekin', 'emin', 'emir', 'esperanza',
    'evin', 'femi', 'flor', 'florian', 'florin', 'gabriel', 'grace', 'guadalupe', 'hadi', 'hai',
    'hala', 'halis', 'hayat', 'hazan', 'hiba', 'hilda', 'hina', 'huda', 'hugo', 'ikram', 'iman',
    'irma', 'ismet', 'issa', 'jackson', 'jamal', 'jan', 'jasmin', 'jaya', 'jefferson', 'jenny',
    'jian', 'jing', 'kaan', 'kerim', 'kiran', 'krishna', 'lama', 'lena', 'li', 'lien', 'lin',
    'lincoln', 'lourdes', 'luca', 'lucian', 'luna', 'luz', 'magnus', 'mandla', 'marco',
    'marian', 'marina', 'martin', 'masal', 'maxim', 'maya', 'mazlum', 'mei', 'mercy', 'merih',
    'mert', 'milan', 'min', 'mina', 'ming', 'mira', 'monique', 'nancy', 'narin', 'naz', 'nazar',
    'nelson', 'newroz', 'nicola', 'nil', 'nisa', 'nişan', 'noor', 'norma', 'nur', 'onur',
    'otto', 'pape', 'paris', 'pascal', 'patience', 'penda', 'pol', 'polat', 'prasad', 'prem',
    'raja', 'romain', 'roman', 'rüya', 'saba', 'safa', 'sahra', 'said', 'sakura', 'samba',
    'sana', 'sander', 'sandra', 'santiago', 'selene', 'shirley', 'simon', 'simone', 'solange',
    'soledad', 'solomon', 'suman', 'taiwo', 'taras', 'tien', 'tito', 'tudor', 'umar', 'usha',
    'utkan', 'vasco', 'vega', 'victoria', 'vidya', 'vincent', 'violeta', 'wale', 'wendy',
    'wilson', 'yaa', 'zara', 'özge', 'özgün',
    'salvador', 'rosa', 'sebastian', 'danish', 'franklin', 'hong', 'loan',
    'ünal', 'yücel', 'heval', 'dicle', 'medeni', 'çiya', 'serbest', 'zana', 'armanc', 'botan', 'cudi',
    'demhat', 'garzan', 'jîr', 'mem', 'peyman', 'silva', 'aras', 'lakis', 'ivo', 'rita', 'ara',
    'masis', 'klara', 'hanna', 'rim', 'badr', 'sabah', 'ama', 'awa', 'esi', 'obi', 'sade', 'amar',
    'dev', 'komal', 'uday', 'uma', 'bao', 'chen', 'guang', 'qing', 'rong', 'yong', 'hana', 'rei',
    'ren', 'ryo', 'sora', 'yui', 'anh', 'dung', 'duy', 'hoa', 'hong', 'hung', 'huy', 'lan', 'long',
    'mai', 'my', 'nam', 'nga', 'son', 'tam', 'thi', 'thu', 'tri', 'yen', 'divina', 'fe', 'romeo',
    'made', 'dian', 'eko', 'indah', 'slamet', 'sri', 'lev', 'ion', 'vuk', 'zlata', 'arta', 'besa',
    'genc', 'elmer', 'milagro', 'santos', 'segundo', 'wilber', 'ernest', 'estela', 'paloma', 'piedad',
    'wesley', 'curtis', 'blake', 'corey', 'gail', 'garry', 'harvey', 'holly', 'jay', 'kelvin', 'lance',
    'leslie', 'lloyd', 'lois', 'lynn', 'marion', 'marshall', 'melvin', 'miranda', 'morgan', 'nora',
    'robin', 'shannon', 'sidney', 'spencer',
]) { ORTU_WEAK_NAMES.add(n); ORTU_FIRST_NAMES.add(n); }

// Soyadlar. Tek başına bir soyadı ad saymaz (çoğu sıradan sözcük); sözlükte
// olmayan bir adın ardından geliyorsa ("Berfu Özdemir") ya da önünde baş harf
// varsa ("J. Carter") o ikilinin kişi olduğunu gösterir.
const ORTU_SURNAMES = new Set([
    'ergin', 'sincar', 'tatlı', 'alagöz', 'doru', 'terzioğlu', 'peker', 'altıntaş', 'erbil',
    'tanrıverdi', 'özbay', 'erdem', 'kalaycı', 'gökmen', 'bilir', 'uslu', 'karagül', 'dursun',
    'kılınç', 'oruç', 'bingöl', 'batur', 'terzyan', 'hançer', 'berber', 'eskenazi', 'kohen', 'oktay',
    'yağlıyan', 'yumul', 'yemenici', 'vingas', 'koptaş', 'ender', 'al-masri', 'gharbi', 'zidane',
    'bourguiba', 'ouazzani', 'shaheen', 'zayyad', 'benhaddou', 'fathi', 'oulad', 'lahlou', 'samman',
    'chaouch', 'dridi', 'benslimane', 'chukwu', 'barry', 'eke', 'fashola', 'anyanwu', 'igbinedion',
    'mbacké', 'quaye', 'turay', 'ogunbanjo', 'umeh', 'jalloh', 'agbeko', 'dhillon', 'kulkarni',
    'bhattacharya', 'bukhari', 'pillay', 'raman', 'subramaniam', 'vo', 'han', 'mori', 'fujita', 'baek',
    'tsai', 'dalisay', 'horvat', 'pietrzak', 'hrytsenko', 'orlov', 'balogh', 'ozols', 'fekete',
    'mosquera', 'tzul', 'ospina', 'colque', 'quiñónez', 'peralta', 'pineda', 'cantillo', 'choque',
    'toledo', 'restrepo', 'apaza', 'pech', 'condor', 'caicedo', 'paredes', 'requena', 'olmedo',
    'bermejo', 'barroso', 'arrieta', 'lucena', 'quesada', 'pombo', 'alcaide', 'sotelo', 'fairchild',
    'holloway', 'pickett', 'blackwood', 'pryce', 'thornton', 'mackenzie', 'langley', 'peacock',
    'achebe', 'llewellyn', 'ashworth', 'broadus', 'kilbride', 'hargreaves', 'donnelly', 'beasley',
    'rowe',
    'abdi', 'acar', 'acosta', 'adams', 'adebayo', 'adeyemi', 'adıgüzel', 'afolabi', 'agarwal',
    'aggarwal', 'aguilar', 'aguirre', 'agyeman', 'ahmad', 'ahmadi', 'ahmed', 'ahn', 'akbaş',
    'akgül', 'akhtar', 'akkaya', 'aksoy', 'aktan', 'aktaş', 'aktürk', 'akın', 'al-khatib',
    'alam', 'alaoui', 'alaton', 'albayrak', 'alkan', 'allen', 'almeida', 'alonso', 'altun',
    'amrani', 'andersen', 'anderson', 'ansari', 'appiah', 'arias', 'arslan', 'arıkan', 'asante',
    'aslan', 'atalay', 'ateş', 'atkinson', 'avcı', 'ay', 'aydemir', 'aydoğan', 'aydın',
    'aytekin', 'ağaoğlu', 'ba', 'bailey', 'bakare', 'baker', 'bakker', 'bal', 'balcı',
    'balogun', 'balıkçı', 'banerjee', 'bangura', 'barker', 'barnes', 'bayrak', 'bayram', 'baş',
    'başaran', 'beaumont', 'becker', 'begum', 'behar', 'bekele', 'bektaş', 'belkacem', 'bell',
    'benali', 'benjelloun', 'bennani', 'bennett', 'benítez', 'berisha', 'bezciyan', 'bhatt',
    'bianchi', 'bilgin', 'bilgiç', 'biswas', 'blanco', 'boateng', 'bondarenko', 'bose',
    'bouazza', 'bouzid', 'boyko', 'boz', 'bozan', 'bozdağ', 'bozkurt', 'bradley', 'bravo',
    'brooks', 'brown', 'bui', 'bulut', 'butler', 'butt', 'byrne', 'caballero', 'cabrera', 'cai',
    'caldwell', 'calvo', 'camara', 'campbell', 'campos', 'can', 'cano', 'carmona', 'carr',
    'carrasco', 'carter', 'carvalho', 'castillo', 'castro', 'cengiz', 'ceylan', 'chakraborty',
    'chapman', 'chatterjee', 'chaudhary', 'chaudhry', 'chen', 'cheng', 'cherkaoui', 'cho',
    'choi', 'choudhury', 'chowdhury', 'chávez', 'cisse', 'clarke', 'cole', 'coleman', 'collins',
    'colombo', 'condori', 'constantinescu', 'conteh', 'contreras', 'cook', 'cooper', 'cordero',
    'cortés', 'costa', 'coulibaly', 'cox', 'coşkun', 'crespo', 'cruz', 'cárdenas', 'dang',
    'daniels', 'das', 'davies', 'davis', 'dawson', 'delgado', 'demir', 'demirbaş', 'demirci',
    'demirel', 'demirtaş', 'deng', 'desai', 'diallo', 'diarra', 'diez', 'ding', 'dink',
    'dinçer', 'diop', 'dixon', 'dlamini', 'doherty', 'domínguez', 'doğan', 'doğru', 'duan',
    'dubois', 'duman', 'dumitru', 'duong', 'duran', 'durand', 'durmaz', 'durmuş', 'durán',
    'dutta', 'dvořák', 'díaz', 'dąbrowska', 'dąbrowski', 'edwards', 'ekin', 'ekinci',
    'el-amrani', 'ellis', 'elmas', 'er', 'erdoğan', 'eren', 'erol', 'ertürk', 'esen',
    'espinoza', 'esposito', 'esteban', 'etxeberria', 'evans', 'eze', 'farah', 'farkas', 'faye',
    'fedorov', 'ferguson', 'fernando', 'fernández', 'ferrari', 'ferreira', 'ferrer', 'figueroa',
    'fischer', 'fisher', 'fitzgerald', 'flores', 'fofana', 'ford', 'foster', 'fournier',
    'fuentes', 'gallagher', 'gallardo', 'gallego', 'garcía', 'gardner', 'garrido', 'gashi',
    'genç', 'gezer', 'gheorghe', 'ghosh', 'gibson', 'gil', 'giménez', 'girard', 'goikoetxea',
    'gonzález', 'graham', 'gray', 'green', 'griffiths', 'guamán', 'guerrero', 'gueye', 'guo',
    'gupta', 'gurung', 'gutiérrez', 'guzmán', 'gómez', 'göksu', 'gökçe', 'gül', 'güler',
    'günay', 'gündoğdu', 'gündüz', 'güneş', 'gürbüz', 'gürsoy', 'güven', 'güçlü', 'haddad',
    'haile', 'hall', 'hamdan', 'hamidi', 'hamilton', 'hansen', 'harris', 'harrison', 'hart',
    'hassan', 'hayashi', 'hayes', 'henderson', 'hernández', 'herrera', 'herrero', 'hidalgo',
    'hidayat', 'hill', 'hoffmann', 'holmes', 'hong', 'hopkins', 'horváth', 'hossain',
    'hosseini', 'hou', 'howard', 'hoxha', 'huaman', 'huang', 'hudson', 'hughes', 'hunt',
    'hunter', 'hussain', 'huynh', 'hwang', 'ibáñez', 'idrissi', 'iglesias', 'ince', 'inoue',
    'ionescu', 'iqbal', 'islam', 'ito', 'ivanov', 'ivanova', 'iyer', 'işler', 'jackson',
    'jafari', 'jain', 'jang', 'jankowski', 'jansen', 'jayawardena', 'jenkins', 'jennings',
    'jeon', 'jia', 'jiang', 'jiménez', 'jin', 'johansen', 'johansson', 'johnson', 'johnston',
    'jones', 'joshi', 'jovanović', 'jung', 'kahraman', 'kalkan', 'kamara', 'kamau', 'kamińska',
    'kamiński', 'kang', 'kaplan', 'kara', 'karabulut', 'karaca', 'karadağ', 'karagöz',
    'karakaya', 'karakoç', 'karataş', 'karimi', 'kariuki', 'karlsson', 'kartal', 'kato', 'kaur',
    'kavak', 'kaya', 'kayaalp', 'keita', 'kennedy', 'keskin', 'khan', 'khatib', 'khoury',
    'khumalo', 'kimura', 'king', 'kiss', 'klein', 'knight', 'kobayashi', 'kocaman', 'koch',
    'konate', 'kone', 'korhonen', 'korkmaz', 'kovalchuk', 'kovalenko', 'kovács', 'kowalczyk',
    'kowalska', 'kowalski', 'kozlov', 'kozłowski', 'koç', 'krasniqi', 'kravchenko', 'krawczyk',
    'krishnan', 'kumar', 'kurt', 'kurtuluş', 'kuznetsov', 'kwon', 'köse', 'küçük', 'kılıç',
    'kırmızı', 'kıyak', 'larsen', 'lawrence', 'lawson', 'lebedev', 'lefebvre', 'lei', 'leroy',
    'levi', 'lewandowska', 'lewandowski', 'lewis', 'león', 'liang', 'lim', 'liu', 'lloyd',
    'long', 'lorenzo', 'lozano', 'lu', 'luo', 'lynch', 'lópez', 'macdonald', 'malik', 'mamani',
    'mansour', 'mansouri', 'mao', 'marino', 'marković', 'marshall', 'martin', 'martín',
    'martínez', 'marín', 'mason', 'matei', 'matsumoto', 'matthews', 'mazur', 'mbaye',
    'mcdonald', 'mckenzie', 'mebarki', 'medina', 'mehta', 'melnyk', 'mendoza', 'meng', 'menon',
    'mensah', 'miah', 'mikhailov', 'miller', 'mills', 'miranda', 'mirza', 'mishra', 'mitchell',
    'mohammadi', 'mohamud', 'mokoena', 'molina', 'molnár', 'montero', 'montes', 'moon', 'moore',
    'mora', 'moradi', 'morales', 'moreau', 'moreno', 'morgan', 'morocho', 'morozov', 'morris',
    'moya', 'moyo', 'mukherjee', 'munteanu', 'murphy', 'murray', 'mutlu', 'muñoz', 'mwangi',
    'myers', 'márquez', 'méndez', 'müller', 'nagy', 'naidu', 'nair', 'najjar', 'nakamura',
    'nasser', 'navarro', 'ncube', 'ndiaye', 'ndlovu', 'nelson', 'neumann', 'ngo', 'nguyen',
    'nieto', 'nikolić', 'nilsson', 'njoroge', 'nkosi', 'novikov', 'novotný', 'novák', 'nowak',
    'nwankwo', 'nwosu', 'németh', 'núñez', "o'brien", "o'connor", "o'neill", "o'sullivan",
    'obi', 'ochoa', 'odhiambo', 'ogunleye', 'okafor', 'okonkwo', 'okoro', 'oliveira', 'olsen',
    'oral', 'orhan', 'ortega', 'ortiz', 'osei', 'otieno', 'owen', 'owusu', 'oyelaran', 'oğuz',
    'pacheco', 'pala', 'palmer', 'pan', 'pandey', 'papadopoulos', 'papadopulos', 'park',
    'parker', 'parlak', 'parra', 'pascual', 'pastor', 'patel', 'patterson', 'pearson', 'peng',
    'pereira', 'perera', 'perry', 'peterson', 'petrov', 'petrova', 'petrović', 'peña', 'pham',
    'phan', 'phillips', 'pillai', 'polat', 'poole', 'popa', 'popescu', 'popov', 'porter',
    'powell', 'price', 'prieto', 'pritchard', 'puig', 'pérez', 'qian', 'qin', 'qiu', 'quispe',
    'qureshi', 'rahman', 'rahmani', 'ramachandran', 'ramos', 'ramírez', 'rana', 'rao', 'reddy',
    'reed', 'reid', 'ren', 'reyes', 'reynolds', 'rezaei', 'ricci', 'richardson', 'richter',
    'riley', 'rivera', 'roberts', 'robinson', 'rodríguez', 'rogers', 'rojas', 'romano',
    'romero', 'román', 'rosales', 'rose', 'rossi', 'roy', 'rubio', 'ruiz', 'russo', 'rusu',
    'ríos', 'saito', 'salazar', 'saleh', 'sanders', 'santana', 'santiago', 'santos', 'santoso',
    'sanz', 'sarkar', 'sarr', 'sarı', 'sarıkaya', 'sasaki', 'sato', 'savaş', 'sağlam',
    'schmidt', 'schneider', 'schröder', 'schäfer', 'scott', 'sen', 'seo', 'sepúlveda', 'serra',
    'serrano', 'sesay', 'sezer', 'shah', 'shaikh', 'shao', 'sharma', 'shaw', 'shehu', 'sheikh',
    'shen', 'shevchenko', 'shevchuk', 'shi', 'shimizu', 'shin', 'shrestha', 'shukla', 'sibanda',
    'siddiqui', 'sidorov', 'silva', 'simmons', 'simpson', 'singh', 'sissoko', 'smirnov',
    'smirnova', 'smith', 'sokolov', 'soler', 'solmaz', 'soto', 'souza', 'sow', 'soylu',
    'spencer', 'stan', 'stephens', 'stevens', 'stewart', 'stoica', 'stojanović', 'stone',
    'subramanian', 'sullivan', 'sutton', 'suzuki', 'suárez', 'svoboda', 'szabó', 'szymańska',
    'szymański', 'sáez', 'sánchez', 'sönmez', 'tahiri', 'takahashi', 'tamang', 'tan', 'tanaka',
    'tang', 'taylor', 'taş', 'taşkın', 'tekin', 'temel', 'tesfaye', 'tezcan', 'thakur', 'thapa',
    'thomas', 'thompson', 'tkachenko', 'toker', 'topal', 'toprak', 'topçu', 'torres', 'tosun',
    'toure', 'tran', 'traore', 'tunç', 'turan', 'turner', 'tóth', 'türk', 'türkmen', 'türkoğlu',
    'uddin', 'ulusoy', 'uyar', 'uysal', 'uzun', 'uçar', 'valdez', 'valencia', 'varga', 'vargas',
    'varol', 'vasiliadu', 'velasco', 'venkatesan', 'vera', 'verma', 'vicente', 'vidal', 'vila',
    'virtanen', 'visser', 'volkov', 'vu', 'vázquez', 'wagner', 'walker', 'wallace', 'wang',
    'wanjiku', 'ward', 'watanabe', 'watson', 'webb', 'weber', 'wei', 'wells', 'west', 'white',
    'whitehead', 'wickramasinghe', 'wijaya', 'wilkinson', 'williams', 'wilson', 'wiśniewska',
    'wiśniewski', 'wood', 'woods', 'woźniak', 'wright', 'wójcik', 'xiao', 'xie', 'xiong', 'xu',
    'yadav', 'yalçın', 'yamada', 'yamaguchi', 'yamamoto', 'yaman', 'yan', 'yang', 'yao',
    'yavuz', 'yazıcı', 'yaşar', 'ye', 'yiğit', 'yoon', 'yoshida', 'young', 'yurt', 'yücel',
    'yüksel', 'yıldırım', 'yıldız', 'yılmaz', 'zambrano', 'zamora', 'zeng', 'zengin', 'zhang',
    'zhao', 'zhong', 'zhou', 'zhu', 'ziani', 'zielińska', 'zieliński', 'álvarez', 'çakır',
    'çalışkan', 'çelik', 'çetin', 'çiftçi', 'özalp', 'özbek', 'özcan', 'özdemir', 'özen',
    'özer', 'özgür', 'özkan', 'özmen', 'öztürk', 'ülker', 'ünal', 'černý', 'đorđević', 'ışık',
    'şahin', 'şen', 'şener', 'şimşek', 'şirin',
]);
// Aynı zamanda sıradan sözcük, yer ya da ad olanlar: sözlükte olmayan bir
// sözcüğün ardından gelince ("Living Wood") kanıt sayılmıyor.
const ORTU_WEAK_SURNAMES = new Set([
    'tatlı', 'doru', 'bilir', 'uslu', 'dursun', 'hançer', 'berber', 'ender', 'barry', 'eke', 'raman',
    'vo', 'han', 'mori', 'choque', 'toledo', 'condor', 'peacock',
    'abdi', 'acar', 'ahn', 'aktaş', 'alam', 'ali', 'altun', 'ateş', 'avcı', 'ay', 'aydın', 'ba',
    'baker', 'bal', 'balcı', 'balıkçı', 'bayrak', 'bayram', 'baş', 'becker', 'begum', 'bell',
    'bilgin', 'blanco', 'boz', 'bozan', 'bozkurt', 'bravo', 'brooks', 'brown', 'bui', 'bulut',
    'caballero', 'cabrera', 'cai', 'calvo', 'campos', 'can', 'cano', 'castillo', 'castro',
    'ceylan', 'cho', 'cole', 'colombo', 'contreras', 'cook', 'cordero', 'cortés', 'costa',
    'coşkun', 'crespo', 'cruz', 'dang', 'das', 'day', 'delgado', 'demir', 'demirci', 'diez',
    'ding', 'dink', 'diop', 'doğan', 'doğru', 'duan', 'duman', 'duran', 'ekin', 'elmas', 'er',
    'erdoğan', 'eren', 'esen', 'esteban', 'farah', 'faye', 'fernando', 'ferrari', 'ferrer',
    'fischer', 'fisher', 'flores', 'ford', 'foster', 'fuentes', 'gallego', 'genç', 'gezer',
    'gil', 'gray', 'green', 'guerrero', 'guo', 'gökçe', 'gül', 'güler', 'gündüz', 'güneş',
    'güven', 'güçlü', 'hall', 'hamidi', 'hansen', 'hart', 'hassan', 'herrero', 'hidalgo',
    'hill', 'hong', 'hou', 'hunt', 'hunter', 'iglesias', 'ince', 'islam', 'ito', 'işler',
    'jang', 'jia', 'jiang', 'jin', 'jordan', 'jung', 'kahraman', 'kalkan', 'kang', 'kaplan',
    'kara', 'karaca', 'kartal', 'kato', 'kaur', 'kavak', 'kaya', 'keskin', 'king', 'kiss',
    'klein', 'knight', 'kocaman', 'koch', 'koç', 'kurt', 'kurtuluş', 'köse', 'küçük', 'kılıç',
    'kırmızı', 'lei', 'levi', 'león', 'liang', 'lim', 'long', 'lorenzo', 'lozano', 'lu', 'luo',
    'mansour', 'mao', 'marino', 'martin', 'martín', 'marín', 'mazur', 'medina', 'mendoza',
    'meng', 'miller', 'mills', 'miranda', 'molina', 'montero', 'montes', 'moon', 'mora',
    'morales', 'moreno', 'morgan', 'moyo', 'mutlu', 'nasser', 'navarro', 'ngo', 'nieto', 'obi',
    'oral', 'oğuz', 'pacheco', 'pala', 'palmer', 'pan', 'park', 'parlak', 'parra', 'pascual',
    'pastor', 'peng', 'peña', 'polat', 'poole', 'popa', 'porter', 'price', 'prieto', 'qin',
    'ramos', 'rana', 'ren', 'reyes', 'richter', 'rivera', 'rojas', 'romano', 'romero', 'román',
    'rosales', 'rose', 'roy', 'rubio', 'russo', 'ríos', 'salazar', 'saleh', 'santiago',
    'santos', 'sarr', 'sarı', 'savaş', 'sağlam', 'schmidt', 'sen', 'seo', 'serra', 'serrano',
    'sezer', 'shah', 'sheikh', 'shi', 'shin', 'silva', 'soler', 'soto', 'soylu', 'stan',
    'stoica', 'stone', 'tan', 'tang', 'taş', 'taşkın', 'tekin', 'temel', 'topal', 'toprak',
    'torres', 'tunç', 'turan', 'türk', 'uyar', 'uysal', 'uzun', 'valencia', 'vargas', 'vera',
    'vicente', 'vila', 'vu', 'wagner', 'walker', 'ward', 'weber', 'wei', 'wells', 'west',
    'white', 'wood', 'woods', 'xiong', 'yalçın', 'yaman', 'yan', 'yang', 'yavuz', 'yazıcı',
    'yaşar', 'ye', 'yiğit', 'young', 'yurt', 'yüksel', 'yıldırım', 'yıldız', 'zamora', 'zengin',
    'çalışkan', 'çelik', 'çiftçi', 'özen', 'özer', 'özgür', 'ülker', 'ışık', 'şen', 'şirin',
]);
// Soyadı olduğu yazılışından belli olanlar: Hacıoğlu, Kovalenko, Ionescu,
// Petrović, Kowalski, Bedrosyan, Papadopoulos, Fernandez…
const ORTU_SOYAD_EKI = /^(?:.{2,}(?:oglu|enko|escu|ovic|evic|owicz|ewicz|owski|ewski|owska|ewska|inski|inska|opoulos|opulos|idis|iadis|akis|shvili|adze|idze|syan|ryan|nyan|kyan|zyan|dyan|lyan|sson|berg|stein|nathan|swamy)|(?:mc|mac)[a-z]{4,}|.{3,}(?:ndez|nguez|[lnr]ez)|(?:al|el|ben|bin|ait|abu|o)-.+)$/;

// Sözlüğe bakmadan önce sözcüğü sade biçime indirger: küçük harf, aksansız.
//
// Bunsuz üç ayrı kaçak vardı. Türkçe küçültme "Isabel"i "ısabel", "DAVID"i
// "davıd" yapıyordu, ikisi de sözlükte yok. Aksansız yazılan adlar ("Jose",
// "Ayse", "Omer") da tanınmıyordu; e-postada insanlar tam böyle yazıyor.
const ortuSade = (s) => String(s).replace(/[İIı]/g, 'i').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const ortuSadeKume = (liste) => new Set([...liste].map(ortuSade));

const ORTU_AD_SADE = ortuSadeKume(ORTU_FIRST_NAMES);
const ORTU_ZAYIF_SADE = ortuSadeKume(ORTU_WEAK_NAMES);
const ORTU_SEHIR_SADE = ortuSadeKume(ORTU_CITIES);
const ORTU_SOYAD_SADE = ortuSadeKume(ORTU_SURNAMES);
const ORTU_SOYAD_ZAYIF_SADE = ortuSadeKume(ORTU_WEAK_SURNAMES);
const ORTU_IPUCU_SADE = ortuSadeKume(ORTU_NAME_CUES);

// "No:" bu sözcüklerden sonra kapı numarası değil, bir kayıt numarasıdır.
const ORTU_NO_SAHIBI = ortuSadeKume([
    'kimlik', 'vergi', 'dosya', 'fatura', 'sicil', 'esas', 'karar', 'hesap', 'telefon', 'tel',
    'pasaport', 'müşteri', 'poliçe', 'abone', 'üye', 'personel', 'öğrenci', 'hasta', 'protokol',
    'ruhsat', 'seri', 'sıra', 'madde', 'ek', 'belge', 'kayıt', 'account', 'policy', 'customer',
    'employee', 'patient', 'case', 'reference', 'invoice', 'passport', 'id', 'expediente',
]);

// Ardından gelen büyük harfli sözcüğün ad olduğunu göstermeyen sözcükler:
// cümle başları ve başlıklarda sık geçen, kişi olmayan sözcükler.
// Ada eklenen hitaplar: "Ada Hanım" ile "Ada Yılmaz" aynı kişi olabilir.
const ORTU_HITAP = ortuSadeKume(['hanım', 'bey', 'hanımefendi', 'beyefendi', 'efendi']);

// Kişiye özgü ifadeler. Sözlükte olmayan bir ad da bunların yanında kişi sayılıyor:
// "Rosalind Peacock ile görüştüm", "hablé con Itxaso Arrieta", "Hogir Ataş imzaladı".
const ORTU_INSAN_ONCE = '(?:spoke|speak(?:ing)?|talk(?:ed|ing)?|met|meet(?:ing)?|call|appointment|interview|dispute|conversation|argument|dinner|lunch) with|' +
    '(?:i|we|to|please|must|should|will|can|they|he|she|has|have|had|not) (?:ask|asked|tell|told|call|called|email|emailed|contact|contacted|met|meet|pay|paid|sue|sued|represent|hire|hired|dismiss|dismissed|fire|fired|marry|married|remind|thank|invite|invited|interview|interviewed)|' +
    'represent(?:s|ing)|(?:signed|written|drafted|prepared|filed|submitted) by|(?:on behalf|in favou?r) of|named|(?:letter|email|message|call|complaint|claim|reply) from|(?:letter|email|message|reply|write|wrote|writing) to|(?:lawsuit|claim|case|complaint) against|' +
    '(?:hablé|hablado|hablar|habló|hablamos|reunión|cita|entrevista|quedado|discutido|discutí) con|(?:llamé|llamar|llamado|escribir|escribí|escrito|demandar|demandado|pagar|pagado|despedir|despedido|contratar|contratado|represento|representa|representar|conocí|conocer|avisar|entrevistar) a|' +
    'llamad[oa]|(?:firmado|redactado|presentado) por|en nombre de|contra';
const ORTU_INSAN_SONRA = "signed|called|said|says|told|tells|asked|asks|wrote|writes|lives|lived|resides|works|worked|agreed|agrees|claims|claimed|sent|resigned|complained|confirmed|refused|moved|owes|owed|wants|needs|died|was born|paid|(?:has|have|had) (?:not |already |just )?(?:paid|signed|called|asked|sent|agreed|refused|left|moved|died|been|told|written)|is (?:my|our|his|her|a|an) |and (?:his|her) |,? (?:who|born|aged) |'s (?:salary|address|passport|phone|email|diagnosis|husband|wife|son|daughter|mother|father|lawyer|contract|deposit|account|file|birthday)|" +
    "ile (?:görüş|konuş|anlaş|tanış|yazış|buluş|tartış)|adlı|isimli|adında|bey(?!\\p{L})|hanım(?!\\p{L})|(?:[\\p{L}]+ ){0,3}(?:imzaladı|aradı|söyledi|istedi|istiyor|ödedi|ödemedi|ödemiyor|yazdı|geldi|gelmedi|gitti|oturuyor|yaşıyor|çalışıyor|vefat|doğdu|evlendi|boşandı|istifa|şikayet|itiraz etti|kabul etti|reddetti|dava açtı|talep etti|taşındı|onayladı|bildirdi)|['’](?:n?[ıiuü]n) (?:maaş|adres|telefon|eşi|oğlu|kızı|annesi|babası|avukatı|dosyası|hesabı|kimlik|sözleşmesi|imzası)|" +
    'firmó|llamó|dice|dijo|vive|vivía|trabaja|trabajaba|pagó|pidió|pide|escribió|aceptó|rechazó|falleció|nació|solicitó|solicita|reclama|reclamó|quiere|debe|envió|(?:no )?ha (?:pagado|firmado|llamado|pedido|escrito|aceptado|solicitado|enviado|fallecido)|es (?:mi|nuestr[oa]|su|un|una) |, (?:mayor de edad|vecin[oa]|nacid[oa])';
// Adın hemen yanında kimlik, telefon ya da e-posta.
const ORTU_KIMLIK_SONRA = "[ ,(]+(?:t\\.?c\\.?(?!\\p{L})|kimlik|pasaport|passport|con dni|dni|nie|nif|ni number|national insurance|ssn|d\\.o\\.b|dob|doğum|tel|telefon|phone|mobile|teléfono|móvil|e-?posta|e-?mail|correo|iban|\\+?\\d[\\d ]{6,}|\\d{1,3} (?:yaş|years|años))";

const ORTU_SIRADAN = ortuSadeKume([
    'dear', 'hello', 'hi', 'thanks', 'regards', 'yesterday', 'today', 'tomorrow', 'however', 'when', 'where', 'while',
    'after', 'before', 'since', 'because', 'if', 'then', 'also', 'but', 'and', 'or', 'as', 'in', 'on', 'at', 'by', 'for', 'from',
    'with', 'to', 'our', 'your', 'my', 'his', 'her', 'their', 'its', 'we', 'you', 'they', 'he', 'she', 'it', 'is', 'was', 'did', 'does',
    'has', 'have', 'can', 'could', 'will', 'would', 'should', 'please', 'not', 'yes', 'new', 'old', 'what', 'why', 'how', 'who',
    'meanwhile', 'finally', 'only', 'both', 'all', 'some', 'most', 'many', 'other', 'judge', 'president', 'professor', 'justice',
    'company', 'bank', 'court', 'supreme', 'united', 'national', 'international', 'north', 'south', 'east', 'west', 'saint', 'lake', 'mount',
    'port', 'fort', 'royal', 'university', 'hospital', 'hotel', 'street', 'road', 'improvement', 'allowance', 'stock', 'option', 'options',
    'protection', 'policy', 'relationship', 'manager', 'service', 'services', 'right', 'rights', 'obligation', 'obligations', 'covenant',
    'covenants', 'warranty', 'warranties', 'representation', 'representations', 'fund', 'deposit', 'scheme', 'handbook', 'insurance',
    'general', 'agreement', 'contract', 'notice', 'default', 'termination', 'payment', 'payments', 'liability', 'indemnity', 'party', 'parties',
    'shall', 'must', 'may', 'be', 'any', 'disclaims', 'makes', 'section', 'article', 'annex', 'schedule', 'appendix', 'exhibit', 'clause', 'data', 'privacy', 'act', 'law', 'code',
    'querido', 'querida', 'estimado', 'estimada', 'hola', 'gracias', 'ayer', 'hoy', 'mañana', 'cuando', 'donde', 'porque', 'pero', 'si', 'no',
    'segun', 'como', 'que', 'con', 'sin', 'por', 'para', 'nuestro', 'nuestra', 'este', 'esta', 'banco', 'tribunal', 'juzgado', 'ministerio',
    'departamento', 'ayuntamiento', 'universidad', 'recursos', 'servicio', 'servicios', 'contrato', 'clausula', 'articulo', 'anexo', 'ley',
    'codigo', 'san', 'santa', 'santo', 'plaza', 'calle', 'avenida', 'nueva', 'nuevo', 'gran', 'rio', 'monte', 'costa', 'puerto', 'villa',
    'merhaba', 'selam', 'dün', 'bugün', 'yarın', 'ama', 'fakat', 'ancak', 'çünkü', 'eğer', 'sonra', 'önce', 'ayrıca', 'lütfen', 've', 'ile',
    'için', 'gibi', 'hem', 'ya', 'bu', 'şu', 'biz', 'siz', 'onlar', 'ben', 'sen', 'yeni', 'eski', 'büyük', 'küçük', 'türk', 'türkiye',
    'sözleşme', 'sözleşmesi', 'taşınmaz', 'taşınmazı', 'taşınmazın', 'tahliye', 'taahhüdü', 'taahhütname', 'taahhütnamesi', 'tazminat',
    'tazminatı', 'hakkı', 'hakları', 'yükümlülüğü', 'yükümlülükleri', 'borcu', 'borçları', 'kanunu', 'kanun', 'yasası', 'madde', 'bölüm',
    'ek', 'fıkra', 'bent', 'mahkemesi', 'müdürlüğü', 'bakanlığı', 'başkanlığı', 'genel', 'özel', 'temsilcisi', 'vekaletnamesi', 'beyanı',
    'bilgileri', 'adresi', 'unvanı', 'imzası', 'sıfatıyla', 'olarak', 'tarafından', 'arasında', 'hakkında',
    'modified', 'version', 'uses', 'users', 'groups', 'license', 'virtual', 'machine', 'publishing', 'publishers',
    'kong', 'lanka', 'island', 'islands', 'company', 'loan', 'street', 'road', 'avenue', 'lane', 'river', 'lake', 'mountain', 'county',
    'garanti', 'belgesi', 'belge', 'banka', 'bankası', 'hesabı', 'hesap', 'şirket', 'şirketi', 'yönetim', 'kurulu', 'kurul', 'aylık', 'yıllık',
    'kira', 'kirası', 'bedeli', 'bağlılığı', 'anketi', 'beyan', 'tutanağı', 'hukuk', 'müdür', 'ekibi', 'birimi', 'dairesi', 'komisyonu',
    'konseyi', 'meclisi', 'partisi', 'derneği', 'vakfı', 'birliği', 'odası', 'barosu', 'üniversitesi', 'hastanesi', 'okulu', 'lisesi',
    'belediyesi', 'valiliği', 'emniyeti', 'limanı', 'yolları', 'yolu', 'nehri', 'denizi', 'gölü', 'dağı', 'adası', 'köprüsü', 'caddesi',
    'sokağı', 'mahallesi', 'holding', 'raporu', 'formu', 'dosyası', 'davası', 'kararı', 'yönetmeliği', 'tebliği', 'rehberi', 'avrupa', 'rakı',
    'commission', 'council', 'parliament', 'committee', 'ministry', 'authority', 'agency', 'department', 'board', 'team', 'resources', 'union',
    'group', 'association', 'foundation', 'society', 'office', 'house', 'city', 'state', 'states', 'government', 'police', 'army', 'church',
    'school', 'college', 'institute', 'success', 'without', 'limitation', 'european', 'american', 'british', 'public', 'private', 'federal',
    'central', 'human', 'legal', 'finance', 'marketing', 'sales', 'support', 'security', 'software', 'cloud', 'systems', 'solutions',
    'technologies', 'technology', 'partners', 'capital', 'holdings', 'global', 'digital', 'project', 'program', 'programme', 'system', 'studio',
    'news', 'times', 'post', 'journal', 'press', 'media', 'red', 'blue', 'black', 'big', 'open', 'free', 'smart', 'first', 'second', 'next',
    'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'january', 'february', 'march', 'april', 'june', 'july',
    'august', 'september', 'october', 'november', 'december', 'ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos',
    'eylül', 'ekim', 'kasım', 'aralık', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar', 'enero', 'febrero', 'marzo',
    'abril', 'mayo', 'junio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre', 'comunidad', 'garantia', 'limitada',
    'sociedad', 'consejo', 'comision', 'direccion', 'asociacion', 'fundacion', 'gobierno', 'estado', 'policia', 'escuela', 'colegio', 'grupo',
    'europea', 'europeo', 'española', 'español', 'nacional', 'supremo', 'propietarios', 'google', 'microsoft', 'apple', 'amazon', 'facebook',
    'meta', 'openai', 'claude', 'chatgpt', 'gemini', 'copilot', 'linkedin', 'whatsapp', 'word', 'excel', 'pdf', 'windows', 'android', 'chrome',
]);

// Kişinin sıfatı. Ardından gelen iki büyük harfli sözcük addır: "the tenant,
// Oluwaseun Adeyemi", "Kiracı Göksu Bozdağ'a". Belge motoru da bunu kullanıyor.
const ORTU_SIFATLAR = 'kiracı|kiralayan|kiraya veren|alıcı|satıcı|işveren|işçi|çalışan|vekil eden|vekili?|borçlu|alacaklı|kefil|' +
    'davacı|davalı|sanık|tanık|müşteki|şikayetçi|müvekkil(?:im|imiz|i)?|landlord|tenant|buyer|seller|purchaser|vendor|employer|employee|' +
    'consultant|contractor|borrower|lender|guarantor|licensee|licensor|plaintiff|defendant|claimant|respondent|director|' +
    'arrendadora?|arrendatari[oa]|compradora?|vendedora?|empleadora?|trabajadora?|fiadora?|demandante|demandad[oa]';
// Yalnızca sohbette, düz cümlede güvenli olanlar.
const ORTU_SIFATLAR_EK = 'müşterim(?:iz)?|hastam(?:ız)?|öğrencim(?:iz)?|çalışanım(?:ız)?|komşum|eşim|kardeşim|oğlum|kızım|annem|babam|arkadaşım|patronum|' +
    'client|customer|patient|colleague|coworker|co-worker|neighbou?r|husband|wife|partner|son|daughter|brother|sister|mother|father|friend|boss|' +
    'manager|supervisor|student|applicant|candidate|witness|shareholder|heir|' +
    'inquilin[oa]|cliente|clienta|paciente|colega|vecin[oa]|marido|esposa?|mujer|pareja|hij[oa]|herman[oa]|madre|padre|amig[oa]|jefe|jefa|' +
    'emplead[oa]|alumn[oa]|candidat[oa]|testigo|soci[oa]|hereder[oa]|beneficiari[oa]';

// Soyadı yürüyüşünü durduran bağlaç ve edatlar.
const ORTU_STOP = new Set([
    've', 'ile', 'veya', 'ya', 'ama', 'için', 'gibi', 'olan', 'adlı', 'isimli',
    'y', 'o', 'que', 'con', 'de', 'del', 'la', 'el', 'los', 'las', 'en', 'por',
    'para', 'su', 'sus', 'es', 'and', 'or', 'with', 'of', 'the', 'who', 'at',
    'from', 'to', 'is', 'was', 'her', 'his', 'their',
]);

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        ORTU_FIRST_NAMES, ORTU_NAME_CUES, ORTU_CITIES, ORTU_ORG_TAILS,
        ORTU_ADDRESS_CUES, ORTU_HEALTH_TERMS, ORTU_LABELS, ORTU_ALL_ENTITIES,
        ORTU_WEAK_NAMES, ORTU_WEAK_BLOCKERS, ORTU_STOP, ORTU_OCCUPATIONS_ES_EN,
        ORTU_AD_SADE, ORTU_ZAYIF_SADE, ORTU_SEHIR_SADE, ORTU_IPUCU_SADE, ORTU_NO_SAHIBI, ortuSade, ortuSadeKume,
        ORTU_SOYAD_SADE, ORTU_SOYAD_ZAYIF_SADE, ORTU_SOYAD_EKI, ORTU_SIRADAN, ORTU_SIFATLAR, ORTU_SIFATLAR_EK, ORTU_HITAP, ORTU_INSAN_ONCE, ORTU_INSAN_SONRA, ORTU_KIMLIK_SONRA,
    };
}
