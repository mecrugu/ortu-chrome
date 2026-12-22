# Örtü 0.7.0 — yayın öncesi denetim ve yeni tasarım dili

Kaynak kod baştan okundu, her şüphe önce bir testle kanıtlandı, sonra
düzeltildi. Yeni testlerin on dokuzu 0.6.0 kodunda düşüyor.

## Verinin gidebildiği ya da yanlış yere bağlandığı durumlar

- **Panel karar beklerken Enter ham metni gönderiyordu.** Panel açıkken
  dinleyiciler devreden çıkıyordu. Odak editöre dönerse (Tab ile, ya da
  sohbet sitelerinin odağı metin kutusuna geri çekmesiyle) basılan Enter,
  kullanıcı panele cevap vermeden mesajı yolluyordu. Artık panel açıkken
  editöre tuş, gönder düğmesine tıklama ulaşmıyor; Tab panelin içinde dönüyor.
- **Onaydan sonraki 250 ms boyunca her metin denetimsiz geçiyordu.** İzin
  artık süreye değil, onaylanan metnin kendisine bağlı.
- **Token numaraları her mesajda 1'den başlıyordu.** İkinci mesajdaki başka
  bir kişi de `[KISI_1]` oluyor, yapay zeka ikisini karıştırıyor, cevabı
  çözerken yanlış kişinin adı yazılıyordu. Numaralama artık oturum boyunca
  sürüyor; aynı kişi hep aynı token'ı alıyor.
- **Basılı tutulan Enter** paneli okunmadan onaylayabiliyordu.

## Olmayan korumayı var gösteren durumlar

- **Popup siteye bakmıyordu.** Örtü Gemini'de kapalıyken bile "Yapıştırma ve
  gönderim korunuyor" yazıyordu; 0.6.0'da anlatılan arızanın bulunamamasının
  asıl sebebi buydu. Durum artık bulunduğun site için söyleniyor, kapsam
  dışındaki siteler de ayrıca belirtiliyor. Site anahtarı en üstte.
- **Sessiz yapıştırma** yazma başarısız olsa da "maskelendi" diyordu.
- **Kapalı rozeti** genel anahtar ve site anahtarı birlikte kapalıysa yalnızca
  birini açıp "koruma açıldı" diyordu. Ayrıca açtıktan sonra kutuda duran
  metne bakmıyordu, ve aynı sayfada yeniden kapatılınca susuyordu.

## Diğer düzeltmeler

- Eklenti güncellenince açık kalan sekmelerde maskeleme yarıda kalıyordu.
- Sessiz yapıştırmada "geri al" metnin tamamını yeniden yazıyordu; artık
  yalnızca yapıştırılan parçayı geri çeviriyor.
- Panelde İngilizce ve İspanyolca kullanıcıya Türkçe kalan metinler.
- Token'lar seçili dilde: İngilizcede `[PERSON_1]`, İspanyolcada
  `[PERSONA_1]`. Eskiden her dilde `[KISI_1]` gidiyordu; hem kullanıcıya hem
  modele bir şey anlatmıyordu.
- Eklenen siteyi kaldırma düğmesi. Gizlilik politikası bunu söylüyordu ama
  popup'ta yoktu.
- Türk kimlik numarasının etiketi: "National ID" ve "DNI nacional" yerine
  "Turkish ID" ve "DNI turco".

## Uyum metinleri

- Annex III yükümlülüklerinin uygulama tarihi eklendi: **2 Aralık 2027**
  (Tüzük (AB) 2026/1744). Metin yükümlülükleri bugün geçerliymiş gibi
  anlatıyordu.
- Art. 5(1)(f): tıbbi ve güvenlik amaçlı kullanım istisnası.
- Art. 50: makine okunur işaretlemenin sağlayıcıya, kamuyu ilgilendiren metnin
  açıklanmasının yayımlayana ait olduğu ayrıldı.
- GDPR Art. 10: "ya da hukukun izin verdiği hâllerde".

Bilinen eksik: 2026/1744 ile eklenen ve 2 Aralık 2026'da uygulanmaya başlayan
yeni yasaklar taramada henüz yok.

## Tasarım dili

- Sayfa üstündeki yüzeyler mürekkep, Örtü'nün kendi sayfaları kâğıt.
- Her renk tek anlam taşıyor: jade korundu, ochre ağır (kimlik numarası ya da
  açık gidecek veri), slate uyum notu, clay koruma yok / durduruldu / yasak.
- Maskelenen değer üzeri örtülmüş bir şerit olarak görünüyor. Şeridin içi,
  gidecek metnin birebir aynısı.
- Doğrulanacak değerler tek aralıklı yazıyla: 0/O ve 1/l ayrılabilsin.
- Yazı tipleri sistemden geliyor: ağ isteği yok, pakete eklenen bayt yok.
- Bütün metin/zemin çiftleri en az 4,5:1; testle korunuyor.

## Testler

221 → 242.
