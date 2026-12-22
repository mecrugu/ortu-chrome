// Örtü — dil katmanı
//
// Bütün kullanıcıya görünen metin burada. Neden chrome.i18n ve _locales
// kullanılmadı: o mekanizma TARAYICININ dilini okur ve çalışma anında
// değiştirilemez. Kullanıcı eklentinin dilini kendi seçebilsin istendiği
// için dizeler burada tutuluyor ve seçim ayarlarda saklanıyor.
//
// Manifest'teki ad ve açıklama bunun istisnası: onları Chrome okur, çalışma
// anında değiştirilemez, bu yüzden _locales altında duruyor ve tarayıcı
// diline göre görünür.
//
// TESPİT SÖZLÜKLERİ BURAYA GİRMEZ. engine/dictionaries.js içindeki Türkçe
// adlar, şehirler ve ipucu sözcükleri veri; metnin dilini tanımak için
// varlar ve arayüz diliyle ilgileri yok. Aynı şekilde compliance.js'teki
// ipuçları da veri olarak kalıyor: uyum motoru Türkçe kanonik metni
// üretiyor, bu dosya yalnızca sunum dilini sağlıyor.

const ORTU_LANGS = { tr: 'Türkçe', en: 'English', es: 'Español' };

const ORTU_STRINGS = {

// ══════════════════════════════════════════════════════════════════════════
tr: {
    // ── Varlık türleri ──────────────────────────────────────────────────
    'entity.KISI': 'Kişi', 'entity.TC_KIMLIK': 'TC Kimlik', 'entity.VERGI_NO': 'Vergi No',
    'entity.PASAPORT': 'Pasaport', 'entity.TELEFON': 'Telefon', 'entity.EPOSTA': 'E-posta',
    'entity.IBAN': 'IBAN', 'entity.KREDI_KARTI': 'Kart No', 'entity.PLAKA': 'Plaka',
    'entity.IP_ADRESI': 'IP Adresi', 'entity.MAC_ADRESI': 'MAC Adresi', 'entity.ADRES': 'Adres',
    'entity.YER': 'Yer', 'entity.KURUM': 'Kurum', 'entity.SAGLIK': 'Sağlık Verisi',
    'entity.DOSYA_NO': 'Dosya No', 'entity.URL': 'Bağlantı', 'entity.TARIH': 'Tarih',
    'entity.TUTAR': 'Tutar', 'entity.YAS': 'Yaş', 'entity.MESLEK': 'Meslek',
    'entity.DNI_NIE': 'DNI/NIE (İspanya)', 'entity.NIN': 'NIN (Birleşik Krallık)',
    'entity.SSN': 'SSN (ABD)',

    // ── Kapsam profilleri ───────────────────────────────────────────────
    'profile.dar.label': 'Dar', 'profile.dar.short': 'yalnızca numaralar',
    'profile.dar.hint': 'Yalnızca biçiminden tanınan kesin kimliklendiriciler: TC, IBAN, telefon, e-posta, kart, pasaport, plaka, IP. İsim, adres ve kurum MASKELENMEZ.',
    'profile.dengeli.label': 'Dengeli', 'profile.dengeli.short': 'önerilen',
    'profile.dengeli.hint': 'Dar profildeki her şey, ayrıca kişi adı, kurum, yer, adres, sağlık verisi ve dosya numarası. Bağlantı, tarih, tutar, yaş ve meslek kapsam dışı.',
    'profile.tumu.label': 'Tümü', 'profile.tumu.short': 'en geniş',
    'profile.tumu.hint': 'Motorun bildiği bütün türler. Bağlantı, tarih, tutar, meslek ve yaş dahil. En kapsamlı ama en çok yanlış alarm veren seçenek.',

    // ── Yapıştırma modları ──────────────────────────────────────────────
    'paste.sor.label': 'Önce sor', 'paste.sor.hint': 'Yapıştırma durur, ne maskeleneceğini görüp onaylarsın.',
    'paste.sessiz.label': 'Sessiz maskele', 'paste.sessiz.hint': 'Sormadan maskeler; köşede kısa bir bildirim ve "geri al" çıkar.',
    'paste.kapali.label': 'Kapalı', 'paste.kapali.hint': 'Yapıştırmaya karışılmaz. Gönderim koruması açıksa son anda yine yakalanır.',

    // ── Gönderim modları ────────────────────────────────────────────────
    'send.sor.label': 'Önce sor', 'send.sor.hint': 'Gönderim durur, panelde onaylarsın. En güvenli seçenek.',
    'send.otomatik.label': 'Otomatik maskele', 'send.otomatik.hint': 'Sormadan maskeler ve gönderir. Akıcı ama gideni önceden görmezsin.',
    'send.kapali.label': 'Kapalı', 'send.kapali.hint': 'Gönderime karışılmaz. Elle yazdığın veri denetlenmeden gider.',

    // ── Maskeleme stilleri ──────────────────────────────────────────────
    'style.token.label': '[KISI_1]', 'style.etiket.label': '<Kişi>', 'style.yildiz.label': '****',
    'style.token.hint': 'Geri çevrilebilir. Cevaptaki token\'ları gerçek değere döndürebilirsin.',
    'style.etiket.hint': 'Okunaklı ama geri çevrilemez.',
    'style.yildiz.hint': 'En sade. Yapay zeka orada bir veri olduğunu anlar, türünü bilmez.',

    // ── Koruma durumu ───────────────────────────────────────────────────
    'status.off': 'Örtü kapalı',
    'status.siteOff': 'Örtü bu sitede kapalı. Burada hiçbir şey denetlenmiyor',
    'status.notCovered': 'Bu site kapsam dışında. Burada hiçbir şey denetlenmiyor',
    'status.bothOff': 'İki koruma da kapalı. Hiçbir şey denetlenmiyor',
    'status.fullAuto': 'Yapıştırma ve gönderim korunuyor (gönderim otomatik)',
    'status.full': 'Yapıştırma ve gönderim korunuyor',
    'status.sendOnly': 'Yalnızca gönderim korunuyor',
    'status.pasteOnly': 'Yalnızca yapıştırma korunuyor. Elle yazdığın veri denetlenmiyor',

    // ── Panel ───────────────────────────────────────────────────────────
    'ui.dialogLabel': 'Örtü kontrolü',
    'ui.reason.decode': 'çözülmüş metin', 'ui.reason.paste': 'yapıştırma kontrolü',
    'ui.reason.field': 'alan kontrolü', 'ui.reason.send': 'gönderim kontrolü',
    'ui.close': 'Kapat',
    'ui.allMasked': 'Tümü maskelenecek', 'ui.someOpen': ' veri açık gidecek',
    'ui.maskAll': 'tümünü maskele', 'ui.openAll': 'tümünü açık bırak',
    'ui.willLeak': 'açık gidecek', 'ui.maskThis': ' maskelensin',
    'ui.outDecoded': 'Çözülmüş metin', 'ui.outPaste': 'Alana girecek metin', 'ui.outSend': 'Gidecek metin',
    'ui.settings': 'Ayarlar', 'ui.copyToClipboard': 'Panoya kopyala',
    'ui.sendRaw': 'Maskesiz gönder', 'ui.pasteRaw': 'Olduğu gibi yapıştır', 'ui.cancel': 'Vazgeç',
    'ui.maskPaste': 'Maskele ve yapıştır', 'ui.maskSend': 'Maskele ve gönder', 'ui.proceed': 'Yine de devam et',

    // ── Bildirimler ─────────────────────────────────────────────────────
    'toast.maskedSending': ' veri maskelendi, gönderiliyor',
    'toast.masked': ' veri maskelendi',
    'toast.undo': 'geri al',
    'toast.readyPressEnter': 'Maskeli metin hazır. Göndermek için Enter\'a bas',
    'toast.clickFieldFirst': 'Önce bir metin alanına tıkla',
    'toast.nothingFound': 'Bu alanda kişisel veri bulunmadı',
    'toast.selectTextFirst': 'Önce çözülecek metni seç',
    'toast.noTokens': 'Seçili metinde token yok',
    'toast.noMapping': 'Bu token\'ların karşılığı bu oturumda yok',
    'toast.copied': 'Panoya kopyalandı. Pano başka uygulamalara açıktır',

    // ── Sağ tık menüsü ──────────────────────────────────────────────────
    'menu.maskField': 'Örtü: bu alanı maskele',
    'menu.decode': 'Örtü: seçili metindeki token\'ları çöz',

    // ── Popup ───────────────────────────────────────────────────────────
    'popup.on': 'açık', 'popup.loading': 'Yükleniyor…',
    'popup.language': 'Dil', 'popup.onSend': 'Gönderirken', 'popup.onPaste': 'Yapıştırınca',
    'popup.scope': 'Kapsam', 'popup.typingHints': 'Yazarken de uyar',
    'popup.siteOn': 'Bu sitede çalışsın', 'popup.addSite': 'Bu siteyi ekle (izin ister)',
    'popup.permissionDenied': 'İzin verilmedi', 'popup.added': 'Eklendi. Sayfayı yenile',
    'popup.removeSite': 'Bu siteyi kaldır (izni geri al)', 'popup.removed': 'Kaldırıldı. Sayfayı yenile',
    'popup.style': 'Maskeleme stili',
    'popup.compliance': 'Uyum taraması',
    'popup.complianceHint': 'Metne dokunmaz, yalnızca hangi yükümlülüklerin doğabileceğini gösterir. Tarama tamamen yereldir.',
    'popup.gdpr': 'GDPR değerlendirmesi', 'popup.aiAct': 'AB Yapay Zeka Yasası taraması',
    'popup.professional': 'Mesleki kullanım',
    'popup.professionalHint': 'Açıksa AI Act\'te dağıtıcı (deployer) sayılırsınız ve Art. 26 yükümlülükleri gösterilir. Kapalıysa Art. 2(10) kişisel kullanım istisnası hatırlatılır.',
    'popup.auditLog': 'Denetim kaydı tut',
    'popup.auditHint': 'Yalnızca zaman, site, veri türü sayıları ve madde numaraları saklanır. Metin ve veri değeri hiçbir zaman kaydedilmez.',
    'popup.exportJson': 'JSON indir', 'popup.exportCsv': 'CSV indir', 'popup.clearAudit': 'Kaydı sil',
    'popup.deleted': 'Silindi', 'popup.records': ' kayıt', 'popup.noRecords': 'kayıt yok',
    'popup.try': 'Dene', 'popup.tryPlaceholder': 'Bir metin yaz; neyin yakalandığını ve maskeli halini gör.',
    'popup.fillSample': 'Örnek metin doldur', 'popup.clear': 'Temizle',
    // ── İlk açılış ──────────────────────────────────────────────────────────
    'wel.title': 'Kuruluma hoş geldin',
    'wel.next': 'Devam', 'wel.back': 'Geri', 'wel.finish': 'Başla', 'wel.skip': 'Atla',
    'wel.s1.title': 'Hangi dilde kullanacaksın?',
    'wel.s1.body': 'Arayüz ve uyarılar bu dilde olur. Sonradan değiştirebilirsin.',
    'wel.s2.title': 'Ne kadarını maskeleyelim?',
    'wel.s2.body': 'Geniş tutmak daha çok korur ama daha çok yanlış alarm verir. Çoğu kişi için Dengeli doğru seçim.',
    'wel.s3.title': 'Nasıl çalıştığını gör',
    'wel.s3.body': 'Aşağıdaki metni değiştirebilirsin. Yapay zekaya gidecek hâli altta görünüyor.',
    'wel.s4.title': 'Hazırsın',
    'wel.s4.body': 'Desteklenen yapay zeka sitelerinde artık devredesin.',
    'wel.s4.send': '<kbd>Enter</kbd>\'a bastığında veya gönder düğmesine tıkladığında <b>gönderim durur</b> ve ne maskeleneceğini gösteren pencere açılır.',
    'wel.s4.pin': 'Örtü\'yü araç çubuğuna <b>sabitle</b> — durumu tek bakışta görür, ayarlara oradan ulaşırsın.',
    'wel.s4.settings': 'Kapsam, dil ve uyum taraması ayarları <b>popup</b> içinde; istediğin an değiştirebilirsin.',
    'wel.s4.limits': 'Örtü kural ve sözlük tabanlıdır, her kişisel veriyi yakalamayı garanti etmez. Göndermeden önce panelde çıkan listeyi gözden geçir.',
    'panel.note': 'Bu liste Örtü\'nün yakalayabildikleridir, metindeki her kişisel veri değil. Göndermeden önce metni kendin de gözden geçir.',
    'toast.writeFailed': 'Maskeli metin alana yazılamadı — gönderim durduruldu.',
    'toast.pasteFailed': 'Maskeli metin alana yazılamadı. Alan değiştirilmedi.',
    'toast.copyMasked': 'Maskeli hâlini kopyala',
    'badge.siteOff': 'Örtü bu sitede kapalı · aç',
    'badge.allOff': 'Örtü kapalı · aç',
    'toast.turnedOn': 'Koruma açıldı.',
    // "Dene" alanının örnek metni. Çeviri DEĞİL: her dil kendi
    // kimlik, adres ve telefon biçimlerini göstermeli, yoksa örnek o
    // dilin kullanıcısına neyin yakalandığını anlatmıyor.
    'popup.sample': 'Müvekkilim Ada Yılmaz (TC 10000000146), Örnek Mahallesi Çınar Sokak ' +
        'No: 5 Düzce adresinde ikamet ediyor. IBAN TR330006100519786457841326, ' +
        'tel 0532 123 45 67, e-posta ada.yilmaz@ornek.com. 2024/1234 E. sayılı dosya ' +
        'için 45.000 TL talep ediyoruz.',
    'popup.nothingCaught': 'Bu ayarlarla hiçbir şey yakalanmadı',
    'popup.widerWould': 'Tümü kapsamı şunları da maskelerdi: ',
    'popup.totalMasked': ' veri maskelendi', 'popup.clearMaps': 'Token haritasını sil',
    'popup.auditNote': 'Bu kayıt metin veya kişisel veri değeri içermez; yalnızca tür, sayı ve madde numarası taşır.',

    // ── Uyum katmanı ────────────────────────────────────────────────────
    'comp.aiact': 'AB Yapay Zeka Yasası',
    'comp.art10suffix': ' — yalnızca resmî makam denetiminde ya da hukukun izin verdiği hâllerde işlenebilir.',
    'comp.art9suffix': ' — özel nitelikli veri, işlenmesi kural olarak yasak.',
    'comp.chapterV': 'Bölüm V',
    'comp.deployer': 'Dağıtıcı yükümlülükleri',
    'comp.deployerText': ' — insan gözetimi, kayıt tutma ve girdi verisinin amaca uygunluğu sizin sorumluluğunuzda. Annex III için 2 Aralık 2027\'den itibaren uygulanır (Tüzük 2026/1744).',
    'comp.direct': ' doğrudan',
    'comp.evidence': '  · ipucu: ',
    'comp.gdpr': 'GDPR',
    'comp.indirect': ' dolaylı tanımlayıcı',
    'comp.lvl.dusuk': 'düşük',
    'comp.lvl.kritik': 'kritik',
    'comp.lvl.orta': 'orta',
    'comp.lvl.seffaflik': 'şeffaflık',
    'comp.lvl.yasak': 'yasak',
    'comp.lvl.yok': 'yok',
    'comp.lvl.yuksek': 'yüksek',
    'comp.note': 'Bu değerlendirme otomatik üretilmiş bir işarettir, hukuki görüş değildir. Metin tarayıcıdan çıkmaz; tarama tamamen yerel çalışır.',
    'comp.personalData': 'Kişisel veri',
    'comp.prohibitedPrefix': 'YASAK: ',
    'comp.sum.art10': 'GDPR Art. 10 ceza verisi',
    'comp.sum.art9': 'GDPR Art. 9 özel nitelikli veri',
    'comp.sum.highRisk': 'AI Act yüksek riskli alan',
    'comp.sum.personal': 'GDPR kişisel veri',
    'comp.sum.prohibited': 'AI Act Art. 5 YASAK uygulama',
    'comp.sum.transfer': 'yurt dışı aktarım',
    'comp.sum.transparency': 'AI Act şeffaflık yükümlülüğü',
    'comp.title': 'Uyum değerlendirmesi',
    'comp.transfer.dpf': ' ABD\'de kurulu. AB-ABD Veri Gizliliği Çerçevesi yeterlilik kararı yalnızca ÇERÇEVEYE SERTİFİKALI kuruluşlar için geçerlidir; sertifika dataprivacyframework.gov üzerinden doğrulanmalı. Sertifika yoksa Art. 46 güvenceleri gerekir.',
    'comp.transfer.eu': ' AB/AEA içinde kurulu — Bölüm V aktarım rejimi devreye girmiyor.',
    'comp.transfer.none': ' hakkında yeterlilik kararı yok. Aktarım için Art. 46 güvenceleri (standart sözleşme hükümleri) ve aktarım etki değerlendirmesi gerekir.',
    'comp.rule.biometric-categorisation.hint': 'Biyometriden ırk, din, siyasi görüş veya cinsel yönelim çıkarmak yasak.',
    'comp.rule.biometric-categorisation.label': 'Hassas çıkarım için biyometrik sınıflandırma',
    'comp.rule.biometric-id.hint': 'Uzaktan biyometrik tanımlama ve biyometrik sınıflandırma sistemleri yüksek riskli.',
    'comp.rule.biometric-id.label': 'Biyometrik tanımlama',
    'comp.rule.biometric.label': 'Biyometrik veri',
    'comp.rule.chatbot-disclosure.hint': 'İnsanlarla etkileşen sistemlerde, kişinin bir yapay zekayla konuştuğu bildirilmelidir.',
    'comp.rule.chatbot-disclosure.label': 'Yapay zeka ile etkileşim bildirimi',
    'comp.rule.credit.hint': 'Gerçek kişilerin kredi değerliliğini değerlendirmek veya kredi skoru üretmek yüksek riskli.',
    'comp.rule.credit.label': 'Kredi değerliliği',
    'comp.rule.criminal.label': 'Ceza mahkûmiyeti ve suçlar',
    'comp.rule.critical-infra.hint': 'Su, gaz, elektrik, trafik gibi kritik altyapının güvenlik bileşeni olarak kullanım yüksek riskli.',
    'comp.rule.critical-infra.label': 'Kritik altyapı',
    'comp.rule.deepfake.hint': 'Gerçek kişi, nesne veya olaya benzeyen üretilmiş içerik, yapay olarak üretildiği belirtilerek açıklanmalıdır.',
    'comp.rule.deepfake.label': 'Derin sahte (deepfake) açıklaması',
    'comp.rule.education.hint': 'Okula kabul, sınav değerlendirme, öğrenme çıktısı tahmini veya sınavda gözetim yüksek riskli.',
    'comp.rule.education.label': 'Eğitim ve mesleki eğitim',
    'comp.rule.emotion-work.hint': 'Çalışanların veya öğrencilerin duygularını yapay zekayla çıkarmak yasak; tıbbi ve güvenlik amaçlı kullanım istisna.',
    'comp.rule.emotion-work.label': 'İşyeri/eğitimde duygu tanıma',
    'comp.rule.employment.hint': 'İşe alım, aday eleme, terfi, fesih veya performans değerlendirmede yapay zeka kullanımı yüksek riskli.',
    'comp.rule.employment.label': 'İstihdam ve çalışan yönetimi',
    'comp.rule.essential-services.hint': 'Sosyal yardım, destek ödemesi gibi temel kamu hizmetlerine hak kazanımını değerlendirmek yüksek riskli.',
    'comp.rule.essential-services.label': 'Temel kamu hizmetlerine erişim',
    'comp.rule.ethnic.label': 'Irk veya etnik köken',
    'comp.rule.face-scraping.hint': 'İnternetten veya kameralardan hedefsiz yüz görüntüsü toplayıp tanıma veritabanı kurmak yasak.',
    'comp.rule.face-scraping.label': 'Hedefsiz yüz görüntüsü toplama',
    'comp.rule.genetic.label': 'Genetik veri',
    'comp.rule.health.label': 'Sağlık verisi',
    'comp.rule.insurance.hint': 'Hayat ve sağlık sigortasında risk değerlendirmesi ve fiyatlama yüksek riskli.',
    'comp.rule.insurance.label': 'Sağlık ve hayat sigortası fiyatlama',
    'comp.rule.justice.hint': 'Yargısal karara yardım veya uyuşmazlık çözümünde yapay zeka kullanımı yüksek riskli.',
    'comp.rule.justice.label': 'Adalet ve demokratik süreçler',
    'comp.rule.law-enforcement.hint': 'Delil değerlendirme, mağdur/şüpheli risk analizi gibi kolluk kullanımları yüksek riskli.',
    'comp.rule.law-enforcement.label': 'Kolluk faaliyetleri',
    'comp.rule.manipulation.hint': 'Bilinçaltı tekniklerle veya yaş, engellilik, ekonomik durum zafiyetini sömürerek davranış çarpıtmak yasak.',
    'comp.rule.manipulation.label': 'Bilinçaltı teknik / zafiyet sömürüsü',
    'comp.rule.migration.hint': 'Vize, iltica ve sınır kontrolü başvurularının değerlendirilmesi yüksek riskli.',
    'comp.rule.migration.label': 'Göç, iltica ve sınır kontrolü',
    'comp.rule.political.label': 'Siyasi görüş',
    'comp.rule.predictive-policing.hint': 'Yalnızca profilleme veya kişilik özelliklerine dayanarak suç işleme riskini öngörmek yasak.',
    'comp.rule.predictive-policing.label': 'Profillemeye dayalı suç öngörüsü',
    'comp.rule.religion.label': 'Din veya inanç',
    'comp.rule.sexlife.label': 'Cinsel yaşam veya yönelim',
    'comp.rule.social-scoring.hint': 'Kişileri sosyal davranışa göre puanlayıp ilgisiz alanlarda dezavantaj yaratmak.',
    'comp.rule.social-scoring.label': 'Sosyal puanlama',
    'comp.rule.synthetic-content.hint': 'Makine okunur işaretleme sağlayıcının yükümlülüğüdür. Kamuyu ilgilendiren konularda metin yayımlıyorsan, insan denetiminden geçmedikçe ve biri editoryal sorumluluk üstlenmedikçe açıklama gerekir (Art. 50(4)).',
    'comp.rule.synthetic-content.label': 'Üretilen içeriğin işaretlenmesi',
    'comp.rule.union.label': 'Sendika üyeliği',

},

// ══════════════════════════════════════════════════════════════════════════
en: {
    'entity.KISI': 'Person', 'entity.TC_KIMLIK': 'Turkish ID', 'entity.VERGI_NO': 'Tax ID',
    'entity.PASAPORT': 'Passport', 'entity.TELEFON': 'Phone', 'entity.EPOSTA': 'Email',
    'entity.IBAN': 'IBAN', 'entity.KREDI_KARTI': 'Card No', 'entity.PLAKA': 'Plate',
    'entity.IP_ADRESI': 'IP address', 'entity.MAC_ADRESI': 'MAC address', 'entity.ADRES': 'Address',
    'entity.YER': 'Place', 'entity.KURUM': 'Organisation', 'entity.SAGLIK': 'Health data',
    'entity.DOSYA_NO': 'Case No', 'entity.URL': 'Link', 'entity.TARIH': 'Date',
    'entity.TUTAR': 'Amount', 'entity.YAS': 'Age', 'entity.MESLEK': 'Occupation',
    'entity.DNI_NIE': 'DNI/NIE (Spain)', 'entity.NIN': 'NIN (UK)',
    'entity.SSN': 'SSN (US)',

    'profile.dar.label': 'Narrow', 'profile.dar.short': 'numbers only',
    'profile.dar.hint': 'Only identifiers recognisable by their format: national ID, IBAN, phone, email, card, passport, plate, IP. Names, addresses and organisations are NOT masked.',
    'profile.dengeli.label': 'Balanced', 'profile.dengeli.short': 'recommended',
    'profile.dengeli.hint': 'Everything in Narrow, plus personal names, organisations, places, addresses, health data and case numbers. Links, dates, amounts, age and occupation stay out.',
    'profile.tumu.label': 'Everything', 'profile.tumu.short': 'widest',
    'profile.tumu.hint': 'Every type the engine knows, including links, dates, amounts, occupation and age. The most thorough option, and the one with the most false alarms.',

    'paste.sor.label': 'Ask first', 'paste.sor.hint': 'The paste stops so you can see what will be masked and confirm.',
    'paste.sessiz.label': 'Mask silently', 'paste.sessiz.hint': 'Masks without asking; a short notice with "undo" appears in the corner.',
    'paste.kapali.label': 'Off', 'paste.kapali.hint': 'Pasting is left alone. If send protection is on, it is still caught at the last moment.',

    'send.sor.label': 'Ask first', 'send.sor.hint': 'Sending stops and you confirm in the panel. The safest option.',
    'send.otomatik.label': 'Mask automatically', 'send.otomatik.hint': 'Masks and sends without asking. Smooth, but you do not see what goes out beforehand.',
    'send.kapali.label': 'Off', 'send.kapali.hint': 'Sending is left alone. Anything you type by hand goes out unchecked.',

    'style.token.label': '[PERSON_1]', 'style.etiket.label': '<Person>', 'style.yildiz.label': '****',
    'style.token.hint': 'Reversible. You can turn the tokens in the reply back into the real values.',
    'style.etiket.hint': 'Readable, but cannot be reversed.',
    'style.yildiz.hint': 'The plainest. The AI sees that something is there but not what type.',

    'status.off': 'Örtü is off',
    'status.siteOff': 'Örtü is off on this site. Nothing is being checked here',
    'status.notCovered': 'This site is not covered. Nothing is being checked here',
    'status.bothOff': 'Both protections are off. Nothing is being checked',
    'status.fullAuto': 'Paste and send are protected (send is automatic)',
    'status.full': 'Paste and send are protected',
    'status.sendOnly': 'Only sending is protected',
    'status.pasteOnly': 'Only pasting is protected. What you type by hand is not checked',

    'ui.dialogLabel': 'Örtü check',
    'ui.reason.decode': 'decoded text', 'ui.reason.paste': 'paste check',
    'ui.reason.field': 'field check', 'ui.reason.send': 'send check',
    'ui.close': 'Close',
    'ui.allMasked': 'All will be masked', 'ui.someOpen': ' will go out in the clear',
    'ui.maskAll': 'mask all', 'ui.openAll': 'leave all open',
    'ui.willLeak': 'goes out in the clear', 'ui.maskThis': ' should be masked',
    'ui.outDecoded': 'Decoded text', 'ui.outPaste': 'Text that will be pasted', 'ui.outSend': 'Text that will be sent',
    'ui.settings': 'Settings', 'ui.copyToClipboard': 'Copy to clipboard',
    'ui.sendRaw': 'Send unmasked', 'ui.pasteRaw': 'Paste as is', 'ui.cancel': 'Cancel',
    'ui.maskPaste': 'Mask and paste', 'ui.maskSend': 'Mask and send', 'ui.proceed': 'Continue anyway',

    'toast.maskedSending': ' items masked, sending',
    'toast.masked': ' items masked',
    'toast.undo': 'undo',
    'toast.readyPressEnter': 'Masked text is ready. Press Enter to send',
    'toast.clickFieldFirst': 'Click a text field first',
    'toast.nothingFound': 'No personal data found in this field',
    'toast.selectTextFirst': 'Select the text to decode first',
    'toast.noTokens': 'No tokens in the selected text',
    'toast.noMapping': 'These tokens have no match in this session',
    'toast.copied': 'Copied to the clipboard. The clipboard is open to other apps',

    'menu.maskField': 'Örtü: mask this field',
    'menu.decode': 'Örtü: decode the tokens in the selection',

    'popup.on': 'on', 'popup.loading': 'Loading…',
    'popup.language': 'Language', 'popup.onSend': 'When sending', 'popup.onPaste': 'When pasting',
    'popup.scope': 'Scope', 'popup.typingHints': 'Warn while typing too',
    'popup.siteOn': 'Run on this site', 'popup.addSite': 'Add this site (asks permission)',
    'popup.permissionDenied': 'Permission denied', 'popup.added': 'Added. Reload the page',
    'popup.removeSite': 'Remove this site (revokes access)', 'popup.removed': 'Removed. Reload the page',
    'popup.style': 'Masking style',
    'popup.compliance': 'Compliance scan',
    'popup.complianceHint': 'Does not touch the text; only shows which obligations may arise. The scan runs entirely on your device.',
    'popup.gdpr': 'GDPR assessment', 'popup.aiAct': 'EU AI Act scan',
    'popup.professional': 'Professional use',
    'popup.professionalHint': 'When on, you count as a deployer under the AI Act and Art. 26 duties are shown. When off, the Art. 2(10) personal-use exemption is noted instead.',
    'popup.auditLog': 'Keep an audit log',
    'popup.auditHint': 'Only the time, site, data-type counts and article numbers are stored. Text and data values are never recorded.',
    'popup.exportJson': 'Download JSON', 'popup.exportCsv': 'Download CSV', 'popup.clearAudit': 'Clear log',
    'popup.deleted': 'Deleted', 'popup.records': ' records', 'popup.noRecords': 'no records',
    'popup.try': 'Try it', 'popup.tryPlaceholder': 'Type some text to see what is caught and how it is masked.',
    'popup.fillSample': 'Fill in sample text', 'popup.clear': 'Clear',
    // ── First run ───────────────────────────────────────────────────────────
    'wel.title': 'Welcome',
    'wel.next': 'Continue', 'wel.back': 'Back', 'wel.finish': 'Start', 'wel.skip': 'Skip',
    'wel.s1.title': 'Which language will you use?',
    'wel.s1.body': 'The interface and the warnings will be in this language. You can change it later.',
    'wel.s2.title': 'How much should be masked?',
    'wel.s2.body': 'A wider scope protects more but raises more false alarms. Balanced is the right choice for most people.',
    'wel.s3.title': 'See how it works',
    'wel.s3.body': 'You can edit the text below. What would go to the AI is shown underneath.',
    'wel.s4.title': 'You are set',
    'wel.s4.body': 'Örtü is now on duty on the supported AI sites.',
    'wel.s4.send': 'When you press <kbd>Enter</kbd> or click send, <b>sending stops</b> and a window shows you what will be masked.',
    'wel.s4.pin': '<b>Pin</b> Örtü to the toolbar — you will see its state at a glance and reach the settings from there.',
    'wel.s4.settings': 'Scope, language and compliance scanning live in the <b>popup</b>; change them whenever you like.',
    'wel.s4.limits': 'Örtü is rule- and dictionary-based and does not guarantee that every piece of personal data is caught. Read the list in the panel over before sending.',
    'panel.note': 'This list is what Örtü was able to find, not every piece of personal data in the text. Read it over yourself before sending.',
    'toast.writeFailed': 'The masked text could not be written into the field — sending was stopped.',
    'toast.pasteFailed': 'The masked text could not be written into the field. Nothing was changed.',
    'toast.copyMasked': 'Copy the masked text',
    'badge.siteOff': 'Örtü is off on this site · turn on',
    'badge.allOff': 'Örtü is off · turn on',
    'toast.turnedOn': 'Protection is on.',
    'popup.sample': 'Our client Jennifer Caldwell (NI number AB123456C) lives at ' +
        '14 Beaumont Street, Manchester. Phone +44 7700 900123, email ' +
        'jennifer.caldwell@example.com, IBAN GB33BUKB20201555555555. We are claiming ' +
        '45,000 in case 2024/1234.',
    'popup.nothingCaught': 'Nothing was caught with these settings',
    'popup.widerWould': 'The Everything scope would also mask: ',
    'popup.totalMasked': ' items masked', 'popup.clearMaps': 'Delete the token map',
    'popup.auditNote': 'This log holds no text and no personal data values; only types, counts and article numbers.',

    // ── Uyum katmanı ────────────────────────────────────────────────────
    'comp.aiact': 'EU AI Act',
    'comp.art10suffix': ' — may only be processed under the control of official authority or where Union or Member State law authorises it.',
    'comp.art9suffix': ' — special category data; processing is prohibited as a rule.',
    'comp.chapterV': 'Chapter V',
    'comp.deployer': 'Deployer obligations',
    'comp.deployerText': ' — human oversight, record-keeping and the fitness of the input data are your responsibility. For Annex III these apply from 2 December 2027 (Regulation 2026/1744).',
    'comp.direct': ' direct',
    'comp.evidence': '  · cue: ',
    'comp.gdpr': 'GDPR',
    'comp.indirect': ' indirect identifier(s)',
    'comp.lvl.dusuk': 'low',
    'comp.lvl.kritik': 'critical',
    'comp.lvl.orta': 'medium',
    'comp.lvl.seffaflik': 'transparency',
    'comp.lvl.yasak': 'prohibited',
    'comp.lvl.yok': 'none',
    'comp.lvl.yuksek': 'high',
    'comp.note': 'This assessment is an automatically generated signal, not legal advice. The text never leaves the browser; the scan runs entirely locally.',
    'comp.personalData': 'Personal data',
    'comp.prohibitedPrefix': 'PROHIBITED: ',
    'comp.sum.art10': 'GDPR Art. 10 criminal data',
    'comp.sum.art9': 'GDPR Art. 9 special category data',
    'comp.sum.highRisk': 'AI Act high-risk area',
    'comp.sum.personal': 'GDPR personal data',
    'comp.sum.prohibited': 'AI Act Art. 5 PROHIBITED practice',
    'comp.sum.transfer': 'third-country transfer',
    'comp.sum.transparency': 'AI Act transparency duty',
    'comp.title': 'Compliance assessment',
    'comp.transfer.dpf': ' is established in the US. The EU-US Data Privacy Framework adequacy decision covers only organisations CERTIFIED to the framework; verify the certification at dataprivacyframework.gov. Without it, Art. 46 safeguards are required.',
    'comp.transfer.eu': ' is established in the EU/EEA — the Chapter V transfer regime does not apply.',
    'comp.transfer.none': ' is not covered by an adequacy decision. The transfer needs Art. 46 safeguards (standard contractual clauses) and a transfer impact assessment.',
    'comp.rule.biometric-categorisation.hint': 'Inferring race, religion, political opinion or sexual orientation from biometrics is prohibited.',
    'comp.rule.biometric-categorisation.label': 'Biometric categorisation for sensitive inference',
    'comp.rule.biometric-id.hint': 'Remote biometric identification and biometric categorisation systems are high risk.',
    'comp.rule.biometric-id.label': 'Biometric identification',
    'comp.rule.biometric.label': 'Biometric data',
    'comp.rule.chatbot-disclosure.hint': 'Systems that interact with people must disclose that the person is talking to an AI.',
    'comp.rule.chatbot-disclosure.label': 'Notice of interaction with AI',
    'comp.rule.credit.hint': 'Assessing the creditworthiness of natural persons or producing a credit score is high risk.',
    'comp.rule.credit.label': 'Creditworthiness',
    'comp.rule.criminal.label': 'Criminal convictions and offences',
    'comp.rule.critical-infra.hint': 'Use as a safety component of critical infrastructure such as water, gas, electricity or traffic is high risk.',
    'comp.rule.critical-infra.label': 'Critical infrastructure',
    'comp.rule.deepfake.hint': 'Generated content resembling a real person, object or event must be disclosed as artificially generated.',
    'comp.rule.deepfake.label': 'Deepfake disclosure',
    'comp.rule.education.hint': 'Admission, exam marking, predicting learning outcomes or proctoring is high risk.',
    'comp.rule.education.label': 'Education and vocational training',
    'comp.rule.emotion-work.hint': 'Inferring the emotions of workers or students with AI is prohibited, except for medical or safety reasons.',
    'comp.rule.emotion-work.label': 'Emotion recognition at work or school',
    'comp.rule.employment.hint': 'Using AI in recruitment, candidate screening, promotion, termination or performance review is high risk.',
    'comp.rule.employment.label': 'Employment and worker management',
    'comp.rule.essential-services.hint': 'Assessing eligibility for essential public services such as welfare or benefits is high risk.',
    'comp.rule.essential-services.label': 'Access to essential public services',
    'comp.rule.ethnic.label': 'Racial or ethnic origin',
    'comp.rule.face-scraping.hint': 'Untargeted scraping of facial images from the internet or CCTV to build a recognition database is prohibited.',
    'comp.rule.face-scraping.label': 'Untargeted scraping of facial images',
    'comp.rule.genetic.label': 'Genetic data',
    'comp.rule.health.label': 'Health data',
    'comp.rule.insurance.hint': 'Risk assessment and pricing in life and health insurance is high risk.',
    'comp.rule.insurance.label': 'Health and life insurance pricing',
    'comp.rule.justice.hint': 'Assisting judicial decisions or dispute resolution with AI is high risk.',
    'comp.rule.justice.label': 'Justice and democratic processes',
    'comp.rule.law-enforcement.hint': 'Law enforcement uses such as evaluating evidence or assessing victim and suspect risk are high risk.',
    'comp.rule.law-enforcement.label': 'Law enforcement',
    'comp.rule.manipulation.hint': 'Distorting behaviour through subliminal techniques or by exploiting vulnerabilities of age, disability or economic situation is prohibited.',
    'comp.rule.manipulation.label': 'Subliminal techniques and exploitation of vulnerabilities',
    'comp.rule.migration.hint': 'Assessing visa, asylum and border control applications is high risk.',
    'comp.rule.migration.label': 'Migration, asylum and border control',
    'comp.rule.political.label': 'Political opinion',
    'comp.rule.predictive-policing.hint': 'Predicting the risk of offending solely from profiling or personality traits is prohibited.',
    'comp.rule.predictive-policing.label': 'Predictive policing based on profiling',
    'comp.rule.religion.label': 'Religion or belief',
    'comp.rule.sexlife.label': 'Sex life or orientation',
    'comp.rule.social-scoring.hint': 'Scoring people by social behaviour and disadvantaging them in unrelated contexts.',
    'comp.rule.social-scoring.label': 'Social scoring',
    'comp.rule.synthetic-content.hint': 'Machine-readable marking is the provider\'s duty. If you publish text on matters of public interest, you must disclose it is AI-generated unless it was human-reviewed and someone holds editorial responsibility (Art. 50(4)).',
    'comp.rule.synthetic-content.label': 'Marking of generated content',
    'comp.rule.union.label': 'Trade union membership',

},

// ══════════════════════════════════════════════════════════════════════════
es: {
    'entity.KISI': 'Persona', 'entity.TC_KIMLIK': 'DNI turco', 'entity.VERGI_NO': 'NIF',
    'entity.PASAPORT': 'Pasaporte', 'entity.TELEFON': 'Teléfono', 'entity.EPOSTA': 'Correo',
    'entity.IBAN': 'IBAN', 'entity.KREDI_KARTI': 'N.º de tarjeta', 'entity.PLAKA': 'Matrícula',
    'entity.IP_ADRESI': 'Dirección IP', 'entity.MAC_ADRESI': 'Dirección MAC', 'entity.ADRES': 'Dirección',
    'entity.YER': 'Lugar', 'entity.KURUM': 'Organización', 'entity.SAGLIK': 'Datos de salud',
    'entity.DOSYA_NO': 'N.º de expediente', 'entity.URL': 'Enlace', 'entity.TARIH': 'Fecha',
    'entity.TUTAR': 'Importe', 'entity.YAS': 'Edad', 'entity.MESLEK': 'Profesión',
    'entity.DNI_NIE': 'DNI/NIE (España)', 'entity.NIN': 'NIN (Reino Unido)',
    'entity.SSN': 'SSN (EE. UU.)',

    'profile.dar.label': 'Estricto', 'profile.dar.short': 'solo números',
    'profile.dar.hint': 'Solo identificadores reconocibles por su formato: DNI, IBAN, teléfono, correo, tarjeta, pasaporte, matrícula, IP. Los nombres, direcciones y organizaciones NO se enmascaran.',
    'profile.dengeli.label': 'Equilibrado', 'profile.dengeli.short': 'recomendado',
    'profile.dengeli.hint': 'Todo lo del perfil Estricto, más nombres de persona, organizaciones, lugares, direcciones, datos de salud y números de expediente. Enlaces, fechas, importes, edad y profesión quedan fuera.',
    'profile.tumu.label': 'Todo', 'profile.tumu.short': 'el más amplio',
    'profile.tumu.hint': 'Todos los tipos que conoce el motor, incluidos enlaces, fechas, importes, profesión y edad. La opción más completa y también la que más falsas alarmas da.',

    'paste.sor.label': 'Preguntar', 'paste.sor.hint': 'El pegado se detiene para que veas qué se enmascarará y lo confirmes.',
    'paste.sessiz.label': 'Enmascarar en silencio', 'paste.sessiz.hint': 'Enmascara sin preguntar; aparece un aviso breve con «deshacer» en la esquina.',
    'paste.kapali.label': 'Desactivado', 'paste.kapali.hint': 'No interviene al pegar. Si la protección de envío está activa, se detecta igualmente al final.',

    'send.sor.label': 'Preguntar', 'send.sor.hint': 'El envío se detiene y lo confirmas en el panel. La opción más segura.',
    'send.otomatik.label': 'Enmascarar automáticamente', 'send.otomatik.hint': 'Enmascara y envía sin preguntar. Es fluido, pero no ves de antemano lo que sale.',
    'send.kapali.label': 'Desactivado', 'send.kapali.hint': 'No interviene al enviar. Lo que escribas a mano sale sin revisar.',

    'style.token.label': '[PERSONA_1]', 'style.etiket.label': '<Persona>', 'style.yildiz.label': '****',
    'style.token.hint': 'Reversible. Puedes devolver los tokens de la respuesta a sus valores reales.',
    'style.etiket.hint': 'Legible, pero no reversible.',
    'style.yildiz.hint': 'Lo más sencillo. La IA ve que hay algo, pero no de qué tipo.',

    'status.off': 'Örtü está desactivado',
    'status.siteOff': 'Örtü está desactivado en este sitio. Aquí no se revisa nada',
    'status.notCovered': 'Este sitio no está cubierto. Aquí no se revisa nada',
    'status.bothOff': 'Las dos protecciones están desactivadas. No se revisa nada',
    'status.fullAuto': 'Pegado y envío protegidos (envío automático)',
    'status.full': 'Pegado y envío protegidos',
    'status.sendOnly': 'Solo el envío está protegido',
    'status.pasteOnly': 'Solo el pegado está protegido. Lo que escribes a mano no se revisa',

    'ui.dialogLabel': 'Control de Örtü',
    'ui.reason.decode': 'texto descifrado', 'ui.reason.paste': 'control de pegado',
    'ui.reason.field': 'control del campo', 'ui.reason.send': 'control de envío',
    'ui.close': 'Cerrar',
    'ui.allMasked': 'Se enmascarará todo', 'ui.someOpen': ' saldrán sin enmascarar',
    'ui.maskAll': 'enmascarar todo', 'ui.openAll': 'dejar todo visible',
    'ui.willLeak': 'saldrá sin enmascarar', 'ui.maskThis': ' se enmascare',
    'ui.outDecoded': 'Texto descifrado', 'ui.outPaste': 'Texto que se pegará', 'ui.outSend': 'Texto que se enviará',
    'ui.settings': 'Ajustes', 'ui.copyToClipboard': 'Copiar al portapapeles',
    'ui.sendRaw': 'Enviar sin enmascarar', 'ui.pasteRaw': 'Pegar tal cual', 'ui.cancel': 'Cancelar',
    'ui.maskPaste': 'Enmascarar y pegar', 'ui.maskSend': 'Enmascarar y enviar', 'ui.proceed': 'Continuar de todos modos',

    'toast.maskedSending': ' datos enmascarados, enviando',
    'toast.masked': ' datos enmascarados',
    'toast.undo': 'deshacer',
    'toast.readyPressEnter': 'El texto enmascarado está listo. Pulsa Intro para enviar',
    'toast.clickFieldFirst': 'Primero haz clic en un campo de texto',
    'toast.nothingFound': 'No se han encontrado datos personales en este campo',
    'toast.selectTextFirst': 'Primero selecciona el texto que quieres descifrar',
    'toast.noTokens': 'No hay tokens en el texto seleccionado',
    'toast.noMapping': 'Estos tokens no tienen equivalencia en esta sesión',
    'toast.copied': 'Copiado al portapapeles. El portapapeles es accesible a otras aplicaciones',

    'menu.maskField': 'Örtü: enmascarar este campo',
    'menu.decode': 'Örtü: descifrar los tokens de la selección',

    'popup.on': 'activo', 'popup.loading': 'Cargando…',
    'popup.language': 'Idioma', 'popup.onSend': 'Al enviar', 'popup.onPaste': 'Al pegar',
    'popup.scope': 'Alcance', 'popup.typingHints': 'Avisar también al escribir',
    'popup.siteOn': 'Activo en este sitio', 'popup.addSite': 'Añadir este sitio (pide permiso)',
    'popup.permissionDenied': 'Permiso denegado', 'popup.added': 'Añadido. Recarga la página',
    'popup.removeSite': 'Quitar este sitio (retira el permiso)', 'popup.removed': 'Quitado. Recarga la página',
    'popup.style': 'Estilo de enmascarado',
    'popup.compliance': 'Análisis de cumplimiento',
    'popup.complianceHint': 'No toca el texto; solo muestra qué obligaciones pueden surgir. El análisis se ejecuta íntegramente en tu dispositivo.',
    'popup.gdpr': 'Evaluación RGPD', 'popup.aiAct': 'Análisis del Reglamento de IA',
    'popup.professional': 'Uso profesional',
    'popup.professionalHint': 'Si está activo, cuentas como responsable del despliegue según el Reglamento de IA y se muestran las obligaciones del art. 26. Si no, se recuerda la exención de uso personal del art. 2(10).',
    'popup.auditLog': 'Mantener registro de auditoría',
    'popup.auditHint': 'Solo se guardan la hora, el sitio, el recuento por tipo de dato y los números de artículo. El texto y los valores nunca se registran.',
    'popup.exportJson': 'Descargar JSON', 'popup.exportCsv': 'Descargar CSV', 'popup.clearAudit': 'Borrar registro',
    'popup.deleted': 'Borrado', 'popup.records': ' registros', 'popup.noRecords': 'sin registros',
    'popup.try': 'Pruébalo', 'popup.tryPlaceholder': 'Escribe un texto para ver qué se detecta y cómo se enmascara.',
    'popup.fillSample': 'Rellenar texto de ejemplo', 'popup.clear': 'Limpiar',
    // ── Primer inicio ───────────────────────────────────────────────────────
    'wel.title': 'Te damos la bienvenida',
    'wel.next': 'Continuar', 'wel.back': 'Atrás', 'wel.finish': 'Empezar', 'wel.skip': 'Omitir',
    'wel.s1.title': '¿En qué idioma lo usarás?',
    'wel.s1.body': 'La interfaz y los avisos estarán en este idioma. Puedes cambiarlo después.',
    'wel.s2.title': '¿Cuánto hay que enmascarar?',
    'wel.s2.body': 'Un alcance más amplio protege más pero da más falsas alarmas. Equilibrado es la opción adecuada para la mayoría.',
    'wel.s3.title': 'Mira cómo funciona',
    'wel.s3.body': 'Puedes editar el texto de abajo. Lo que se enviaría a la IA aparece debajo.',
    'wel.s4.title': 'Todo listo',
    'wel.s4.body': 'Örtü ya está activo en los sitios de IA admitidos.',
    'wel.s4.send': 'Cuando pulses <kbd>Enter</kbd> o el botón de enviar, <b>el envío se detiene</b> y una ventana te muestra qué se va a enmascarar.',
    'wel.s4.pin': '<b>Fija</b> Örtü en la barra de herramientas: verás su estado de un vistazo y llegarás a los ajustes desde ahí.',
    'wel.s4.settings': 'El alcance, el idioma y el análisis de cumplimiento están en el <b>popup</b>; cámbialos cuando quieras.',
    'wel.s4.limits': 'Örtü se basa en reglas y diccionarios y no garantiza detectar todos los datos personales. Revisa la lista del panel antes de enviar.',
    'panel.note': 'Esta lista es lo que Örtü ha podido encontrar, no todos los datos personales del texto. Revísalo tú mismo antes de enviar.',
    'toast.writeFailed': 'No se pudo escribir el texto enmascarado en el campo — se detuvo el envío.',
    'toast.pasteFailed': 'No se pudo escribir el texto enmascarado en el campo. No se ha cambiado nada.',
    'toast.copyMasked': 'Copiar el texto enmascarado',
    'badge.siteOff': 'Örtü está desactivado en este sitio · activar',
    'badge.allOff': 'Örtü está desactivado · activar',
    'toast.turnedOn': 'La protección está activada.',
    'popup.sample': 'Mi cliente María García (DNI 12345678Z) vive en Calle Mallorca 182, ' +
        'Barcelona. Teléfono +34 612 345 678, correo maria.garcia@ejemplo.es, ' +
        'IBAN ES9121000418450200051332. Reclamamos 45.000 EUR en el expediente ' +
        '2024/1234.',
    'popup.nothingCaught': 'No se ha detectado nada con estos ajustes',
    'popup.widerWould': 'El alcance Todo también enmascararía: ',
    'popup.totalMasked': ' datos enmascarados', 'popup.clearMaps': 'Borrar el mapa de tokens',
    'popup.auditNote': 'Este registro no contiene texto ni valores de datos personales; solo tipos, recuentos y números de artículo.',

    // ── Uyum katmanı ────────────────────────────────────────────────────
    'comp.aiact': 'Reglamento de IA de la UE',
    'comp.art10suffix': ' — solo puede tratarse bajo la supervisión de las autoridades públicas o cuando lo autorice el Derecho de la Unión o de un Estado miembro.',
    'comp.art9suffix': ' — categoría especial de datos; su tratamiento está prohibido como regla general.',
    'comp.chapterV': 'Capítulo V',
    'comp.deployer': 'Obligaciones del responsable del despliegue',
    'comp.deployerText': ' — la supervisión humana, el registro y la idoneidad de los datos de entrada son responsabilidad tuya. Para el anexo III se aplican desde el 2 de diciembre de 2027 (Reglamento 2026/1744).',
    'comp.direct': ' directo(s)',
    'comp.evidence': '  · indicio: ',
    'comp.gdpr': 'RGPD',
    'comp.indirect': ' identificador(es) indirecto(s)',
    'comp.lvl.dusuk': 'bajo',
    'comp.lvl.kritik': 'crítico',
    'comp.lvl.orta': 'medio',
    'comp.lvl.seffaflik': 'transparencia',
    'comp.lvl.yasak': 'prohibido',
    'comp.lvl.yok': 'ninguno',
    'comp.lvl.yuksek': 'alto',
    'comp.note': 'Esta evaluación es una señal generada automáticamente, no asesoramiento jurídico. El texto no sale del navegador; el análisis se ejecuta íntegramente en local.',
    'comp.personalData': 'Datos personales',
    'comp.prohibitedPrefix': 'PROHIBIDO: ',
    'comp.sum.art10': 'RGPD art. 10 datos penales',
    'comp.sum.art9': 'RGPD art. 9 categoría especial',
    'comp.sum.highRisk': 'Reglamento de IA ámbito de alto riesgo',
    'comp.sum.personal': 'RGPD datos personales',
    'comp.sum.prohibited': 'Reglamento de IA art. 5 práctica PROHIBIDA',
    'comp.sum.transfer': 'transferencia internacional',
    'comp.sum.transparency': 'Reglamento de IA deber de transparencia',
    'comp.title': 'Evaluación de cumplimiento',
    'comp.transfer.dpf': ' está establecida en EE. UU. La decisión de adecuación del Marco de Privacidad de Datos UE-EE. UU. solo cubre a las organizaciones CERTIFICADAS en el marco; verifica la certificación en dataprivacyframework.gov. Sin ella se requieren las garantías del art. 46.',
    'comp.transfer.eu': ' está establecida en la UE/EEE: el régimen de transferencias del Capítulo V no se aplica.',
    'comp.transfer.none': ' no está cubierta por una decisión de adecuación. La transferencia requiere garantías del art. 46 (cláusulas contractuales tipo) y una evaluación de impacto de la transferencia.',
    'comp.rule.biometric-categorisation.hint': 'Inferir raza, religión, opinión política u orientación sexual a partir de datos biométricos está prohibido.',
    'comp.rule.biometric-categorisation.label': 'Categorización biométrica para inferencias sensibles',
    'comp.rule.biometric-id.hint': 'Los sistemas de identificación biométrica remota y de categorización biométrica son de alto riesgo.',
    'comp.rule.biometric-id.label': 'Identificación biométrica',
    'comp.rule.biometric.label': 'Datos biométricos',
    'comp.rule.chatbot-disclosure.hint': 'Los sistemas que interactúan con personas deben informar de que se está hablando con una IA.',
    'comp.rule.chatbot-disclosure.label': 'Aviso de interacción con una IA',
    'comp.rule.credit.hint': 'Evaluar la solvencia de personas físicas o generar una puntuación crediticia es de alto riesgo.',
    'comp.rule.credit.label': 'Solvencia crediticia',
    'comp.rule.criminal.label': 'Condenas e infracciones penales',
    'comp.rule.critical-infra.hint': 'El uso como componente de seguridad de infraestructuras críticas como agua, gas, electricidad o tráfico es de alto riesgo.',
    'comp.rule.critical-infra.label': 'Infraestructura crítica',
    'comp.rule.deepfake.hint': 'El contenido generado que se asemeje a una persona, objeto o hecho reales debe divulgarse como generado artificialmente.',
    'comp.rule.deepfake.label': 'Divulgación de ultrafalsificaciones',
    'comp.rule.education.hint': 'La admisión, la corrección de exámenes, la predicción de resultados de aprendizaje o la supervisión de exámenes son de alto riesgo.',
    'comp.rule.education.label': 'Educación y formación profesional',
    'comp.rule.emotion-work.hint': 'Inferir las emociones de trabajadores o estudiantes con IA está prohibido, salvo por motivos médicos o de seguridad.',
    'comp.rule.emotion-work.label': 'Reconocimiento de emociones en el trabajo o la escuela',
    'comp.rule.employment.hint': 'Usar IA en la contratación, el cribado de candidatos, los ascensos, los despidos o la evaluación del desempeño es de alto riesgo.',
    'comp.rule.employment.label': 'Empleo y gestión de trabajadores',
    'comp.rule.essential-services.hint': 'Evaluar el derecho a servicios públicos esenciales como prestaciones o ayudas es de alto riesgo.',
    'comp.rule.essential-services.label': 'Acceso a servicios públicos esenciales',
    'comp.rule.ethnic.label': 'Origen racial o étnico',
    'comp.rule.face-scraping.hint': 'Extraer imágenes faciales de internet o de cámaras de forma indiscriminada para crear una base de reconocimiento está prohibido.',
    'comp.rule.face-scraping.label': 'Extracción indiscriminada de imágenes faciales',
    'comp.rule.genetic.label': 'Datos genéticos',
    'comp.rule.health.label': 'Datos de salud',
    'comp.rule.insurance.hint': 'La evaluación de riesgos y la tarificación en seguros de vida y salud son de alto riesgo.',
    'comp.rule.insurance.label': 'Tarificación de seguros de salud y vida',
    'comp.rule.justice.hint': 'Asistir en decisiones judiciales o en la resolución de conflictos con IA es de alto riesgo.',
    'comp.rule.justice.label': 'Justicia y procesos democráticos',
    'comp.rule.law-enforcement.hint': 'Los usos policiales, como valorar pruebas o analizar el riesgo de víctimas y sospechosos, son de alto riesgo.',
    'comp.rule.law-enforcement.label': 'Actividades policiales',
    'comp.rule.manipulation.hint': 'Distorsionar el comportamiento mediante técnicas subliminales o explotando vulnerabilidades de edad, discapacidad o situación económica está prohibido.',
    'comp.rule.manipulation.label': 'Técnicas subliminales y explotación de vulnerabilidades',
    'comp.rule.migration.hint': 'Evaluar solicitudes de visado, asilo y control fronterizo es de alto riesgo.',
    'comp.rule.migration.label': 'Migración, asilo y control fronterizo',
    'comp.rule.political.label': 'Opinión política',
    'comp.rule.predictive-policing.hint': 'Predecir el riesgo de delinquir únicamente a partir de perfiles o rasgos de personalidad está prohibido.',
    'comp.rule.predictive-policing.label': 'Vigilancia predictiva basada en perfiles',
    'comp.rule.religion.label': 'Religión o creencias',
    'comp.rule.sexlife.label': 'Vida u orientación sexual',
    'comp.rule.social-scoring.hint': 'Puntuar a las personas por su comportamiento social y perjudicarlas en contextos no relacionados.',
    'comp.rule.social-scoring.label': 'Puntuación social',
    'comp.rule.synthetic-content.hint': 'El marcado legible por máquina corresponde al proveedor. Si publicas texto sobre asuntos de interés público, debes indicar que lo generó una IA, salvo que haya habido revisión humana y alguien asuma la responsabilidad editorial (art. 50(4)).',
    'comp.rule.synthetic-content.label': 'Marcado del contenido generado',
    'comp.rule.union.label': 'Afiliación sindical',

},

};

