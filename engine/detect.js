// Örtü — tespit motoru
//
// Tek genel giriş: ortuDetect(text, options) → findings[]
// Bulgu: { entity, value, start, end, score }
//
// İki katman var:
//   1) biçim katmanı  — patterns.js (TC, IBAN, telefon, e-posta…)
//   2) sözlük katmanı — dictionaries.js (ad, yer, kurum, adres, sağlık)
//
// Katmanlar birbirini görmez; çakışmalar sonda tek yerde çözülür. Böylece yeni
// bir tanıyıcı eklemek başka bir tanıyıcının davranışını değiştirmez.

// Türkçe küçültme. Standart toLowerCase 'I' → 'i' yapar; Türkçede 'ı' olmalı,
// yoksa "ISTANBUL" şehir sözlüğünde bulunamaz.
function ortuLower(s) {
    return String(s).replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
}

function ortuCap(word) {
    return /^[\p{Lu}]/u.test(word);
}

// Metindeki büyük harfle başlayan ardışık sözcük dizilerini çıkarır.
// "Müvekkilim Ada Yılmaz İstanbul'da" → [{text:'Ada Yılmaz', start, end}, {text:'İstanbul', …}]
function ortuCapRuns(text) {
    const runs = [];
    const wordRe = /[\p{Lu}][\p{L}]*(?:['’][\p{L}]+)?/gu;
    let m, cur = null;
    while ((m = wordRe.exec(text)) !== null) {
        const start = m.index;
        // Kesme işaretinden sonrası ek: "İstanbul'da" → çekirdek "İstanbul"
        // Ama "O'Neill" ve "D'Angelo"da kesme işareti adın içinde.
        const core = /^\p{Lu}['’]\p{Lu}|['’]\p{Lu}\p{Ll}/u.test(m[0]) ? m[0] : m[0].replace(/['’][\p{L}]+$/u, '');
        const coreEnd = start + core.length;
        if (cur && text.slice(cur.end, start) === ' ' && cur.words.length < 4) {
            cur.words.push(core);
            cur.spans.push({ start, end: coreEnd });
            cur.end = coreEnd;
        } else {
            cur = { words: [core], spans: [{ start, end: coreEnd }], start, end: coreEnd };
            runs.push(cur);
        }
        // Kesme eki varsa dizi orada biter ("Ali'nin Ahmet" ayrı iki dizi)
        if (core.length !== m[0].length) cur = null;
    }
    return runs.map(r => ({
        text: r.words.join(' '), words: r.words, spans: r.spans, start: r.start, end: r.end,
    }));
}

// Bir konumun solundaki son sözcük ("müvekkilim", "sn") — ad ipucu için.
function ortuPrevWord(text, pos) {
    const before = text.slice(Math.max(0, pos - 40), pos);
    const m = before.match(/([\p{L}]+)[\s.,:]*$/u);
    return m ? ortuLower(m[1]) : '';
}

// ─── Sözlük katmanı ──────────────────────────────────────────────────────────

// Sözlük regexleri BİR KEZ derlenir. Eskiden her çağrıda 81 il + 24 sağlık
// terimi + 14 meslek için ayrı RegExp kuruluyordu; yazarken tarama her 600 ms'de
// bir çalıştığı için bu, uzun metinde gözle görülür takılma demekti.
// Uzun alternatif önce gelmeli, yoksa "kars" kalıbı "kastamonu"yu gölgeleyebilir.
function ortuAlternation(terms) {
    const sorted = [...terms].sort((a, b) => b.length - a.length)
        .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return '(?:' + sorted.join('|') + ')';
}

const ORTU_CITY_RE = new RegExp(
    '(?<![\\p{L}])' + ortuAlternation(ORTU_CITIES) + '(?![\\p{L}])', 'giu');
const ORTU_HEALTH_RE = new RegExp(
    '(?<![\\p{L}])' + ortuAlternation(ORTU_HEALTH_TERMS) + '[\\p{L}]{0,6}(?![\\p{L}])', 'giu');
// Sol sınır zorunlu: onsuz ek sözcüğün içinde eşleşiyor ("principal" →
// "inc", "holdings" → "holding"). Sağ taraf açık, çünkü Türkçe ekleri
// alıyor ("holdingin"); en uzun eşleşme önce denendiği için "incorporated"
// "inc"ten önce geliyor ve sözcük ortadan kesilmiyor.
const ORTU_ORG_RE = new RegExp(
    '(?<![\\p{L}])' + ortuAlternation(ORTU_ORG_TAILS), 'giu');
// Adres kuyruğunda küçük harfli olmasına rağmen adrese ait sayılan sözcükler.
const ORTU_ADDRESS_UNITS =
    /^(?:no|kat|daire|blok|kapı|kapi|piso|puerta|escalera|planta|bajo|apt|suite|floor|unit)$/i;

const ORTU_ADDRESS_RE = new RegExp(
    '(?<![\\p{L}])' + ortuAlternation(ORTU_ADDRESS_CUES) + '(?![\\p{L}])', 'giu');

const ORTU_KURUM_KISALTMA = /^(?:\p{L}|san|tic|ltd|sti|paz|ins|tur|end|dis|ith|ihr|muh|dan|gid|oto|nak|tek|teks|elek|mak|hiz|tek|co|st|bros|dr|prof|cia|hnos|soc|const)$/u;

function ortuDetectOrgs(text) {
    const out = [];
    ORTU_ORG_RE.lastIndex = 0;
    let m;
    while ((m = ORTU_ORG_RE.exec(text)) !== null) {
        const tailStart = m.index;
        const end = m.index + m[0].length;
        // Soldaki büyük harfli sözcükleri kuruma kat.
        const left = text.slice(Math.max(0, tailStart - 60), tailStart);
        const lm = left.match(/((?:[\p{Lu}][\p{L}.]*\s+){1,4})$/u);
        if (!lm) continue;
        // Cümle başındaki belirtici de büyük harfli olduğu için ("The
        // corporation tax rate") sola kattığımız sözcükler kurum adı
        // sanılabiliyor. Sağdan sola yürüyüp belirticide duruyoruz; hiçbir
        // sözcük kalmazsa bu bir kurum adı değil, sıradan bir sözcük:
        // "holdings of the judgment". Ek tek başına kimseyi tanımlamıyor,
        // maskelemek de bilgi vermiyor.
        const chunks = lm[1].match(/[\p{Lu}][\p{L}.]*\s+/gu) || [];
        let span = 0;
        for (let k = chunks.length - 1; k >= 0; k--) {
            const word = ortuLower(chunks[k].trim().replace(/\.+$/, ''));
            if (ORTU_WEAK_BLOCKERS.has(word)) break;
            // Nokta ya kısaltmadır ("San. Tic. Ltd. Şti.") ya da cümle sonu.
            // Cümle sonuysa öncesi kuruma ait değil: "Göksu Kaya. Örnek A.Ş."
            if (/\.\s*$/.test(chunks[k]) && !ORTU_KURUM_KISALTMA.test(ortuSade(word))) break;
            span += chunks[k].length;
        }
        if (span === 0) continue;
        let start = tailStart - span;
        // Boşlukları kırparken indisleri de kaydır: value ile
        // text.slice(start, end) her zaman birebir aynı olmalı, yoksa
        // maskeleme metni yanlış yerden keser. Bir test bu değişmezi denetliyor.
        while (start < end && /\s/.test(text[start])) start++;
        while (end > start && /\s/.test(text[end - 1])) end--;
        const value = text.slice(start, end);
        if (value.length < 4) continue;
        out.push({ entity: 'KURUM', value, start, end, score: 0.85 });
    }
    return out;
}

function ortuAvenida(sonra) {
    const satir = sonra.split(/[\n;]/)[0];
    if (/^\s*(?:de|del|la|las|los|el)\s/i.test(satir)) return true;
    const ilk = /^\s*([\p{L}]+)/u.exec(satir);
    if (ilk && ORTU_AD_SADE.has(ortuSade(ilk[1]))) return false;
    return /^\s*[\p{L}\d][\p{L}\d'’ .-]*,?\s*(?:n[ºo°.:]*\s*)?\d/u.test(satir);
}

function ortuDetectAddresses(text) {
    const hits = [];
    ORTU_ADDRESS_RE.lastIndex = 0;
    let m;
    while ((m = ORTU_ADDRESS_RE.exec(text)) !== null) {
        const ipucu = ortuSade(m[0]);
        const son = m.index + m[0].length;
        // "Kimlik No:", "Dosya No:" bir kapı numarası değil. Eskiden adres
        // ipucu sayılıyor ve yakındaki gerçek adrese ekleniyordu; araya giren
        // kimlik numarası da "adres" diye etiketleniyordu.
        if (/^no[.:]$/.test(ipucu) && ORTU_NO_SAHIBI.has(ortuSade(ortuPrevWord(text, m.index)))) continue;
        // "Av." Türkçede avukat, İspanyolcada avenida. Ardından bilinen bir ad
        // geliyorsa ya da yakında kapı numarası yoksa kişi unvanıdır.
        if (ipucu === 'av.' && !ortuAvenida(text.slice(son, son + 50))) continue;
        hits.push({ start: m.index, end: son });
    }
    if (!hits.length) return [];

    // Birbirine yakın ipuçlarını tek adrese topla.
    const spans = [];
    for (const h of hits) {
        const last = spans[spans.length - 1];
        if (last && h.start - last.end <= 45) last.end = h.end;
        else spans.push({ ...h });
    }

    return spans.map(sp => {
        // Sola doğru: sokak adı ipucunun solunda kalıyor ("Örnek Mahallesi",
        // "14 Beaumont Street"). Noktalama bir taban veriyor ama tek başına
        // yetmiyor: İngilizce ve İspanyolcada ipucundan önce virgül
        // olmayabiliyor ve o zaman cümlenin tamamı adrese katılıyordu —
        // "Our client Jennifer Caldwell (NI number AB123456C) lives at 14
        // Beaumont Street" tek bir ADRES oluyordu, kişi ve kimlik numarası
        // onun içinde kayboluyordu.
        //
        // Bu yüzden sözcük sözcük geriye yürüyüp adres parçası olmayan ilk
        // sözcükte duruyoruz. Adres parçası: büyük harfle başlayan sözcük
        // ya da rakam (bina/kapı numarası). "lives at", "vive en", "ikamet"
        // küçük harfli olduğu için dışarıda kalıyor.
        const leftCut = Math.max(
            text.lastIndexOf('.', sp.start - 1),
            text.lastIndexOf(',', sp.start - 1),
            text.lastIndexOf('\n', sp.start - 1),
            text.lastIndexOf(':', sp.start - 1),
        );
        const floor = leftCut === -1 ? 0 : leftCut + 1;
        let start = sp.start;
        for (let w = 0; w < 4 && start > floor; w++) {
            const before = text.slice(floor, start);
            const wm = before.match(/([\p{L}\d][\p{L}\d.'’-]*)[\s]*$/u);
            if (!wm || !/^[\p{Lu}\d]/u.test(wm[1])) break;
            start = floor + wm.index;
        }
        // Sağa doğru: adrese ait kuyruk ("No: 5 Kat 2 Düzce", "182,
        // Barcelona"). Eskiden tek bir düzenli ifade 70 karaktere kadar
        // yutuyordu; araya giren kimlik numarası, IBAN, hatta sonraki
        // kurum adı adrese katılıyordu. Metin bozuluyor ve o veriler ayrı
        // tespit olarak görünmüyordu — rastgele üretilen metinlerle koşan
        // değişmez testi bunu yakaladı.
        //
        // Artık parça parça ilerleyip adrese ait olmayan ilk parçada
        // duruyoruz. Adrese ait sayılan: bina/kapı numarası (en çok beş
        // hane), büyük harfle başlayan sözcük, ya da bilinen birim adı.
        let end = sp.end;
        const sinir = Math.min(text.length, sp.end + 70);
        let imlec = sp.end;
        for (let adim = 0; adim < 6 && imlec < sinir; adim++) {
            const m2 = /^([\s,]*(?:[:.]\s*)?)([\p{L}\d][\p{L}\d/°ºª-]*)/u.exec(text.slice(imlec, sinir));
            if (!m2) break;
            // Satır sonu, noktalı virgül, ya da cümle bitiren nokta
            // ("… Barcelona. Teléfono") kuyruğu bitirir. İki nokta ve
            // boşluksuz nokta kalır: "No: 5", "Nr.5" adresin parçası.
            if (/[\n\r;]/.test(m2[1]) || /\.\s/.test(m2[1])) break;
            const kelime = m2[2];
            const sayi  = /^\d{1,5}[\p{L}]?$/u.test(kelime);
            const buyuk = /^[\p{Lu}]/u.test(kelime);
            // "Calle de Alcalá 5", "Av. de la Constitución 7": edat adrese aittir
            // ama adresi orada bitirmez; ardından büyük harfli sözcük gelmeli.
            if (/^(?:de|del|la|las|los|el)$/.test(kelime)) { imlec += m2[0].length; continue; }
            if (!sayi && !buyuk && !ORTU_ADDRESS_UNITS.test(kelime)) break;
            imlec += m2[0].length;
            end = imlec;
        }
        // indexOf ile geri aramak yanlıştı: aynı metin daha erken geçiyorsa
        // indisler kayıyor ve maskeleme yanlış yeri kesiyordu. Sınırları
        // doğrudan kaydırıyoruz.
        while (start < end && /[\s,:]/.test(text[start])) start++;
        while (end > start && /[\s,:]/.test(text[end - 1])) end--;
        return { entity: 'ADRES', value: text.slice(start, end), start, end, score: 0.85 };
    }).filter(f => f.value.length >= 8);
}

// Ad, diziden bir yerde başlayabilir: "Müvekkilim Ada Yılmaz" dizisinde ilk
// sözcük cümle başı olduğu için büyük harflidir ama ad değildir. Bu yüzden dizi
// içinde ilk ad ADAYINI arıyoruz, diziyi bütün olarak kabul etmiyoruz.
function ortuDetectNames(text) {
    const out = [];
    for (const run of ortuCapRuns(text)) {
        for (let i = 0; i < run.words.length; i++) {
            const w = ortuSade(run.words[i]);
            const prev = ortuSade(i === 0 ? ortuPrevWord(text, run.start) : run.words[i - 1]);
            const known = ORTU_AD_SADE.has(w);
            const cued = ORTU_IPUCU_SADE.has(prev);
            if (!known && !cued) continue;
            // Sıradan sözcüklerle çakışan adlar ("Mark", "Will", "Rosa")
            // bir ipucu sözcüğü olmadan ancak ardından soyadı gibi büyük
            // harfli bir sözcük gelirse ad sayılır. Bu kural olmadan
            // İngilizce metinde her cümle başı yanlış alarm üretiyordu.
            //
            // Önünde belirtici varsa ("la Cruz Roja", "the Grace period")
            // sözcük neredeyse kesin cins ad; soyadı sanılan şey de öbeğin
            // devamıdır. İpucu sözcüğü bu engeli kaldırır, çünkü "mi
            // cliente Rosa" açıkça bir kişiyi gösteriyor.
            if (ORTU_ZAYIF_SADE.has(w) && !cued &&
                (i + 1 >= run.words.length || ORTU_WEAK_BLOCKERS.has(prev))) continue;
            // Baştan sona büyük harfli cümlede her sözcük "soyadı" gibi durur:
            // "IN NO EVENT WILL ANY COPYRIGHT HOLDER". İmza satırı ("MARK SMITH")
            // kısa olduğu için bundan etkilenmiyor.
            if (ORTU_ZAYIF_SADE.has(w) && !cued && run.words.length >= 4 &&
                run.text === run.text.toLocaleUpperCase('tr')) continue;
            if (ORTU_SEHIR_SADE.has(w)) continue;
            if (ORTU_IPUCU_SADE.has(w)) continue;

            // Addan sonraki büyük harfli sözcükler soyadıdır; en çok iki tane.
            let last = i;
            while (last + 1 < run.words.length && last - i < 2) {
                if (ORTU_SEHIR_SADE.has(ortuSade(run.words[last + 1]))) break;
                last++;
            }
            const start = run.spans[i].start;
            const end = run.spans[last].end;
            out.push({
                entity: 'KISI',
                value: text.slice(start, end),
                start,
                end,
                // Zayıf adla başlayan dizi ("Kaya Hukuk Bürosu") aynı yerde
                // bulunan kurum adına yol vermeli.
                score: known && last > i ? (ORTU_ZAYIF_SADE.has(w) ? 0.8 : 0.9) : known ? 0.75 : 0.65,
            });
            i = last;
        }
    }
    return out;
}

// Sözleşme ve formlarda adın önündeki etiket: "Kiracı: Göksu Arslan",
// "Adı Soyadı: …", "Name: …", "Fdo.: …". Etiket kişinin ne olduğunu söylediği
// için ad sözlükte olmasa da yakalanıyor. İki nokta şart; onsuz "Kiracı
// Taşınmazı" gibi başlıklar da ad sanılırdı.
const ORTU_ETIKET_RE = new RegExp(
    '(?<![\\p{L}])(?:' + [
        'ad[ıi]?', 'ad[ıi]?[ -]*(?:ve[ ]+)?soyad[ıi]?', 'soyad[ıi]?', 'kiracı', 'kiralayan', 'kiraya veren',
        'alıcı', 'satıcı', 'işveren', 'işçi', 'çalışan', 'vekil eden', 'vekil', 'borçlu', 'alacaklı',
        'kefil', 'şikayetçi', 'davacı', 'davalı', 'müvekkil', 'imza', 'hazırlayan',
        '(?:full )?name', 'surname', 'landlord', 'tenant', 'buyer', 'seller', 'employer', 'employee',
        'consultant', 'borrower', 'lender', 'guarantor', 'signed(?: by)?', 'prepared by', 'attn',
        'nombre(?: y apellidos)?', 'apellidos', 'arrendador[a]?', 'arrendatari[oa]', 'comprador[a]?',
        'vendedor[a]?', 'empleador[a]?', 'trabajador[a]?', 'fiador[a]?', 'fdo\\.?', 'firmado(?: por)?',
    ].join('|') + ')[ \\t]*:[ \\t]*(?:(?:av|dr|prof|mr|mrs|ms|sr|sra|d|dña)\\.[ ]*)*', 'giu');

function ortuDetectEtiketli(text) {
    const out = [];
    ORTU_ETIKET_RE.lastIndex = 0;
    let m;
    while ((m = ORTU_ETIKET_RE.exec(text)) !== null) {
        const bas = m.index + m[0].length;
        const ad = /^(?:\p{Lu}\.|\p{Lu}[\p{L}'’-]+)(?:[ ](?:de |del |la |van |von )*(?:\p{Lu}\.|\p{Lu}[\p{L}'’-]+)){0,3}/u.exec(text.slice(bas, bas + 80));
        if (!ad) continue;
        const deger = ad[0].replace(/['’][\p{Ll}]+$/u, '');
        const ilk = ortuSade(deger.split(' ')[0]);
        if (deger.length < 3 || ORTU_WEAK_BLOCKERS.has(ilk) || ORTU_SEHIR_SADE.has(ilk) ||
            /^(?:bkz|see|not|none|to|ver|vease|no|kase|bos|n)$/.test(ilk)) continue;
        out.push({ entity: 'KISI', value: deger, start: bas, end: bas + deger.length, score: 0.7 });
    }
    return out;
}

function ortuDetectPlaces(text) {
    const out = [];
    for (const run of ortuCapRuns(text)) {
        for (let i = 0; i < run.words.length; i++) {
            const w = ortuLower(run.words[i]);
            if (!ORTU_CITIES.has(w)) continue;
            const start = run.spans[i].start;
            out.push({
                entity: 'YER',
                value: run.words[i],
                start,
                end: start + run.words[i].length,
                score: 0.8,
            });
        }
    }
    // Küçük harfle yazılmış şehir adları da geçer ("düzce'de oturuyor").
    ORTU_CITY_RE.lastIndex = 0;
    let m;
    while ((m = ORTU_CITY_RE.exec(text)) !== null) {
        if (out.some(f => f.start === m.index)) continue;
        out.push({ entity: 'YER', value: m[0], start: m.index, end: m.index + m[0].length, score: 0.7 });
    }
    return out;
}

function ortuDetectHealth(text) {
    const out = [];
    ORTU_HEALTH_RE.lastIndex = 0;
    let m;
    while ((m = ORTU_HEALTH_RE.exec(text)) !== null) {
        out.push({ entity: 'SAGLIK', value: m[0], start: m.index, end: m.index + m[0].length, score: 0.75 });
    }
    return out;
}

const ORTU_OCCUPATIONS = [
    'avukat', 'doktor', 'hemşire', 'öğretmen', 'mühendis', 'muhasebeci',
    'polis', 'hakim', 'savcı', 'eczacı', 'mimar', 'şoför', 'öğrenci', 'emekli',
];

// Ek toleransı dile göre ayrı. Türkçe eklemeli olduğu için dört harfe kadar
// esneklik gerekiyor ("mühendisimizin"). İspanyolca ve İngilizcede o kadar
// esneklik meslek adını alana çeviriyor: "engineer" + "ing" = "engineering",
// yani kişi değil iş kolu. İki harf çoğulu ("engineers", "abogados")
// karşılıyor, türetmeyi karşılamıyor.
const ORTU_OCC_RE = new RegExp(
    '(?<![\\p{L}])' + ortuAlternation(ORTU_OCCUPATIONS) + '[\\p{L}]{0,4}(?![\\p{L}])', 'giu');

const ORTU_OCC_RE_ES_EN = new RegExp(
    '(?<![\\p{L}])' + ortuAlternation(
        typeof ORTU_OCCUPATIONS_ES_EN !== 'undefined' ? ORTU_OCCUPATIONS_ES_EN : []
    ) + '[\\p{L}]{0,2}(?![\\p{L}])', 'giu');

function ortuDetectOccupations(text) {
    const out = [];
    const seen = new Set();
    for (const re of [ORTU_OCC_RE, ORTU_OCC_RE_ES_EN]) {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(text)) !== null) {
            if (seen.has(m.index)) continue;
            seen.add(m.index);
            out.push({ entity: 'MESLEK', value: m[0], start: m.index, end: m.index + m[0].length, score: 0.6 });
        }
    }
    return out;
}

// ─── İpucu sözcüğünden sonra gelen küçük harfli adlar ────────────────────────
//
// ortuDetectNames yalnızca büyük harfli dizileri tarıyor. Gerçek kullanımda
// insanlar küçük harfle yazıyor: "tengo una clienta vicenta ramirez". O metinde
// hiçbir şey yakalanmıyordu.
//
// Küçük harfli her sözcüğü ada bakmak yanlış alarm patlatır ("mi cliente quiere
// saber"), bu yüzden iki şart birden aranıyor: sözcük ad sözlüğünde olacak VE
// önünde bir ipucu sözcüğü bulunacak. Çakışan adlar (ORTU_WEAK_NAMES) bu yoldan
// hiç geçmiyor, çünkü küçük harfte "rosa", "mar", "paz" sıradan sözcükler.

function ortuDetectLowerNames(text) {
    const out = [];
    const re = /(?<![\p{L}])(\p{Ll}[\p{L}]+)(?![\p{L}])/gu;
    let m;
    while ((m = re.exec(text)) !== null) {
        const w = ortuSade(m[1]);
        if (!ORTU_AD_SADE.has(w) || ORTU_ZAYIF_SADE.has(w)) continue;
        if (ORTU_SEHIR_SADE.has(w) || ORTU_IPUCU_SADE.has(w)) continue;
        if (!ORTU_IPUCU_SADE.has(ortuSade(ortuPrevWord(text, m.index)))) continue;

        // Soyadı: ardından gelen en çok iki sözcük. İpucu, şehir ya da
        // bilinen bir bağlaç gelirse orada durulur.
        let end = m.index + m[1].length;
        for (let k = 0; k < 2; k++) {
            const sonra = /^[ ]([\p{L}]{2,})(?![\p{L}])/u.exec(text.slice(end));
            if (!sonra) break;
            const s2 = ortuLower(sonra[1]);
            if (ORTU_IPUCU_SADE.has(ortuSade(s2)) || ORTU_SEHIR_SADE.has(ortuSade(s2)) || ORTU_STOP.has(s2)) break;
            end += sonra[0].length;
        }
        out.push({ entity: 'KISI', value: text.slice(m.index, end), start: m.index, end, score: 0.7 });
    }
    return out;
}

// ─── İpucu sözcüğüyle gelen kimlikler ────────────────────────────────────────
//
// Kullanıcı "dni 45676545L" ya da "telefono 678654567" yazdığında verinin ne
// olduğunu kendisi söylüyor. Biçim sağlaması tutmasa bile (yanlış yazılmış bir
// DNI, ayırıcısız bir telefon) bu veriyi maskelemek gerekiyor: niyet açık.
//
// Yanlış alarma karşı iki şart var. İpucu sözcüğü açıkça geçecek, ve ardından
// gelen parça en az beş rakam taşıyacak. "telefono y direccion" rakam
// taşımadığı için elenir; "dni" sözcüğü geçmeyen sekiz haneli bir sayı da
// bu yoldan geçmez, çünkü ipucu yok.

const ORTU_CUE_ENTITY = {
    dni: 'DNI_NIE', nie: 'DNI_NIE', nif: 'DNI_NIE',
    tc: 'TC_KIMLIK', tckn: 'TC_KIMLIK', kimlik: 'TC_KIMLIK',
    pasaport: 'PASAPORT', pasaporte: 'PASAPORT', passport: 'PASAPORT',
    telefon: 'TELEFON', telefonu: 'TELEFON', telefono: 'TELEFON', 'teléfono': 'TELEFON', tel: 'TELEFON',
    movil: 'TELEFON', 'móvil': 'TELEFON', celular: 'TELEFON', phone: 'TELEFON', mobile: 'TELEFON',
    cep: 'TELEFON', gsm: 'TELEFON', whatsapp: 'TELEFON',
    iban: 'IBAN', ssn: 'SSN', nin: 'NIN', vkn: 'VERGI_NO',
};

// Değerin HER parçası en az bir rakam taşımalı. Bu şart olmadan ifade
// "y telefono", "numarası", "es" gibi araya giren sözcükleri de yutuyordu.
// Araya en çok iki sözcük girebilir ("telefono de la empresa 912345678").
const ORTU_PARCA = '[\\p{L}\\d.\\-]*\\d[\\p{L}\\d.\\-]*';

const ORTU_CUE_RE = new RegExp(
    '(?<![\\p{L}])(' + Object.keys(ORTU_CUE_ENTITY).join('|') + ')[\\p{L}]{0,3}(?![\\p{L}])' +
    '\\s*[:=]?(?:\\s+[\\p{L}]{1,12}){0,2}\\s+' +
    '(' + ORTU_PARCA + '(?:[ ]' + ORTU_PARCA + '){0,3})', 'giu');

function ortuDetectCued(text) {
    const out = [];
    ORTU_CUE_RE.lastIndex = 0;
    let m;
    while ((m = ORTU_CUE_RE.exec(text)) !== null) {
        const entity = ORTU_CUE_ENTITY[ortuLower(m[1])];
        if (!entity) continue;
        let deger = m[2];
        // Sondaki noktalama kırpılır; indisler buna göre hesaplanır.
        deger = deger.replace(/[.,;:]+$/, '');
        const rakam = (deger.match(/\d/g) || []).length;
        if (rakam < 5) continue;                 // kimlik değil, düz metin
        if (deger.length > 34) continue;         // cümleyi yutma
        const start = m.index + m[0].length - m[2].length;
        out.push({
            entity,
            value: text.slice(start, start + deger.length),
            start,
            end: start + deger.length,
            // Biçim sağlamasından düşük, ama eşiğin üstünde: ipucu güçlü bir
            // işaret, yine de sağlaması tutan bir tespit kadar kesin değil.
            score: 0.7,
        });
    }
    return out;
}

// ─── Biçim katmanı ───────────────────────────────────────────────────────────

function ortuDetectPatterns(text) {
    const out = [];
    for (const p of ORTU_PATTERNS) {
        p.re.lastIndex = 0;
        let m;
        while ((m = p.re.exec(text)) !== null) {
            const value = m[0].trim();
            if (!value) continue;
            const start = m.index + m[0].indexOf(value);
            let score = p.score;
            if (p.validate) {
                score = p.validate(value)
                    ? (p.valid != null ? p.valid : p.score)
                    : (p.invalid != null ? p.invalid : 0);
            }
            if (score <= 0) continue;
            out.push({ entity: p.entity, value, start, end: start + value.length, score });
        }
    }
    return out;
}

// ─── Birleştirme ─────────────────────────────────────────────────────────────

// Çakışan bulgulardan tek kazanan seçer: soldan sağa, aynı yerde başlıyorsa
// UZUN olan (adres > içindeki yer adı), eşitse yüksek skorlu.
function ortuResolve(findings, text) {
    const sorted = [...findings].sort((a, b) =>
        a.start - b.start ||
        (b.end - b.start) - (a.end - a.start) ||
        b.score - a.score);
    const out = [];
    let lastEnd = -1;
    for (const f of sorted) {
        if (f.start >= lastEnd) { out.push({ ...f }); lastEnd = f.end; continue; }
        // Örtüşen tespiti ATMAK sızıntıdır: "Örnek A.Ş. Örnek A.Ş." gibi
        // bitişik iki kurumda ikinci tespit birincisiyle örtüşüyor ama
        // sağa taşıyor; atılınca taşan kısım maskelenmeden metinde
        // kalıyordu. Rastgele üretilen metinlerle koşan değişmez testi
        // bunu yakaladı.
        //
        // Onun yerine önceki tespiti uzatıp birleşik aralığı tek jetonla
        // kapatıyoruz. Etiket kaba kalabilir, ama hiçbir değer dışarıda
        // kalmıyor — bir gizlilik aracında doğru taraf bu.
        if (f.end > lastEnd && out.length) {
            const onceki = out[out.length - 1];
            onceki.end = f.end;
            if (typeof text === 'string') onceki.value = text.slice(onceki.start, onceki.end);
            lastEnd = f.end;
        }
    }
    return out;
}

/**
 * @param {string} text
 * @param {{enabled?:Set<string>|string[], threshold?:number}} options
 * @returns {Array<{entity:string,value:string,start:number,end:number,score:number}>}
 */
function ortuDetect(text, options) {
    const o = options || {};
    if (!text) return [];
    const threshold = typeof o.threshold === 'number' ? o.threshold : 0.4;
    const enabled = o.enabled
        ? (o.enabled instanceof Set ? o.enabled : new Set(o.enabled))
        : new Set(ORTU_ALL_ENTITIES);

    const all = [
        ...ortuDetectPatterns(text),
        ...ortuDetectAddresses(text),
        ...ortuDetectOrgs(text),
        ...ortuDetectNames(text),
        ...ortuDetectEtiketli(text),
        ...ortuDetectPlaces(text),
        ...ortuDetectHealth(text),
        ...ortuDetectOccupations(text),
        ...ortuDetectCued(text),
        ...ortuDetectLowerNames(text),
    ].filter(f => enabled.has(f.entity) && f.score >= threshold);

    return ortuResolve(all, text).map((f, i) => ({ ...f, index: i }));
}

if (typeof module !== 'undefined' && module.exports) {
    Object.assign(globalThis, require('./dictionaries.js'), require('./patterns.js'));
    module.exports = {
        ortuDetect, ortuResolve, ortuLower, ortuCapRuns,
        ortuDetectPatterns, ortuDetectNames, ortuDetectPlaces,
        ortuDetectEtiketli, ortuDetectAddresses, ortuDetectOrgs, ortuDetectHealth, ortuDetectCued, ortuDetectLowerNames,
        ORTU_OCCUPATIONS,
    };
}
