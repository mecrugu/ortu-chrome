# Örtü Belge

[English below](#english)

> ChatGPT, Gemini ya da başka bir yapay zeka mı kullanıyorsun? Örtü'nün Chrome
> eklentisindeki **Belge maskele** sayfası aynı işi hepsi için yapar. Bu bağlayıcı,
> Claude masaüstünde sohbetten ayrılmadan çalışmak isteyenler için.

Claude masaüstü uygulaması için yerel bir bağlayıcı. Word, PDF ve metin
dosyalarını **bilgisayarında** maskeler; Claude yalnızca senin onayladığın
maskeli metni görür. Tarayıcı eklentisiyle aynı tespit motorunu kullanır.

> **Durum:** 0.4.1, deneme sürümü. Mac'te Claude masaüstüyle denendi. Windows'ta
> da kurulabilir ama henüz orada denenmedi.

## Kurulum

1. [Son sürümden](https://github.com/mecrugu/ortu-chrome/releases/latest) `ortu-belge-0.4.1.mcpb` dosyasını indir.
2. Dosyaya çift tıkla, Claude açılınca **Install** de.
3. Claude'u kapatıp yeniden aç ve yeni bir sohbet başlat.

Gerçek isimlerle hazırlanan belgelerin kaydedileceği klasörü seçebilirsin;
seçmezsen İndirilenler kullanılır.

## Kullanım

1. Claude'a "Örtü ile bir belge oku" de. Dosyayı sohbete **ekleme**: eklenen
   dosya maskelenmeden gider.
2. Tarayıcında yerel bir sayfa açılır. Belgeyi oraya bırak.
3. Neyin örtüleceğini gör. Kelimeye tıklayınca açılır ya da örtülür; kaçan bir
   şey varsa metinde seç ya da yaz.
4. Onayla. Claude yalnızca maskeli metni alır.
5. "Cevabı Word dosyası olarak kaydet" dersen gerçek isimler bilgisayarında
   yerine konur. Claude onları görmez.

## Ne yapar, ne yapmaz

- Bir kişinin bütün yazılışlarını birbirine bağlar: "Ada Yılmaz" `[KISI_BXT_1]`,
  yalnızca "Yılmaz" `[KISI_BXT_1A]`. Ortadaki üç harf oturumun kodudur; eski bir
  sohbetin jetonu yeni oturumda yanlış kişiye çözülemez.
- Dosya adını Claude'a söylemez.
- Ağ isteği yapmaz. Onay sayfası yalnızca bu bilgisayarda (127.0.0.1) açılır,
  onaydan sonra kapanır.
- Gerçek değerleri yalnızca bellekte tutar. Claude kapanınca silinirler; o
  sohbetteki jetonlar bir daha çözülemez, belgeyi yeniden okutman gerekir.
- **Her şeyi yakalamaz.** Kural ve sözlükle çalışır. Onaylamadan önce metni oku.
- Taranmış (yalnızca görüntü) PDF'i ve belgedeki resimleri okuyamaz.
- Biçimi korumaz: metni alır, çıktıyı sade bir Word dosyası olarak yazar.
- Claude'un aynı klasöre erişen başka bir aracı varsa özgün belgeyi oradan
  okuyabilir. Örtü bunu engelleyemez.
- Maskelenmiş metin GDPR'a göre hâlâ kişisel veri sayılabilir.

## Geliştirme

```
cd belge && npm i
npm test          # resmi MCP istemcisiyle uçtan uca testler dahil
npm run paket     # ../ortu-belge-0.4.1.mcpb
```

Çalışma anında npm bağımlılığı yok. PDF okuyucu `../vendor/pdfjs/` (Mozilla
pdf.js, Apache-2.0). Belge okuma, maskeleme ve onay ekranı Chrome eklentisiyle
ortak: `../engine/belge-*.js`, `../src/belge-ekran.js`.

---

## English

> Using ChatGPT, Gemini or another AI? The **Mask a document** page in the Örtü
> Chrome extension does the same for all of them. This connector is for people who
> want to stay inside the Claude desktop app.

A local connector for the Claude desktop app. It masks Word, PDF and text files
**on your computer**; Claude only sees the masked text you approve. It uses the
same detection engine as the browser extension.

> **Status:** 0.4.1, trial version. Tested on a Mac with the Claude desktop app. It
> can be installed on Windows but has not been tested there yet.

**Install:** download `ortu-belge-0.4.1.mcpb` from the
[latest release](https://github.com/mecrugu/ortu-chrome/releases/latest), double-click it and choose **Install** in Claude. Then quit
and reopen Claude and start a new chat. You can pick the folder where finished
documents are saved.

**Use:** ask Claude to read a document with Örtü. Don't attach the file to the
chat, because attachments are sent unmasked. A private page opens in your
browser: drop the file, check what will be masked (click a word to open or mask it), add
anything that was missed, approve. Ask Claude to save the answer as a Word file and the real names are put
back on your computer, where Claude can't see them.

**Limits:** detection uses rules and dictionaries and will miss things, so read
the text before you approve. Scanned PDFs and images can't be read. Formatting
is not preserved. Real values live in memory only: when Claude closes they are
gone, and the placeholders in that chat can no longer be resolved. If Claude has
another tool with access to the same folder, it could read the original there.
Masked text can still be personal data under the GDPR.