// ─── Çözücüler ──────────────────────────────────────────────────────────────

// Geçerli dil. Sıra: kullanıcının seçimi → tarayıcı dili → Türkçe.
// Tarayıcı dilinden tahmin yalnızca kullanıcı henüz seçim yapmadığında
// devreye giriyor; bir kez seçtiğinde seçimi her yerde geçerli.
function ortuPickLang(settings, navigatorLang) {
    const s = settings || {};
    if (s.lang && ORTU_STRINGS[s.lang]) return s.lang;
    const nav = String(navigatorLang || '').toLowerCase().slice(0, 2);
    if (ORTU_STRINGS[nav]) return nav;
    return 'tr';
}

// Dizeyi getirir. Eksik anahtarda Türkçeye düşer; hiç yoksa anahtarın
// kendisini döndürür ki eksik çeviri arayüzde boşluk değil görünür bir iz
// bıraksın.
function ortuT(key, lang) {
    const table = ORTU_STRINGS[lang] || ORTU_STRINGS.tr;
    if (Object.prototype.hasOwnProperty.call(table, key)) return table[key];
    if (Object.prototype.hasOwnProperty.call(ORTU_STRINGS.tr, key)) return ORTU_STRINGS.tr[key];
    return key;
}

// Varlık etiketlerini seçili dilde bir nesne olarak verir. Maskeleme motoru
// etiketleri bir nesne olarak aldığı için (ortuMask, ortuSummarize), motoru
// hiç değiştirmeden dil değiştirmenin yolu bu.
function ortuLabels(lang) {
    const out = {};
    const base = ORTU_STRINGS.tr;
    for (const k of Object.keys(base)) {
        if (k.indexOf('entity.') === 0) out[k.slice(7)] = ortuT(k, lang);
    }
    return out;
}

