// Örtü: ad yakalama testleri:  node test-adlar.js
//
// Bir maskeleme aracı kimin adını tanıyorsa onu koruyor. 1.1.0'da Türkçe,
// İngilizce ve İspanyolca adların neredeyse hepsi, Kürtçe, Ermenice, Arapça,
// Afrika, Asya ve Doğu Avrupa adlarının ise çok azı yakalanıyordu. Bu dosya
// oranı her topluluk için ayrı ölçüyor ki ortalama bir açığı gizlemesin.
//
// Buradaki %100 "her adı yakalar" demek DEĞİL. Listelere bakmadan yazılmış 110
// adla, ayar yapılmadan ölçülen oran: düz cümlede %22 → %77, kişiyi gösteren
// bir ifadenin yanında ("Kiracı …", "… ile görüştüm") %22 → %98. O ölçümde
// kaçan adlar sonradan listelere girdi; aşağıdaki adlar artık yeni bir ölçüm
// değil, gerilemeyi yakalayan bir taban. Yeni oran ölçmek isteyen yeni ad yazsın.
//
// Yaygın ad ve soyadlar rastgele eşleştirildi; gerçek bir kişi kastedilmedi.

const test = require('node:test');
const assert = require('node:assert/strict');

Object.assign(globalThis,
    require('./engine/dictionaries.js'),
    require('./engine/patterns.js'),
    require('./engine/tokenize.js'));
Object.assign(globalThis, require('./engine/detect.js'));
Object.assign(globalThis, require('./src/policy.js'));

const acik = ortuResolveEntities(ORTU_DEFAULTS, ORTU_ALL_ENTITIES);
const bul = (metin, bilinen) => ortuDetect(metin, { enabled: acik, threshold: ORTU_DEFAULTS.threshold, bilinen });
const maske = (metin, onceki) => ortuMask(metin, bul(metin, onceki && [...onceki.values()]), { onceki });

