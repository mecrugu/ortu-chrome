# Örtü — Gizlilik Politikası

**Son güncelleme:** 31 Aralık 2026
**Sürüm:** 1.3.0

## Kısa cevap

Örtü hiçbir veri toplamaz, hiçbir yere göndermez ve hiçbir sunucusu yoktur.
Tüm işlem tarayıcınızın içinde gerçekleşir.

Bu politika, GDPR (AB 2016/679), Chrome Web Store Kullanıcı Verileri
Politikası ve Mozilla Eklenti Politikaları gözetilerek hazırlanmıştır. Chrome ve
Firefox sürümleri için aynen geçerlidir.

---

## 1. Veri sorumlusu

Örtü, geliştiricisi tarafından ücretsiz ve açık kaynak olarak sunulur.
İletişim: `ugurcembiricik@outlook.com`

Örtü, kullanıcılarının kişisel verilerini **işlemediği** için GDPR Art. 4(7)
anlamında bu veriler bakımından bir veri sorumlusu bulunmamaktadır. Eklenti
yalnızca kullanıcının kendi cihazında, kullanıcının kendi talimatıyla çalışan
bir araçtır.

## 2. Toplanan veriler

**Hiçbiri.** Örtü:

- Hiçbir ağ isteği yapmaz. Örtü'nün kendi kodunda `fetch`, `XMLHttpRequest`,
  `WebSocket`, `sendBeacon` veya benzeri hiçbir ağ çağrısı yoktur. Eklentinin
  sayfalarında dışarı bağlantı ayrıca bir güvenlik kuralıyla (`connect-src
  'none'`) kapalıdır; bunu tarayıcı uygular.
- Hiçbir analitik, telemetri, çökme raporu veya kullanım istatistiği göndermez.
- Hiçbir SDK veya uzak kaynak yüklemez. Paketin içinde tek bir üçüncü taraf
  kütüphane vardır: PDF dosyalarını okumak için Mozilla'nın açık kaynak
  `pdf.js`'i. Yalnızca belge sayfasında, sizin seçtiğiniz dosya için çalışır.
- Kullanıcı hesabı, kayıt veya oturum açma gerektirmez.
- Reklam göstermez ve reklam ağı içermez.

## 3. Cihazda saklanan veriler

Örtü'nün çalışması için cihazınızda saklanan şeyler şunlardır. Hiçbiri
cihazınızdan çıkmaz.

| Ne | Nerede | Ne kadar | Neden |
|---|---|---|---|
| Ayarlarınız (profil, modlar, site tercihleri, uyum anahtarları) | `chrome.storage.local` | Siz silene kadar | Eklentinin tercihlerinizi hatırlaması için |
| Maskelenen toplam veri sayısı (yalnızca bir sayı) | `chrome.storage.local` | Siz silene kadar | Popup'taki sayaç için |
| Token haritası (`[KISI_1]` → gerçek değer) | `chrome.storage.session` | Tarayıcı kapanınca silinir | Yapay zekanın cevabındaki token'ları çözebilmeniz için |
| Denetim kaydı (yalnızca açarsanız) | `chrome.storage.local` | Siz silene kadar, en fazla 2000 satır | Kurumsal uyum raporlaması için |

**Token haritası diske yazılmaz.** `chrome.storage.session` yalnızca bellekte
tutulur ve tarayıcı kapandığında kaybolur. Bir kopyası, açık olan yapay zeka
sekmesinin belleğinde (sayfanın erişemediği yalıtık alanda) durur ve sekme
kapanınca silinir; numaralamanın mesajlar arasında sürmesi için gereklidir. Popup'taki "Token haritasını sil"
düğmesiyle istediğiniz an elle de silebilirsiniz.

**Gizli pencereler.** Tarayıcı, siz izin vermedikçe Örtü'yü gizli pencerede
çalıştırmaz. İzin verirseniz gizli pencereden diske hiçbir şey yazılmaz: denetim
kaydı tutulmaz, sayaç artmaz. O pencerelerin token haritası bellekte ayrı tutulur ve
son gizli pencere kapanınca silinir. Yalnızca sizin bilerek değiştirdiğiniz ayarlar
(örneğin eklediğiniz bir site) saklanır.

