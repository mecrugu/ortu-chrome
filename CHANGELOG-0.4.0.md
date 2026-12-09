# Örtü 0.4.0 — tespit motoru İspanyolca ve İngilizceye açıldı

0.3.0 arayüzü üç dile çevirmişti; tespit motoru ise hâlâ Türkçe
odaklıydı. İspanyolca bir metindeki `Ada Yılmaz` yakalanıyor ama
`María García` yakalanmıyordu, çünkü ad sözlüğü yalnızca Türkçe adları
tanıyordu. Bu sürüm o boşluğu kapatıyor.

## Yaklaşım

Tespit mantığı dile bağımlı değil; yalnızca sözlükleri okuyor. Bu yüzden
bir dil eklemek motor kodunu değiştirmiyor, **sözlükleri besliyor**.
Mevcut Türkçe listelere dokunulmadı, üzerlerine eklendi — Türkçe davranış
birebir aynı kaldı ve eski 136 test değişmeden geçiyor.

## Sözlükler

| Liste | 0.3.0 | 0.4.0 |
|---|---:|---:|
| Ad | 152 | 574 |
| Şehir | 81 | 181 |
| Ad ipucu | 23 | 64 |
| Kurum eki | 33 | 61 |
| Adres ipucu | 23 | 56 |
| Sağlık terimi | 24 | 64 |
| Meslek | 14 | 50 |

## Yeni kimlik türleri

| Tür | Biçim | Sağlama |
|---|---|---|
| `DNI_NIE` | İspanyol kimlik / yabancı kimlik | Evet — kontrol harfi (mod 23) |
| `NIN` | Birleşik Krallık ulusal sigorta no | Evet — geçersiz harf çiftleri elenir |
| `SSN` | ABD sosyal güvenlik no | Biçim kuralları (000/666/9xx blokları) |

Üçü de **dar profile** dahil, üç dilde adlandırıldı ve GDPR
değerlendirmesinde **ulusal kimlik numarası (Art. 87)** sayılıyor.

Telefon tanıma uluslararası (`+34`, `+44`, `+1`), İspanya, Birleşik
Krallık ve Kuzey Amerika biçimlerini kapsayacak şekilde genişletildi;
Türk biçimleri olduğu gibi duruyor. Birleşik Krallık posta kodu adres
olarak yakalanıyor.

## Yanlış alarma karşı üç düzeltme

Bir dil eklemenin bedeli yanlış alarmdır. İngilizce metin, iki tanesi
eskiden beri var olan üç sorunu açığa çıkardı:

1. **Sıradan sözcükle çakışan adlar.** "Mark the document", "Will you
   review…", "Rosa es un color" — her cümle başı kişi sanılıyordu. Bu
   adlar artık ayrı bir listede: yalnızca bir ipucu sözcüğünden sonra
   geliyorsa ya da ardından soyadı varsa kişi sayılıyorlar. Önlerinde
   belirtici varsa ("la Cruz Roja") hiç sayılmıyorlar.
2. **Kurum eki tek başına kurum sayılıyordu.** "holdings of the
   judgment" → `holding`. Artık ekin solunda büyük harfli bir ad
   gerekiyor, ve baştaki belirtici ayıklanıyor ("The corporation tax
   rate" kurum değil).
3. **Kurum eki sözcük içinde eşleşiyordu.** "principal" → `inc`. Sol
   sözcük sınırı eklendi.

Meslek ekinde tolerans dile göre ayrıldı: Türkçe eklemeli olduğu için
dört harf, İspanyolca ve İngilizcede iki harf. Yoksa "engineer" + "ing"
= "engineering" meslek sanılıyordu.

## Arayüzde kalan Türkçe izleri

0.3.0'da arayüz çevrildi ama iki yer gözden kaçmıştı:

- **Varlık etiketleri.** "Dene" alanının altındaki rozetler ve yazarken
  çıkan rozet, seçili dil ne olursa olsun Türkçe geliyordu — iki çağrı
  dile göre tabloyu değil Türkçe sabit `ORTU_LABELS`'ı kullanıyordu.
  Artık `ortuLabels(lang)` kullanıyorlar.
- **Örnek metin.** Tek bir Türkçe metin sabitti; İspanyolca arayüzde TC
  kimlik numarası gösteriyordu. Artık her dilin kendi örneği var ve
  kendi biçimlerini gösteriyor: TR → TC kimlik, EN → NIN, ES → DNI.
  Üçü de aynı yedi veri türünü yakalıyor, böylece diller arası
  karşılaştırılabilir.

Örnek metni yazarken **adres tespitinde bir hata** çıktı: ipucunun
soluna doğru genişleme cümle başına kadar gidiyordu. İngilizce ve
İspanyolcada ipucu sokak adından sonra geldiği ve öncesinde virgül
olmayabildiği için `Our client Jennifer Caldwell (NI number AB123456C)
lives at 14 Beaumont Street` tek bir adres oluyor, kişi ve kimlik
numarası onun içinde kayboluyordu. Artık sözcük sözcük geriye yürüyüp
adres parçası olmayan ilk sözcükte duruyor; adres parçası, büyük harfle
başlayan sözcük ya da bina numarası. "lives at", "vive en", "ikamet"
küçük harfli olduğu için dışarıda kalıyor. Türkçe davranış değişmedi.

Maskeleme jetonu (`[KISI_1]`) bilerek dilden bağımsız: varlık kodundan
türüyor ve geri çevirmenin dil değişse de çalışması gerekiyor.

## Doğrulama

- Dört test takımı, **179 test**, hepsi geçiyor (0.3.0'da 136).
- 45 cümlelik zararsız istek taraması, üç dil: varsayılan profilde
  **0 yanlış pozitif**.
- Yakalanması gereken 12 örnek: **0 kaçırma**.
- Gerçek Chrome'da üç dilde uçtan uca: panel ve açılır pencere doğru
  dilde açılıyor, örnek metin yedi varlığı da yakalıyor, rozet
  etiketleri seçili dilde, JS hatası yok.

`MESLEK` en geniş profilde hâlâ "engineer", "judge", "mühendislik" gibi
sözcükleri yakalıyor. Bu tasarım gereği: meslek zayıf bir nitelik,
varsayılan profilde kapalı ve bilinçli olarak gürültülü.
