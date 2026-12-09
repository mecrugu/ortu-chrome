# Örtü 0.4.1 — gerçek editörlerde sessiz sızıntı düzeltildi

Bu sürümün tek konusu bir hata, ama ciddi olanı.

## Hata

Eklenti bugüne kadar yalnızca düz `<textarea>` üzerinde denenmişti. Oysa
ChatGPT, Claude ve benzerleri ProseMirror / Lexical gibi `contenteditable`
editörler kullanıyor. Gerçek kütüphanelerle kurulan yeni koşum takımı
şunu gösterdi:

**Lexical tabanlı bir editörde Örtü "maskelendi, gönderiliyor" bildirimi
gösteriyor, ama maskeleme alana hiç işlemiyor ve siteye GERÇEK VERİ
gidiyordu.** Kullanıcı korunduğunu sanıyordu.

Nedeni daraltıldı: `document.execCommand('insertText')` Lexical'da
**boşuk içeren metinde** sessizce düşüyor — komut `true` dönüyor, DOM hiç
değişmiyor. Boşluksuz 60 karakter geçiyor, "iki kelime" geçmiyor.
Editör `beforeinput`'u yakalayıp kendi güncellemesini yapıyor ve dışarıdan
kurulan DOM seçimini modeline bağlayamadığı için sonuç boşa çıkıyor.

## Düzeltme

Yazma artık tek bir deneme değil, **doğrulanan bir döngü**:

1. `insertHTML` (kaçışlanmış) — zengin editörlerde çalışan yöntem.
2. `insertText` + selectAll, sonra aralık seçimi.
3. Düz alanlarda native setter / `textContent`.

Her denemeden sonra alan geri okunuyor. Hiçbiri tutmazsa `writeValue`
**false** dönüyor ve çağıran **gönderimi başlatmıyor**: kullanıcı
"maskeli metin alana yazılamadı, gönderim durduruldu" uyarısını üç dilde
görüyor ve maskeli hâli panoya alabiliyor. Sessizce sızdırmaktansa hiç
göndermemek yeğdir.

Yan düzeltmeler: `requestAnimationFrame` olmayan ortamlar için yedek;
`execCommand` hiç yoksa boşuna üç tur dönmeme.

## Yeni koşum takımı

`tools/editor-test.js` + `tools/editors/` — gerçek ProseMirror ve Lexical
kurup Örtü'yü içlerinde çalıştırıyor. Her editör için ölçtüğü şey DOM
değil, **editörün iç modeli**: sahte bir textarea bu hatayı hiç
göstermiyordu.

Çalıştırmak için (eklenti kökünde):

    npm i prosemirror-state prosemirror-view prosemirror-model \
          prosemirror-schema-basic prosemirror-commands prosemirror-keymap \
          lexical @lexical/rich-text @lexical/history esbuild playwright
    npx esbuild tools/editors/pm.js  --bundle --outfile=tools/editors/dist/pm.js
    npx esbuild tools/editors/lex.js --bundle --outfile=tools/editors/dist/lex.js
    node tools/editor-test.js

Her editör için sınanan adımlar: yazılan metin modele giriyor mu, panel
gönderimi durduruyor mu, panel Escape ile kapanıyor mu, maskeli metin
modele işliyor mu, modelde gerçek veri kalıyor mu, siteye giden metin
temiz mi — hem gönder düğmesi hem Enter yolunda. Şu an 18/18 geçiyor.

## Doğrulama

- Dört birim takımı: 179 test, hepsi geçiyor.
- Editör koşum takımı: iki gerçek editör, 0 kırık adım.

`tools/dom-test.js` içinde üç test beklemeye alındı: alana yazma artık
asenkron (doğrula-ve-yeniden-dene turu), senkron varsayım geçersiz.
