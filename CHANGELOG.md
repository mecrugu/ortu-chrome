# Değişiklik günlüğü

## 0.1.0 — ilk sürüm

İlk çalışan iskelet. Mimari [perde-chrome](https://github.com/ersancetin/perde-chrome)
örnek alınarak kuruldu; kod ve motor bu depoya ait.

**Eklenenler**

- Gönderim koruması: `Enter` ve tanınan gönder düğmeleri, üç mod (önce sor ·
  otomatik · kapalı).
- Yapıştırma koruması: `paste` olayı, üç mod (önce sor · sessiz · kapalı).
- Yazarken rozet: metne dokunmadan ne bulunduğunu gösterir.
- Kapalı shadow DOM içinde panel, "gidecek metin" canlı önizlemesi, panel içi
  stil ayarı.
- Kural + sözlük tabanlı Türkçe tespit motoru: 21 tür, sağlama doğrulaması olan
  TC / IBAN / kart / VKN / IPv4.
- Geri çevrilebilir token stili ve `Alt`+`Shift`+`D` ile cevabı çözme.
- Popup: ayarlar, koruma özeti şeridi ve "Dene" alanı.
- Bağımlılıksız PNG ikon üretici.
- 56 birim testi.

**Geliştirme sırasında yakalanan hatalar**

- Ad tespiti cümle başındaki büyük harfli sözcüğe takılıyordu: "Müvekkilim Ada
  Yılmaz" ifadesinde diziyi bütün olarak alınca ad hiç bulunamıyordu. Dizi içinde
  ad adayı aranacak şekilde değiştirildi.
- Vergi numarası sağlaması yanlış uygulanmıştı: kalanı sıfır olan basamak 10
  ekliyordu, doğrusu hiç eklememek. Test bunu ilk çalıştırmada yakaladı.

**Yol haritası**

- Playwright ile gerçek tarayıcı testleri; özellikle olayı tüketen editörlerde
  (ChatGPT davranışı) gönderimin yine kesildiğini doğrulayan senaryo.
- `drop` olayının denetlenmesi.
- Sözlüklerin genişletilmesi ve yanlış alarm ölçümü için bir holdout seti.
