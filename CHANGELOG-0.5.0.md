# Örtü 0.5.0 — ilk açılış akışı

Kurulumdan sonra hiçbir şey olmuyordu. Kullanıcı eklentiyi kuruyor,
araç çubuğunda bir simge beliriyor ve gerisi ona kalıyordu: kapsam
profili diye bir şey olduğunu, panelin neye benzediğini, ya da aracın
neyi garanti etmediğini öğrenmesinin bir yolu yoktu.

## Dört adım

`src/welcome.html` kurulumda bir sekmede açılır. Popup değil sekme,
çünkü popup odak kayınca kapanır ve tanıtımın ortasında kaybolur.

1. **Dil** — Türkçe / English / Español. Seçim anında uygulanır; sonraki
   adımlar seçilen dilde gelir.
2. **Kapsam** — Dar / Dengeli / Tümü, her birinin tam açıklamasıyla.
   Metinler popup'takilerin aynısı, yeniden yazılmadı.
3. **Dene** — o dile ait örnek metinle canlı deneme: ne yakalandığı
   rozet olarak, yapay zekaya gidecek maskeli hâli altında. Metni
   değiştirince anında güncellenir. Amacı ayar toplamak değil,
   kullanıcının paneli ilk kez gerçek bir sohbette değil burada
   görmesi.
4. **Hazır** — gönderimin nasıl durduğu, eklentiyi sabitleme, ayarların
   nerede olduğu. Ve sınırlar uyarısı.

Her değişiklik anında kaydedilir; "kaydet" düğmesi yok. "Atla" denirse
ayarlar varsayılanıyla kalır ve tanıtım bir daha açılmaz.

## Tanıtım ne zaman açılır

Ölçüt iki şey birden: kurulum sebebi `install` **ve** depoda hiç ayar
yok. Yalnızca sebebe bakmak yetmezdi: paketlenmemiş eklenti her
açılışta `install` sebebiyle gelir, yani geliştirme sırasında yeniden
yükleyen ya da eklentiyi kaldırıp yeniden kuran kullanıcı her seferinde
karşılama sayfasıyla karşılaşırdı. Sürüm yükseltmesinde mevcut
kullanıcı `onboarded: true` sayılır.

Bu davranış hem birim testiyle hem gerçek tarayıcıda sınanıyor:
`tools/welcome-test.js` eklentiyi kurar, dört adımı gezer, seçimlerin
kaydedildiğini doğrular, sonra **aynı profille yeniden kurup tanıtımın
açılmadığını** kontrol eder.

## Doğrulama

- Beş birim takımı, **205 test**, hepsi geçiyor.
- `tools/welcome-test.js`: 18 kontrol, 0 kırık adım.
- `tools/editor-test.js`: gerçek ProseMirror ve Lexical, 0 kırık adım.

## Not

Bu sürümle 1.0 öncesi listedeki dört maddenin dördü de kapandı: gerçek
editörlerde doğrulama (0.4.1), maskeleme eksiksizliği değişmezleri
(0.4.2), yayımlanan gizlilik politikası ve vaat dili (0.4.3), ilk
açılış akışı (0.5.0).
