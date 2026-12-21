# Örtü 0.6.0 — sessiz kapalılık

Örtü bir sitede kapalıyken sayfada hiçbir iz yoktu. Kullanıcı yazmaya
devam ediyor, hiçbir şey olmuyor, ve "demek ki temiz" diye düşünüyordu.
Oysa olan şey koruma yokluğuydu.

Bu, eklentinin **yanlış güven ürettiği tek durumdu**. Geri kalan her
yerde Örtü sessizse gerçekten yakalayacak bir şey bulamamış demektir;
burada ise hiç bakmamış oluyordu, ve ikisi kullanıcıya aynı görünüyordu.

Bulunması da kolay olmadı: geliştiricisi olarak iki oturum boyunca
Gemini'de bir enjeksiyon arızası aradık. Arıza yoktu — o site için
anahtar kapalıydı ve bunu hiçbir yer söylemiyordu. Kullanıcının bunu
teşhis etme şansı hiç yok.

## Ne değişti

Koruma o sitede (ya da genel olarak) kapalıyken, kullanıcı yazmaya
başladığında **sayfa başına bir kez** sönük bir rozet çıkıyor:

- "Örtü bu sitede kapalı · aç" — site anahtarı kapalıysa
- "Örtü kapalı · aç" — eklenti genel olarak kapalıysa

Rozete tıklamak korumayı geri açıyor ve bunu bir bildirimle onaylıyor.

## Neyi bilerek yapmıyor

- **Taramıyor.** Kapalıyken metin hiç incelenmiyor; rozette bulgu
  sayısı da yok. Sayı göstermek "baktım ve şunları buldum" demek
  olurdu, oysa bakılmadı.
- **Metne dokunmuyor.** Her zamanki gibi.
- **Tekrarlamıyor.** Sayfa başına bir kez. Korumayı bilerek kapatmış
  olana her duraklamada hatırlatmak dırdır olurdu; bir kez söylemek
  bilgilendirmek için yeterli.
- **Yazarken rozet ayarına bakmıyor.** O ayar "ne bulduğunu göster"
  demek; bu ise bir güvenlik bildirimi, tercih değil.

## Testler

214 → 221.

- Üç dilde anahtar eşitliği: Türkçe'ye eklenen her i18n anahtarının
  İngilizce ve İspanyolca karşılığı olmak zorunda. Nokta atışı test
  yerine genel kural, çünkü asıl risk gelecekte eklenecek anahtarlar.
- Kapalıyken: rozet çıkıyor mu, sönük mü, rakam içermiyor mu, metne
  dokunuyor mu, tıklayınca açılıyor mu, ikinci kez çıkmıyor mu, kısa
  metinde susuyor mu.
