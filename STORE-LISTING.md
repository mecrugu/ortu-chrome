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

**activeTab**
> Kullanıcı eklenti düğmesine bastığında açık sekmenin adresini okumak için
> gereklidir: popup o sitede koruma olup olmadığını söyler ve listede yoksa
> eklemeyi önerir. Sayfanın içeriği bu izinle okunmaz.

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

---

# addons.mozilla.org (Firefox)

Yüklenecek dosya: `ortu-firefox-1.3.0.zip`. Eklenti kimliği
`ortu@mecrugu.github.io` ilk yüklemeden sonra değiştirilemez.

| Formdaki alan | Cevap |
| --- | --- |
| Dağıtım | On this site |
| Platform | Yalnızca Firefox. Android işaretlenmez, telefonda denenmedi |
| Kaynak kod sorusu | No. Kendi kodumuz sıkıştırılmamış; tek sıkıştırılmış dosya pdf.js ve kaynağı aşağıdaki notta |
| Name | Örtü — mask the data you send to AI |
| Categories | Privacy & Security |
| Support website | https://github.com/mecrugu/ortu-chrome/issues |
| License | MIT |
| Privacy policy | Zorunlu değil (cihazdan veri çıkmıyor). İstenirse https://mecrugu.github.io/ortu-chrome/ metni |
| Deneysel / ücretli | İkisi de işaretlenmez |

**Summary**

> Checks what you type or paste into AI chat sites before it is sent, and masks
> names, ID numbers, addresses and health data. Everything runs on your computer
> and nothing is sent anywhere.

**Description**

> Örtü stops a message to an AI chat site at the moment you send it and lays a
> card over it. The card shows exactly what the AI will receive, with names, ID
> numbers, addresses, phone numbers, IBANs and health data replaced by tokens
> such as [PERSON_1]. Click a word to open it or mask it again, then send.
>
> When the answer comes back, select it and turn the tokens into the real values
> on your own computer.
>
> Documents: drop a Word, PDF or text file on the "Mask a document" page and
> download a masked copy to upload to any AI.
>
> Works on ChatGPT, Claude, Gemini, AI Studio, Copilot, Perplexity, Grok, Mistral,
> DeepSeek and HuggingChat. You can add another site from the popup; Firefox asks
> for your permission for that site only.
>
> In Turkish, English and Spanish. Optional checks for the GDPR and the EU AI Act
> are off by default.
>
> Privacy: Örtü makes no network requests and collects nothing. The list that links
> tokens to real values stays in memory and is gone when the browser closes. Nothing
> from a private window is written to disk.
>
> Limits: detection uses rules and word lists and can miss things, so read the card
> before you send. Masking is pseudonymisation under the GDPR, not anonymisation. The
> GDPR and AI Act checks are automatic flags, not legal advice.

**Notes for Reviewers**

> No account or login is needed. To test: open https://chatgpt.com, type
> "My client Jennifer Caldwell, phone +44 7700 900123" and press Enter. The send is
> held and a card appears. The names are fictional.
>
> Network: the extension makes no requests. The CSP for extension pages has
> connect-src 'none'. data_collection_permissions is "none".
>
> Source: https://github.com/mecrugu/ortu-chrome (tag v1.3.0). There is no build
> step. The package has the same files as the Chrome one; tools/package.js generates
> the Firefox manifest (background.scripts instead of a service worker, and
> browser_specific_settings).
>
> Third-party code: vendor/pdfjs/pdf.min.mjs and pdf.worker.min.mjs are unmodified
> copies of legacy/build from pdfjs-dist 5.4.624.
> Source: https://github.com/mozilla/pdf.js/tree/v5.4.624
> Package: https://registry.npmjs.org/pdfjs-dist/-/pdfjs-dist-5.4.624.tgz
> The linter warnings about the Function constructor and dynamic import come from
> these files. pdf.js is loaded only on the document page, from the package.
>
> src/yazi.js holds the interface font (src/sans.woff2, SIL OFL 1.1) as base64,
> generated by tools/make-font.js, so that no web-accessible resource is needed.
>
> Permissions: host permissions cover the 12 AI chat address patterns the extension
> checks. optional_host_permissions is used only when the user clicks "Add this
> site". activeTab lets the popup read the current tab's address to say whether the
> site is covered.
>
> Private windows: nothing is written to storage.local from a private window. The
> token map is held in storage.session under a separate key and removed when the last
> private window closes. Only settings the user changes on purpose are saved.
