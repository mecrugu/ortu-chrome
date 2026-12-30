# 1.3.0 — Firefox

**Firefox**

- Örtü artık Firefox 142 ve sonrasında da çalışıyor. Kod Chrome ile ortak; `npm run
  package` iki ayrı paket üretiyor.
- Firefox 162'de gerçek ProseMirror, Lexical ve Quill editörleriyle denendi: gönderim,
  yapıştırma, geri çözme, belge sayfası, popup, site ekleme ve sürekli gizli kip.
  ChatGPT, Claude ve Gemini'nin gerçek sayfalarında ve Tor Browser'da denenmedi.
- Tarayıcının site izni kapatılmışsa popup orada hiçbir şeyin denetlenmediğini söylüyor
  ve izni geri istiyor. Karşılama sayfası da gerekiyorsa aynı izni istiyor.

**Gizli pencereler**

- Gizli pencereden diske hiçbir şey yazılmıyor. Önceden, denetim kaydı açıksa site adı
  ve saat kaydediliyor, sayaç da artıyordu.
- Gizli pencerelerin token haritası bellekte ayrı duruyor ve son gizli pencere kapanınca
  siliniyor. Önceden tarayıcı kapanana kadar kalıyordu.
- Karşılama sayfası, Örtü'nün gizli pencerede kapalı olduğunu ve nasıl açılacağını söylüyor.

**Düzeltmeler**

- Desteklenmeyen sitelerde popup "korunuyor" yazıyor, "Bu siteyi ekle" düğmesi de hiç
  çıkmıyordu. İkisi de düzeldi. Bunun için `activeTab` izni eklendi: yalnızca eklenti
  düğmesine basınca açık sekmenin adresini okumaya yarıyor, kurulumda uyarı çıkarmıyor.
- GDPR ve AI Act taramaları kapalıyken denetim kaydı hiçbir şey kaydetmiyordu; artık tür
  ve sayı kaydediyor.
- Simgedeki sayaç yeşil yerine Örtü'nün lacivertinde.
- İngilizce ve İspanyolcada sayı 1 iken tekil yazılıyor.