const ADLAR = {
    'Türkçe': [
        'Mehmet Yıldız', 'Ayşe Kara', 'Emre Şahin', 'Zeynep Koç', 'Hüseyin Aydın', 'Elif Arslan',
        'Mustafa Çelik', 'Fatma Doğan', 'Burak Kurt', 'Merve Polat', 'Gülnihal Terzioğlu',
        'Hikmet Karabulut', 'Nebahat Sönmez', 'Oğulcan Peker', 'Şükran Altıntaş', 'Tuncay Bayrak',
        'Müzeyyen Işık', 'Kutay Erbil', 'Ferhan Soylu', 'Belkıs Tanrıverdi',
    ],
    'Kürtçe': [
        'Baran Aktaş', 'Rojda Demir', 'Azad Yıldırım', 'Berfin Kaya', 'Welat Bozan', 'Zelal Tunç',
        'Serhat Ekinci', 'Dilan Oral', 'Mazlum Tekin', 'Rojin Acar', 'Jiyan Bozkuş', 'Şervan Aslan',
        'Xezal Ergin', 'Heval Sincar', 'Zînar Tatlı', 'Nûrhak Çiftçi', 'Rêzan Alagöz', 'Bêrîvan Sağlam',
        'Agit Doru', 'Dicle Baran',
    ],
    'Ermeni, Rum, Yahudi, Süryani': [
        'Hagop Bedrosyan', 'Kevork Balıkçı', 'Garo Minasyan', 'Yorgo Papadopulos', 'Eleni Vasiliadu',
        'Moris Kohen', 'Sara Behar', 'İshak Behar', 'Arat Minasyan', 'Maral Şirin', 'Arpi Terzyan',
        'Vartan Kuyumcuyan', 'Silva Hançer', 'Stelyo Berber', 'Despina Aslanidu', 'Selim Eskenazi',
        'Viktorya Kohen', 'Gabriel Oktay', 'Şemun Bektaş', 'Nişan Yağlıyan',
    ],
    'Arapça': [
        'Mohammed Al-Khatib', 'Fatima El Amrani', 'Youssef Benali', 'Khadija Bouzid', 'Omar Haddad',
        'Aisha Rahman', 'Hassan Khoury', 'Samira Tahiri', 'Rachid Mansouri', 'Nadia Ziani',
        'Zakariya Bennani', 'Hind Al-Masri', 'Mounir Cherkaoui', 'Salma Gharbi', 'Anwar Zidane',
        'Latifa Bourguiba', 'Tariq Hamdan', 'Wafa Khoury', 'Ismail Ouazzani', 'Rania Shaheen',
    ],
    'Batı Afrika': [
        'Oluwaseun Adeyemi', 'Chinedu Okafor', 'Ngozi Eze', 'Amadou Barry', 'Fatou Ndiaye', 'Kwame Mensah',
        'Adaeze Nwosu', 'Mamadou Sow', 'Aminata Traoré', 'Kofi Boateng', 'Temitope Balogun', 'Ifeoma Chukwu',
        'Yaw Asante', 'Sekou Camara', 'Mariama Barry', 'Obinna Eke', 'Folake Adebayo', 'Abena Owusu',
        'Cheikh Gueye', 'Hauwa Bello',
    ],
    'Güney Asya': [
        'Priya Sharma', 'Rahul Patel', 'Sanjay Menon', 'Anjali Singh', 'Imran Siddiqui', 'Ayesha Malik',
        'Arjun Reddy', 'Deepika Nair', 'Farhan Ahmed', 'Lakshmi Iyer', 'Vikram Desai', 'Sunita Joshi',
        'Faisal Bukhari', 'Nasreen Begum', 'Karthik Venkatesan', 'Meena Pandey', 'Gurpreet Dhillon',
        'Tahmina Hossain', 'Suresh Menon', 'Zubair Siddiqui',
    ],
    'Doğu Asya': [
        'Wei Zhang', 'Xiaoling Chen', 'Minh Nguyen', 'Yuki Tanaka', 'Jiho Park', 'Mei Lin', 'Hiroshi Sato',
        'Thuy Tran', 'Seoyeon Kim', 'Jun Liu', 'Haruto Yamamoto', 'Linh Pham', 'Jiayi Xu', 'Dong-hyun Choi',
        'Sakura Kobayashi', 'Quoc Vo', 'Chen Guang', 'Maricel Santos', 'Ji-woo Han', 'Rong Zhou',
    ],
    'Doğu Avrupa': [
        'Oleksandr Kovalenko', 'Katarzyna Nowak', 'Ioana Popescu', 'Dmitri Volkov', 'Agnieszka Kowalska',
        'Bogdan Ionescu', 'Svitlana Shevchenko', 'Milan Petrović', 'Zsófia Nagy', 'Tomasz Wójcik',
        'Yevhen Bondarenko', 'Magdalena Zielińska', 'Vasile Munteanu', 'Nadezhda Ivanova', 'Zoltán Szabó',
        'Dragana Jovanović', 'Kristijan Horvat', 'Jitka Dvořáková', 'Taras Melnyk', 'Raluca Stan',
    ],
    'Latin Amerika': [
        'Ximena Quispe', 'Yesenia Morales', 'Wilmer Castillo', 'Nayeli Hernández', 'Jhon Mamani',
        'Dayana Zambrano', 'Edison Guamán', 'Yuliana Cárdenas', 'Brayan Torres', 'Itzel Flores',
        'Yurani Mosquera', 'Jefferson Chávez', 'Nohemí Tzul', 'Leidy Ospina', 'Eusebio Mamani',
        'Marisol Colque', 'Wilson Quiñónez', 'Xiomara Peralta', 'Reinaldo Cabrera', 'Milagros Huamán',
    ],
    'İspanyolca': [
        'María García', 'Javier Fernández', 'Lucía Martínez', 'Carlos Sánchez', 'Carmen Ruiz',
        'Alejandro Gómez', 'Iker Etxeberria', 'Montserrat Puig', 'Jordi Vila', 'Aitana Romero',
        'Asunción Vidal', 'Unai Goikoetxea', 'Marc Ferrer', 'Remedios Cano', 'Nerea Aguirre', 'Xavier Soler',
        'Purificación Lozano', 'Brais Castro', 'Inmaculada Rey', 'Joaquín Bravo',
    ],
    'İngilizce': [
        'John Carter', 'Emily Watson', 'Michael Harris', 'Sarah Johnson', 'James Miller', 'Charlotte Evans',
        'Daniel Foster', 'Olivia Harris', 'Thomas Wright', 'Jessica Moore', 'Imogen Fairchild',
        'Terrence Holloway', 'Siobhan Gallagher', 'Wesley Pickett', 'Harriet Blackwood', 'Malcolm Pryce',
        'Latoya Simmons', 'Nigel Thornton', 'Fiona Mackenzie', 'Curtis Langley',
    ],
};

