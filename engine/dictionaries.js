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
const ORTU_IPUCU_SADE = ortuSadeKume(ORTU_NAME_CUES);

// "No:" bu sözcüklerden sonra kapı numarası değil, bir kayıt numarasıdır.
const ORTU_NO_SAHIBI = ortuSadeKume([
    'kimlik', 'vergi', 'dosya', 'fatura', 'sicil', 'esas', 'karar', 'hesap', 'telefon', 'tel',
    'pasaport', 'müşteri', 'poliçe', 'abone', 'üye', 'personel', 'öğrenci', 'hasta', 'protokol',
    'ruhsat', 'seri', 'sıra', 'madde', 'ek', 'belge', 'kayıt', 'account', 'policy', 'customer',
    'employee', 'patient', 'case', 'reference', 'invoice', 'passport', 'id', 'expediente',
]);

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
    };
}