// Token adları. Etiketlerden ayrı bir tablo: token yalnızca A-Z, 0-9 ve _
// taşıyabilir (bazı modeller aksanlı yer tutucuyu bölüyor), etiket ise aksan ve
// boşluk içeriyor. Türkçede türün kendi kodu kullanılır, tabloya gerek yok.
const ORTU_TOKEN_ADLARI = {
    en: {
        KISI: 'PERSON', TC_KIMLIK: 'TURKISH_ID', VERGI_NO: 'TAX_ID', PASAPORT: 'PASSPORT',
        TELEFON: 'PHONE', EPOSTA: 'EMAIL', KREDI_KARTI: 'CARD', PLAKA: 'PLATE',
        IP_ADRESI: 'IP_ADDRESS', MAC_ADRESI: 'MAC_ADDRESS', ADRES: 'ADDRESS', YER: 'PLACE',
        KURUM: 'ORGANISATION', SAGLIK: 'HEALTH', DOSYA_NO: 'CASE_NO', URL: 'LINK',
        TARIH: 'DATE', TUTAR: 'AMOUNT', YAS: 'AGE', MESLEK: 'OCCUPATION',
    },
    es: {
        KISI: 'PERSONA', TC_KIMLIK: 'DNI_TURCO', VERGI_NO: 'NIF', PASAPORT: 'PASAPORTE',
        TELEFON: 'TELEFONO', EPOSTA: 'CORREO', KREDI_KARTI: 'TARJETA', PLAKA: 'MATRICULA',
        IP_ADRESI: 'DIRECCION_IP', MAC_ADRESI: 'DIRECCION_MAC', ADRES: 'DIRECCION', YER: 'LUGAR',
        KURUM: 'ORGANIZACION', SAGLIK: 'SALUD', DOSYA_NO: 'EXPEDIENTE', URL: 'ENLACE',
        TARIH: 'FECHA', TUTAR: 'IMPORTE', YAS: 'EDAD', MESLEK: 'PROFESION',
    },
};
const ortuTokenNames = (lang) => ORTU_TOKEN_ADLARI[lang] || {};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ORTU_LANGS, ORTU_STRINGS, ortuPickLang, ortuT, ortuLabels, ortuTokenNames };
}
