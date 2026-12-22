# Örtü Belge

[English below](#english)

Claude masaüstü uygulaması için yerel bir bağlayıcı. Word, PDF ve metin
dosyalarını **bilgisayarında** maskeler; Claude yalnızca senin onayladığın
maskeli metni görür. Tarayıcı eklentisiyle aynı tespit motorunu kullanır.

> **Durum:** 0.1.1, deneme sürümü. 0.1.0 Claude masaüstünde başlamıyordu, onu kurma.

## Kurulum

`ortu-belge-0.1.1.mcpb` dosyasına çift tıkla, Claude açılınca **Install** de.
Gerçek isimlerle hazırlanan belgelerin kaydedileceği klasörü seçebilirsin;
seçmezsen İndirilenler kullanılır.

## Kullanım

1. Claude'a "Örtü ile bir belge oku" de. Dosyayı sohbete **ekleme**: eklenen
   dosya maskelenmeden gider.
2. Tarayıcında yerel bir sayfa açılır. Belgeyi oraya bırak.
3. Neyin maskeleneceğini gör. Kaçan bir şey varsa metinde seç ya da yaz.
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
npm run paket     # ../ortu-belge-0.1.1.mcpb
```

Çalışma anındaki tek bağımlılık PDF okumak için `pdfjs-dist` (Apache-2.0).
docx okuyup yazan kod ve MCP sunucusu bu klasörde.

---

## English

A local connector for the Claude desktop app. It masks Word, PDF and text files
**on your computer**; Claude only sees the masked text you approve. It uses the
same detection engine as the browser extension.

**Install:** double-click `ortu-belge-0.1.1.mcpb` and choose **Install** in
Claude. You can pick the folder where finished documents are saved.

**Use:** ask Claude to read a document with Örtü. Don't attach the file to the
chat, because attachments are sent unmasked. A private page opens in your
browser: drop the file, check what will be masked, add anything that was missed,
approve. Ask Claude to save the answer as a Word file and the real names are put
back on your computer, where Claude can't see them.

**Limits:** detection uses rules and dictionaries and will miss things, so read
the text before you approve. Scanned PDFs and images can't be read. Formatting
is not preserved. Real values live in memory only: when Claude closes they are
gone, and the placeholders in that chat can no longer be resolved. If Claude has
another tool with access to the same folder, it could read the original there.
Masked text can still be personal data under the GDPR.
