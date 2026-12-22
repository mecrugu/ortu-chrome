# 1.2.0 — kimin adı tanınıyor

Yayından önceki son denetimde tespit motorunu ilk kez topluluk topluluk ölçtük.
Türkçe, İngilizce ve İspanyolca dışındaki adların çoğu maskelenmeden gidiyordu.
Bir maskeleme aracı kimin adını tanıyorsa onu koruyor; bu yüzden düzeltilmeden
duyurulmadı.

## Ölçüm

On bir topluluktan, listelere bakmadan yazılmış 110 ad, dokuz cümle kalıbı. Adın
her parçası örtülüyse yakalandı sayılıyor.

| | 1.1.0 | 1.2.0 |
|---|---|---|
| İpucu olmayan cümle ("… için bir şeyler hazırlayalım") | %22 | %77 |
| Kişiyi gösteren ifade ("Kiracı …", "… ile görüştük") | %22 | %98 |

1.1.0'da oran topluluğa göre değişiyordu: İspanyolca %80, İngilizce %50, Türkçe
%30; Kürtçe, Batı Afrika, Güney Asya ve Doğu Asya adlarında sıfır. Ölçümde kaçan adlar sonradan listelere eklendi; bu yüzden aynı adlarla
bugün alınacak %100 yeni bir ölçüm sayılmaz. **Listede olmayan bir ad, ipucu da
yoksa hâlâ kaçabilir.** Göndermeden önce karttaki metni oku.

## Adlar

- Listelere on bir topluluktan yaklaşık 2.600 ad ve 1.000 soyadı eklendi.
- Sözlükte olmayan ad, yanındaki ifadeden tanınıyor: sıfat ("Kiracı", "the tenant",
  "mi vecina"), kişiye özgü eylem ("ile görüştüm", "signed", "ha pagado") ya da
  kimlik ve telefon numarası.
- Tireli, baş harfli ve ekli adların tamamı örtülüyor: "Al-Khatib", "Dong-hyun",
  "Ada M. Yılmaz", "J. Carter", "de la Fuente", "van der Berg". Önceden soyadı
  açıkta kalıyordu.
- Tam adı bir kez geçen kişi sonra yalnızca soyadıyla anılırsa o da örtülüyor. Aynı
  sitede sonraki mesajlarda da.

## Yer tutucular

- Aynı kişinin kısa anılışı aynı numarayı harfle alıyor: "Ada Yılmaz geldi. Yılmaz
  ödemedi." → "[KISI_1] geldi. [KISI_1A] ödemedi." Yapay zekâ ikisinin aynı kişi
  olduğunu biliyor, cevap çözülürken ikisi de kendi yazılışına dönüyor. Aynı
  soyadlı iki kişi varsa bağ kurulmuyor.

## Yanlış alarm

- 6.400 Türkçe, İspanyolca ve İngilizce arayüz cümlesinde yanlış alarm artmadı.
- "Müvekkil Şirket Yönetim Kurulu", "cliente Banco Santander", "El Salvador" gibi başlık,
  kurum ve yer adları artık kişi sanılmıyor.

## Test

- `test-adlar.js`: topluluk başına oranlar, 23 yazılış biçimi, tuzak cümleler.
  Oran bir toplulukta düşerse test kırılıyor.

Örtü Belge 0.4.0 aynı motoru kullanıyor.