const CUMLELER = {
    'ipucusuz (İngilizce)': (a) => `The report about ${a} was late again.`,
    'ipucusuz (Türkçe)': (a) => `Bu akşam ${a} için bir şeyler hazırlayalım.`,
    'ipucusuz (İspanyolca)': (a) => `Toda la tarde pensando en ${a} y su idea.`,
    'sıfatla': (a) => `The tenant, ${a}, has not paid rent.`,
    'sıfatla (Türkçe)': (a) => `Kiracı ${a} mayıs kirasını ödemedi.`,
    'sıfatla (İspanyolca)': (a) => `Mi vecina ${a} quiere vender.`,
    'eylemle': (a) => `Dün ${a} ile görüştük, sözleşmeyi uzatacak.`,
    'belgeyle': (a) => `${a} (passport C01X00T47) arrives on Friday.`,
};

// Adın her parçası örtülmüş mü: yalnızca ilk adı örtmek yetmiyor.
function tamOrtulu(metin, ad) {
    const kisi = bul(metin).filter((f) => f.entity === 'KISI');
    return ad.split(' ').every((p) => {
        const i = metin.indexOf(p);
        return kisi.some((f) => f.start <= i && f.end >= i + p.length);
    });
}

for (const [topluluk, adlar] of Object.entries(ADLAR)) {
    test(`ad yakalama: ${topluluk}`, () => {
        for (const [tur, kur] of Object.entries(CUMLELER)) {
            const kacan = adlar.filter((a) => !tamOrtulu(kur(a), a));
            assert.ok(kacan.length <= adlar.length * 0.05, `${tur}: ${kacan.length}/${adlar.length} kaçtı: ${kacan.join(', ')}`);
        }
    });
}

test('sözlükte olmayan ad, kişiyi gösteren ifadenin yanında yakalanıyor', () => {
    // Uydurma sözcükler: hiçbir listede yok, yalnızca cümle ele veriyor.
    const ad = 'Zorvik Hestrand';
    for (const p of ad.split(' ')) assert.ok(!ORTU_AD_SADE.has(ortuSade(p)) && !ORTU_SOYAD_SADE.has(ortuSade(p)));
    for (const c of [`Our client ${ad} called.`, `Dün ${ad} ile görüştüm.`, `Hablé con ${ad} ayer.`, `Kiracı ${ad} ödemedi.`,
        `${ad} signed the lease.`, `${ad} (TC 10000000146) başvurdu.`]) assert.ok(tamOrtulu(c, ad), c);
});

