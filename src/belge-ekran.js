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
        ne: 'Belge kontrolü', birak: 'Belgeni bırak, zarfına girsin', sec: 'Bilgisayardan seç',
        gMaske: 'Yapay zekanın göreceği', gGercek: 'Gerçek metin', ipucu: 'Kaçan bir şey varsa metinde seç',
        kunye: 'Resimdeki, Kültepe’de bulunan zarflı tabletlerden esinle çizildi. Dört bin yıl önce Anadolu’da tutanaklar da böyle örtülürdü.',
        listeNot: 'Kelimeye ya da listeye tıkla, aç ya da ört.', maskele: 'Maskele', ekleYer: 'Kaçan bir değer yaz',
        vazgec: 'Vazgeç', yukleniyor: 'Okunuyor…',
        sayi: (n, a) => !n && !a ? 'Maskelenecek bir şey bulunamadı' : !n ? 'Hiçbir değer örtülü değil' : `${n} değer örtülü` + (a ? `, ${a} değer açık` : ''),
        acikMi: 'Açık', basliklar: { kisi: 'Kişiler', kurum: 'Kurumlar', yer: 'Adresler ve yerler', numara: 'Numaralar', diger: 'Diğer' },
        yer: (n) => n === 1 ? '1 yerde' : `${n} yerde`,
        durum: 'Örtü her şeyi yakalamaz. Göndermeden önce metne göz at.',
        acik: (n) => `${n} değer açık gidecek.`, yok: 'Metni okuyup eksikleri kendin ekleyebilirsin.',
        turler: { KISI: 'Kişi', KURUM: 'Kurum', ADRES: 'Adres', DIGER: 'Diğer' }, secili: 'Maskele:',
        uyari: { yorum: 'Word yorumları da metnin sonuna eklendi.', resim: 'Belgede resim var. Resimler okunmadı ve gönderilmeyecek.', bosSayfa: (a, b) => `${b} sayfanın ${a} tanesinde okunabilir metin yok, büyük olasılıkla taranmış. O sayfalar gönderilmeyecek.` },
        hata: { uzanti: 'Bu dosya türü okunamıyor. Word (.docx), PDF, txt, md ya da csv dene. Eski .doc dosyasını Word’de .docx olarak kaydet.', taranmis: 'Bu PDF’te metin yok, yalnızca görüntü var. Önce metin tanımadan (OCR) geçirmen gerekiyor.', sifreli: 'Dosya parolalı. Parolasını kaldırıp yeniden dene.', bos: 'Belgede okunabilir metin yok.', buyuk: 'Dosya 40 MB sınırını aşıyor.', uzun: 'Belge çok uzun. Bölüp yeniden dene.', pdfjs: 'Bu kurulumda PDF okunamıyor. Belgeyi .docx olarak dene.', okunamadi: 'Dosya okunamadı, bozuk olabilir.' },
      },
      en: {
        ne: 'Document check', birak: 'Drop your document into its envelope', sec: 'Choose a file',
        gMaske: 'What the AI will see', gGercek: 'Real text', ipucu: 'Select anything that was missed',
        kunye: 'Drawn after the clay tablets in clay envelopes found at Kültepe. Four thousand years ago, court records in Anatolia were covered like this too.',
        listeNot: 'Click a word or a row to open or mask it.', maskele: 'Mask', ekleYer: 'Type a missed value',
        vazgec: 'Cancel', yukleniyor: 'Reading…',
        sayi: (n, a) => !n && !a ? 'Nothing found to mask' : !n ? 'Nothing is masked' : `${n} ${n === 1 ? 'value' : 'values'} masked` + (a ? `, ${a} open` : ''),
        acikMi: 'Open', basliklar: { kisi: 'People', kurum: 'Organisations', yer: 'Addresses and places', numara: 'Numbers', diger: 'Other' },
        yer: (n) => n === 1 ? 'in 1 place' : `in ${n} places`,
        durum: 'Örtü does not catch everything. Look over the text before you send it.',
        acik: (n) => n === 1 ? '1 value will be sent unmasked.' : `${n} values will be sent unmasked.`, yok: 'Read the text and add anything that is missing.',
        turler: { KISI: 'Person', KURUM: 'Organisation', ADRES: 'Address', DIGER: 'Other' }, secili: 'Mask as:',
        uyari: { yorum: 'Word comments were added at the end of the text.', resim: 'The document has images. They were not read and will not be sent.', bosSayfa: (a, b) => `${a} of ${b} pages have no readable text and are probably scanned. Those pages will not be sent.` },
        hata: { uzanti: 'This file type can’t be read. Try Word (.docx), PDF, txt, md or csv. Save an old .doc file as .docx in Word first.', taranmis: 'This PDF has no text, only images. It needs text recognition (OCR) first.', sifreli: 'The file has a password. Remove it and try again.', bos: 'The document has no readable text.', buyuk: 'The file is over the 40 MB limit.', uzun: 'The document is too long. Split it and try again.', pdfjs: 'PDFs can’t be read in this installation. Try the document as .docx.', okunamadi: 'The file could not be read. It may be damaged.' },
      },
      es: {
        ne: 'Control del documento', birak: 'Suelta el documento en su sobre', sec: 'Elegir un archivo',
        gMaske: 'Lo que verá la IA', gGercek: 'Texto real', ipucu: 'Selecciona lo que se haya escapado',
        kunye: 'Inspirado en las tablillas con sobre de arcilla halladas en Kültepe. Hace cuatro mil años, en Anatolia las actas judiciales también se cubrían así.',
        listeNot: 'Haz clic en una palabra o en la lista para mostrarla u ocultarla.', maskele: 'Enmascarar', ekleYer: 'Escribe un valor que falte',
        vazgec: 'Cancelar', yukleniyor: 'Leyendo…',
        sayi: (n, a) => !n && !a ? 'No se ha encontrado nada que enmascarar' : !n ? 'No hay nada enmascarado' : (n === 1 ? '1 valor enmascarado' : `${n} valores enmascarados`) + (a ? `, ${a} ${a === 1 ? 'visible' : 'visibles'}` : ''),
        acikMi: 'Visible', basliklar: { kisi: 'Personas', kurum: 'Organizaciones', yer: 'Direcciones y lugares', numara: 'Números', diger: 'Otros' },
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
            let sira = 0, satirda = p, satirBasi = true, birikmis = '';
            const dok = () => { if (birikmis) satirda.append(birikmis); birikmis = ''; };
            for (const d of veri.parcalar) {
                if (d.g) { dok(); satirda.append(kelime(d, tur.get(d.g), sira++)); satirBasi = false; continue; }
                // Başlık satırları ("# 1. Taraflar") kalın. Metin aynen kalıyor,
                // yalnızca sarılıyor; düz metin tek parça kalıyor ki seçilebilsin.
                for (const parca of d.m.split(/(\n)/)) {
                    const bas = satirBasi && /^#{1,6} (?=\S|$)/.exec(parca);
                    if (bas) {
                        dok();
                        satirda = el('strong', {}, el('i', { textContent: bas[0] }));
                        p.append(satirda);
                    }
                    if (parca === '\n' && satirda !== p) { dok(); satirda = p; }
                    birikmis += bas ? parca.slice(bas[0].length) : parca;
                    if (parca) satirBasi = parca === '\n';
                }
            }
            dok();
            $('metin').replaceChildren(p);
            $('metin').classList.toggle('gercek', gercek);
            $('gMaske').setAttribute('aria-pressed', String(!gercek));
            $('gGercek').setAttribute('aria-pressed', String(gercek));

            const maskeli = veri.gruplar.filter((g) => !g.acik).length, ac = veri.gruplar.length - maskeli;
            $('sayi').textContent = T.sayi(maskeli, ac);
            const satir = (g) => {
                const k = el('input', { type: 'checkbox', checked: !g.acik });
                k.onchange = () => { if (k.checked) acik.delete(g.id); else acik.add(g.id); guncelle(g.id); };
                const alt = (g.etiket || T.turler.DIGER) + (g.yazilis.length ? ': ' + g.yazilis.join(', ') : '');
                const li = el('li', { className: g.acik ? 'acik' : '' },
                    el('label', {}, k, el('span', {}, el('b', { textContent: g.ana }), el('small', { textContent: alt })),
                        el('i', { textContent: g.acik ? T.acikMi : T.yer(g.adet) })));
                li.dataset.g = g.id;
                li.onmouseenter = () => parla(g.id, true);
                li.onmouseleave = () => parla(g.id, false);
                return li;
            };
            const liste = Object.keys(T.basliklar).flatMap((b) => {
                const l = veri.gruplar.filter((g) => baslik(g) === b);
                return l.length ? [el('li', { className: 'bas', textContent: T.basliklar[b] }), ...l.map(satir)] : [];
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

        const baslik = (g) => g.tur === 'KISI' ? 'kisi' : g.tur === 'KURUM' ? 'kurum' : /^(ADRES|YER)$/.test(g.tur) ? 'yer'
            : (g.agir && g.tur !== 'SAGLIK') || g.tur === 'DOSYA_NO' ? 'numara' : 'diger';

        // Bulunan her kelime bir düğme; tıklayınca o değerin geçtiği bütün yerler
        // açılıyor ya da örtülüyor. Düğmenin metni giden hâli, gerçek değer
        // ::before'da: üstüne gelince görünüyor, metinle birlikte kopyalanmıyor.
        function kelime(d, g, sira) {
            const n = el('button', { type: 'button', className: d.j ? 'ort' : 'ort acik' });
            n.dataset.g = d.g;
            n.dataset.ham = d.m;
            n.setAttribute('aria-pressed', String(!!d.j));
            n.setAttribute('aria-label', [d.m, g.etiket || T.turler.DIGER, d.j || T.acikMi].join(', '));
            n.append(d.j ? el('span', { className: 'kapak', textContent: d.j }) : d.m);
            n.onclick = async () => {
                const odakta = document.activeElement === n;
                if (d.j) acik.add(d.g); else acik.delete(d.g);
                await guncelle();
                const yeni = $('metin').querySelectorAll('.ort')[sira];
                if (!yeni) return;
                // İmleç hâlâ üstünde: örtünün kapandığı görülsün, hemen kalkmasın.
                yeni.classList.add('sakin');
                yeni.addEventListener('mouseleave', () => yeni.classList.remove('sakin'), { once: true });
                if (odakta) yeni.focus({ preventScroll: true });
            };
            return n;
        }

        function parla(id, ac) {
            for (const s of $('metin').querySelectorAll('.ort')) if (s.dataset.g === id) s.classList.toggle('parla', ac);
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
                s.anchorNode !== s.focusNode || s.anchorNode.nodeType !== 3 || s.anchorNode.parentNode.closest('.ort')) { c.hidden = true; return; }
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
