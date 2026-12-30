# Örtü — Chrome ve Firefox eklentisi

[English](README.md) · **Türkçe**

Yapay zeka sitelerine **yazdığın ve yapıştırdığın kişisel verileri, tarayıcıdan
çıkmadan** maskeler. Bütün analiz sayfanın içinde, yerelde çalışır: **ağ isteği
yok**, hiçbir şey sunucuya gitmez.

![Örtü gönderim kontrolü](docs/panel-tr.png)

Gönder'e bastığında gönderim durur, ne yakalandığını ve yapay zekaya tam olarak
hangi metnin gideceğini gösterir. Her maddeyi tek tek açıp kapatabilirsin.

**[Son sürümü indir](https://github.com/mecrugu/ortu-chrome/releases/latest)**

**Belgeler de:** eklentideki **Belge maskele** sayfasına Word, PDF ya da metin dosyanı
bırak, maskeli kopyayı indir, istediğin yapay zekaya yükle. Cevabı aynı sayfada
gerçek isimlere çevir. Claude masaüstü kullanıyorsan [Örtü Belge](belge/README.md)
aynı işi sohbetten ayrılmadan yapar.

- **Üç dil** — arayüz ve tespit Türkçe, İngilizce, İspanyolca. Çalışma anında
  değişir, tarayıcı diline bağlı değil.
- **24 veri türü** — TC kimlik, IBAN, kredi kartı, telefon, e-posta, pasaport,
  plaka, İspanyol DNI/NIE, Birleşik Krallık NIN, ABD SSN (hepsi sağlamalı);
  ayrıca kişi, kurum, adres, yer, sağlık verisi, dosya numarası.
- **Geri çevrilebilir** — cevaptaki `[KISI_1]` gibi jetonları tek tıkla gerçek
  değerlere çevirirsin. Jeton haritası yalnızca bellekte, tarayıcı kapanınca
  silinir.
- **İsteğe bağlı uyum taraması** — GDPR ve AB Yapay Zeka Yasası için 31 kural.
  Varsayılan olarak kapalı.
- **302 otomatik test** — birim, DOM, değişmez ve rastgele üreteç testleri;
  ayrıca gerçek ProseMirror, Lexical ve Quill editörleriyle uçtan uca koşum.

> **Durum:** v1.3.0. Chrome Web Store'a ve addons.mozilla.org'a henüz yüklenmedi, elle
> kurulur. Aşağıdaki **Bilinen sınırlar** bölümünü okumadan güvenme:
> tespit kural ve sözlük tabanlı, her kişisel veriyi yakalamayı garanti etmez.
>
> Gizlilik politikası: <https://mecrugu.github.io/ortu-chrome/> (TR / EN / ES)

Bu depo [perde-chrome](https://github.com/ersancetin/perde-chrome) mimarisi örnek
alınarak sıfırdan kuruldu. Kod, motor ve sözlükler bu depoya ait; ortak olan
yaklaşım: iki koruma noktası, saf karar katmanı ve kapalı shadow DOM.

## İki koruma noktası

Verinin dışarı çıkabileceği iki an var. İkisi ayrı ayrı ayarlanır; popup açılınca
ilk cümle, bu sitede hangisinin açık olduğunu söyler.

### 1. Gönderim koruması (en önemlisi)

`Enter`'a bastığında veya gönder düğmesine tıkladığında gönderim durur ve mesajının
üstüne bir kart serilir:

```
 4 veri örtülü gidecek, 1 veri açık.        Gerçek metni göster   Liste   ✕

 Müvekkilim [KISI_1] (TC [TC_KIMLIK_1]), [ADRES_1] adresinde oturuyor.
 IBAN [IBAN_1], tel 0532 123 45 67

 Kelimeye tıkla, aç ya da ört.
 Örtü her şeyi yakalamaz, sen de oku.
                        Ayarlar   Olduğu gibi gönder   Maskele ve gönder
```

Yukarıdaki veriler kurgusaldır.

Karttaki metin, yapay zekâya tam olarak ne ulaşacağıdır. Bulunan her kelime bir
düğme: üstüne gelince örtü kalkar ve altındaki gerçek değer görünür, tıklayınca o
değer açılır ya da yeniden örtülür. Örtülü kelimenin altında mavi bir dikiş çizgisi
var; açık gidecek olan sarı ve çizgisizdir. **Liste** aynı değerleri alt alta gösterir,
uzun metinde kendiliğinden açılır. Kart, sitenin açık ya da koyu görünümüne uyar.

**Neden gönderim anı?** Elle yazdığın veri yalnızca buradan geçer ve veri tam o
an gerçekten dışarı çıkar. Alternatifi, yazarken metni anında yeniden yazmaktı;
o yol imleci kaydırıyor ve ProseMirror/Lexical gibi editörlerin durumunu bozuyor.
Gönderim anında durdurmak hem daha güvenli (denetlenmeden hiçbir şey çıkamaz)
hem daha az müdahaleci (yazarken hiç karışılmaz).

| Mod | Davranış |
| --- | --- |
| **Önce sor** *(varsayılan)* | Gönderim durur, kartta onaylarsın. En güvenli. |
| **Otomatik** | Sormadan maskeler ve gönderir, köşede kısa bildirim çıkar. |
| **Kapalı** | Gönderime karışılmaz. |

Karttaki **Ayarlar** düğmesi maskeleme stilini **kartın içinde** açar;
değişiklik metne anında yansır. Sayfadan ayrılmak
gerekmiyor.

### 2. Yapıştırma koruması

`paste` olayı yakalanır, panodaki metin **sayfaya girmeden** analiz edilir.
Kişisel veri varsa yapıştırma durur ve aynı kart açılır.
Modlar: **Önce sor** (varsayılan) · **Sessiz** (sormadan maskeler, "geri al"
çıkar) · **Kapalı**.

### Ayrıca

- **Yazarken rozet.** Elle yazdığın metni arka planda tarar (600 ms gecikmeyle)
  ve alanın kenarında `3 veri: Kişi, TC Kimlik` gibi bir rozet gösterir. Metne
  dokunmaz. Tıklayınca kart açılır.
- **Sağ tık menüsü.** Bir alana sağ tıklayıp *Örtü: bu alanı maskele*, ya da
  seçili metne sağ tıklayıp *Örtü: token'ları çöz*. Aynı işler `Alt`+`Shift`+`M`
  ve `Alt`+`Shift`+`D` kısayollarıyla da yapılır.
- **Cevabı geri çözme.** Varsayılan stil geri çevrilebilir token üretir
  (`[KISI_1]`). Yapay zekânın cevabını seçip `Alt`+`Shift`+`D` dersen gerçek
  değerlere döner. Veri dışarı çıkmaz ama cevap okunur kalır.
- **"Dene" alanı.** Popup'ta metni yaz (ya da *Örnek metin doldur*). Mevcut
  ayarlarla neyin yakalandığını, maskeli halini ve daha geniş bir kapsamın ne
  ekleyeceğini gösterir. "Neden maskelemedi?" sorusunun cevabı burada.
- **Koruma kapalıyken.** Bulunduğun sitede Örtü kapalıysa, yazmaya başlayınca
  sayfa başına bir kez sönük bir rozet bunu söyler — `Örtü bu sitede kapalı ·
  aç` — ve tıklayınca koruma geri açılır. Sessizlik "bir şey bulunamadı"
  demeli, "kimse bakmadı" değil.
- **İlk açılış.** Kurulumda dört adımlık bir tanıtım: dil, kapsam, canlı deneme
  ve nerede ne olduğu. Yalnızca sıfırdan kurulumda açılır.

## Kurulum

### Chrome, Edge ve diğer Chromium tarayıcılar

Hazır paketle:

1. [Son sürümden](https://github.com/mecrugu/ortu-chrome/releases/latest) `ortu-1.3.0.zip` dosyasını indir ve aç.
2. Chrome'da `chrome://extensions` sayfasını aç, sağ üstten **Geliştirici modu**nu
   etkinleştir.
3. **Paketlenmemiş öğe yükle** de ve açtığın klasörü seç. Klasörü silme, Chrome
   eklentiyi oradan çalıştırır.

Kaynaktan:

```
git clone https://github.com/mecrugu/ortu-chrome.git
cd ortu-chrome
npm test          # beş takımda 242 test, bağımlılık yok
```

Chrome'da: `chrome://extensions` → **Geliştirici modu** aç → **Paketlenmemiş öğe
yükle** → bu klasörü seç. Build adımı yok; `engine/` ve `icons/` depoda hazır.

### Firefox (142 ve sonrası)

Firefox yalnızca Mozilla'nın imzaladığı eklentileri kalıcı kurar. Örtü
addons.mozilla.org'da onaylanana kadar geçici olarak denenebilir:

1. [Son sürümden](https://github.com/mecrugu/ortu-chrome/releases/latest) `ortu-firefox-1.3.0.zip` dosyasını indir.
2. `about:debugging#/runtime/this-firefox` sayfasını aç, **Geçici eklenti yükle** de.
3. Zip dosyasını seç. Firefox kapanınca eklenti kalkar.

Firefox'ta bir eklentinin siteye erişimini istediğin an kapatabilirsin. Desteklenen bir
sitede kapalıysa popup orada hiçbir şeyin denetlenmediğini söyler ve izni geri açmayı
önerir.

### Gizli pencereler

Tarayıcılar, sen izin verene kadar eklentileri gizli pencerede çalıştırmaz. Firefox'ta
`about:addons` → Örtü → **Gizli pencerelerde çalıştır**, Chrome'da `chrome://extensions` →
Örtü → **Ayrıntılar** → **Gizli modda izin ver**. Örtü gizli pencereden diske hiçbir şey
yazmaz: ne denetim kaydı ne sayaç. O pencerelerin token haritası bellekte ayrı durur ve
son gizli pencere kapanınca silinir.

### Tor Browser

Örtü'nün Tor sürümü yok ve Tor Browser'a kurulması önerilmez. Tor Projesi eklenti
kurulmamasını öneriyor, çünkü eklentiler seni diğer kullanıcılardan ayırt edilebilir
kılabilir. Metni normal tarayıcında Örtü'nün belge sayfasında maskele, Tor Browser'a
yalnızca maskeli metni yapıştır.

### Paketleri üretmek

İkonları yeniden üretmek için `npm run icons` (bağımlılık gerekmez, PNG elle
kodlanır).

`npm run package`, Chrome için `ortu-<sürüm>.zip`, Firefox için `ortu-firefox-<sürüm>.zip`
üretir. Kod aynı; yalnızca manifest farklı ve Chrome'unkinden üretiliyor. İkisi de
yalnızca eklentinin çalışması için gereken dosyaları taşır: 41 dosya, ~710 KB (çoğu PDF
okuyucu).
Testler, araçlar, changelog'lar ve `docs/` dışarıda kalır.

## Ayarlar

| Ayar | Seçenekler | Varsayılan |
| --- | --- | --- |
| **Dil** | Türkçe · English · Español | tarayıcı dili |
| **Gönderirken** | Önce sor · Otomatik · Kapalı | Önce sor |
| **Yapıştırınca** | Önce sor · Sessiz · Kapalı | Önce sor |
| **Kapsam** | Dar · Dengeli · Tümü | Dengeli |
| **Maskeleme stili** | `[KISI_1]` · `<Kişi>` · `****` | `[KISI_1]` |
| **Yazarken de uyar** | açık / kapalı | açık |
| **GDPR taraması** | açık / kapalı | kapalı |
| **AI Act taraması** | açık / kapalı | kapalı |
| **Denetim kaydı** | açık / kapalı | kapalı |
| **Site** | site site açılıp kapatılabilir | hepsi açık |

### Kapsam profilleri

Kapsam **artan** sırada: `dar ⊂ dengeli ⊂ tumu`. Bir test bu içerme ilişkisini
denetliyor. Profil adı kapsamı dürüst anlatmalı; bir gizlilik aracında isim,
korumayı olduğundan geniş göstermemeli — bu yüzden en dar profilin adı "Dar",
"Güvenli" değil.

- **Dar** — yalnızca biçiminden tanınan kesin kimliklendiriciler: TC, vergi no,
  pasaport, telefon, e-posta, IBAN, kart, plaka, IP, MAC, DNI/NIE, NIN, SSN.
  **İsim, adres ve kurum maskelenmez.**
- **Dengeli** *(varsayılan)* — dar profildeki her şey, ayrıca kişi adı, kurum,
  yer, adres, sağlık verisi ve dosya numarası.
- **Tümü** — hepsi. Bağlantı, tarih, tutar, meslek, yaş dahil. En kapsamlı ama en
  çok yanlış alarm veren seçenek.

Dengeli profilin dışarıda bıraktığı iki grup: `URL`/`TARIH` (genel metinde
sürekli tetiklenir, tek başına kimseyi işaret etmez) ve zayıf niteleyiciler
`YAS`/`MESLEK`/`TUTAR`.

## Uyum taraması (isteğe bağlı)

İki modül, **ikisi de varsayılan olarak kapalı**, açıldığında da tamamen cihaz
içinde çalışıyor:

- **GDPR** — yakalanan veriyi doğrudan ya da dolaylı tanımlayıcı olarak
  sınıflandırır (Art. 4(1)), özel nitelikli verileri (Art. 9(1)) ve ceza
  mahkûmiyeti verisini (Art. 10) işaretler, ve gönderdiğin sağlayıcı için
  aktarım dayanağını söyler (Bölüm V, AB–ABD Veri Gizliliği Çerçevesi yeterlilik
  kararı, Art. 46 güvenceleri). Art. 9 için düz cümleleri de tanır ("Daniel has
  diabetes", "es delegada sindical"), ama yalnızca metin belirli bir kişiden söz
  ediyorsa; "What is diabetes?" uyarı üretmez.
- **AB Yapay Zeka Yasası** — Art. 5(1)'deki bütün yasaklar (Aralık 2026'da
  Tüzük (AB) 2026/1744 ile eklenen ikisi dahil), 10 yüksek riskli alan
  (Ek III), 3 şeffaflık yükümlülüğü (Art. 50) ve dağıtıcı yükümlülükleri
  (Art. 26). Toplam 31 kural, üç dilde 494 ipucuyla eşleşiyor. Yasaklı bir
  uygulamada kart dolu "devam et" düğmesi sunmaz.

Bu modüllerin ürettiği değerlendirmeler otomatik işaretlerdir. **Hukuki görüş
değildir**, hukuki danışmanlık yerine geçmez ve herhangi bir mevzuata uygunluğu
garanti etmez.

Kurumsal kullanım için bir de **denetim kaydı** var, o da varsayılan olarak
kapalı. Yalnızca zaman, site, sağlayıcı, işlem türü, tespit edilen veri
*türleri ve sayıları* ve madde numaraları kaydedilir. Metnin kendisi ve tespit
edilen değerler hiçbir zaman yazılmaz; bunu bir test denetliyor.

## Hangi sitelerde çalışır

`chatgpt.com`, `chat.openai.com`, `claude.ai`, `gemini.google.com`,
`aistudio.google.com`, `copilot.microsoft.com`, `perplexity.ai`, `grok.com`,
`chat.mistral.ai`, `chat.deepseek.com`, `huggingface.co/chat`.

Bilerek `<all_urls>` istenmiyor ve bir test bunu denetliyor. Sebep sadece mağaza
incelemesi değil: kullanıcının kendi bankasında yazdığı veriyi maskelemek
anlamsız, çünkü veri zaten ait olduğu yere gidiyor. Eklentinin tezi şu: veriyi
**üçüncü taraf bir yapay zekâya** taşırken koru.

Başka site eklemek istersen izin çalışma anında istenir ve content script o
origin için dinamik kaydedilir (`chrome.storage.local` → `extraSites`).

## Gizlilik

- Bütün analiz yerelde çalışır. **Ağ isteği yok** — bir test Örtü'nün kendi
  dosyalarında `fetch`/`XMLHttpRequest`/`WebSocket`/`EventSource`/`sendBeacon`
  olmadığını denetliyor. Eklentinin sayfalarında dışarı bağlantı ayrıca
  `connect-src 'none'` ile kapalı; bunu tarayıcı uygular.
- Tek üçüncü taraf kod, PDF okumak için `vendor/pdfjs/` (Mozilla pdf.js 5.4.624,
  Apache-2.0, değiştirilmeden). Yalnızca belge sayfasında yükleniyor. İki yazı
  tipi, Atkinson Hyperlegible Next ve Source Serif 4 (SIL OFL 1.1), Latin
  harfleriyle sınırlanmış hâlde pakette; hiçbir yazı tipi indirilmiyor ve
  gezdiğin sitelere hiçbir dosya açılmıyor.
- Token → gerçek değer haritası `chrome.storage.session` içinde tutulur:
  **yalnızca bellekte**, diske yazılmaz, tarayıcı kapanınca silinir, popup'tan
  temizlenebilir. Gizli pencerelerin haritası ayrıdır, son gizli pencere kapanınca
  silinir; kalıcı depoya hiçbir şey bırakmaz.
- Kalıcı depoda (`chrome.storage.local`) yalnızca `settings`, `maskedTotal`,
  `extraSites` ve isteğe bağlı `auditLog` var. Bir test başka anahtar
  yazılmadığını denetliyor. Sayaç yalnızca *kaç veri maskelendi* toplamını
  tutar, içerik saklanmaz.
- Şifre alanlarına (`input[type=password]`) hiç dokunulmaz.
- Panel **kapalı** shadow root içinde (`mode: 'closed'`). Content script'ler
  yalıtık dünyada çalıştığı için sayfa `attachShadow`'u ele geçiremiyor; kapalı
  root, sayfanın panelde görünen kişisel veriyi okumasını gerçekten engelliyor.
- Hiçbir kaynak dosya konsola yazmıyor; konsol kişisel verinin en kolay sızdığı
  yer ve bunu da bir test denetliyor.
- **Tek istisna:** çözülmüş metni panoya kopyalama. Bunu sen istiyorsun ve
  gereklidir, ama pano başka uygulamalara açıktır; ortak bilgisayarda dikkat.

Politikanın tamamı, üç dilde: <https://mecrugu.github.io/ortu-chrome/>

## Bilinen sınırlar

- **Tespit eksik kalabilir.** Motor kural ve sözlük tabanlı, yapay zeka
  kullanmıyor. On bir topluluktan, listelere bakmadan yazılmış 110 adla ölçtük:
  kişiyi gösteren bir ifadenin yanında ("Kiracı …", "… ile görüştüm") %98'i, böyle
  bir ipucu olmayan cümlede %77'si yakalandı. Kaçanlar sonradan eklendi ama
  benzerleri yine kaçacak ve **kaçan bir kimliklendirici yine sızar**. Karttaki
  metni kendin de oku.
  Panelde bu uyarı kullanıcıya da gösteriliyor.
- **Maskelemek anonimleştirmek değildir.** Jetonlama GDPR anlamında takma
  adlaştırmadır (Art. 4(5), Gerekçe 26), yani çıkan metin hâlâ kişisel veri
  olabilir. İsimler maskeli olsa bile olayın anlatısı kişiyi tanınabilir
  kılabilir. Bu araç hiçbir mevzuata uyumu garanti etmez.
- **Mesleki yükümlülüklerini ortadan kaldırmaz.** Sır saklama yükümlülüğü
  altındaki biri için Örtü kullanmak, müvekkil verisini üçüncü taraf bir yapay
  zeka hizmetine aktarmanın hukuka uygun olduğu anlamına gelmez. Bu
  değerlendirme kullanıcıya aittir.
- **Olay yakalama `window` üzerinde ve capture fazında; content script
  `document_start` ile yükleniyor.** ChatGPT gibi editörler Enter'ı `window` +
  capture fazında yakalayıp `stopImmediatePropagation` çağırıyor; dinleyici
  `document` üzerinde olduğunda sıra hiç gelmiyor ve mesaj maskelenmeden gidiyor.
  Aynı hedef ve fazda sıralama kayıt sırasına göre olduğu için sayfanın kendi
  betiğinden önce kaydolmak gerekiyor.
- **Gönderim koruması Enter ve tanıdığı gönder düğmelerini kapsar.** Düğme
  eşleştirmesi `data-testid`, `aria-label` ve `type=submit` kalıplarına bakar;
  tanımadığı düğmeye karışmaz. Bir site arayüzünü değiştirirse o yol atlanabilir,
  bu yüzden Enter yolu birincil.
- **Gönderim yeniden tetiklenemezse mesaj gitmez, kaybolmaz.** Maskeli metin
  alanda hazır bekler ve "göndermek için Enter'a bas" bildirimi çıkar. Analiz
  `preventDefault`'tan önce çalışır: metin temizse veya motor hata verirse
  gönderim hiç kesilmez. Kullanıcının mesajını rehin almıyoruz.
- **Zengin metin kaybolur.** Yapıştırma `text/plain` olarak yeniden yazıldığı
  için biçimlendirme düşer.
- **Metin yazma doğrulanıyor, sessizce başarısız olmuyor.** Zengin editörlerde
  `insertHTML`, sonra `insertText`, sonra düz alanlarda native setter deneniyor;
  her denemeden sonra alan geri okunup doğrulanıyor. Hiçbiri tutmazsa gönderim
  **başlatılmıyor** ve kullanıcı uyarılıyor. Bu, v0.4.1'de Lexical'da bulunan
  sessiz sızıntının ardından eklendi: `execCommand('insertText')` boşluk içeren
  metinde Lexical'da düşüyor, komut `true` dönüyor ama DOM değişmiyordu.
- **Sürükle bırak yakalanmıyor.** Yalnızca `paste` denetlenir, `drop` denetlenmez.
- **Yalnızca üst çerçeve.** `all_frames: false`, iframe içindeki editörler kapsam
  dışı.
- **Sohbete eklediğin dosya durdurulmaz.** Örtü siteye doğrudan yüklenen belgeye
  karışmaz. Önce belge sayfasında maskele, sonra maskeli kopyayı yükle.
- **Belge sayfası biçimi korumaz.** Metni alır, sade bir Word dosyası yazar.
  Taranmış PDF'i ve belgedeki resimleri okuyamaz.
- **Gerçek editör testi var, gerçek site testi yok.** `tools/editor-test.js`
  gerçek ProseMirror, Lexical ve Quill kurup eklentiyi içlerinde çalıştırıyor ve
  editörün DOM'unu değil **iç modelini** ölçüyor. Ama bunlar sitelerin kendisi
  değil: ChatGPT veya Claude arayüzünü değiştirdiğinde gönder düğmesi
  eşleştirmesi yine kayabilir. Enter yolu birincil olduğu için bu durumda da
  koruma sürer.

## Mimari

```
manifest.json            MV3, sabit yapay zeka sitesi allowlist'i
engine/dictionaries.js   Ad, şehir, kurum, adres ve sağlık sözlükleri + etiketler
engine/patterns.js       Biçimden tanınan veriler + sağlama doğrulayıcıları
engine/detect.js         İki katmanı birleştirir, çakışmaları çözer
engine/tokenize.js       Token üretimi ve geri çözme
engine/compliance.js     GDPR ve AB Yapay Zeka Yasası kuralları (saf, DOM'suz)
src/i18n.js              Kullanıcının gördüğü her metin, üç dilde
src/policy.js            Saf karar mantığı: profiller, modlar, ayar göçü, maskeleme
src/ui.js                Panel, rozet, bildirim — kapalı shadow DOM içinde yalıtılmış
src/content.js           Gönderim koruması, yapıştırma koruması, yazarken rozet
src/dil.css              Sayfaların ortak renk, yazı ve kelime görünümü
src/sans.woff2, yazi.js  Arayüz yazı tipi (yazi.js dosyadan üretilir)
src/serif.woff2          Belge yazı tipi
src/tablet.svg, zarf.svg Kültepe'nin zarflı tabletlerinden esinle çizimler
src/background.js        Arka plan (service worker / event page): token haritası, menü, kısayol, denetim kaydı
src/popup.html/.js       Ayarlar ve "Dene" alanı
src/welcome.html/.js     İlk açılış tanıtımı
src/belge.html/.js       Belge maskeleme ve cevabı geri çevirme sayfası
src/belge-ekran.js       Belge onay ekranı (Örtü Belge ile ortak)
engine/belge-*.js        Belge okuma, belge boyunca maskeleme, Word yazma (ortak)
vendor/pdfjs/            PDF okuyucu (Mozilla pdf.js)
belge/                   Örtü Belge: Claude masaüstü bağlayıcısı
tools/make-icons.js      Bağımlılıksız PNG ikon üretici
tools/package.js         Chrome ve Firefox zip üretici
```

Katmanlar arasındaki sınır bilinçli: `policy.js`, `engine/` ve `i18n.js` DOM'a ve
`chrome.*` API'lerine hiç dokunmaz. Bu yüzden node içinde doğrudan yüklenip test
edilebiliyor ve eklentinin en çok test edilen yeri orası.

### Motor neden bu depoda?

`engine/` bu depoya ait ve commit'li: `git clone` yeter, build adımı yok. Motoru
büyütmek isteyen `dictionaries.js` içindeki setlere ekleme yapar; `detect.js`
mantığı aynı kalır.

## Test

```
npm test              # beş takımda 242 test, bağımlılık yok
npm i -D jsdom
npm run test:dom      # 60 DOM testi
```

**Birim testleri** (`test.js`) — sağlama doğrulayıcıları (TC, IBAN, Luhn, VKN),
tespit davranışı, indis değişmezi, çakışma çözme, token round-trip, profil
içerme ilişkisi, ayar göçü, maskeleme stilleri, manifest ↔ dosya bütünlüğü ve
gizlilik denetimleri (ağ isteği yok, konsol yok, kalıcı depoda kişisel veri yok,
panel kapalı shadow root'ta).

**Uyum testleri** (`test-compliance.js`) — 31 GDPR ve AI Act kuralı, üç dilde
ipucu eşleşmesi, ve denetim kaydının hiçbir gerçek değer içermediği değişmezi.

**Dil testleri** (`test-lang.js`) — İspanyolca ve İngilizce tespit: adlar,
yerler, kurumlar, adresler, DNI/NIE, NIN, SSN, ve üç dilde zararsız istemler
üzerinde yanlış-pozitif taraması.

**Ad testleri** (`test-adlar.js`) — on bir topluluğun adları, ortalama bir açığı
gizlemesin diye ayrı ayrı; adın yazılış biçimleri (baş harf, tire, ek, soyadı
önce, sonradan yalnızca soyadı); ve kişi sanılmaması gereken başlık, yer ve
kurum adları.

**Değişmez testleri** (`test-invariants.js`) — tek tek örnekler için değil,
**her metin** için doğru olması gereken kurallar: maskelenen hiçbir değer
metinde kalmamalı, maskele → çöz özgün metni birebir geri vermeli, her tespitin
değeri kendi indisleriyle uyuşmalı, ikinci maskeleme hiçbir şeyi değiştirmemeli.
Elle yazılmış korpusun yanında parçaları rastgele birleştiren bir üreteç var:
her koşuda 2500 metin, sabit tohumla. v0.4.2'deki iki sızıntıyı bu buldu.

**DOM testleri** (`tools/dom-test.js`, jsdom gerektirir) — gönderim korumasının
bütün yolları, gidecek metin önizlemesinin canlılığı, yapıştırma koruması,
contenteditable, şifre alanı, panel içi stil değişikliği, Esc, yazarken rozet,
token çözme ve ayrı bir **sızıntı denetimi**: 5 gerçek değer tek tek aranıp
giden metinde, önizlemede, sayfanın okuyabildiği DOM'da, kalıcı depoda ve
konsolda bulunmadığı doğrulanıyor.

**Tarayıcı koşum takımları** (Playwright gerektirir) — `tools/modes-test.js` her
modu ve her kararı üç editörde klavyeyle sürer; `tools/document-test.js` belge
sayfasını baştan sona üç dilde kullanır; `tools/editor-test.js`
eklentiyi gerçek ProseMirror, Lexical ve Quill editörlerinin içinde çalıştırır;
`tools/welcome-test.js` ilk açılış akışını gezer ve yeniden kurulumda tekrar
açılmadığını denetler.

## Claude masaüstünde belgeler

[Örtü Belge](belge/README.md), Word, PDF ve metin dosyalarını Claude görmeden önce
maskeleyen ayrı bir yerel bağlayıcı. Deneme sürümü; eklenti paketine dahil değil,
[son sürüm sayfasından](https://github.com/mecrugu/ortu-chrome/releases/latest) ayrıca indiriliyor.

## Lisans

MIT, bkz. [LICENSE](LICENSE).
