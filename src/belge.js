// Örtü — belge sayfası.
//
// Belgeyi yapay zekaya yüklemeden önce maskeler, maskeli kopyayı indirir,
// gelen cevabı gerçek değerlere çevirir. Hangi yapay zeka olduğu fark etmez:
// Örtü burada bir siteye bağlı değil, dosya üretiyor.
//
// Belge metni yalnızca bu sekmenin belleğinde. Jeton haritası ise
// chrome.storage.session içinde (bellek; tarayıcı kapanınca silinir), çünkü
// cevap başka bir sekmede geliyor ve orada da seçip çözülebilmeli.
(async () => {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const EN_BUYUK = 40 * 1024 * 1024;

    const EK = {
        tr: {
            tMaske: 'Belge maskele', tCevap: 'Cevabı geri çevir',
            secNot: 'Word, PDF, txt, md ya da csv. Belge bu bilgisayardan çıkmaz. Maskeli kopyayı indirip istediğin yapay zekaya yüklersin.',
            baska: 'Başka belge', kopya: 'Metni kopyala', indir: 'Maskeli Word’ü indir', maskeliAd: 'maskeli-belge',
            indi: 'Maskeli dosya indi. Yapay zekaya özgün belgeyi değil, bunu yükle.',
            kopyalandi: 'Maskeli metin kopyalandı. Yapay zekaya bunu yapıştır.',
            cevapBas: 'Yapay zekanın cevabını buraya yapıştır', cevapYer: '[KISI_…] gibi yer tutucular gerçek değerlere çevrilir.',
            sonucBas: 'Gerçek değerlerle', sKopya: 'Kopyala', sIndir: 'Word dosyası indir', cevapAd: 'cevap',
            cevrildi: (n) => `${n} yer gerçek değere çevrildi.`, yok: 'Bu metinde yer tutucu yok.',
            bilinmeyen: (l) => `Karşılığı bulunamadı: ${l}. Gerçek değerler tarayıcı kapanınca silinir; belgeyi yeniden maskeleyip yeni kopyayla devam et.`,
            kopyaOldu: 'Kopyalandı.', indiOldu: 'Dosya indi. İçinde gerçek veriler var.', baslik: 'Örtü: belge maskele',
        },
        en: {
            tMaske: 'Mask a document', tCevap: 'Restore an answer',
            secNot: 'Word, PDF, txt, md or csv. The document stays on this computer. You download the masked copy and upload it to any AI you like.',
            baska: 'Another document', kopya: 'Copy text', indir: 'Download masked Word file', maskeliAd: 'masked-document',
            indi: 'The masked file is downloaded. Upload this one to the AI, not the original.',
            kopyalandi: 'Masked text copied. Paste this into the AI.',
            cevapBas: 'Paste the AI’s answer here', cevapYer: 'Placeholders like [PERSON_…] are turned back into the real values.',
            sonucBas: 'With the real values', sKopya: 'Copy', sIndir: 'Download Word file', cevapAd: 'answer',
            cevrildi: (n) => n === 1 ? '1 placeholder restored.' : `${n} placeholders restored.`, yok: 'There are no placeholders in this text.',
            bilinmeyen: (l) => `No value found for ${l}. Real values are erased when the browser closes; mask the document again and continue with the new copy.`,
            kopyaOldu: 'Copied.', indiOldu: 'The file is downloaded. It contains the real data.', baslik: 'Örtü: mask a document',
        },
        es: {
            tMaske: 'Enmascarar documento', tCevap: 'Restaurar respuesta',
            secNot: 'Word, PDF, txt, md o csv. El documento no sale de este ordenador. Descargas la copia enmascarada y la subes a la IA que quieras.',
            baska: 'Otro documento', kopya: 'Copiar texto', indir: 'Descargar Word enmascarado', maskeliAd: 'documento-enmascarado',
            indi: 'El archivo enmascarado se ha descargado. Sube este a la IA, no el original.',
            kopyalandi: 'Texto enmascarado copiado. Pégalo en la IA.',
            cevapBas: 'Pega aquí la respuesta de la IA', cevapYer: 'Los marcadores como [PERSONA_…] vuelven a sus valores reales.',
            sonucBas: 'Con los valores reales', sKopya: 'Copiar', sIndir: 'Descargar Word', cevapAd: 'respuesta',
            cevrildi: (n) => n === 1 ? '1 marcador restaurado.' : `${n} marcadores restaurados.`, yok: 'Este texto no tiene marcadores.',
            bilinmeyen: (l) => `No se encuentra el valor de ${l}. Los valores reales se borran al cerrar el navegador; vuelve a enmascarar el documento y sigue con la copia nueva.`,
            kopyaOldu: 'Copiado.', indiOldu: 'El archivo se ha descargado. Contiene los datos reales.', baslik: 'Örtü: enmascarar documento',
        },
    };

    const { settings: ham } = await chrome.storage.local.get('settings');
    const settings = ortuMigrate(ham);
    const dil = ortuPickLang(settings, navigator.language);

    // Gizli pencerede (Firefox) ayrı anahtar: pencere kapanınca background.js siliyor.
    const buSekme = await chrome.tabs.getCurrent().catch(() => null);
    const G = buSekme && buSekme.incognito ? 'gizli:' : '';

    // Oturum her seferinde depodan okunuyor: başka bir sekmede belge maskelenmiş
    // ya da popup'tan harita silinmiş olabilir.
    const oturumOku = async () =>
        OrtuBelgeOturum.yukle((await chrome.storage.session.get(G + 'belgeOturum'))[G + 'belgeOturum']);

    const pdfjsYukle = async () => {
        const p = await import(chrome.runtime.getURL('vendor/pdfjs/pdf.min.mjs'));
        p.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('vendor/pdfjs/pdf.worker.min.mjs');
        return p;
    };

    let belge = null, oturum = null, kayitli = false;
    // Kayıtlı oturum varsa o kullanılıyor. Yoksa: bellekteki hiç kaydedilmemişse
    // aynen kalıyor (ekranda görülen yer tutucular dosyadakiyle aynı olsun diye),
    // kaydedilip sonra popup'tan silinmişse yenisi açılıyor.
    async function oturumTazele() {
        const v = (await chrome.storage.session.get(G + 'belgeOturum'))[G + 'belgeOturum'];
        if (v || kayitli || !oturum) oturum = OrtuBelgeOturum.yukle(v);
        kayitli = !!v;
    }
    await oturumTazele();
    const maske = (o, s) => o.maskele(belge.metin, ortuBelgeBul(belge.metin, s.ekler, settings), dil, new Set(s.acik));
    // Önizleme kopya üzerinde: indirilmeyen belgenin adları haritaya girmez.
    const goster = (s) => ortuBelgeGorunum(maske(oturum.kopya(), s), { ...belge, ekler: s.ekler, dil });

    const ekran = ortuBelgeEkran({
        dil, ek: EK,
        islem: {
            async dosya(f) {
                if (f.size > EN_BUYUK) throw new Error('buyuk');
                const b = await ortuBelgeOku(f.name, new Uint8Array(await f.arrayBuffer()), pdfjsYukle);
                belge = { metin: b.metin, uyarilar: b.uyarilar, ad: f.name };
                await oturumTazele();
                return goster({ acik: [], ekler: [] });
            },
            async secim(s) { return goster(s); },
        },
    });
    const T = ekran.T;
    document.title = T.baslik;
    $('cevap').placeholder = T.cevapYer;

    // ─── Maskeli kopya ───────────────────────────────────────────────────────

    async function onayla() {
        await oturumTazele();
        const m = maske(oturum, ekran.secimler());
        // belgeHarita: sohbet sayfasında seçip çözerken service worker bunu ekliyor.
        await chrome.storage.session.set({ [G + 'belgeOturum']: oturum.veri(), [G + 'belgeHarita']: [...oturum.harita()] });
        kayitli = true;
        const n = m.gruplar.filter((g) => !g.acik).reduce((t, g) => t + g.adet, 0);
        chrome.runtime.sendMessage({ type: 'ortu:count', n }, () => void chrome.runtime.lastError);
        return m.metin;
    }

    async function indir(ad, md) {
        const url = URL.createObjectURL(new Blob([await ortuDocxYaz(md)],
            { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
        const a = document.createElement('a');
        a.href = url;
        // Dosya adı sabit: özgün ad çoğu zaman kişinin adını taşıyor.
        a.download = ad + '.docx';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
    const bildir = (id, metin) => { $(id).className = 'tamam'; $(id).textContent = metin; };

    $('indir').onclick = async () => { await indir(T.maskeliAd, await onayla()); bildir('durum', T.indi); };
    $('kopya').onclick = async () => { await navigator.clipboard.writeText(await onayla()); bildir('durum', T.kopyalandi); };
    $('baska').onclick = () => { belge = null; ekran.temizle(); $('sec').hidden = false; $('secDugme').focus(); };

    // ─── Cevabı geri çevirme ─────────────────────────────────────────────────

    let sonuc = '';
    async function cevir() {
        const c = (await oturumOku()).coz($('cevap').value);
        sonuc = c.metin;
        const p = document.createDocumentFragment();
        for (const x of c.parcalar) {
            if (!x.d) { p.append(x.m); continue; }
            const s = document.createElement('span');
            s.className = 'ort acik'; s.textContent = x.m;
            p.append(s);
        }
        $('sonuc').replaceChildren(p);
        const bos = !sonuc.trim();
        $('sKopya').disabled = $('sIndir').disabled = bos;
        const l = c.bilinmeyen.slice(0, 6).join(', ') + (c.bilinmeyen.length > 6 ? '…' : '');
        $('sonucNot').className = c.bilinmeyen.length ? 'acik' : '';
        $('sonucNot').textContent = bos ? '' : [c.adet ? T.cevrildi(c.adet) : c.bilinmeyen.length ? '' : T.yok,
            c.bilinmeyen.length ? T.bilinmeyen(l) : ''].filter(Boolean).join(' ');
    }
    $('cevap').oninput = cevir;
    $('sKopya').onclick = async () => { await navigator.clipboard.writeText(sonuc); bildir('sonucNot', T.kopyaOldu); };
    $('sIndir').onclick = async () => { await indir(T.cevapAd, sonuc); bildir('sonucNot', T.indiOldu); };

    function sekme(cevap) {
        $('maskele').hidden = cevap; $('cevir').hidden = !cevap;
        $('ad').hidden = cevap;
        $('tMaske').setAttribute('aria-pressed', String(!cevap));
        $('tCevap').setAttribute('aria-pressed', String(cevap));
        if (cevap) { cevir(); $('cevap').focus(); }
    }
    $('tMaske').onclick = () => sekme(false);
    $('tCevap').onclick = () => sekme(true);
})();
