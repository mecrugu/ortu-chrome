# 0.9.0 — Obsidyen & Kehribar

Yalnızca görünüm. Maskeleme motoru, gönderim denetimi, popup ve belge
sayfasının kodu aynı; `src/ui.js` içinde değişen tek şey stil metni.

## Renkler artık iki anlam taşıyor

- **Kehribar**: yakalandı, karar bekliyor ya da açık gidecek.
- **Adaçayı**: örtüldü, güvende.

Geri kalan her şey obsidyen zemin üstünde fildişi ve kül. Kırmızı yok;
yasak uygulama uyarısı dolu kehribar.

## Onay kartı

- Buzlu cam zemin. Kart açılırken perde gibi iner (0,2 saniye).
- Maskeler sansür kapsülü: koyu zemin, ince kenar, eş aralıklı yazı.
  Perde simgesi ad, yer ve kurum için; kilit simgesi TC kimlik, IBAN,
  telefon gibi tek başına kimlik belirleyen numaralar için.
- "Maskele ve gönder" tek dolu düğme. "Maskesiz gönder" artık
  "Olduğu gibi gönder".
- Kart eskiden olduğu gibi kapalı Shadow DOM içinde; sitenin stilleri ona,
  onun stilleri siteye karışmaz. Simgeler CSS ile çiziliyor, resim yüklenmiyor.

## Popup, tanıtım ve belge sayfası

- Aynı palet ve kapsüller. Popup'ın altında "100% Lokal İşlem •
  Verileriniz Cihazınızdan Çıkmaz" rozeti sabit duruyor.
- Belge sayfasında "Gerçek metin" görünümü yakalanan değerleri kehribar
  gösteriyor.
- Araç çubuğu simgesi de yeni renklerde.

Örtü Belge 0.1.3 aynı stil dosyasını kullanıyor.

## Erişilebilirlik

- Metin/zemin kontrastı her yerde en az 4,5. Test, buzlu camın bembeyaz bir
  sitenin üstünde açıldığı en kötü durumu da ölçüyor.
- Bilgisayarında "hareketi azalt" açıksa animasyonların hiçbiri çalışmaz.
