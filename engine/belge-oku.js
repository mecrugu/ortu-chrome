// Örtü — belgeden düz metin çıkarır: docx, pdf, txt, md, csv.
//
// Amaç biçimi korumak değil, anlamı ve sırayı korumak. Bir metin belgeden
// çıkarılamıyorsa bunu saklamıyoruz: `uyarilar` onay ekranında görünür.
// Hem eklentide hem Örtü Belge'de çalışır; dosya sistemine dokunmaz.
(function (kok) {
    'use strict';

    const UZANTILAR = ['docx', 'pdf', 'txt', 'md', 'csv'];

    const VARLIK = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
    const cozXml = (s) => s.replace(/&(#x?[0-9a-fA-F]+|\w+);/g, (h, k) => {
        if (k[0] !== '#') return VARLIK[k] ?? h;
        const n = k[1] === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
        return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    });

    // ─── docx ────────────────────────────────────────────────────────────────────

    // Word'ün başlık stili kimlikleri dile göre değişiyor (Balk1, Ttulo1).
    const BASLIK = /^(?:heading|balk|ttulo|titre|berschrift|title|konubal\w*)(\d)?$/i;
    // Bu etiketlerin içindeki metin belgede görünmüyor: silinmiş metin, alan
    // kodları, eski sürümler için yedek kopya.
    const GIZLI = new Set(['w:del', 'w:moveFrom', 'mc:Fallback', 'w:instrText', 'w:delText']);

    function docxParca(xml) {
        const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(\/?)([\w:.-]+)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>|([^<]+)/g;
        const satirlar = [];
        const paragraflar = [];      // iç içe olabiliyor (metin kutusu)
        const satirYigin = [];       // tablo satırları
        let gizli = 0, metinde = 0, m;
        const ust = () => paragraflar[paragraflar.length - 1];
        const bas = (t) => {
            const h = satirYigin[satirYigin.length - 1];
            if (h && h.hucre) h.hucre.push(t); else satirlar.push(t);
        };
        while ((m = re.exec(xml)) !== null) {
            const [, kapanis, ad, oz, tek, metin] = m;
            if (metin !== undefined) {
                if (metinde && !gizli && ust()) ust().t += cozXml(metin);
                continue;
            }
            if (!ad) continue;
            if (GIZLI.has(ad)) { if (!tek) gizli += kapanis ? -1 : 1; continue; }
            if (gizli) continue;
            if (ad === 'w:t') { if (!tek) metinde += kapanis ? -1 : 1; continue; }
            if (ad === 'w:p') {
                if (tek) { bas(''); continue; }
                if (!kapanis) { paragraflar.push({ t: '', on: '' }); continue; }
                const p = paragraflar.pop();
                if (p) bas(p.t.trim() ? p.on + p.t.replace(/[ \u00a0]+$/g, '') : '');
                continue;
            }
            if (ad === 'w:tr') {
                if (!kapanis && !tek) satirYigin.push({ hucreler: [], hucre: null });
                else if (kapanis) { const r = satirYigin.pop(); if (r) bas(r.hucreler.join(' | ')); }
                continue;
            }
            if (ad === 'w:tc') {
                const r = satirYigin[satirYigin.length - 1];
                if (r && !tek) {
                    if (!kapanis) r.hucre = [];
                    else { r.hucreler.push((r.hucre || []).filter(Boolean).join(' ')); r.hucre = null; }
                }
                continue;
            }
            if (kapanis || !ust()) continue;
            if (ad === 'w:tab') ust().t += '\t';
            else if (ad === 'w:br' || ad === 'w:cr') ust().t += '\n';
            else if (ad === 'w:noBreakHyphen') ust().t += '-';
            else if (ad === 'w:pStyle') {
                const v = /w:val="([^"]*)"/.exec(oz);
                const b = v && BASLIK.exec(v[1]);
                if (b) ust().on = '#'.repeat(Math.min(Number(b[1]) || 1, 4)) + ' ';
                else if (v && /^(?:List(?:Bullet|Number)|ListeMaddemi|ListeNumaras|Listaconvietas|Listaconnmeros)/.test(v[1])) ust().on = '- ';
            } else if (ad === 'w:numPr' && !ust().on) ust().on = '- ';
        }
        return satirlar.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    }

    async function docxOku(buf) {
        const z = ortuZipOku(buf);
        const oku = async (ad) => { const b = await z.oku(ad); return b ? docxParca(new TextDecoder().decode(b)) : ''; };
        if (!z.adlar.includes('word/document.xml')) throw new Error('docx');
        const uyarilar = [];
        const bol = [];
        const topla = async (re) => [...new Set((await Promise.all(z.adlar.filter((a) => re.test(a)).map(oku))).filter(Boolean))];
        // Üst/alt bilgi ve dipnot da belgenin parçası: ad ve dosya numarası çoğu
        // zaman orada. Onay ekranında ayrı başlıkla görünüyorlar.
        const ustB = await topla(/^word\/header\d*\.xml$/);
        if (ustB.length) bol.push(ustB.join('\n'));
        bol.push(await oku('word/document.xml'));
        for (const re of [/^word\/footnotes\.xml$/, /^word\/endnotes\.xml$/, /^word\/footer\d*\.xml$/]) {
            const t = await topla(re);
            if (t.length) bol.push(t.join('\n'));
        }
        const yorum = await topla(/^word\/comments\.xml$/);
        if (yorum.length) { bol.push(yorum.join('\n')); uyarilar.push('yorum'); }
        if (z.adlar.some((a) => /^word\/media\//.test(a))) uyarilar.push('resim');
        return { metin: bol.filter(Boolean).join('\n\n———\n\n'), uyarilar };
    }

    // ─── pdf ─────────────────────────────────────────────────────────────────────

    // pdf.js satırları ayrı parçalar olarak veriyor. Satır sonunda bölünen ad ya
    // da IBAN iki parça kalırsa tespit kaçırır, bu yüzden paragraf içindeki
    // satırlar birleştiriliyor.
    function pdfSatirlar(ogeler) {
        const satir = [];
        let s = null;
        for (const o of ogeler) {
            // Boşluk parçaları sütun aralığını gizliyor (genişliği aralık kadar);
            // atlanınca aralık bir sonraki parçadan ölçülüyor.
            if (typeof o.str !== 'string' || !o.str.trim()) continue;
            const x = o.transform[4], y = o.transform[5];
            const boy = Math.abs(o.height || o.transform[3]) || 10;
            if (s && Math.abs(y - s.y) <= boy * 0.5) {
                const ara = x - s.son;
                if (ara > boy * 1.5) { s.t += '   '; s.sutun = true; }
                else if (ara > boy * 0.15 && !/\s$/.test(s.t) && !/^\s/.test(o.str)) s.t += ' ';
                s.t += o.str;
                s.son = Math.max(s.son, x + (o.width || 0));
            } else {
                s = { t: o.str, x, y, boy, son: x + (o.width || 0) };
                satir.push(s);
            }
        }
        return satir.filter((k) => k.t.trim());
    }

    function pdfBirlestir(satir) {
        const sag = Math.max(0, ...satir.map((s) => s.son));
        const out = [];
        let onceki = null;
        for (const s of satir) {
            const t = s.t.trimEnd();
            const aralik = onceki ? onceki.y - s.y : 0;
            // Sütunlu satır tablo ya da imza bloğudur; birleştirmek iki kişiyi tek
            // kişi yapar.
            const devam = onceki && !onceki.sutun && !s.sutun && aralik > 0 && aralik < onceki.boy * 1.9 &&
                Math.abs(s.boy - onceki.boy) < onceki.boy * 0.25 &&
                onceki.son > sag * 0.82 &&                      // önceki satır sayfa kenarına kadar dolu
                !/[.:;!?]$/.test(onceki.t.trimEnd()) &&
                !/^\s*(?:[-•–·]|\d+[.)]|[a-z][.)])\s/.test(t);
            if (devam) {
                const son = out[out.length - 1];
                out[out.length - 1] = /\p{L}-$/u.test(son) && /^\p{Ll}/u.test(t.trimStart())
                    ? son.slice(0, -1) + t.trimStart() : son + ' ' + t.trimStart();
            } else {
                if (onceki && aralik > onceki.boy * 1.9) out.push('');
                out.push(t);
            }
            onceki = s;
        }
        return out.join('\n');
    }

    // pdf.js yüklenirken çizim sınıflarını arıyor. Biz yalnızca metin okuyoruz;
    // gerçek bir çizim kütüphanesi (yerel ikili dosya) almamak için boş karşılıkları
    // veriliyor. Bunlar olmadan paket, yanında @napi-rs/canvas kurulu değilse
    // hiçbir PDF'i açamıyordu.
    function cizimKarsiliklari() {
        globalThis.DOMMatrix ??= class DOMMatrix {
            constructor(m) { [this.a, this.b, this.c, this.d, this.e, this.f] = Array.isArray(m) && m.length === 6 ? m : [1, 0, 0, 1, 0, 0]; }
        };
        globalThis.Path2D ??= class Path2D {};
        globalThis.ImageData ??= class ImageData {};
    }

    /** @param {() => Promise<object>} pdfjsYukle  pdf.js modülünü veren işlev (ortama göre) */
    async function pdfOku(buf, pdfjsYukle) {
        if (!pdfjsYukle) throw new Error('pdfjs');
        cizimKarsiliklari();
        const pdfjs = await pdfjsYukle();
        const is = pdfjs.getDocument({
            data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: true,
            useSystemFonts: false, stopAtErrors: false, verbosity: 0,
        });
        let doc;
        try { doc = await is.promise; } catch (e) {
            throw new Error(/password/i.test(e && e.name) ? 'sifreli' : 'pdf');
        }
        const uyarilar = [], sayfalar = [];
        let bos = 0;
        for (let i = 1; i <= doc.numPages; i++) {
            const s = await doc.getPage(i);
            const t = pdfBirlestir(pdfSatirlar((await s.getTextContent()).items));
            if (t.trim()) sayfalar.push(t); else bos++;
            s.cleanup();
        }
        const n = doc.numPages;
        await is.destroy();
        if (!sayfalar.length) throw new Error('taranmis');
        if (bos) uyarilar.push('bosSayfa:' + bos + '/' + n);
        return { metin: sayfalar.join('\n\n'), uyarilar };
    }

    // ─── düz metin ───────────────────────────────────────────────────────────────

    function metinOku(buf) {
        let t;
        if (buf[0] === 0xff && buf[1] === 0xfe) t = new TextDecoder('utf-16le').decode(buf);
        else {
            try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch {
                // UTF-8 değilse Türkçe Windows kodlaması: eski .txt dosyalarının
                // çoğu böyle ve yanlış çözülürse adlar bozulup kaçar.
                t = new TextDecoder('windows-1254').decode(buf);
            }
        }
        if (/\u0000/.test(t.slice(0, 4000))) throw new Error('ikili');
        return { metin: t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), uyarilar: [] };
    }

    /** @param {string} ad  dosya adı (uzantısı için) @param {Uint8Array} buf */
    async function belgeOku(ad, buf, pdfjsYukle) {
        const uz = (/\.([a-z0-9]+)$/i.exec(ad) || [])[1]?.toLowerCase();
        if (!UZANTILAR.includes(uz)) throw new Error('uzanti');
        const s = uz === 'docx' ? await docxOku(buf) : uz === 'pdf' ? await pdfOku(buf, pdfjsYukle) : metinOku(buf);
        // Görünmez karakterler ("Ada\u200bYılmaz") tespiti sessizce atlatır.
        s.metin = s.metin.normalize('NFC').replace(/[\uf0b7\uf0a7\uf076]/g, '•').replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '')
            .replace(/[\u00a0\u2007\u202f\u2009]/g, ' ');
        if (!s.metin.trim()) throw new Error('bos');
        return { ...s, tur: uz };
    }

    const disa = { ortuBelgeOku: belgeOku, ORTU_BELGE_UZANTI: UZANTILAR };
    Object.assign(kok, disa);
    if (typeof module !== 'undefined' && module.exports) module.exports = disa;
})(globalThis);
