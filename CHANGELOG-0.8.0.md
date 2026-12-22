# 0.8.0 — belgeler

**Belge maskele.** Popup'tan açılan yeni sayfa. Word, PDF, txt, md ya da csv
dosyanı bırakırsın; Örtü neyin maskeleneceğini gösterir, kaçanı metinde seçip
eklersin, maskeli kopyayı Word dosyası olarak indirir ya da kopyalarsın. O
kopyayı istediğin yapay zekaya yüklersin.

- Bir kişinin bütün yazılışları birbirine bağlı: "Ada Yılmaz" `[KISI_BXT_1]`,
  yalnızca "Yılmaz" `[KISI_BXT_1A]`. Ortadaki üç harf oturumun kodu; eski bir
  sohbetin jetonu yeni oturumda yanlış kişiye çözülemez.
- İndirilen dosyanın adı sabit (`maskeli-belge.docx`), çünkü özgün ad çoğu zaman
  kişinin adını taşıyor.

**Cevabı geri çevir.** Aynı sayfada: cevabı yapıştır, gerçek isimlerle gör,
kopyala ya da Word dosyası olarak indir. Sohbette metni seçip kısayolla çözme de
belge jetonlarını tanıyor.

**Güvenlik kuralı.** Eklentinin sayfalarında dışarı bağlantı artık `connect-src
'none'` ile kapalı. "Ağ isteği yapmaz" sözünü yalnızca biz değil, Chrome da
tutuyor.

**Paketteki ilk üçüncü taraf kod.** PDF okumak için Mozilla'nın `pdf.js`'i
(5.4.624, değiştirilmeden). Yalnızca belge sayfasında yükleniyor; bir test
dosyanın Mozilla'nınkiyle aynı olduğunu denetliyor. Gizlilik politikası buna göre
düzeltildi.

**Ortak kod.** Belge okuma, maskeleme ve onay ekranı Örtü Belge (Claude masaüstü
bağlayıcısı) ile aynı dosyalar.

**Sınırlar.** Biçim korunmaz. Taranmış PDF ve resimler okunmaz. Sohbete doğrudan
eklediğin dosya durdurulmaz; önce bu sayfadan geçirmen gerekir.

En düşük Chrome sürümü 116 → 120.

Testler 256 → 261. `tools/document-test.js`: sayfanın tamamı gerçek Chrome'da, üç
dilde.
