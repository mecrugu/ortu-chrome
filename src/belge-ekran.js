// Örtü — belge onay ekranı.
//
// Belge seçme, maskeli/gerçek görünüm, değer listesi, metinde seçip ekleme.
// İki yerde kullanılıyor: eklentinin belge sayfası (src/belge.js) ve Claude
// masaüstü bağlayıcısının yerel sayfası (belge/server/onay-sayfa.js). Ekran
// hesap yapmaz; `islem` ile verilen iki işlevi çağırır.
//
// Belge metni sayfaya yalnızca textContent ile yazılır, hiçbir zaman HTML olarak.
(function (kok) {
    'use strict';

    const METIN = {
      tr: {
        ne: 'belge kontrolü', birak: 'Belgeyi buraya bırak', sec: 'Bilgisayardan seç',
        gMaske: 'Yapay zekanın göreceği', gGercek: 'Gerçek metin', ipucu: 'Kaçan bir şey varsa metinde seç',
        listeNot: 'İşaretini kaldırdığın değer açık gider.', maskele: 'Maskele', ekleYer: 'Kaçan bir değer yaz',
        vazgec: 'Vazgeç', yukleniyor: 'Okunuyor…',
        sayi: (n) => n === 0 ? 'Maskelenecek bir şey bulunamadı' : `${n} değer maskelenecek`,
        yer: (n) => n === 1 ? '1 yerde' : `${n} yerde`,
        durum: 'Örtü her şeyi yakalamaz. Göndermeden önce metne göz at.',
        acik: (n) => `${n} değer açık gidecek.`, yok: 'Metni okuyup eksikleri kendin ekleyebilirsin.',
        turler: { KISI: 'Kişi', KURUM: 'Kurum', ADRES: 'Adres', DIGER: 'Diğer' }, secili: 'Maskele:',
        uyari: { yorum: 'Word yorumları da metnin sonuna eklendi.', resim: 'Belgede resim var. Resimler okunmadı ve gönderilmeyecek.', bosSayfa: (a, b) => `${b} sayfanın ${a} tanesinde okunabilir metin yok, büyük olasılıkla taranmış. O sayfalar gönderilmeyecek.` },
        hata: { uzanti: 'Bu dosya türü okunamıyor. Word (.docx), PDF, txt, md ya da csv dene. Eski .doc dosyasını Word’de .docx olarak kaydet.', taranmis: 'Bu PDF’te metin yok, yalnızca görüntü var. Önce metin tanımadan (OCR) geçirmen gerekiyor.', sifreli: 'Dosya parolalı. Parolasını kaldırıp yeniden dene.', bos: 'Belgede okunabilir metin yok.', buyuk: 'Dosya 40 MB sınırını aşıyor.', uzun: 'Belge çok uzun. Bölüp yeniden dene.', pdfjs: 'Bu kurulumda PDF okunamıyor. Belgeyi .docx olarak dene.', okunamadi: 'Dosya okunamadı, bozuk olabilir.' },
      },
      en: {
        ne: 'document check', birak: 'Drop the document here', sec: 'Choose a file',
        gMaske: 'What the AI will see', gGercek: 'Real text', ipucu: 'Select anything that was missed',
        listeNot: 'Values you untick are sent as they are.', maskele: 'Mask', ekleYer: 'Type a missed value',
        vazgec: 'Cancel', yukleniyor: 'Reading…',
        sayi: (n) => n === 0 ? 'Nothing found to mask' : n === 1 ? '1 value will be masked' : `${n} values will be masked`,
        yer: (n) => n === 1 ? 'in 1 place' : `in ${n} places`,
        durum: 'Örtü does not catch everything. Look over the text before you send it.',
        acik: (n) => n === 1 ? '1 value will be sent unmasked.' : `${n} values will be sent unmasked.`, yok: 'Read the text and add anything that is missing.',
        turler: { KISI: 'Person', KURUM: 'Organisation', ADRES: 'Address', DIGER: 'Other' }, secili: 'Mask as:',
        uyari: { yorum: 'Word comments were added at the end of the text.', resim: 'The document has images. They were not read and will not be sent.', bosSayfa: (a, b) => `${a} of ${b} pages have no readable text and are probably scanned. Those pages will not be sent.` },
        hata: { uzanti: 'This file type can’t be read. Try Word (.docx), PDF, txt, md or csv. Save an old .doc file as .docx in Word first.', taranmis: 'This PDF has no text, only images. It needs text recognition (OCR) first.', sifreli: 'The file has a password. Remove it and try again.', bos: 'The document has no readable text.', buyuk: 'The file is over the 40 MB limit.', uzun: 'The document is too long. Split it and try again.', pdfjs: 'PDFs can’t be read in this installation. Try the document as .docx.', okunamadi: 'The file could not be read. It may be damaged.' },
      },
      es: {
        ne: 'control del documento', birak: 'Suelta aquí el documento', sec: 'Elegir un archivo',
        gMaske: 'Lo que verá la IA', gGercek: 'Texto real', ipucu: 'Selecciona lo que se haya escapado',
        listeNot: 'Los valores que desmarques se envían tal cual.', maskele: 'Enmascarar', ekleYer: 'Escribe un valor que falte',
        vazgec: 'Cancelar', yukleniyor: 'Leyendo…',
        sayi: (n) => n === 0 ? 'No se ha encontrado nada que enmascarar' : n === 1 ? 'Se enmascarará 1 valor' : `Se enmascararán ${n} valores`,
        yer: (n) => n === 1 ? 'en 1 lugar' : `en ${n} lugares`,
        durum: 'Örtü no lo detecta todo. Revisa el texto antes de enviarlo.',
        acik: (n) => n === 1 ? '1 valor se enviará sin enmascarar.' : `${n} valores se enviarán sin enmascarar.`, yok: 'Lee el texto y añade lo que falte.',
        turler: { KISI: 'Persona', KURUM: 'Organización', ADRES: 'Dirección', DIGER: 'Otro' }, secili: 'Enmascarar como:',
        uyari: { yorum: 'Los comentarios de Word se han añadido al final del texto.', resim: 'El documento tiene imágenes. No se han leído y no se enviarán.', bosSayfa: (a, b) => `${a} de ${b} páginas no tienen texto legible; probablemente están escaneadas. No se enviarán.` },
        hata: { uzanti: 'No se puede leer este tipo de archivo. Prueba con Word (.docx), PDF, txt, md o csv. Guarda antes el .doc antiguo como .docx.', taranmis: 'Este PDF no tiene texto, solo imágenes. Antes necesita reconocimiento de texto (OCR).', sifreli: 'El archivo tiene contraseña. Quítala e inténtalo de nuevo.', bos: 'El documento no tiene texto legible.', buyuk: 'El archivo supera el límite de 40 MB.', uzun: 'El documento es demasiado largo. Divídelo e inténtalo de nuevo.', pdfjs: 'En esta instalación no se pueden leer PDF. Prueba con .docx.', okunamadi: 'No se ha podido leer el archivo. Puede estar dañado.' },
      },
    };

    const $ = (id) => document.getElementById(id);

    function el(ad, ozellik = {}, ...cocuk) {
        const e = Object.assign(document.createElement(ad), ozellik);
        e.append(...cocuk);
        return e;
    }

    /**
     * @param {string} dil  'tr' | 'en' | 'es'
     * @param {Object} ek  sayfaya özgü metinler: {tr:{…}, en:{…}, es:{…}}
     * @param {{dosya:(f:File)=>Promise<Object>, secim:(s:Object)=>Promise<Object>}} islem
     *   ikisi de görünümü döndürür; hata.message METIN.hata anahtarlarından biri
     * @param {Function} cizildi  her çizimden sonra (veri) ile çağrılır
     */
    function belgeEkran({ dil, ek = {}, islem, cizildi = () => { } }) {
        const T = { ...METIN[dil], ...ek[dil] };
        let veri = null, gercek = false;
        let acik = new Set(), ekler = [];

        document.documentElement.lang = dil;
        for (const e of document.querySelectorAll('[data-t]')) e.textContent = T[e.dataset.t];
        $('ekleDeger').placeholder = T.ekleYer;
        $('ekleDeger').setAttribute('aria-label', T.ekleYer);

        function ciz() {
            $('sec').hidden = true; $('onay').hidden = false; $('alt').hidden = false;
            $('ad').textContent = veri.ad;
            const tur = new Map(veri.gruplar.map((g) => [g.id, g]));
            const p = document.createDocumentFragment();
            for (const d of veri.parcalar) {
                if (!d.g) { p.append(d.m); continue; }
                const g = tur.get(d.g);
                const s = el('span', { className: 'm' + (d.j ? g.agir ? ' agir' : '' : ' acik'), textContent: d.j && !gercek ? d.j : d.m });
                s.title = d.j ? (gercek ? d.j : d.m) : '';
                s.dataset.g = d.g;
                p.append(s);
            }
            $('metin').replaceChildren(p);
            $('metin').classList.toggle('gercek', gercek);
            $('gMaske').setAttribute('aria-pressed', String(!gercek));
            $('gGercek').setAttribute('aria-pressed', String(gercek));

            const maskeli = veri.gruplar.filter((g) => !g.acik).length, ac = veri.gruplar.length - maskeli;
            $('sayi').textContent = T.sayi(maskeli);
            const liste = veri.gruplar.map((g) => {
                const k = el('input', { type: 'checkbox', checked: !g.acik });
                k.onchange = () => { if (k.checked) acik.delete(g.id); else acik.add(g.id); guncelle(g.id); };
                const alt = [g.etiket || T.turler.DIGER, T.yer(g.adet)].join(' · ') + (g.yazilis.length ? ' · ' + g.yazilis.join(', ') : '');
                const li = el('li', { className: g.acik ? 'acik' : '' },
                    el('label', {}, k, el('span', {}, el('b', { textContent: g.ana }), el('small', { textContent: alt }))));
                li.dataset.g = g.id;
                li.onmouseenter = () => parla(g.id, true);
                li.onmouseleave = () => parla(g.id, false);
                return li;
            });
            $('liste').replaceChildren(...(liste.length ? liste : [el('li', { className: 'bos', textContent: T.yok })]));
            $('uyarilar').replaceChildren(...veri.uyarilar.map((u) => {
                const [k, v] = u.split(':');
                const m = T.uyari[k];
                return el('div', { className: 'uyari', textContent: typeof m === 'function' ? m(...v.split('/')) : m || '' });
            }));
            $('durum').textContent = ac ? T.acik(ac) : T.durum;
            $('durum').className = ac ? 'acik' : '';
            cizildi(veri);
        }

        function parla(id, ac) {
            for (const s of $('metin').querySelectorAll('.m')) if (s.dataset.g === id) s.classList.toggle('parla', ac);
        }

        async function guncelle(odak) {
            try { veri = await islem.secim(secimler()); } catch { return; }
            const y = $('liste').scrollTop;
            ciz();
            $('liste').scrollTop = y;
            if (odak) [...$('liste').children].find((l) => l.dataset.g === odak)?.querySelector('input')?.focus();
        }

        const secimler = () => ({ acik: [...acik], ekler });

        async function yukle(f) {
            if (!f) return;
            $('hata').hidden = true;
            $('secDugme').disabled = true; $('secDugme').textContent = T.yukleniyor;
            try {
                veri = await islem.dosya(f);
                acik = new Set(); ekler = []; gercek = false;
                ciz();
                scrollTo(0, 0);
            } catch (e) {
                if (e.message !== 'koptu') { $('hata').textContent = T.hata[e.message] || T.hata.okunamadi; $('hata').hidden = false; }
            } finally {
                $('secDugme').disabled = false; $('secDugme').textContent = T.sec; $('dosya').value = '';
            }
        }
        const secimde = () => !$('sec').hidden && $('birak').offsetParent !== null;
        $('secDugme').onclick = () => $('dosya').click();
        $('dosya').onchange = () => yukle($('dosya').files[0]);
        for (const o of ['dragenter', 'dragover']) addEventListener(o, (e) => { e.preventDefault(); if (secimde()) $('birak').classList.add('uzerinde'); });
        addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('birak').classList.remove('uzerinde'); });
        // Sayfanın neresine bırakılırsa bırakılsın tarayıcı dosyayı açmasın.
        addEventListener('drop', (e) => { e.preventDefault(); $('birak').classList.remove('uzerinde'); if (secimde()) yukle(e.dataTransfer.files[0]); });

        $('gMaske').onclick = () => { gercek = false; ciz(); };
        $('gGercek').onclick = () => { gercek = true; ciz(); };

        function maskele(deger, tur) {
            deger = deger.replace(/\s+/g, ' ').trim();
            if (deger.length < 2) return;
            if (!ekler.some((x) => x.deger === deger)) ekler.push({ deger, tur });
            $('cubuk').hidden = true;
            getSelection().removeAllRanges();
            guncelle();
        }
        $('ekle').onsubmit = (e) => {
            e.preventDefault();
            const d = $('ekleDeger').value;
            $('ekleDeger').value = '';
            // Rakam ağırlıklıysa kişi değildir.
            maskele(d, (d.match(/\d/g) || []).length > 2 ? 'DIGER' : 'KISI');
        };

        // Metinde seçim: yalnızca açık (maskelenmemiş) parçanın içinde.
        document.addEventListener('mouseup', () => setTimeout(secimBak, 0));
        document.addEventListener('keyup', (e) => {
            if (e.shiftKey || e.key === 'Shift') secimBak();
            else if (e.key === 'Escape') $('cubuk').hidden = true;
        });
        function secimBak() {
            const s = getSelection(), c = $('cubuk');
            if (c.contains(document.activeElement)) return;
            const d = s.toString().replace(/\s+/g, ' ').trim();
            if (!veri || s.rangeCount === 0 || d.length < 2 || d.length > 200 || !$('metin').contains(s.anchorNode) ||
                s.anchorNode !== s.focusNode || s.anchorNode.parentNode !== $('metin')) { c.hidden = true; return; }
            c.replaceChildren(el('span', { textContent: T.secili }), ...Object.keys(T.turler).map((t) =>
                el('button', { type: 'button', textContent: T.turler[t], onmousedown: (e) => e.preventDefault(), onclick: () => maskele(d, t) })));
            const k = s.getRangeAt(0).getBoundingClientRect();
            c.hidden = false;
            c.style.left = Math.max(8, Math.min(innerWidth - c.offsetWidth - 8, k.left + k.width / 2 - c.offsetWidth / 2)) + scrollX + 'px';
            c.style.top = (k.top > c.offsetHeight + 12 ? k.top - c.offsetHeight - 8 : k.bottom + 8) + scrollY + 'px';
        }

        return {
            T, secimler,
            /** Kaldığı yerden: daha önce okunmuş belgeyi gösterir. */
            geriYukle(v) { veri = v; ekler = v.ekler; acik = new Set(v.gruplar.filter((g) => g.acik).map((g) => g.id)); ciz(); },
            /** Belgeyi ekrandan ve bellekten siler. */
            temizle() {
                veri = null; ekler = []; acik = new Set(); gercek = false;
                $('metin').replaceChildren(); $('liste').replaceChildren(); $('uyarilar').replaceChildren();
                $('ad').textContent = ''; $('cubuk').hidden = true;
                $('onay').hidden = true; $('alt').hidden = true;
            },
        };
    }

    const disa = {
        ortuBelgeEkran: belgeEkran,
        ortuBelgeDil: (diller) => diller.map((l) => String(l).slice(0, 2).toLowerCase()).find((l) => METIN[l]) || 'en',
        // Bulgu listesini ekranın beklediği hale getirir (sunucu ve eklenti ortak).
        ortuBelgeGorunum: (m, { ad, uyarilar, ekler, dil }) => {
            const L = ortuLabels(dil), agir = new Set([...ORTU_HARD_IDS, 'SAGLIK']);
            return { ad, uyarilar, ekler, parcalar: m.parcalar, gruplar: m.gruplar.map((g) => ({ ...g, etiket: L[g.tur] || null, agir: agir.has(g.tur) })) };
        },
    };
    Object.assign(kok, disa);
    if (typeof module !== 'undefined' && module.exports) module.exports = disa;
})(globalThis);