**Denetim kaydı içerik barındırmaz.** Varsayılan olarak kapalıdır. Açarsanız
yalnızca şunlar saklanır: zaman damgası, site adı, sağlayıcı adı, işlem türü
(gönderim/yapıştırma), tespit edilen veri **türleri ve sayıları**, GDPR ve
AI Act madde numaraları. Metninizin kendisi, tespit edilen değerler veya
yapay zekanın cevabı **hiçbir zaman** kaydedilmez. Bu kısıt otomatik testle
doğrulanmaktadır (`test-compliance.js` → "DENETİM KAYDI hiçbir gerçek değer
içermiyor").

## 4. Okunan ancak saklanmayan veriler

Örtü'nün çalışabilmesi için, desteklenen yapay zeka sitelerinde yazdığınız ve
yapıştırdığınız metni **o an** okuması gerekir. Bu okuma:

- Yalnızca bellekte, yalnızca o işlem süresince gerçekleşir.
- Sonuç hiçbir yere yazılmaz ve hiçbir yere gönderilmez.
- Yalnızca manifest'te listelenen sitelerde ve sizin eklediğiniz sitelerde olur.

**Belge sayfası.** Popup'taki "Belge maskele" sayfasına bir Word, PDF ya da metin
dosyası bırakırsanız Örtü o dosyayı okur ve maskeli bir kopya üretir. Dosyanın
kendisi, adı ve metni yalnızca o sekmenin belleğinde durur; sekme kapanınca
silinir. Kalan tek şey token haritasıdır (bkz. 3. bölüm). Örtü bilgisayarınızdaki
başka hiçbir dosyaya erişemez; yalnızca sizin bıraktığınızı okur.

## 5. İzinler ve gerekçeleri

| İzin | Neden gerekli |
|---|---|
| `storage` | Ayarlarınızı ve oturumluk token haritasını saklamak |
| `contextMenus` | Sağ tık menüsüne "Alanı maskele" ve "Token'ları çöz" eklemek |
| `activeTab` | Eklenti düğmesine bastığınızda açık sekmenin adresini okuyup o sitede korunup korunmadığınızı söylemek |
| `scripting` | Sizin elle eklediğiniz ek sitelere içerik betiği kaydetmek |
| Site erişimi (12 yapay zeka sitesi) | Metni gönderilmeden önce denetlemek |
| `optional_host_permissions` | Yalnızca siz "Bu siteyi ekle" dediğinizde, o an izin istemek |

Örtü kurulumda `<all_urls>` **istemez**; yukarıdaki 12 site dışında hiçbir
yere erişimi yoktur. Listede olmayan bir site eklemek isterseniz, eklentinin
isteğe bağlı izin deseni (`https://*/*`) üzerinden izin **o anda, sizin
tıklamanızla ve yalnızca o site için** istenir. Siz bir site eklemediğiniz
sürece bu desenin hiçbir etkisi yoktur; eklediğiniz siteleri popup'tan
geri alabilirsiniz.

## 6. Üçüncü taraflarla paylaşım

Yoktur. Paylaşılacak veri yoktur.

Not: Örtü'yü kullandığınız yapay zeka hizmetleri (OpenAI, Anthropic, Google
vb.) kendi gizlilik politikalarına tabidir. Örtü'nün amacı tam olarak bu
hizmetlere giden kişisel veriyi azaltmaktır, ancak Örtü o hizmetlerin veri
işleme uygulamalarını kontrol edemez.

## 7. GDPR kapsamındaki haklarınız

Örtü kişisel verinizi işlemediği için Art. 15–22 kapsamındaki hakların
kullanılmasını gerektiren bir işleme faaliyeti bulunmamaktadır. Cihazınızda
saklanan tüm veriler zaten sizin kontrolünüzdedir:

- **Erişim:** Popup'tan denetim kaydını JSON/CSV olarak indirin. Depodaki her şeyi
  görmek için Chrome'da `chrome://extensions` → Örtü → "Service worker",
  Firefox'ta `about:debugging` → Örtü → "İncele".
