# Chrome Web Store — gizlilik formu cevapları

Bu dosya, Chrome Web Store geliştirici panelindeki **Privacy practices**
sekmesine kopyalanacak metinleri içerir. Geliştirici panelinde her izin için
ayrı bir gerekçe kutusu vardır; aşağıdaki başlıklar o kutularla birebir
eşleşir.

---

## Tek amaç beyanı (Single purpose description)

> Örtü'nün tek amacı, kullanıcının yapay zeka sohbet sitelerine yazdığı veya
> yapıştırdığı metindeki kişisel verileri, metin tarayıcıdan çıkmadan önce
> tespit edip maskelemektir. Tüm tespit ve maskeleme işlemi kullanıcının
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

Geliştirici panelindeki **"What user data do you plan to collect?"**
sorusunda **hiçbir kutu işaretlenmemelidir.** Örtü aşağıdaki kategorilerin
hiçbirini toplamaz:

- Kişisel olarak tanımlanabilir bilgi — **HAYIR**
- Sağlık bilgisi — **HAYIR**
- Finansal ve ödeme bilgisi — **HAYIR**
- Kimlik doğrulama bilgisi — **HAYIR**
- Kişisel iletişim bilgileri — **HAYIR**
- Konum — **HAYIR**
- Web geçmişi — **HAYIR**
- Kullanıcı etkinliği — **HAYIR**
- Web sitesi içeriği — **HAYIR**

> Not: Eklenti kullanıcının yazdığı metni işler, ancak bunu **toplamaz**:
> metin yalnızca bellekte, yalnızca maskeleme işlemi süresince bulunur,
> hiçbir yere iletilmez ve hiçbir yere kaydedilmez. Chrome Web Store
> politikası "collect" terimini "cihazdan çıkarma veya kalıcı saklama"
> olarak tanımladığı için bu kutular işaretlenmez.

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
> **Sınırları:** Tespit kural ve sözlük tabanlıdır; her kişisel veriyi
> yakalamayı garanti etmez ve gönderim öncesi panelde çıkan listeyi gözden
> geçirmeniz beklenir. Maskeleme, GDPR anlamında takma adlaştırmadır,
> anonimleştirme değildir: maskelenmiş metin hâlâ kişisel veri olabilir.
> Uyum tarama modüllerinin ürettiği değerlendirmeler hukuki görüş değildir.

---

## Kaynak kod ve denetlenebilirlik

Chrome Web Store incelemesinde "neden bu kadar geniş site erişimi" sorusu
gelirse verilecek cevap:

> Eklenti, kullanıcının metnini **gönderilmeden önce** denetlemek zorundadır;
> gönderimden sonra müdahale etmek işlevi anlamsız kılar. Bu yüzden içerik
> betiğinin sayfada, gönderim olayından önce bulunması gerekir. Erişim istenen
> siteler tek tek sayılmıştır (`<all_urls>` istenmemiştir) ve hepsi eklentinin
> tek amacı olan yapay zeka sohbet arayüzleridir.
