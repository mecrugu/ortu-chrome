// Örtü — sayfa katmanı
//
// Üç iş yapar:
//   1) GÖNDERİM KORUMASI — Enter / gönder düğmesi anında metni denetler.
//   2) YAPIŞTIRMA KORUMASI — pano metni sayfaya girmeden denetler.
//   3) YAZARKEN ROZET — metne dokunmadan, yanında ne bulunduğunu gösterir.
//
// Neden dinleyiciler `window` üzerinde ve CAPTURE fazında?
// ChatGPT gibi editörler Enter'ı window + capture fazında yakalayıp
// stopImmediatePropagation çağırıyor. Dinleyici `document` üzerinde olursa
// sıra hiç gelmiyor ve mesaj maskelenmeden gidiyor. Aynı hedef ve fazda
// sıralama KAYIT SIRASINA göre olduğu için sayfanın kendi betiğinden önce
// kaydolmak gerekiyor — bu yüzden manifest'te run_at: document_start.

(() => {
    'use strict';

    let settings = { ...ORTU_DEFAULTS };
    let siteOn = true;
    // Arayüz dili ve o dildeki varlık etiketleri. Etiketler bir nesne olarak
    // maskeleme motoruna geçtiği için, dil değişince motoru hiç değiştirmeden
    // yalnızca bu nesne yenileniyor.
    let lang = 'tr';
    let labels = ORTU_LABELS;
    let adlar = {};              // token adları, bkz. ortuTokenNames
    const T = (k) => ortuT(k, lang);
    const host = ortuHostOf(location.href);

    // Kullanıcının az önce karar verdiği metin. Kendi tetiklediğimiz gönderim
    // (ve sitenin onun üzerine kendi düğmesine tıklaması) yeniden yakalanmasın
    // diye gerekli. Eskiden bu 250 ms'lik kör bir pencereydi: o sırada yazılan
    // BAŞKA bir metin de denetlenmeden geçiyordu. Artık izin metnin kendisine
    // bağlı; metin farklıysa süre dolmamış olsa da denetlenir.
    let onay = null;             // { metin, son }
    let lastTyped = null;
    // Bu sitede bu oturumda verilmiş token'lar. Numaralama buradan sürer ki
    // ikinci mesajdaki kişi yine [KISI_1] olmasın. Asıl kopya service
    // worker'da (chrome.storage.session, yalnızca bellek).
    let harita = new Map();
    let haritaYaziliyor = 0;
    let kapaliUyariVerildi = false;
    // Açık tür kümesi yalnızca ayar değişince yeniden kuruluyor. Eskiden her
    // çağrıda kuruluyordu ve yazarken tarama her 600 ms'de bir çalıştığı için
    // uzun metinde gereksiz iş çıkarıyordu.
    let enabledCache = null;

    chrome.storage.local.get(['settings'], (res) => applySettings(res && res.settings));

    chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local' || !changes.settings) return;
        applySettings(changes.settings.newValue);
    });

    function applySettings(raw) {
        settings = ortuMigrate(raw);
        siteOn = ortuSiteEnabled(settings, host);
        // Koruma açıldıysa "kapalı" uyarısı yeniden verilebilir olmalı: aynı
        // sayfada sonradan tekrar kapatılırsa yine sessiz kalmasın.
        if (active()) kapaliUyariVerildi = false;
        enabledCache = null;   // profil değişmiş olabilir
        lang = ortuPickLang(settings, navigator.language);
        labels = ortuLabels(lang);
        adlar = ortuTokenNames(lang);
        ORTU_UI.setLang(lang);
    }

    // Service worker'a mesaj. Eklenti güncellenince açık sekmelerdeki eski
    // betiğin chrome.* bağlantısı kopuyor ve sendMessage istisna atıyor;
    // yakalanmazsa maskeleme yarıda kalıp mesaj alanda asılı duruyordu.
    function mesaj(m, cb) {
        try {
            chrome.runtime.sendMessage(m, (res) => {
                void chrome.runtime.lastError;
                if (cb) cb(res);
            });
        } catch (_) {
            if (cb) cb(null);
        }
    }

    // Token haritasını service worker'daki asılla eşitler. Aynı site başka bir
    // sekmede de açık olabilir; sekmeye her dönüşte tazeleniyor.
    function haritaTazele() {
        if (haritaYaziliyor) return;
        mesaj({ type: 'ortu:get-map', host }, (res) => {
            if (haritaYaziliyor || !res || !Array.isArray(res.entries)) return;
            harita = new Map(res.entries);
        });
    }
    haritaTazele();
    window.addEventListener('focus', haritaTazele);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') haritaTazele();
    });

    // ── Alan yardımcıları ────────────────────────────────────────────────────

    function isEditable(el) {
        if (!el || el.nodeType !== 1) return false;
        // Şifre alanına hiç dokunulmaz.
        if (el.tagName === 'INPUT' && el.type === 'password') return false;
        if (el.tagName === 'TEXTAREA') return true;
        if (el.tagName === 'INPUT') return ['text', 'search', 'email', 'url', 'tel', ''].includes(el.type);
        if (el.isContentEditable === true) return true;
        // isContentEditable her ortamda yok; niteliğe de bakılır ve üst
        // elemanlar taranır (editörler çoğu zaman iç bir düğümü odaklar).
        return !!(el.closest && el.closest('[contenteditable=""], [contenteditable="true"]'));
    }

    function readValue(el) {
        if (!el) return '';
        if ('value' in el && typeof el.value === 'string') return el.value;
        return el.innerText || el.textContent || '';
    }

    // Metni alana yazmanın güvenilir yolu.
    //
    // execCommand('insertText') deprecated ama React/ProseMirror/Lexical'ın
    // duyduğu input olaylarını doğru üreten tek yol. Yine de TEK BAŞINA
    // yetmiyor: gönder düğmesine tıklanınca odak düğmeye geçiyor ve bazı
    // editörler (Lexical) odağı geri aldıktan sonra kendi iç seçimini bir
    // kare sonra kuruyor. O aradaki yazma denemesi DOM'u bile değiştirmeden
    // düşüyor — eklenti "maskelendi" diyor, site gerçek metni gönderiyor.
    // Gerçek ProseMirror ve Lexical ile koşan test bunu yakaladı.
    //
    // Bu yüzden yazma artık bir deneme değil, bir döngü: yaz → oku → tuttu
    // mu? Tutmadıysa sonraki yöntem. Hiçbiri tutmazsa false döner ve
    // çağıran gönderimi DURDURUR. Sessizce başarısız olmaktansa hiç
    // göndermemek yeğdir.
    // İki kare bekler. requestAnimationFrame her ortamda yok (jsdom, arka
    // planda duran sekme); yoksa makro göreve düşüyoruz, yoksa bekleme hiç
    // çözülmez ve yazma sonsuza kadar asılı kalır.
    const tick = () => new Promise((r) => {
        if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => requestAnimationFrame(r));
        } else {
            setTimeout(r, 0);
        }
    });
    const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();

    function selectAllIn(el) {
        if ('value' in el && typeof el.value === 'string') {
            // email/url gibi tiplerde setSelectionRange istisna atar.
            try { el.setSelectionRange(0, el.value.length); } catch (_) { el.select && el.select(); }
        } else {
            document.execCommand('selectAll', false, null);
        }
    }

    function selectRangeIn(el) {
        if ('value' in el && typeof el.value === 'string') return selectAllIn(el);
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
    }

    async function writeValue(el, text) {
        const hedef = norm(text);
        const oldu = () => norm(readValue(el)) === hedef;

        // Odağı geri almak yetmiyor. Lexical gibi editörler odak kaybında
        // kendi iç seçimlerini siliyor; dışarıdan kurulan DOM seçimini
        // tanımadıkları için yazmayı kabul ediyor (execCommand true dönüyor)
        // ama bir kare sonra modelden yeniden çizip geri alıyorlar. Önce
        // editörün İÇİNE gerçek bir imleç koyuyoruz ki editör seçimi
        // kendi modeline bağlasın.
        const odakla = async () => {
            el.focus();
            try {
                // İmleci kök elemanın değil, EN İÇTEKİ metin düğümünün
                // sonuna koyuyoruz. Lexical DOM seçimini kendi modeline
                // eşlerken kök seviyesindeki bir konumu çözemiyor.
                const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
                let son = null, n;
                while ((n = w.nextNode())) son = n;
                const r = document.createRange();
                if (son) { r.setStart(son, son.length); r.setEnd(son, son.length); }
                else { r.selectNodeContents(el); r.collapse(false); }
                const sel = window.getSelection();
                sel.removeAllRanges();
                sel.addRange(r);
                document.dispatchEvent(new Event('selectionchange'));
            } catch (_) { /* düz alanlarda gerekmiyor */ }
            await tick();
        };

        // Zengin editörlerde ÇALIŞAN tek yöntem bu.
        //
        // execCommand('insertText') boşluk içeren metinde Lexical'da sessizce
        // düşüyor: komut true dönüyor, DOM hiç değişmiyor. Boşluksuz metin
        // geçiyor, "iki kelime" geçmiyor — gerçek Lexical ile koşan test bunu
        // böyle daraltarak buldu. insertHTML ise hem Lexical'da hem
        // ProseMirror'da tutuyor. Metin bizim ürettiğimiz maskeli metin ama
        // kullanıcı girdisinden türüyor, bu yüzden kaçışlama şart.
        const kacisla = (t) => String(t)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
            .replace(/\r?\n/g, '<br>');
        const insertHTML  = () => { selectAllIn(el);   document.execCommand('insertHTML', false, kacisla(text)); };
        const insertAll   = () => { selectAllIn(el);   document.execCommand('insertText', false, text); };
        const insertRange = () => { selectRangeIn(el); document.execCommand('insertText', false, text); };
        const setDirect   = () => {
            if ('value' in el && typeof el.value === 'string') {
                const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement;
                Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, text);
            } else {
                el.textContent = text;
            }
            el.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }));
        };

        // Editörün kaç kare sonra toparlanacağı kestirilemiyor, o yüzden
        // artan gecikmeyle yeniden deniyoruz. Her denemeden sonra okuyup
        // doğruladığımız için fazladan deneme zararsız.
        // Düz input/textarea'da insertHTML'in işi yok.
        const zenginEditor = !('value' in el && typeof el.value === 'string');

        // execCommand olmayan ortamda (jsdom, bazı gömülü görünümler) üç tur
        // boşuna dönüp yarım saniye harcamanın anlamı yok.
        const komutVar = typeof document.execCommand === 'function';
        const turlar = komutVar ? [0, 80, 250] : [0];
        const yontemler = !komutVar ? []
            : zenginEditor ? [insertHTML, insertAll, insertRange]
            : [insertAll, insertRange];

        for (const gecikme of turlar) {
            if (gecikme) await new Promise((r) => setTimeout(r, gecikme));
            for (const yaz of yontemler) {
                try { await odakla(); yaz(); } catch (_) { /* sonraki */ }
                await tick();
                if (oldu()) return true;
            }
        }

        // Son çare. Düz textarea/input'ta tek çalışan yol; zengin
        // editörlerde editör geri alır. DOM'u bozabildiği için en sonda.
        try { await odakla(); setDirect(); } catch (_) { /* yok */ }
        await tick();
        return oldu();
    }

    // Yazma tutmadı: gönderim durur, metin kullanıcıda kalır, maskeli hâli
    // panoya alınabilir. Kullanıcı ne olduğunu bilmeli.
    function writeFailed(masked, yapistirma) {
        ORTU_UI.toast(T(yapistirma ? 'toast.pasteFailed' : 'toast.writeFailed'),
            T('toast.copyMasked'), () => {
                navigator.clipboard && navigator.clipboard.writeText(masked);
            }, 12000, 'hata');
    }

    // Gönder düğmesine tıklandığında hangi alanın denetleneceğini bulur.
    // Eskiden yalnızca `lastTyped`e bakılıyordu: kullanıcı metni YAPIŞTIRIP
    // (input olayı bizim yolumuzdan geçmeden) düğmeye tıkladığında alan
    // bulunamıyor ve gönderim hiç denetlenmeden çıkıyordu.
    function editableFor(btn) {
        if (isEditable(document.activeElement)) return document.activeElement;
        if (lastTyped && document.contains(lastTyped) && isEditable(lastTyped)) return lastTyped;
        const scopes = [btn.closest('form'), btn.parentElement,
            btn.closest('div[class]'), document].filter(Boolean);
        for (const scope of scopes) {
            const found = scope.querySelector &&
                scope.querySelector('textarea, [contenteditable="true"], [contenteditable=""]');
            if (found && isEditable(found)) return found;
        }
        return null;
    }

    function findSendButton(el) {
        const form = el.closest && el.closest('form');
        const scopes = [form, el.parentElement, el.closest && el.closest('div[class]'), document].filter(Boolean);
        const selectors = [
            'button[data-testid*="send" i]',
            'button[aria-label*="gönder" i]',
            'button[aria-label*="envia" i]',
            'button[aria-label*="send" i]',
            'button[type="submit"]',
            '[role="button"][aria-label*="send" i]',
        ];
        for (const scope of scopes) {
            for (const sel of selectors) {
                const btn = scope.querySelector && scope.querySelector(sel);
                if (btn && !btn.disabled) return btn;
            }
        }
        return null;
    }

    // ── Analiz ───────────────────────────────────────────────────────────────

    function analyze(text) {
        if (!enabledCache) enabledCache = ortuResolveEntities(settings, ORTU_ALL_ENTITIES);
        // Bu sohbette örtülmüş kişiler: sonraki mesajda yalnızca soyadıyla da geçse tanınsın.
        const bilinen = [...harita].filter(([t]) => /^\[(?:KISI|PERSON|PERSONA)_/.test(t)).map(([, v]) => v);
        return ortuDetect(text, { enabled: enabledCache, threshold: settings.threshold, bilinen });
    }

    function active() {
        return settings.enabled && siteOn;
    }

    // ── Uyum değerlendirmesi ─────────────────────────────────────────────────
    //
    // Maskelemeden tamamen ayrı çalışır ve metne dokunmaz. Modüller kapalıysa
    // hiç çağrılmaz, böylece varsayılan davranış birebir eskisi gibi kalır.

    function complianceFor(text, findings) {
        if (!settings.gdprMode && !settings.aiActMode) return null;
        try {
            return ortuComplianceScan(text, findings, { host, settings });
        } catch (_) {
            return null;   // uyum katmanı hata verirse gönderim engellenmemeli
        }
    }

    // Kişisel veri YOKKEN de paneli açması gereken durumlar. "Adayları sırala"
    // isteğinde maskelenecek hiçbir şey yok ama Annex III.4 kapsamına giriyor;
    // yalnızca bulgu sayısına bakılsaydı bu uyarı hiç görünmezdi.
    // Uyum özeti bildirimde görünüyor; motorun Türkçe özeti yerine burada
    // kodlardan kuruluyor ki seçili dilde çıksın.
    function compSummary(rep) {
        if (!rep) return null;
        const bits = [], g = rep.gdpr, a = rep.aiAct;
        if (g && g.applicable) {
            if (g.specialCategories.length) bits.push(T('comp.sum.art9'));
            else if (g.criminal.length) bits.push(T('comp.sum.art10'));
            else bits.push(T('comp.sum.personal'));
            if (g.transfer && g.transfer.chapterV) bits.push(T('comp.sum.transfer'));
        }
        if (a && a.applicable) {
            if (a.prohibited.length) bits.push(T('comp.sum.prohibited'));
            else if (a.highRisk.length) bits.push(T('comp.sum.highRisk'));
            else if (a.transparency.length) bits.push(T('comp.sum.transparency'));
        }
        return bits.length ? bits.join(' · ') : null;
    }

    function complianceStops(rep) {
        if (!rep || !rep.aiAct) return false;
        return rep.aiAct.prohibited.length > 0 || rep.aiAct.highRisk.length > 0;
    }

    // Kurumsal denetim kaydı. İÇERİK TAŞIMAZ — ortuComplianceRecord yalnızca
    // tür, sayı ve madde numarası üretir; testle de doğrulanıyor.
    function logCompliance(rep, meta) {
        if (!settings.auditLog) return;
        try {
            // Taramalar kapalıysa rapor yok; kayıt yine tür ve sayıyla tutulur.
            const rec = ortuComplianceRecord(rep || { host }, meta);
            if (rec) mesaj({ type: 'ortu:audit', rec });
        } catch (_) { /* kayıt başarısız olursa akış bozulmaz */ }
    }

    // Token haritasını service worker'a gönder: chrome.storage.session içinde,
    // yalnızca bellekte tutulur, diske yazılmaz.
    function storeMap(map) {
        if (!map || !map.size) return;
        for (const [token, value] of map) harita.set(token, value);
        haritaYaziliyor++;
        mesaj({ type: 'ortu:store-map', host, entries: [...map.entries()] },
            () => { haritaYaziliyor--; });
    }

    const metinOnayli = (text) =>
        !!onay && Date.now() < onay.son && norm(text) === onay.metin;
    const onayla = (text) => { onay = { metin: norm(text), son: Date.now() + 800 }; };

    // ── 1. Gönderim koruması ─────────────────────────────────────────────────

    function submitGuard(event, el, resume) {
        const text = readValue(el);
        if (metinOnayli(text)) return false;
        // Analiz preventDefault'tan ÖNCE çalışır: metin temizse veya motor hata
        // verirse gönderim hiç kesilmez. Kullanıcının mesajını rehin almıyoruz.
        let findings = [];
        try {
            findings = analyze(text);
        } catch (err) {
            return false;
        }
        const rep = complianceFor(text, findings);
        if (!ortuShouldIntercept(text, findings, settings) && !complianceStops(rep)) return false;

        event.preventDefault();
        event.stopImmediatePropagation();

        // Otomatik modu delen iki durum:
        //   1) Art. 5 yasak uygulaması — sessizce geçiştirilemez.
        //   2) Maskelenecek hiçbir şey yokken yalnızca uyum bulgusu yüzünden
        //      durduk. Otomatik maskeleme burada anlamsız olurdu; kullanıcı
        //      "0 veri maskelendi" bildirimi görüp uyarıyı hiç görmezdi.
        const forcePanel = !!rep && (
            (rep.aiAct && rep.aiAct.prohibited.length > 0) ||
            (complianceStops(rep) && findings.length === 0)
        );

        // Panel açıkken harita tazelenebilir; önizlemede görülen token ile
        // giden token aynı kalsın diye bu kararın haritası sabitleniyor.
        const onceki = new Map(harita);

        if (settings.sendMode === 'otomatik' && !forcePanel) {
            const masked = ortuMask(text, findings, { style: settings.style, labels, adlar, onceki });
            storeMap(masked.map);
            (async () => {
                if (!await writeValue(el, masked.text)) return writeFailed(masked.text);
                bump(findings.length);
                logCompliance(rep, { action: 'send', masked: findings.length, kept: 0, findings });
                // Otomatik modda panel açılmıyor ama uyum bulgusu varsa bildirimde
                // anılıyor; yoksa kullanıcı yükümlülükten hiç haberdar olmaz.
                const note = compSummary(rep);
                ORTU_UI.toast(findings.length + T('toast.maskedSending') + (note ? ' · ' + note : ''));
                setTimeout(() => resume(el), 30);
            })();
            return true;
        }

        ORTU_UI.showPanel({
            text, findings, settings, labels, adlar, lang, onceki, reason: 'send', hedef: el,
            compliance: rep,
            onSettings: (patch) => saveSettings(patch),
            onConfirm: async (kept, s) => {
                const masked = ortuMask(text, findings, { style: s.style, kept, labels, adlar, onceki });
                storeMap(masked.map);
                // Yazma tutmazsa gönderim BAŞLAMAZ: kullanıcı onayladığı için
                // maskelenmiş sanıp gerçek metni göndermemeli.
                if (!await writeValue(el, masked.text)) return writeFailed(masked.text);
                bump(findings.length - kept.size);
                logCompliance(rep, { action: 'send', masked: findings.length - kept.size, kept: kept.size, findings });
                setTimeout(() => resume(el), 30);
            },
            onRaw: () => resume(el),
            onCancel: () => { /* metin alanda kalır, gönderim iptal */ },
        });
        return true;
    }

    // Gönderimi yeniden tetikle. Başarısız olursa mesaj KAYBOLMAZ: maskeli
    // metin alanda hazır bekler ve kullanıcıya Enter'a basması söylenir.
    function resumeByEnter(el) {
        onayla(readValue(el));
        el.focus();
        const opts = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
        el.dispatchEvent(new KeyboardEvent('keydown', opts));
        el.dispatchEvent(new KeyboardEvent('keyup', opts));
        // Denetim her durumda yapılır. Eskiden yalnızca olay iptal EDİLMEDİĞİNDE
        // yedek yol deneniyordu; oysa sayfa preventDefault çağırıp yine de
        // göndermeyebiliyor (düğme pasifse) ve mesaj sessizce asılı kalıyordu.
        setTimeout(() => {
            if (readValue(el).trim().length) {
                const btn = findSendButton(el);
                if (btn) btn.click();
                else ORTU_UI.toast(T('toast.readyPressEnter'));
            }
        }, 220);
    }

    function resumeByClick(btn) {
        return (el) => {
            onayla(readValue(el));
            btn.click();
        };
    }

    window.addEventListener('keydown', (e) => {
        // Panel karar beklerken odak editöre kaçabiliyor: Tab ile, ya da sohbet
        // sitelerinin her tuşta odağı metin kutusuna geri çekmesiyle. Bu dal
        // eskiden yalnızca "return" idi ve o anda basılan Enter ham metni
        // gönderiyordu — kullanıcı daha panele cevap vermemişken.
        if (ORTU_UI.isPanelOpen()) {
            if (isEditable(e.target) && !e.metaKey && !e.ctrlKey && e.key !== 'Escape') {
                e.preventDefault();
                e.stopImmediatePropagation();
                ORTU_UI.focusPanel();
            }
            return;
        }
        if (!active() || settings.sendMode === 'kapali') return;
        if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
        const el = e.target;
        if (!isEditable(el)) return;
        submitGuard(e, el, resumeByEnter);
    }, true);

    window.addEventListener('click', (e) => {
        const panelAcik = ORTU_UI.isPanelOpen();
        if (!panelAcik && (!active() || settings.sendMode === 'kapali')) return;
        const btn = e.target.closest && e.target.closest('button, [role="button"]');
        if (!btn) return;
        // DİKKAT: btn.type özelliği, nitelik yazılmamış her <button> için
        // "submit" döner. Özelliği kullanmak sayfadaki HER düğmeyi gönder
        // düğmesi sayıyordu ("kopyala", "yeni sohbet" dahil). Niteliğe bakılır.
        const hint = ((btn.getAttribute('data-testid') || '') + ' ' +
                      (btn.getAttribute('aria-label') || '') + ' ' +
                      (btn.getAttribute('type') || '')).toLowerCase();
        // Tanımadığı düğmeye karışmaz. Enter yolu birincil, bu yol yedek.
        // "envia" Katalancayı da (Envia) kapsıyor, "enviar"ı zaten içeriyor.
        if (!/send|gönder|envia|envoyer|submit/.test(hint)) return;
        // Panel karar beklerken klavyeyle gönder düğmesine basılırsa da durur.
        if (panelAcik) {
            e.preventDefault();
            e.stopImmediatePropagation();
            return;
        }
        const el = editableFor(btn);
        if (!el || !readValue(el).trim()) return;
        submitGuard(e, el, resumeByClick(btn));
    }, true);

    // ── 2. Yapıştırma koruması ───────────────────────────────────────────────

    window.addEventListener('paste', (e) => {
        if (!active() || settings.pasteMode === 'kapali') return;
        const el = e.target;
        if (!isEditable(el)) return;
        const text = (e.clipboardData || window.clipboardData).getData('text/plain');
        if (!text) return;

        let findings = [];
        try { findings = analyze(text); } catch (_) { return; }
        const rep = complianceFor(text, findings);
        if (!ortuShouldIntercept(text, findings, settings) && !complianceStops(rep)) return;

        e.preventDefault();
        e.stopImmediatePropagation();

        const forcePanel = !!rep && (
            (rep.aiAct && rep.aiAct.prohibited.length > 0) ||
            (complianceStops(rep) && findings.length === 0)
        );

        const onceki = new Map(harita);

        if (settings.pasteMode === 'sessiz' && !forcePanel) {
            const masked = ortuMask(text, findings, { style: settings.style, labels, adlar, onceki });
            storeMap(masked.map);
            const before = readValue(el);
            (async () => {
                // Sonuç beklenmeden "maskelendi" deniyordu; yazma tutmadığında
                // kullanıcı boş alana bakarken başarı bildirimi görüyordu.
                if (!await insertAtCursor(el, masked.text)) return writeFailed(masked.text, true);
                bump(findings.length);
                logCompliance(rep, { action: 'paste', masked: findings.length, kept: 0, findings });
                ORTU_UI.toast(findings.length + T('toast.masked'), T('toast.undo'), () => {
                    // Yalnızca yapıştırılan parça geri alınır. Metin satır
                    // ortasına girmiş ya da ardından yazılmış olabilir.
                    const simdi = readValue(el);
                    const i = simdi.indexOf(masked.text);
                    writeValue(el, i < 0 ? before + text
                        : simdi.slice(0, i) + text + simdi.slice(i + masked.text.length));
                });
            })();
            return;
        }

        ORTU_UI.showPanel({
            text, findings, settings, labels, adlar, lang, onceki, reason: 'paste', hedef: el,
            compliance: rep,
            onSettings: (patch) => saveSettings(patch),
            onConfirm: async (kept, s) => {
                const masked = ortuMask(text, findings, { style: s.style, kept, labels, adlar, onceki });
                storeMap(masked.map);
                if (!await insertAtCursor(el, masked.text)) return writeFailed(masked.text, true);
                bump(findings.length - kept.size);
                logCompliance(rep, { action: 'paste', masked: findings.length - kept.size, kept: kept.size, findings });
            },
            onRaw: () => insertAtCursor(el, text),
        });
    }, true);

    async function insertAtCursor(el, text) {
        const oncesi = readValue(el);
        el.focus();
        await tick();
        try {
            document.execCommand('insertText', false, text);
        } catch (_) { /* yedeğe düş */ }
        await tick();
        if (norm(readValue(el)) !== norm(oncesi)) return true;
        // Hiçbir şey değişmedi: tüm içeriği yeniden yazmayı dene.
        return writeValue(el, oncesi + text);
    }

    // ── 3. Yazarken rozet ────────────────────────────────────────────────────

    let typingTimer = null;

    // Koruma o sitede kapalıyken sayfada hiçbir iz yoktu: kullanıcı
    // korunduğunu sanarak kişisel veri yazabiliyordu. Bu eklentide yanlış
    // güven üreten tek durum buydu. Artık sayfa başına BİR KEZ haber
    // veriliyor — metne dokunulmadan, hiç tarama yapılmadan. Tekrarı yok:
    // korumayı bilerek kapatmış olana dırdır etmemek gerekiyor.
    // (Bayrak yukarıda: applySettings koruma açılınca sıfırlıyor.)
    function kapaliUyari(el) {
        if (kapaliUyariVerildi || ORTU_UI.isPanelOpen()) return;
        const text = readValue(el);
        if (!text || text.length < settings.minLength) return;
        kapaliUyariVerildi = true;
        ORTU_UI.showBadge(el, T(!settings.enabled ? 'badge.allOff' : 'badge.siteOff'), () => {
            // İkisi birden kapalı olabilir. Yalnızca genel anahtarı açmak
            // "koruma açıldı" deyip siteyi kapalı bırakırdı.
            const yeni = { ...settings, enabled: true };
            if (!ortuSiteEnabled(yeni, host)) {
                yeni.perSite = { ...(settings.perSite || {}), [host]: true };
            }
            saveSettings(yeni);
            applySettings(settings);
            ORTU_UI.toast(T('toast.turnedOn'));
            // Kutuda duran metin kapalıyken yazıldı ve hiç denetlenmedi:
            // bir sonraki tuşu beklemeden şimdi bak.
            tara(el);
        }, 'kapali');
    }

    // Metne DOKUNULMAZ; yalnızca ne bulunduğu gösterilir.
    function tara(el) {
        if (ORTU_UI.isPanelOpen() || !settings.typingHints) return;
        const text = readValue(el);
        let findings = [];
        try { findings = analyze(text); } catch (_) { return; }
        if (!ortuShouldIntercept(text, findings, settings)) return ORTU_UI.hideBadge();
        const s = ortuSummarize(findings, labels);
        ORTU_UI.showBadge(el, T(s.total === 1 ? 'badge.bulundu.bir' : 'badge.bulundu.cok').replace('{n}', s.total)
            + ortuGroupText(s.groups, 2), () => maskField(el));
    }

    window.addEventListener('input', (e) => {
        const el = e.target;
        if (!isEditable(el)) return;
        lastTyped = el;
        if (!active()) return kapaliUyari(el);
        if (!settings.typingHints) return;
        clearTimeout(typingTimer);
        typingTimer = setTimeout(() => { if (active()) tara(el); }, 600);
    }, true);

    window.addEventListener('scroll', () => ORTU_UI.hideBadge(), true);
    window.addEventListener('blur', () => ORTU_UI.hideBadge(), true);

    // ── Menü ve kısayol komutları ────────────────────────────────────────────

    function maskField(el) {
        const target = el || document.activeElement;
        if (!isEditable(target)) return ORTU_UI.toast(T('toast.clickFieldFirst'));
        const text = readValue(target);
        const findings = analyze(text);
        const rep = complianceFor(text, findings);
        if (!findings.length && !complianceStops(rep)) {
            return ORTU_UI.toast(T('toast.nothingFound'));
        }
        const onceki = new Map(harita);
        ORTU_UI.showPanel({
            text, findings, settings, labels, adlar, lang, onceki, reason: 'field', hedef: target,
            compliance: rep,
            onSettings: (patch) => saveSettings(patch),
            onConfirm: async (kept, s) => {
                const masked = ortuMask(text, findings, { style: s.style, kept, labels, adlar, onceki });
                storeMap(masked.map);
                if (!await writeValue(target, masked.text)) return writeFailed(masked.text, true);
                bump(findings.length - kept.size);
                logCompliance(rep, { action: 'field', masked: findings.length - kept.size, kept: kept.size, findings });
            },
            onRaw: () => { },
        });
    }

    function decodeSelection() {
        const sel = String(window.getSelection());
        if (!sel.trim()) return ORTU_UI.toast(T('toast.selectTextFirst'));
        if (!ortuHasTokens(sel)) return ORTU_UI.toast(T('toast.noTokens'));
        mesaj({ type: 'ortu:get-map', host, belge: true }, (res) => {
            // Service worker'a ulaşılamazsa sayfadaki kopya yeterli.
            const map = res && Array.isArray(res.entries) ? new Map(res.entries) : harita;
            const decoded = ortuDecode(sel, map);
            if (decoded === sel) return ORTU_UI.toast(T('toast.noMapping'));
            showDecoded(decoded);
        });
    }

    function showDecoded(text) {
        ORTU_UI.showPanel({
            text, findings: [], settings, labels, lang, reason: 'decode',
            onConfirm: () => {
                if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => { });
                ORTU_UI.toast(T('toast.copied'));
            },
            onRaw: () => { },
        });
    }

    chrome.runtime.onMessage.addListener((msg) => {
        if (!msg || !msg.type) return;
        if (msg.type === 'ortu:mask-field') maskField(null);
        else if (msg.type === 'ortu:decode-selection') decodeSelection();
    });

    // ── Ayar yazma ve sayaç ──────────────────────────────────────────────────

    function saveSettings(patch) {
        settings = ortuMigrate({ ...settings, ...patch });
        enabledCache = null;
        try {
            chrome.storage.local.set({ settings }, () => void chrome.runtime.lastError);
        } catch (_) { /* eklenti güncellendi; ayar bu sayfa için geçerli kalır */ }
    }

    // Yalnızca TOPLAM sayı tutulur. İçerik hiçbir zaman saklanmaz.
    function bump(n) {
        if (!n) return;
        mesaj({ type: 'ortu:count', n });
    }
})();