- **Silme:** Popup'tan "Token haritasını sil" ve "Kaydı sil"; ya da eklentiyi
  kaldırmak tüm verileri siler.
- **Taşınabilirlik:** Denetim kaydı JSON ve CSV olarak dışa aktarılabilir.

Yine de bir talebiniz veya şikâyetiniz olursa yukarıdaki adresten
ulaşabilirsiniz. AB'de ikamet ediyorsanız kendi ülkenizin veri koruma
otoritesine şikâyette bulunma hakkınız saklıdır.

## 8. Çocuklar

Örtü çocuklara yönelik değildir ve yaş bilgisi dahil hiçbir veri toplamaz.

## 9. Uyum taraması hakkında

Örtü'nün GDPR ve AB Yapay Zeka Yasası tarama modülleri **varsayılan olarak
kapalıdır** ve açıldığında da tamamen cihaz içinde çalışır. Ürettikleri
değerlendirmeler otomatik işaretlerdir, **hukuki görüş değildir** ve hukuki
danışmanlık yerine geçmez.

## 10. Örtü neyi vaat etmez

Bu bölüm, aracın ne yapamadığını açıkça söylemek içindir. Bir gizlilik
aracının en tehlikeli hatası, koruduğundan fazlasını koruduğunu
düşündürmektir.

**Her kişisel veriyi yakalamayı garanti etmez.** Tespit motoru kural ve
sözlük tabanlıdır; yapay zeka kullanmaz. Sözlükte olmayan bir ad,
alışılmadık biçimde yazılmış bir numara, ya da kimseyi doğrudan adıyla
anmayan ama bağlamdan tanınabilir kılan bir anlatı **yakalanmayabilir**.
Panelde gördüğünüz liste nihai değildir; gönderimden önce metni kendiniz
de gözden geçirin.

**Maskelemek anonimleştirmek değildir.** Jetonlama (`[KISI_1]`) GDPR
anlamında takma adlaştırmadır, anonimleştirme değil (Art. 4(5), Gerekçe
26). Takma adlaştırılmış veri **hâlâ kişisel veridir**. Adlar maskeli
olsa bile olayın kendisi — tarih, yer, hastalık, dosya içeriği — kişiyi
tanınabilir kılabilir. Örtü'den geçmiş bir metni "artık kişisel veri
değil" sayarak işlemeyin.

**Uyum sağlamaz, uyum taraması yapar.** GDPR ve AI Act modüllerinin
ürettiği değerlendirmeler otomatik işaretlerdir; hukuki görüş değildir,
hukuki danışmanlık yerine geçmez ve herhangi bir mevzuata uygunluğu
garanti etmez.

**Mesleki yükümlülüklerinizi ortadan kaldırmaz.** Avukat, hekim, mali
müşavir gibi sır saklama yükümlülüğü altındaki kullanıcılar bakımından
Örtü kullanmak, müvekkil ya da hasta verisini üçüncü taraf bir yapay zeka
hizmetine aktarmanın hukuka uygun olduğu anlamına gelmez. Bu
değerlendirme kullanıcıya aittir.

**Kapsam dışında kalanlar.** Bir yapay zeka sitesine doğrudan yüklediğiniz
dosyalar (önce belge sayfasında maskelemeniz gerekir), sürükle bırak ile aktarılan metin, iframe içindeki editörler ve
desteklenmeyen siteler denetlenmez. Jeton haritası tarayıcınızda tutulur;
jetonları gerçek değerlere çevirdiğinizde elinizdeki metin yeniden
kişisel veridir.

**Kullanıcının sorumluluğu.** Örtü "olduğu gibi", garanti verilmeksizin
sunulan ücretsiz ve açık kaynak bir araçtır. Hangi verinin paylaşılacağına
son kararı kullanıcı verir.

## 11. Değişiklikler

Bu politikada yapılan değişiklikler `CHANGELOG.md` içinde sürüm numarasıyla
birlikte duyurulur. Veri işleme uygulamasında esasa ilişkin bir değişiklik
olursa (ki planlanmamaktadır), eklenti güncellemesinde açıkça belirtilir.
