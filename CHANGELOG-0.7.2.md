# 0.7.2 — kaçan adlar ve telefonlar

Motor sözleşme metinleriyle denenince ortaya çıktı. Hepsi gerçek kaçaktı: bu
değerler listede görünmüyor ve maskelenmeden gidiyordu.

**Artık yakalananlar**

- Sözlükte hiç olmayan yaygın adlar: Ömer, Uğur, Süleyman, Kübra, John, Ian,
  Betty, Jordi, Lorena ve yüzlercesi.
- Türkçe küçültme yüzünden tanınmayan adlar: "Isabel", "Irene", "Ignacio" ve
  büyük harfle yazılmış "DAVID SMITH", "MICHAEL BROWN".
- Aksansız yazım: "Ayse Yilmaz", "Omer Sahin", "Jose Garcia".
- Etiketten sonra gelen, sözlükte olmayan adlar: "Kiracı: Göksu Bozdağ",
  "Tenant: Oluwaseun Adeyemi", "Fdo.: Txema Goikoetxea".
- İspanyol telefonunun en sık yazılışı (678 654 567), sabit hat (93 412 34 56),
  aksanlı "teléfono" ipucu ve 00 ile başlayan uluslararası numaralar.
- "Calle de Alcalá 14" gibi edat içeren İspanyolca adresler.

**Artık doğru adlandırılanlar**

- "Av. Zeynep Kaya" adres değil kişi. "Av. Diagonal 123" adres kalıyor.
- "T.C. Kimlik No: …" yanındaki adrese karışmıyor.
- "Margaret O’Neill" bölünmüyor. Kurum adı önceki cümlenin son sözcüğünü almıyor.

**Yanlış alarm denetimi.** 1,2 milyon karakterlik lisans ve belge metninde eski
ve yeni motor karşılaştırıldı. "Metin", "Can", "Zafer", "Sol", "Dean" gibi aynı
zamanda sözcük olan adlar ancak yanlarında soyadı ya da ipucu varsa sayılıyor.

Liste yine de sonlu. Sözlükte olmayan ve etiketsiz geçen bir ad kaçabilir.

Testler 247 → 256.
