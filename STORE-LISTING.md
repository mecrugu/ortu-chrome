# Chrome Web Store — gizlilik formu cevapları

Bu dosya, Chrome Web Store geliştirici panelindeki **Privacy practices**
sekmesine kopyalanacak metinleri içerir. Geliştirici panelinde her izin için
ayrı bir gerekçe kutusu vardır; aşağıdaki başlıklar o kutularla birebir
eşleşir.

---

## Tek amaç beyanı (Single purpose description)

> Örtü'nün tek amacı, kullanıcının yapay zeka sohbet sitelerine yazdığı veya
> yapıştırdığı metindeki ve yüklemek istediği belgelerdeki kişisel verileri,
> tarayıcıdan çıkmadan önce tespit edip maskelemektir. Tüm tespit ve maskeleme işlemi kullanıcının
> cihazında gerçekleşir; hiçbir veri hiçbir sunucuya gönderilmez.

---

## İzin gerekçeleri (Permission justifications)

**storage**
> Kullanıcının maskeleme tercihlerini (kapsam profili, gönderim ve yapıştırma
> modları, site bazlı açma/kapama) kalıcı olarak; maskelenen değerlerin
> token karşılıklarını ise yalnızca oturum süresince saklamak için gereklidir.
> Saklanan hiçbir veri cihazdan çıkmaz.

**contextMenus**
> Kullanıcının sağ tık menüsünden "Odaktaki alanı maskele" ve "Seçili metindeki
> token'ları çöz" komutlarını çalıştırabilmesi için gereklidir.

**scripting**
> Kullanıcı, varsayılan listede bulunmayan bir yapay zeka sitesini elle
> eklediğinde, o siteye içerik betiğini dinamik olarak kaydetmek için
> gereklidir. Yalnızca kullanıcının açıkça izin verdiği origin'lerde kullanılır.

**Host permissions (12 yapay zeka sitesi)**
> Eklentinin tek işlevi, bu sitelerdeki metin giriş alanlarına yazılan veya
> yapıştırılan içeriği gönderilmeden önce denetlemektir. Bu, yalnızca sayfaya
> içerik betiği enjekte edilerek yapılabilir. Site içeriği okunmaz, yalnızca
> kullanıcının kendi yazdığı metin, yalnızca o an, yalnızca bellekte işlenir.

**optional_host_permissions**
> Kullanıcı listede olmayan bir siteyi eklemek isterse, izin o anda ve yalnızca
> o site için istenir. Varsayılan kurulumda hiçbir ek site erişimi yoktur.

---

## Veri kullanımı beyanları (Data usage disclosures)

> **Düzeltme (0.7.0).** Bu bölüm daha önce "hiçbir kutu işaretlenmemeli"
> diyordu ve gerekçe olarak politikanın "collect" terimini cihazdan çıkarma
> diye tanımladığını yazıyordu. Böyle bir tanım yok. Google'ın kendi SSS'si
> (soru 3) tersini söylüyor: veri **yalnızca yerelde işlense ya da saklansa
> bile** nasıl ele alındığı beyan edilmeli, ve paneldeki beyan ile eklentinin
> davranışı arasındaki uyumsuzluk ihlal sayılıyor.
> <https://developer.chrome.com/docs/webstore/program-policies/user-data-faq>

Örtü'nün işi bu verileri okuyup maskelemek olduğu için ihtiyatlı beyan,
**yerelde işlediği** kategorileri işaretlemektir:

- [x] Kişisel olarak tanımlanabilir bilgi — ad, adres, e-posta, kimlik no
- [x] Sağlık bilgisi — sağlık terimleri maskeleniyor
- [x] Finansal ve ödeme bilgisi — IBAN, kart no
- [x] Kişisel iletişim bilgileri — sohbet kutusuna yazılan metin okunuyor
- [ ] Kimlik doğrulama bilgisi — şifre alanlarına hiç dokunulmuyor
- [ ] Konum, web geçmişi, kullanıcı etkinliği — işlenmiyor
- [ ] Web sitesi içeriği — sayfa içeriği okunmuyor, yalnızca yazılan metin
      ve kullanıcının belge sayfasına bıraktığı dosya

