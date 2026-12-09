# Örtü 0.4.3 — vaat dili ve yayımlanan gizlilik politikası

Bu sürüm, aracın ne yaptığıyla ne söylediğini hizalıyor.

## Dürüstlük yanlış yerdeydi

`README.md` içindeki "Bilinen sınırlar" bölümü baştan beri dürüsttü:
"kaçan bir kimliklendirici yine sızar", "maskelemek anonimleştirmek
değildir". Ama bu bölümü **geliştiriciler** okuyor. Kullanıcının okuduğu
üç yerde — gizlilik politikası, mağaza metni ve arayüzün kendisi — bu
uyarıların hiçbiri yoktu.

### Panelde tek satır

Kullanıcının karar verdiği an panelin açıldığı andır. Liste artık
üç dilde şu satırla birlikte geliyor:

> Bu liste Örtü'nün yakalayabildikleridir, metindeki her kişisel veri
> değil. Göndermeden önce metni kendin de gözden geç.

### Politikaya "Örtü neyi vaat etmez" bölümü

Beş başlık: her veriyi yakalamayı garanti etmemesi; **maskelemenin GDPR
anlamında takma adlaştırma olması, anonimleştirme olmaması** (Art. 4(5),
Gerekçe 26 — takma adlaştırılmış veri hâlâ kişisel veridir); uyum
modüllerinin hukuki görüş üretmemesi; mesleki sır yükümlülüğünü
kaldırmaması; kapsam dışı kalanlar (dosya yükleme, sürükle bırak,
iframe).

Hedef kitlesi müvekkil verisiyle çalışan avukatlar olan bir araçta bu
bölümün eksikliği, kullanıcıyı mesleki sorumluluk açısından açıkta
bırakıyordu.

### Mağaza metnine sınırlar paragrafı

Gizlilik paragrafının yanına, aynı uyarıların kısası eklendi.

## Yayımlanan politika

`docs/index.html` — Türkçe, İngilizce ve İspanyolca, tek dosyada, dil
seçicili (`#tr`, `#en`, `#es`). Dış kaynak yüklemiyor ve hiçbir istek
yapmıyor; "hiçbir ağ isteği yok" diyen bir politikanın sayfasının bir
CDN'den yazı tipi çekmesi çelişki olurdu. Bir test bunu denetliyor.

Yayımlamak için: **Settings → Pages → Deploy from a branch → `main` /
`/docs`**. Çıkan adres Chrome Web Store formuna girilir.

## İddiaları koruyan testler

Politikadaki güçlü iddialar artık testle korunuyor. Denetim kaydının
içerik barındırmadığı zaten test ediliyordu; yanına şunlar eklendi:

- Yayımlanan hiçbir dosyada ağ çağrısı yok (`fetch`, `XMLHttpRequest`,
  `WebSocket`, `EventSource`, `sendBeacon`, uzaktan `importScripts`).
  Yorumlar ayıklanıyor, çünkü bu API'lerden kaçınıldığını *anlatan*
  yorumlar var.
- Popup uzak kaynak yüklemiyor.
- Belgelerdeki site sayısı manifest ile aynı (site eklenip belge
  güncellenmezse mağaza beyanı yanlış olur).
- `PRIVACY.md` ve yayımlanan sayfa, üç dilde de manifest sürümünü
  gösteriyor.

Doğrulama sırasında `PRIVACY.md`'nin 0.3.0'da kaldığı ortaya çıktı;
testin ilk işi bunu yakalamak oldu.

## Bir hata

Panelin ekran görüntüsünü incelerken çıktı: adres kuyruğu cümle
sonundaki noktayı aşıp sonraki sözcüğü yutuyordu.

    ADRES = "Calle Mallorca 182, Barcelona. Teléfono"

Sızıntı değil ama kullanıcının metnini bozuyor. Kuyruk artık nokta +
boşlukta duruyor; iki nokta ("No: 5") ve boşluksuz nokta ("Nr.5") adresin
parçası sayılmaya devam ediyor.

## Diğer

`README.md` güncellendi: sürüm durumu, yazma yönteminin artık
doğrulanıyor olması, ve gerçek editör testinin yol haritasından çıkıp
depoya girmiş olması.

## Doğrulama

Beş test takımı, **200 test**, hepsi geçiyor. Gerçek editör koşumu
0 kırık adım.
