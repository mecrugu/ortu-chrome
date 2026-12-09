# Örtü 0.4.2 — "maskeleme eksiksiz" değişmezi ve bulduğu iki sızıntı

Bu sürüm yeni bir yetenek getirmiyor. Bir test ağı kuruyor ve o ağın
yakaladığı iki hatayı kapatıyor.

## Değişmez testleri

`test-invariants.js`, tek tek örnekleri değil HER metin için doğru olması
gereken kuralları sınıyor:

1. **Eksiksizlik** — maskelemeden sonra maskelenen hiçbir değer metinde
   kalmamalı; maskeli metinde yeniden tarama bir şey bulmamalı.
2. **Tersinirlik** — `maskele → çöz` özgün metni birebir geri vermeli;
   aynı değer her yerde aynı jetonu almalı; `[KISI_1]` ile `[KISI_11]`
   karışmamalı.
3. **İndis doğruluğu** — her tespitin değeri `text.slice(start, end)` ile
   birebir aynı olmalı, yoksa maskeleme yanlış yerden keser.
4. **Kararlılık** — ikinci kez maskelemek hiçbir şeyi değiştirmemeli;
   tutulan tespit kalmalı, tutulmayan kalmamalı.

Üç dilde elle yazılmış bir korpusun yanında, parçaları rastgele
birleştiren bir üreteç de var: her koşuda 2500 metin, sabit tohumla
(bir hata bulunduğunda yeniden üretilebilsin). Elle yazılmış korpus ilk
koşuda temiz geçti; **iki hatayı da rastgele üreteç buldu.**

## Hata 1 — örtüşen tespit atılıyordu, taşan kısım sızıyordu

`ortuResolve` örtüşen tespitleri eliyordu. Elenen tespit öncekinin
sağına taşıyorsa, taşan kısım maskelenmeden metinde kalıyordu.

    özgün : Örnek A.Ş. Örnek A.Ş.
    maskeli: Örnek A.Ş. [KURUM_1]        ← birincisi olduğu gibi gitti

Artık örtüşen tespit atılmıyor, önceki tespit uzatılıp birleşik aralık
tek jetonla kapatılıyor. Etiket kabalaşabilir, ama hiçbir değer dışarıda
kalmıyor — bir gizlilik aracında doğru taraf bu.

## Hata 2 — adres kuyruğu kaçıyordu

Adres tespiti ipucunun sağına doğru 70 karaktere kadar yutuyordu.
Araya giren kimlik numarası, IBAN, hatta sonraki kurum adı adrese
katılıyor; metin bozuluyor ve o veriler ayrı tespit olarak
görünmüyordu:

    ADRES = "Calle Mallorca 182: 10000000146, ES91210004...\nNorthwind Logisti"

Artık kuyruk parça parça ilerliyor ve adrese ait olmayan ilk parçada
duruyor. Adrese ait sayılan: en çok beş haneli bina/kapı numarası,
büyük harfle başlayan sözcük, ya da bilinen birim adı (No, Kat, Piso,
Apt…). Aynı metin şimdi yedi varlığı ayrı ayrı yakalıyor.

Bu, 0.4.0'daki sol taraf düzeltmesinin sağ taraftaki eşi. Sol tarafı
İngilizce metin açığa çıkarmıştı, sağ tarafı rastgele üreteç.

## Doğrulama

- Beş test takımı, **192 test**, hepsi geçiyor.
- Takım içi üreteç: her koşuda 2500 metin.
- Ayrıca tek seferlik 20.000 metinlik tarama: **0 sızıntı, 0 geri
  çevirme hatası, 0 indis kayması** (19.127'sinde tespit vardı).
