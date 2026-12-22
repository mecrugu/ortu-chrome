// Örtü — token üretimi ve geri çözme
//
// Token stili tek geri çevrilebilir stildir: [KISI_1] gibi bir yer tutucu üretir
// ve token → gerçek değer haritası ayrı döner. Yapay zekânın cevabındaki
// token'lar bu haritayla gerçek değerlere döndürülür; veri hiç dışarı çıkmadan
// cevap okunur kalır.
//
// Aynı değer metinde birden çok geçiyorsa aynı token'ı alır — yoksa yapay zekâ
// iki ayrı kişi olduğunu sanır ve cevap bozulur.
//
// Tersi de geçerli: iki AYRI kişi aynı token'ı almamalı. Numaralar her
// mesajda 1'den başladığı sürece ikinci mesajdaki kişi de [KISI_1] oluyordu;
// yapay zekâ ikisini tek kişi sanıyor, cevabı çözerken de ilk kişinin yerine
// ikincinin adı yazılıyordu. Bu yüzden numaralama oturumdaki haritadan devam
// eder (`onceki`).

// Token adı ASCII olmalı: bazı modeller Türkçe karakterli yer tutucuyu
// bölüyor ve cevapta parçalanmış halde geri veriyor.
function ortuAsciiKey(entity) {
    return String(entity)
        .replace(/İ/g, 'I').replace(/ı/g, 'i')
        .replace(/Ş/g, 'S').replace(/ş/g, 's')
        .replace(/Ğ/g, 'G').replace(/ğ/g, 'g')
        .replace(/Ü/g, 'U').replace(/ü/g, 'u')
        .replace(/Ö/g, 'O').replace(/ö/g, 'o')
        .replace(/Ç/g, 'C').replace(/ç/g, 'c')
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_');
}

/**
 * Metni token'larla maskeler.
 * @param {string} text
 * @param {Array} findings  ortuDetect çıktısı
 * @param {(index:number)=>boolean} isKept  açık bırakılacak bulgular
 * @param {Map<string,string>} [onceki]  bu oturumda daha önce verilmiş token'lar
 * @param {Object} [adlar]  tür → token adı; yoksa türün kendi kodu kullanılır.
 *   Token modele giden metnin parçası: İngilizce bir istemde [KISI_1] yerine
 *   [PERSON_1] yazmak, modele orada bir kişi olduğunu da söylüyor.
 * @returns {{text:string, map:Map<string,string>, parcalar:Array}}
 *   parcalar: metnin sırayla dilimleri; `tur` 'duz' | 'maske' | 'acik'.
 *   Birleşimi her zaman `text`e eşittir.
 */
function ortuTokenize(text, findings, isKept, onceki, adlar) {
    const counters = new Map();   // entity → son numara
    const seen = new Map();       // entity|değer → token
    const map = new Map();        // token → gerçek değer
    const keep = typeof isKept === 'function' ? isKept : () => false;
    const parcalar = [];

    const kullanildi = (key, n) => {
        if (n > (counters.get(key) || 0)) counters.set(key, n);
    };
    for (const [token, value] of (onceki || [])) {
        const m = /^\[([A-Z0-9_]+)_(\d+)\]$/.exec(token);
        if (!m) continue;
        kullanildi(m[1], Number(m[2]));
        seen.set(m[1] + '|' + value, token);
    }
    // Metinde hazır duran bir token (cevaptan alıntı gibi) haritada olmasa da
    // numarası dolu sayılır; yoksa yeni bir kişi onun üstüne biner.
    for (const m of String(text).matchAll(/\[([A-Z0-9_]+)_(\d+)\]/g)) {
        kullanildi(m[1], Number(m[2]));
    }

    let pos = 0;
    for (const f of findings) {
        if (f.start < pos) continue;
        if (f.start > pos) parcalar.push({ tur: 'duz', metin: text.slice(pos, f.start) });
        if (keep(f.index, f.entity)) {
            parcalar.push({ tur: 'acik', metin: text.slice(f.start, f.end), entity: f.entity, index: f.index });
        } else {
            const key = (adlar && adlar[f.entity]) || ortuAsciiKey(f.entity);
            const seenKey = key + '|' + f.value;
            let token = seen.get(seenKey);
            if (!token) {
                const n = (counters.get(key) || 0) + 1;
                counters.set(key, n);
                token = '[' + key + '_' + n + ']';
                seen.set(seenKey, token);
            }
            map.set(token, f.value);
            parcalar.push({ tur: 'maske', metin: token, entity: f.entity, index: f.index });
        }
        pos = f.end;
    }
    if (pos < text.length) parcalar.push({ tur: 'duz', metin: text.slice(pos) });
    return { text: parcalar.map((p) => p.metin).join(''), map, parcalar };
}

/**
 * Token'ları gerçek değerlere geri çevirir.
 * Uzun token'lar önce değiştirilir ki [KISI_1] ile [KISI_11] karışmasın.
 */
function ortuDecode(text, map) {
    if (!text || !map) return text || '';
    const entries = map instanceof Map ? [...map.entries()] : Object.entries(map);
    entries.sort((a, b) => b[0].length - a[0].length);
    let out = String(text);
    for (const [token, value] of entries) {
        out = out.split(token).join(value);
    }
    return out;
}

// Metinde çözülebilecek token var mı? (sağ tık menüsünü boş yere çalıştırmamak için)
function ortuHasTokens(text) {
    // Sondaki harf belge jetonlarından: [KISI_BXT_1A] aynı kişinin başka yazılışı.
    return /\[[A-Z0-9_]+_\d+[A-Z]{0,2}\]/.test(String(text || ''));
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ortuTokenize, ortuDecode, ortuAsciiKey, ortuHasTokens };
}
