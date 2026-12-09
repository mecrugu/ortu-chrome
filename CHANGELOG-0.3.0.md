## 0.3.0 — Uyum katmanı

### Eklenenler
- **GDPR değerlendirmesi** (varsayılan kapalı). Tespit edilen her veri türü
  Art. 4(1) anlamında doğrudan/dolaylı tanımlayıcı olarak sınıflandırılıyor;
  Art. 9 özel nitelikli veri ve Art. 10 ceza verisi konu taramasıyla
  işaretleniyor; alıcı sağlayıcının kurulu olduğu ülkeye göre Bölüm V aktarım
  değerlendirmesi yapılıyor (AB içi / AB-ABD Veri Gizliliği Çerçevesi /
  yeterlilik kararı yok).
- **AB Yapay Zeka Yasası taraması** (varsayılan kapalı). Art. 5 yasak
  uygulamalar, Annex III yüksek riskli kullanım alanları ve Art. 50 şeffaflık
  yükümlülükleri taranıyor; GPAI sağlayıcısı ve kullanıcının dağıtıcı
  (deployer) rolü değerlendiriliyor.
- **Mesleki kullanım anahtarı.** Açıkken AI Act'te dağıtıcı sayılıyor ve
  Art. 26 yükümlülükleri gösteriliyor; kapalıyken Art. 2(10) kişisel kullanım
  istisnası hatırlatılıyor.
- **Denetim kaydı** (varsayılan kapalı). İçerik barındırmayan, JSON ve CSV
  olarak dışa aktarılabilen kurumsal kayıt. Yalnızca zaman, site, sağlayıcı,
  veri türü sayıları ve madde numaraları tutuluyor.
- **PRIVACY.md** ve **STORE-LISTING.md**: gizlilik politikası ve Chrome Web
  Store gizlilik formu metinleri.

- **Arayüz dili seçilebilir: Türkçe, İngilizce, İspanyolca.** Popup'ın en
  üstünde bir seçici var. Çeviri yalnızca arayüzü kapsar: tespit sözlükleri
  ve uyum ipuçları veri olarak kalır, maskeleme motoru değişmez.
  Varlık etiketleri de seçili dilde görünür, dolayısıyla `<Kişi>` stili
  İngilizcede `<Person>`, İspanyolcada `<Persona>` üretir.
- Eklentinin mağaza adı ve açıklaması `_locales` altında üç dilde. Bunlar
  Chrome tarafından okunduğu için çalışma anında değişmez; tarayıcı dilini
  izlerler.

### Davranış değişiklikleri
- Panel artık kişisel veri olmasa bile açılabiliyor: Art. 5 yasak uygulaması
  veya Annex III yüksek riskli kullanım tespit edilirse gönderim duruyor.
  Maskelenecek bir şey yoksa düğmeler "Vazgeç" / "Yine de devam et" oluyor.
- Yasak uygulama tespitinde otomatik mod devre dışı kalıyor; karar
  kullanıcıya bırakılıyor ve onay düğmesi vurgusuz çiziliyor.
- Otomatik modda uyum bulgusu varsa bildirim metninde özetleniyor.
- Dil hiç seçilmemişse tarayıcı dilinden tahmin edilir (tr/en/es dışındaki
  diller Türkçeye düşer). Bir kez seçildiğinde seçim her yerde geçerlidir.
- Gönder düğmesi tanıma, İspanyolca arayüzlerdeki "enviar" etiketini de
  yakalıyor.

- **İspanyolca ipuçları.** Uyum taraması artık Türkçe, İngilizce ve
  İspanyolca çalışıyor (129 İspanyolca ipucu, 28 kuralın tamamına dağıtılmış).

### Düzeltmeler
- Uyum taraması Türkçe eklerden ve şapkasız yazımdan etkilenmiyor:
  "özgeçmişleri ele" ve "ozgecmisleri ele" aynı kalıba düşüyor. Aynı katlama
  İspanyolca aksanları da kapsıyor: "diagnóstico" = "diagnostico".
- İpucu kelimeleri arasına en fazla iki kısa kelime girebiliyor. Üç dilde de
  araya belirteç ve edat giriyordu: "filtra ESTOS currículums",
  "clasifica A LOS candidatos".

- Sağ tık menüsü başlıkları ve popup'ın büyük harfli başlıkları artık
  seçili dilin yazım kurallarına uyuyor (Türkçe `lang` değeri İngilizce
  "compliance" sözcüğünü "COMPLİANCE" yapıyordu).

### Notlar
- Üç modül de varsayılan olarak KAPALI. Hiçbiri açılmadığında eklentinin
  davranışı 0.2.0 ile birebir aynı.
- Uyum motoru (`engine/compliance.js`) maskeleme motorundan bağımsız; metne
  dokunmaz, DOM ve chrome.* API'leri kullanmaz, node içinde test edilir.
