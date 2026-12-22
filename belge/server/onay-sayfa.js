// Örtü Belge — yerel onay sayfasının sunucuyla konuşan kısmı. Ekranın kendisi
// eklentiyle ortak: src/belge-ekran.js.
(() => {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const EK = {
        tr: {
            gMaske: 'Claude’un göreceği', gonder: 'Onayla ve Claude’a gönder',
            secNot: 'Word, PDF, txt, md ya da csv. Belge bu bilgisayardan çıkmaz; Claude yalnızca onayladığın maskeli metni görür.',
            gitti: 'Maskeli metin Claude’a gitti', gittiNot: 'Sohbete dönebilirsin. Bu sekmeyi kapatabilirsin.',
            iptal: 'Hiçbir şey gönderilmedi', iptalNot: 'Bu sekmeyi kapatabilirsin.',
            koptu: 'Bağlantı koptu', koptuNot: 'Claude kapanmış ya da sayfanın süresi dolmuş olabilir. Sohbette belgeyi yeniden iste.',
        },
        en: {
            gMaske: 'What Claude will see', gonder: 'Approve and send to Claude',
            secNot: 'Word, PDF, txt, md or csv. The document stays on this computer; Claude only sees the masked text you approve.',
            gitti: 'The masked text went to Claude', gittiNot: 'You can go back to the chat and close this tab.',
            iptal: 'Nothing was sent', iptalNot: 'You can close this tab.',
            koptu: 'Connection lost', koptuNot: 'Claude may have closed, or this page expired. Ask for the document again in the chat.',
        },
        es: {
            gMaske: 'Lo que verá Claude', gonder: 'Aprobar y enviar a Claude',
            secNot: 'Word, PDF, txt, md o csv. El documento no sale de este ordenador; Claude solo ve el texto enmascarado que apruebes.',
            gitti: 'El texto enmascarado se ha enviado a Claude', gittiNot: 'Puedes volver al chat y cerrar esta pestaña.',
            iptal: 'No se ha enviado nada', iptalNot: 'Puedes cerrar esta pestaña.',
            koptu: 'Se ha perdido la conexión', koptuNot: 'Puede que Claude se haya cerrado o que la página haya caducado. Vuelve a pedir el documento en el chat.',
        },
    };
    const dil = ortuBelgeDil(navigator.languages || [navigator.language]);
    let bitti = false;

    async function iste(yol, govde, baslik = {}) {
        let r;
        try {
            r = await fetch(yol, { method: 'POST', body: govde, headers: { 'X-Ortu': '1', 'X-Ortu-Dil': dil, ...baslik } });
        } catch { kapat('koptu'); throw new Error('koptu'); }
        if (r.status === 410 || r.status === 403 || r.status === 404) { kapat('koptu'); throw new Error('koptu'); }
        const j = await r.json();
        if (!r.ok) throw new Error(j.hata || 'okunamadi');
        return j;
    }

    const ekran = ortuBelgeEkran({
        dil, ek: EK,
        islem: {
            dosya: (f) => iste('dosya', f, { 'X-Ortu-Ad': encodeURIComponent(f.name) }),
            secim: (s) => iste('secim', JSON.stringify(s)),
        },
    });

    function kapat(durum) {
        bitti = true;
        ekran.temizle();
        $('sec').hidden = true;
        $('bittiBas').textContent = ekran.T[durum]; $('bittiNot').textContent = ekran.T[durum + 'Not'];
        $('bitti').dataset.durum = durum;   // zarf yalnızca gerçekten gittiyse kapalı çiziliyor
        $('bitti').hidden = false;
    }

    $('vazgec').onclick = async () => { try { await iste('vazgec', '{}'); kapat('iptal'); } catch { /* kapat() gösterdi */ } };
    $('gonder').onclick = async () => {
        $('gonder').disabled = true;
        try { await iste('onay', JSON.stringify(ekran.secimler())); kapat('gitti'); } catch { $('gonder').disabled = false; }
    };

    // Sayfa yanlışlıkla kapatılıp yeniden açılırsa kaldığı yerden devam eder.
    iste('durum', '{}').then((d) => { if (d.veri) ekran.geriYukle(d.veri); }).catch(() => { });
    setInterval(() => { if (!bitti) iste('nabiz', '{}').catch(() => { }); }, 5000);
    addEventListener('pagehide', () => {
        if (!bitti) fetch('kapandi', { method: 'POST', body: '{}', keepalive: true, headers: { 'X-Ortu': '1' } }).catch(() => { });
    });
})();
