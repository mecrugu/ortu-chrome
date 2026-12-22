// Örtü — belge boyunca maskeleme.
//
// Sohbet mesajı için yazılmış motor tek cümleye bakıyor. Belgede iki fark var:
//
//   1) Bir kişi önce "Ada Yılmaz", sonra "Yılmaz", imzada "ADA YILMAZ" diye
//      geçer. İlkini yakalayıp ötekileri açık bırakmak maskelemek değildir.
//      Bu yüzden bulunan her değer belgenin tamamında yeniden aranıyor.
//   2) Yapay zekâ bunların aynı kişi olduğunu bilmeli. Aynı kişinin yazılışları
//      aynı numarayı alır, sonuna harf eklenir: [KISI_BXT_1], [KISI_BXT_1A].
//
// Ortadaki üç harf oturumun kodu. Uygulama kapanınca harita silinir; yeni
// oturumda numaralar 1'den başlar. Kod olmasaydı eski sohbetteki [KISI_1],
// yeni oturumdaki bambaşka bir kişiye çözülür ve belgeye yanlış ad yazılırdı.
(function (kok) {
    'use strict';

    const SESSIZ = 'BCDFGHJKLMNPRSTVXZ';
    const kodUret = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) => SESSIZ[n % SESSIZ.length]).join('');

    // Hitap adın parçası değil: "Ada Hanım" → "[KISI] Hanım" okunaklı kalıyor.
    const HITAP = ortuSadeKume(['hanım', 'bey', 'hanımefendi', 'beyefendi', 'efendi']);
    const ILGEC = new Set(['de', 'del', 'la', 'las', 'los', 'van', 'von', 'der', 'da', 'di', 'y', 'e', 've']);
    // Kurum adının ilk sözcüğü bunlardan biriyse tek başına kurumu göstermez.
    const GENEL = ortuSadeKume(['türkiye', 'türk', 'istanbul', 'ankara', 'izmir', 'anadolu', 'yeni', 'genel', 'özel', 'milli',
        'the', 'new', 'national', 'international', 'general', 'united', 'american', 'british', 'european', 'royal', 'first',
        'banco', 'universidad', 'grupo', 'nuevo', 'nueva', 'nacional', 'internacional', 'general', 'servicios', 'services',
        'group', 'grup', 'bank', 'university', 'hospital', 'madrid', 'barcelona', 'london']);
    const KUYRUK = ortuSadeKume(ORTU_ORG_TAILS);

    const EN_COK = 1500000;

    // Belgede taraf sıfatları. Ardından gelen iki büyük harfli sözcük addır:
    // "Kiracı Göksu Bozdağ'a", tabloda "Kiracı | Göksu Bozdağ".
    const SIFAT = 'kiracı|kiralayan|kiraya veren|alıcı|satıcı|işveren|işçi|çalışan|vekil eden|vekili?|borçlu|alacaklı|kefil|' +
        'davacı|davalı|sanık|tanık|müşteki|şikayetçi|müvekkil(?:im|imiz|i)?|landlord|tenant|buyer|seller|purchaser|vendor|employer|employee|' +
        'consultant|contractor|borrower|lender|guarantor|licensee|licensor|plaintiff|defendant|claimant|respondent|director|' +
        'arrendadora?|arrendatari[oa]|compradora?|vendedora?|empleadora?|trabajadora?|fiadora?|demandante|demandad[oa]';
    const SIFAT_AD = new RegExp('(?<![\\p{L}])(?:' + SIFAT + ')(?:[ ]+|[ ]*[|\\t]+[ ]*|,[ ]+)(?=\\p{Lu})', 'giu');
    const AD_DIZI = /^\p{Lu}[\p{L}'’-]+(?:[ ](?:de |del |la |van |von )*\p{Lu}[\p{L}'’-]+){1,3}/u;
    const AD_SUTUN = /^(?:ad[ıi]?[ ,]*(?:ve )?[ ]*soyad[ıi]?|isim|ad|(?:full )?name|nombre(?: y apellidos)?)$/iu;
    const SIFAT_TEK = new RegExp('^(?:' + SIFAT + ')$', 'iu');

    // Harf harf sadeleştirir; uzunluk korunur, indisler özgün metinle aynı kalır.
    function hizaliSade(t) {
        let out = '';
        for (let i = 0; i < t.length; i++) {
            const c = t[i];
            if (/\s/.test(c)) { out += ' '; continue; }
            const s = ortuSade(c);
            out += s.length === 1 ? s : c;
        }
        return out;
    }
    const duz = (v) => ortuSade(v).replace(/\s+/g, ' ').trim();
    const harfMi = (c) => c !== undefined && /[\p{L}\p{N}]/u.test(c);
    const sozcukler = (v) => duz(v).split(/[^\p{L}\p{N}]+/u).filter((w) => w && !ILGEC.has(w) && !HITAP.has(w));

    function gecisler(sade, aranan) {
        const out = [];
        const a = duz(aranan);
        if (a.length < 2) return out;
        for (let i = sade.indexOf(a); i !== -1; i = sade.indexOf(a, i + a.length)) {
            if (harfMi(sade[i - 1]) && harfMi(a[0])) continue;
            if (harfMi(sade[i + a.length]) && harfMi(a[a.length - 1])) continue;
            out.push([i, i + a.length]);
        }
        return out;
    }

    /**
     * Belgedeki bütün bulgular.
     * @param {Array} ekler  kullanıcının onay ekranında eklediği değerler
     * @param {Object} ayar  eklentinin ayarları (kapsam profili); yoksa varsayılan
     */
    function belgeBul(metin, ekler = [], ayar = ORTU_DEFAULTS) {
        if (metin.length > EN_COK) throw new Error('uzun');
        const sade = hizaliSade(metin);
        const acikTur = ortuResolveEntities(ayar, ORTU_ALL_ENTITIES);
        const kirp = (f) => {
            const m = f.entity === 'KISI' && /[ ]([\p{L}]+)$/u.exec(f.value);
            return m && HITAP.has(ortuSade(m[1]))
                ? { ...f, end: f.end - m[0].length, value: f.value.slice(0, -m[0].length) } : f;
        };
        const ilk = ortuDetect(metin, { enabled: acikTur, threshold: 0.4 }).map(kirp);
        const ek = [];
        const ekle = (entity, bas, son) => ek.push({ entity, value: metin.slice(bas, son), start: bas, end: son, score: 0.6 });

        for (const { deger, tur } of ekler) for (const [b, s] of gecisler(sade, deger)) ekle(tur, b, s);

        // Küçük harfle de geçen sözcük sıradan sözcüktür ("demir", "date").
        const kucuk = new Set((metin.match(/(?<![\p{L}])\p{Ll}[\p{L}]+/gu) || []).map(ortuSade));

        // Sözlükte olmayan adlar: taraf sıfatından sonra, ya da "Ad Soyad" sütununda.
        const siradan = (d) => d.split(/[ ]/).some((w) => kucuk.has(ortuSade(w)) || SIFAT_TEK.test(w));
        const yerAd = (bas, d) => { if (!siradan(d)) ilk.push({ entity: 'KISI', value: d, start: bas, end: bas + d.length, score: 0.7 }); };
        const eksiz = (d) => d.replace(/(\p{L}{2,})['’](?:\p{Ll}+|\p{Lu}{1,4})$/u, '$1');
        for (const m of metin.matchAll(SIFAT_AD)) {
            const bas = m.index + m[0].length;
            const a = AD_DIZI.exec(metin.slice(bas, bas + 90));
            if (a) yerAd(bas, eksiz(a[0]));
        }
        let sutun = -1, en = 0, konum = 0;
        for (const s of metin.split('\n')) {
            const h = s.split(' | ');
            if (h.length > 1) {
                const b = h.findIndex((x) => AD_SUTUN.test(x.trim()));
                if (b !== -1) { sutun = b; en = h.length; }
                else if (sutun !== -1 && h.length === en) {
                    const bas = konum + h.slice(0, sutun).reduce((t, x) => t + x.length + 3, 0);
                    const d = h[sutun].trimEnd();
                    if (/^\p{Lu}[\p{L}'’. -]+$/u.test(d)) ilk.push({ entity: 'KISI', value: d, start: bas, end: bas + d.length, score: 0.7 });
                }
            } else sutun = -1;
            konum += s.length + 1;
        }

        const kisiParca = new Set(), kurumParca = new Map(), aranan = new Map();
        // Ham ad bulguları da: çakışma çözümünde başka bir bulgunun içinde
        // kaybolan adın soyadı belgenin kalanında açık kalmasın.
        const bulunan = [...ilk, ...ortuDetectNames(metin).map(kirp), ...ortuDetectEtiketli(metin).map(kirp), ...ekler.map((e) => ({ entity: e.tur, value: e.deger, elle: true, end: -1 }))];
        for (const f of bulunan) {
            aranan.set(f.entity + '|' + duz(f.value), f);
            const w = sozcukler(f.value);
            if (f.entity === 'KISI') {
                // Sözlükteki "zayıf" adla başlayan bulgu yanlış alarm olabilir
                // ("Grant Date"); onun parçalarını ancak sıradan sözcük değilse yay.
                const saglam = f.elle || f.score === 0.7 || (ORTU_AD_SADE.has(w[0]) && !ORTU_ZAYIF_SADE.has(w[0]));
                for (const p of w) if (p.length > 2 && (saglam || !kucuk.has(p))) kisiParca.add(p);
            } else if (f.entity === 'KURUM') {
                if (w[0] && w[0].length > 3 && !GENEL.has(w[0]) && !kucuk.has(w[0]) && !KUYRUK.has(w[0])) kurumParca.set(w[0], w);
                // Tanımlanan kısa ad: Northwind Holdings Ltd. ("NWH")
                const t = f.end >= 0 && /^[^\n(]{0,30}\([^)\n"“”'‘’«]{0,40}["“”'‘’«]([^"“”'‘’»)\n]{2,30})["“”'’»]/u.exec(metin.slice(f.end, f.end + 120));
                if (t) {
                    const bas = w.filter((x) => !KUYRUK.has(x)).map((x) => x[0]).join('');
                    const kisa = duz(t[1]);
                    if (sozcukler(kisa).some((x) => x.length > 2 && w.includes(x)) || (kisa.length > 1 && bas.startsWith(kisa))) {
                        aranan.set('KURUM|' + kisa, { entity: 'KURUM', value: t[1], buyuk: true });
                    }
                }
            }
        }
        for (const f of aranan.values()) {
            if (duz(f.value).length < 3) continue;
            for (const [b, s] of gecisler(sade, f.value)) {
                if (f.buyuk && !/\p{Lu}/u.test(metin[b])) continue;
                ekle(f.entity, b, s);
            }
        }
        // Ad parçaları: yalnızca büyük harfle başlayanlar.
        for (const m of metin.matchAll(/(?<![\p{L}])(?:\p{Lu}['’])?\p{Lu}[\p{L}]+/gu)) {
            const w = ortuSade(m[0].replace(/^\p{Lu}['’]/u, ''));
            let son = m.index + m[0].length;
            if (kisiParca.has(w)) ekle('KISI', m.index, son);
            else if (kurumParca.has(w)) {
                // "Örnek Danışmanlık" → adın geçen kadarı tek parça.
                for (const x of kurumParca.get(w).slice(1)) {
                    const s = /^[ ]([\p{L}]+)/u.exec(metin.slice(son, son + 60));
                    if (!s || ortuSade(s[1]) !== x) break;
                    son += s[0].length;
                }
                ekle('KURUM', m.index, son);
            }
        }

        // "J. Carter", "J.R. Carter": baş harf de adın parçası.
        const kat = [...ilk, ...ek].map((f) => {
            if (f.entity !== 'KISI') return f;
            const m = /(?<![\p{L}])(?:\p{Lu}\.[ ]?){1,3}$/u.exec(metin.slice(Math.max(0, f.start - 12), f.start));
            return m ? { ...f, start: f.start - m[0].length, value: metin.slice(f.start - m[0].length, f.end) } : f;
        });
        const hepsi = ortuResolve(kat, metin);
        // Satır sonunda bölünen ad ("Ada⏎Yılmaz") iki parça olarak bulunuyor.
        // Yalnızca belgede tam hali geçen bir adsa birleştir; yoksa alt alta iki
        // imza ("MEHMET DEMİR⏎Ada Yılmaz") tek kişiye dönüşür.
        const tamAd = new Set(ilk.filter((f) => f.entity === 'KISI').map((f) => sozcukler(f.value).join(' ')));
        const out = [];
        for (const f of hepsi) {
            const o = out[out.length - 1];
            if (o && o.entity === 'KISI' && f.entity === 'KISI' && /^\s{1,3}$/.test(metin.slice(o.end, f.start)) &&
                tamAd.has(sozcukler(o.value + ' ' + f.value).join(' '))) {
                o.end = f.end; o.value = metin.slice(o.start, o.end);
            } else out.push({ ...f });
        }
        return out;
    }

    // ─── Jetonlar ────────────────────────────────────────────────────────────────

    const harf = (n) => { let s = ''; for (n++; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };

    class Oturum {
        constructor(kod) {
            this.kod = kod || kodUret();
            this.gruplar = [];       // { tur, no, ad, anahtar, degerler: [] }
        }

        /** Saklanıp geri yüklenebilir hali (yalnızca oturum belleği için). */
        veri() { return { kod: this.kod, gruplar: this.gruplar }; }
        static yukle(v) {
            const o = new Oturum(v && /^[A-Z]{3}$/.test(v.kod) ? v.kod : undefined);
            if (v && Array.isArray(v.gruplar)) o.gruplar = structuredClone(v.gruplar);
            return o;
        }

        /** jeton → gerçek değer */
        harita() {
            const h = new Map();
            for (const g of this.gruplar) for (const d of g.degerler) h.set(this.jeton(g, d), d);
            return h;
        }

        kopya() {
            const o = new Oturum(this.kod);
            o.gruplar = structuredClone(this.gruplar);
            return o;
        }

        jeton(g, deger) {
            const i = g.degerler.indexOf(deger);
            return `[${g.ad}_${this.kod}_${g.no}${i > 0 ? harf(i - 1) : ''}]`;
        }

        grupBul(tur, deger, bunda) {
            if (tur !== 'KISI') {
                const a = /\d{3}/.test(deger) && !/^(ADRES|KURUM)$/.test(tur) ? duz(deger).replace(/[^\p{L}\p{N}@.]/gu, '') : duz(deger);
                const g = this.gruplar.find((x) => x.tur === tur && (x.anahtar === a || x.degerler.includes(deger)));
                if (g || tur !== 'KURUM') return { g, a };
                // "Northwind" → Northwind Holdings Ltd., tekse.
                const aday = this.gruplar.filter((x) => x.tur === 'KURUM' && x.anahtar.startsWith(a + ' '));
                return { g: aday.length === 1 ? aday[0] : undefined, a };
            }
            const w = sozcukler(deger), a = w.join(' ');
            const kisiler = this.gruplar.filter((x) => x.tur === 'KISI');
            const tam = kisiler.find((x) => x.anahtar === a);
            if (tam) return { g: tam, a };
            const uyar = (x) => {
                const k = x.anahtar.split(' ');
                return w.every((p) => p.length === 1 ? k.some((y) => y[0] === p) : k.includes(p)) &&
                    w.some((p) => p.length > 1) && k.length > 1;
            };
            let aday = kisiler.filter(uyar);
            if (aday.length > 1) aday = aday.filter((x) => bunda.has(x));
            return { g: aday.length === 1 ? aday[0] : undefined, a };
        }

        /**
         * @param {Set<string>} acik  kullanıcının açık bıraktığı grup anahtarları ("KISI|ada yilmaz")
         */
        maskele(metin, bulgular, dil, acik = new Set()) {
            const adlar = { ...ortuTokenNames(dil), DIGER: { tr: 'GIZLI', en: 'HIDDEN', es: 'OCULTO' }[dil] || 'GIZLI' };
            const bunda = new Set(), atama = new Map();
            // Önce uzun adlar yerleşsin ki kısa yazılışlar onlara bağlanabilsin.
            const sira = bulgular.map((f, i) => ({ f, i })).sort((x, y) => {
                const kx = x.f.entity === 'KISI' || x.f.entity === 'KURUM' ? -sozcukler(x.f.value).filter((w) => w.length > 1).length : 0;
                const ky = y.f.entity === 'KISI' || y.f.entity === 'KURUM' ? -sozcukler(y.f.value).filter((w) => w.length > 1).length : 0;
                // "Ada Yılmaz" ana yazılış olsun, "ADA YILMAZ" değil: çözerken
                // en çok kullanılacak olan o.
                const bx = x.f.value === x.f.value.toLocaleUpperCase('tr'), by = y.f.value === y.f.value.toLocaleUpperCase('tr');
                return kx - ky || bx - by || x.i - y.i;
            });
            for (const { f, i } of sira) {
                const deger = f.value.replace(/\s+/g, ' ').trim();
                let { g, a } = this.grupBul(f.entity, deger, bunda);
                if (!g) {
                    const no = 1 + Math.max(0, ...this.gruplar.filter((x) => x.tur === f.entity).map((x) => x.no));
                    g = { tur: f.entity, no, ad: adlar[f.entity] || ortuAsciiKey(f.entity), anahtar: a, degerler: [] };
                    this.gruplar.push(g);
                }
                if (!g.degerler.includes(deger)) g.degerler.push(deger);
                bunda.add(g);
                atama.set(i, { g, deger });
            }
            const parcalar = [];
            const ozet = new Map();
            let pos = 0;
            bulgular.forEach((f, i) => {
                const { g, deger } = atama.get(i);
                const id = g.tur + '|' + g.anahtar;
                const kapali = !acik.has(id);
                if (f.start > pos) parcalar.push({ m: metin.slice(pos, f.start) });
                const j = this.jeton(g, deger);
                parcalar.push({ m: metin.slice(f.start, f.end), g: id, j: kapali ? j : null });
                const o = ozet.get(id) || { id, tur: g.tur, ana: g.degerler[0], jeton: this.jeton(g, g.degerler[0]), adet: 0, acik: !kapali, yazilis: new Set() };
                o.adet++; if (deger !== o.ana) o.yazilis.add(deger);
                ozet.set(id, o);
                pos = f.end;
            });
            if (pos < metin.length) parcalar.push({ m: metin.slice(pos) });
            return {
                metin: parcalar.map((p) => p.j || p.m).join(''),
                parcalar,
                gruplar: [...ozet.values()].map((o) => ({ ...o, yazilis: [...o.yazilis] })),
            };
        }

        /** Jetonları gerçek değere çevirir; bu oturuma ait olmayanları ayrıca bildirir. */
        coz(metin) {
            const harita = this.harita();
            const bilinmeyen = new Set();
            let adet = 0;
            // Modeller markdown içinde alt çizgiyi kaçışlı yazabiliyor: [KISI\_BXT\_1\]
            const parcalar = [];
            let son = 0;
            const kaynak = String(metin);
            kaynak.replace(/\\?\[((?:[A-Z]+\\?_)+)([BCDFGHJKLMNPRSTVXZ]{3})\\?_(\d+)([A-Z]*)\\?\]/g, (h, ad, kod, no, ek, yer) => {
                const j = '[' + ad.replace(/\\/g, '') + kod + '_' + no + ek + ']';
                // Harf uydurulmuşsa ("1C" yokken) kişi yine belli: ana yazılışı kullan.
                const d = harita.get(j) ?? (ek ? harita.get('[' + ad.replace(/\\/g, '') + kod + '_' + no + ']') : undefined);
                if (d === undefined) { bilinmeyen.add(j); return h; }
                adet++;
                if (yer > son) parcalar.push({ m: kaynak.slice(son, yer) });
                parcalar.push({ m: d, d: true });
                son = yer + h.length;
                return d;
            });
            if (son < kaynak.length) parcalar.push({ m: kaynak.slice(son) });
            return { metin: parcalar.map((p) => p.m).join(''), parcalar, adet, bilinmeyen: [...bilinmeyen] };
        }
    }

    const disa = { OrtuBelgeOturum: Oturum, ortuBelgeBul: belgeBul };
    Object.assign(kok, disa);
    if (typeof module !== 'undefined' && module.exports) module.exports = disa;
})(globalThis);