Beyanın yanlış anlaşılmaması için mağaza açıklamasındaki gizlilik paragrafı
(aşağıda) bu verinin cihazdan çıkmadığını açıkça söylüyor. Son karar,
beyanı imzalayan geliştiricinindir.

**Üç zorunlu onay kutusu** işaretlenmelidir:

- [x] Kullanıcı verisini onaylanan kullanım amaçları dışında satmıyorum veya
      aktarmıyorum
- [x] Kullanıcı verisini eklentinin tek amacıyla ilgisiz amaçlarla
      kullanmıyorum veya aktarmıyorum
- [x] Kullanıcı verisini kredi değerliliği tespiti veya borç toplama amacıyla
      kullanmıyorum veya aktarmıyorum

**Gizlilik politikası URL'si:** `docs/index.html`, GitHub Pages ile
yayımlanır. Depo ayarlarında **Settings → Pages → Source: Deploy from a
branch → `main` / `/docs`** seçilir; adres şu biçimde olur:

    https://<kullanıcı-adı>.github.io/ortu-chrome/

Sayfa Türkçe, İngilizce ve İspanyolca sürümleri tek dosyada taşır
(`#tr`, `#en`, `#es` ile doğrudan bağlanılabilir), dış kaynak yüklemez ve
hiçbir istek yapmaz — politikanın kendi iddiasıyla tutarlı olması için.
Chrome Web Store formuna bu adres girilir; ham `.md` bağlantısı değil.

---

## Mağaza açıklaması — gizlilik paragrafı

Mağaza listesinin açıklama alanına eklenmek üzere:

> **Gizlilik:** Örtü hiçbir ağ isteği yapmaz. Tespit ve maskeleme tamamen
> tarayıcınızın içinde çalışır. Hiçbir veri toplanmaz, hiçbir sunucuya
> gönderilmez, hiçbir analitik kullanılmaz. Eklenti açık kaynaktır ve kodu
> denetlenebilir.
>
> **Belgeler:** Word, PDF ya da metin dosyanızı eklentinin belge sayfasına
> bırakın, maskeli kopyayı indirip istediğiniz yapay zekaya yükleyin. Gelen
> cevabı aynı sayfada gerçek değerlere çevirin.
>
> **Sınırları:** Tespit kural ve sözlük tabanlıdır; her kişisel veriyi
> yakalamayı garanti etmez ve gönderim öncesi panelde çıkan listeyi gözden
> geçirmeniz beklenir. Maskeleme, GDPR anlamında takma adlaştırmadır,
> anonimleştirme değildir: maskelenmiş metin hâlâ kişisel veri olabilir.
> Uyum tarama modüllerinin ürettiği değerlendirmeler hukuki görüş değildir.

---

## Kaynak kod ve denetlenebilirlik

Pakette sıkıştırılmış (minified) iki dosya var: `vendor/pdfjs/`. İncelemede
sorulursa: Mozilla pdf.js 5.4.624'ün npm'deki `pdfjs-dist` paketinden
değiştirilmeden alınan `legacy/build` dosyaları (Apache-2.0). Yalnızca belge
sayfasında PDF metnini okumak için kullanılıyor, uzaktan kod yüklemiyor.

Chrome Web Store incelemesinde "neden bu kadar geniş site erişimi" sorusu
gelirse verilecek cevap:

> Eklenti, kullanıcının metnini **gönderilmeden önce** denetlemek zorundadır;
> gönderimden sonra müdahale etmek işlevi anlamsız kılar. Bu yüzden içerik
> betiğinin sayfada, gönderim olayından önce bulunması gerekir. Erişim istenen
> siteler tek tek sayılmıştır (`<all_urls>` istenmemiştir) ve hepsi eklentinin
> tek amacı olan yapay zeka sohbet arayüzleridir.
