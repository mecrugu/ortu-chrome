# 1.0.0 — kriptografi modülü

Arayüz yeniden yazıldı: eklenti artık bir web kartı gibi değil, mesaj
kutusuna takılmış bir donanım güvenlik modülü gibi görünüyor ve çalışıyor.
Maskeleme motoru, gönderim denetimi ve ayarlar aynı.

## Güvenlik bariyeri

- Onay ekranı ortada yüzen bir kart değil; ekranın altından kalkıp mesaj
  kutusunu mühürleyen, tam genişlikte bir bariyer. Arkadaki sayfa yarım ton
  baskıya dönüyor.
- Üç bölme: solda nokta vuruşlu sayaç, ortada yakalananların çizelgesi, sağda
  gidecek metnin kağıt çıktısı. "Maskele ve gönder" tuşu kağıdın altında ve
  onunla aynı genişlikte.
- Bariyer ilk yarım saniye tıklama almıyor. Gönder düğmesine çift tıklayan
  kullanıcının ikinci tıkı bir tuşa ya da şaltere düşemez.
- Yasak uygulamada (AI Act Art. 5) uyarı şeridi kalınlaşır, durum `HALT` olur
  ve yeşil tuş kalkar.

## Sansür şeritleri

- Maskelenen veriler, karartılmış resmi belgelerdeki gibi opak bloklar. Siyah
  şerit ad ve yer, turuncu şerit TC kimlik, IBAN, telefon gibi tek başına
  kimlik belirleyen numaralar.
- Şeridin genişliği örttüğü değer kadar. Üstüne gelince beş kanatlı panjur
  açılıp değeri gösteriyor. Değer yalnızca Örtü'nün kendi ekranında duruyor;
  site onu göremez.
- Belge sayfasında ve Örtü Belge'de belgenin tamamı bu şekilde görünüyor.

## Popup

- Tek bir ızgara; ON / OFF şalterleri, `STATUS` etiketi. Etiket süs değil:
  koruma bu sitede kapalıysa `DISARMED`, kısmen açıksa `PARTIAL` yazıyor.

## Yazı tipi

JetBrains Mono pakete gömüldü (17 KB, SIL Open Font License 1.1). Ağdan
hiçbir şey indirilmiyor ve dosya sitelere açılmıyor.

## Kural olarak

Yuvarlak köşe, saydam kenarlık, bulanık gölge ve buzlu cam artık teste bağlı
olarak yasak. Metin/zemin kontrastı her yerde en az 4,5.

Örtü Belge 0.2.0 aynı görünümü kullanıyor.