// ─── Adın yazılış biçimleri ─────────────────────────────────────────────────
//
// Sol: metin. Sağ: maskeli metinde görünmemesi gereken parça.
const BICIMLER = [
    ['Mohammed Al-Khatib bugün aradı.', /Khatib/],
    ['María García-López ha firmado.', /L[óo]pez/],
    ['Jean-Pierre Dubois called.', /Jean|Dubois/],
    ['Anne-Marie Duval has paid.', /Marie|Duval/],
    ['Carlos de la Fuente ha firmado.', /Fuente/],
    ['Ana del Río vive aquí.', /R[íi]o/],
    ['Vincent van der Berg called.', /Berg/],
    ['Ada M. Yılmaz imzaladı.', /Yılmaz/],
    ['John F. Caldwell signed.', /Caldwell/],
    ['J. Carter signed the lease.', /Carter/],
    ['Müvekkilim Ada Yılmaz geldi. Yılmaz kirayı ödemedi.', /Yılmaz/],
    ['Our client Jennifer Caldwell called. Caldwell wants to settle.', /Caldwell/],
    ["The tenant, Oluwaseun Adeyemi, has not paid. Adeyemi's deposit is held.",/Adeyemi/],
    ['Kiracı Rojda Demirtaş ödemedi, Demirtaş’a ihtar çekelim.', /Demirtaş/],
    ['OLUWASEUN ADEYEMI signed.', /ADEYEMI/],
    ['Ada YILMAZ ve Göksu BOZDAĞ', /YILMAZ|BOZDAĞ/],
    ['María José Hernández Pérez firmó.', /P[ée]rez|Hern/],
    ['Mehmet Ali Can Yücel geldi.', /Yücel/],
    ['oluwaseun adeyemi has not paid', /adeyemi/],
    ['client: priya sharma', /sharma/],
    ['Zhang Wei signed.', /Zhang|Wei/],
    ['Nguyen Thi Thuy signed.', /Nguyen|Thuy/],
    ['Dong-hyun Choi signed.', /hyun|Choi/],
];

test('ad hangi biçimde yazılırsa yazılsın parçası açıkta kalmıyor', () => {
    for (const [metin, sizinti] of BICIMLER) {
        const m = maske(metin).text;
        assert.ok(!sizinti.test(m), `${metin} → ${m}`);
    }
});

// ─── Aynı kişi, aynı numara ─────────────────────────────────────────────────

test('yalnızca soyadıyla anılan kişi aynı numarayı harfle alıyor ve doğru geri dönüyor', () => {
    const metin = 'Ada Yılmaz geldi. Yılmaz ödemedi, Ada Hanım üzgün.';
    const m = maske(metin);
    assert.equal(m.text, '[KISI_1] geldi. [KISI_1A] ödemedi, [KISI_1B] üzgün.');
    assert.equal(ortuDecode(m.text, m.map), metin);
    // Önce soyadı, sonra tam ad.
    assert.equal(maske('Yılmaz geldi. Ada Yılmaz ödemedi.').text, '[KISI_1A] geldi. [KISI_1] ödemedi.');
});

test('aynı soyadlı iki kişi varken soyadı hiçbirine bağlanmıyor', () => {
    assert.equal(maske('Ada Yılmaz ve Mehmet Yılmaz geldi. Yılmaz ödemedi.').text, '[KISI_1] ve [KISI_2] geldi. [KISI_3] ödemedi.');
});

test('sohbette örtülmüş kişi sonraki mesajda soyadıyla da tanınıyor', () => {
    const ilk = maske('Kiracı Zorvik Hestrand ödemedi.');
    const onceki = new Map(ilk.map);
    assert.equal(ilk.text, 'Kiracı [KISI_1] ödemedi.');
    const metin = 'Hestrand bugün iyi. Akşam Zorvik Hestrand için sofra kuruldu.';
    assert.deepEqual(bul(metin), []);   // önceki mesaj bilinmeden hiçbiri görünmüyor
    const m = maske(metin, onceki);
    assert.equal(m.text, '[KISI_1A] bugün iyi. Akşam [KISI_1] için sofra kuruldu.');
    assert.equal(ortuDecode(m.text, new Map([...onceki, ...m.map])), metin);
    // Üçüncü mesajda harf baştan başlamıyor.
    assert.equal(maske('Zorvik geldi.', new Map([...onceki, ...m.map])).text, '[KISI_1B] geldi.');
});

test('küçük harfle geçen sıradan sözcük kişi sayılmıyor', () => {
    const onceki = new Map([['[KISI_1]', 'Ada Demir']]);
    assert.equal(maske('demir fiyatı arttı. Demir ithalatı durdu.', onceki).text, 'demir fiyatı arttı. Demir ithalatı durdu.');
});

// ─── Ad gibi duran ama olmayanlar ───────────────────────────────────────────

const TUZAKLAR = [
    'Kiracı Tahliye Taahhütnamesi imzalandı.', 'Kiracı Taşınmazı Boş Teslim Eder',
    'İşveren Vekili Olarak hareket eden kişi', 'Satıcı Garanti Belgesi verir.',
    'Alıcı Banka Hesabı bilgilerini paylaşır.', 'Müvekkil Şirket Yönetim Kurulu toplandı.',
    'Kiracı Aylık Kira Bedeli olarak öder.', 'Çalışan Bağlılığı Anketi yapıldı.',
    'İşçi Sağlığı ve İş Güvenliği Kanunu uygulanır.', 'Tanık Beyan Tutanağı ektedir.',
    'Kefil Sorumluluğu Hakkında açıklama', 'The Tenant Improvement Allowance is capped.',
    'The Buyer, Seller and Agent agree.', 'the employer National Insurance contributions rose',
    'my partner New York office', 'The Employee Stock Option Plan applies.',
    'The director General Meeting was held.', 'the customer Success Team replied',
    'the manager Human Resources approved', 'the student Loan Company wrote',
    'Seller Warranties Survive Closing', 'The Contractor, Without Limitation, shall comply.',
    'the client, European Commission, asked', 'el cliente Banco Santander firmó',
    'La arrendataria Comunidad de Propietarios pagó', 'El vendedor Garantía Limitada cubre',
    'Dear Hiring Manager, I saw your post.', 'Python Software Foundation',
    'Data Privacy Framework and Digital Services Act', 'European Union Agency for Cybersecurity',
    'Madde 5 Yasak Uygulamalar', 'Avrupa Birliği Yapay Zeka Yasası yürürlükte.',
    'Yargıtay Hukuk Genel Kurulu kararı', 'Kişisel Verileri Koruma Kurulu rehberi',
    'Google Cloud Platform and Microsoft Azure', 'Kültepe Zarflı Tablet', 'Büyük Millet Meclisi',
    'Black Friday Sale starts Monday', 'Happy New Year', 'Machine Learning Engineer',
    'Agencia Española de Protección de Datos', 'Ley Orgánica 3/2018', 'Visual Studio Code',
    'Hong Kong and Sri Lanka', 'Costa Rica, El Salvador, San Marino', 'West Bank', 'Mina Limanı',
    'Deniz Yolları', 'Evin Kirası Hakkında', 'Polat Holding', 'Nil Nehri', 'Song title: Purple Rain',
    'General Data Protection Regulation', 'Kara Kuvvetleri Komutanlığı', 'Ege Denizi', 'Berlin Wall',
    'Van Gölü', 'Efe Rakı', 'Long Island', 'Price Waterhouse', 'White House', 'Hill Street', 'El Niño',
    'Buenos Aires', 'La Paz', 'Las Vegas', 'Sierra Nevada', 'Costa Brava', 'San Sebastián', 'Santa Cruz',
];

test('başlık, kurum ve yer adları kişi sanılmıyor', () => {
    const yanlis = TUZAKLAR.map((t) => [t, bul(t).filter((f) => f.entity === 'KISI').map((f) => f.value)]).filter(([, b]) => b.length);
    assert.deepEqual(yanlis, []);
});
