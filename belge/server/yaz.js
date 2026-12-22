// Örtü Belge — gerçek değerlerle dosya yazar: docx, md, txt.
//
// Var olan hiçbir dosyanın üzerine yazılmaz; ad doluysa sonuna numara eklenir.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { zipYaz } = require('./zip.js');

const kac = (s) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const BAS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

// Satır içi biçim: **kalın**, *italik*. Gerisi olduğu gibi metin.
function kosular(t, hep = '') {
    const out = [];
    for (const m of t.matchAll(/\*\*(?=\S)([\s\S]+?)(?<=\S)\*\*|(?<![\p{L}\d*])\*(?=\S)([^*\n]+?)(?<=\S)\*(?![\p{L}\d*])|(\*|[^*]+)/gu)) {
        const metin = m[1] ?? m[2] ?? m[3];
        const oz = hep + (m[1] !== undefined ? '<w:b/>' : m[2] !== undefined ? '<w:i/>' : '');
        const ic = kac(metin).split(/(\t|\n)/).map((p) => p === '\t' ? '<w:tab/>' : p === '\n' ? '<w:br/>'
            : p ? `<w:t xml:space="preserve">${p}</w:t>` : '').join('');
        out.push(`<w:r>${oz ? `<w:rPr>${oz}</w:rPr>` : ''}${ic}</w:r>`);
    }
    return out.join('');
}
const par = (t, oz = '', hep = '') => `<w:p>${oz ? `<w:pPr>${oz}</w:pPr>` : ''}${kosular(t, hep)}</w:p>`;

function tablo(satirlar) {
    const n = Math.max(...satirlar.map((s) => s.length));
    const en = Math.floor(9026 / n);
    const kenar = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
        .map((k) => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>`).join('');
    return `<w:tbl><w:tblPr><w:tblW w:w="${en * n}" w:type="dxa"/><w:tblBorders>${kenar}</w:tblBorders>` +
        '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
        `<w:tblGrid>${`<w:gridCol w:w="${en}"/>`.repeat(n)}</w:tblGrid>` +
        satirlar.map((s, i) => '<w:tr>' + (i === 0 ? '<w:trPr><w:tblHeader/></w:trPr>' : '') + Array.from({ length: n }, (_, k) =>
            `<w:tc><w:tcPr><w:tcW w:w="${en}" w:type="dxa"/></w:tcPr>${par(s[k] || '', '<w:spacing w:before="40" w:after="40"/>', i === 0 ? '<w:b/>' : '')}</w:tc>`).join('') + '</w:tr>').join('') +
        '</w:tbl>' + par('');
}
const hucreler = (s) => s.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((h) => h.trim().replace(/\\\|/g, '|'));

function docxYaz(md) {
    const govde = [];
    const satir = md.replace(/\r\n?/g, '\n').split('\n');
    for (let i = 0; i < satir.length; i++) {
        const s = satir[i];
        if (/^\s*\|.*\|\s*$/.test(s) && /^\s*\|?\s*:?-{2,}/.test(satir[i + 1] || '')) {
            const r = [hucreler(s)];
            for (i += 2; i < satir.length && /^\s*\|.*\|\s*$/.test(satir[i]); i++) r.push(hucreler(satir[i]));
            i--;
            govde.push(tablo(r));
            continue;
        }
        let m;
        if (!s.trim()) continue;
        if ((m = /^(#{1,4})\s+(.*)$/.exec(s))) govde.push(par(m[2], `<w:pStyle w:val="Heading${m[1].length}"/>`));
        else if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(s)) govde.push('<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1" w:color="BFBFBF"/></w:pBdr></w:pPr></w:p>');
        else if ((m = /^(\s*)[-*•]\s+(.*)$/.exec(s))) govde.push(par(m[2], `<w:numPr><w:ilvl w:val="${Math.min(2, Math.floor(m[1].length / 2))}"/><w:numId w:val="1"/></w:numPr><w:spacing w:after="60"/>`));
        // Madde numaraları olduğu gibi yazılıyor: Word'e yeniden
        // numaralandırtmak sözleşmede atıfları sessizce bozar.
        else if ((m = /^\s*((?:\d+[.)])+(?:\d+)?|[a-zçğıöşü][.)])\s+(.*)$/i.exec(s))) govde.push(par(m[1] + '\t' + m[2], '<w:tabs><w:tab w:val="left" w:pos="567"/></w:tabs><w:ind w:left="567" w:hanging="567"/>'));
        else govde.push(par(s.trimEnd()));
    }
    const bas = [[32, 360, 160], [26, 300, 120], [24, 240, 100], [22, 200, 80]].map(([sz, once, sonra], k) =>
        `<w:style w:type="paragraph" w:styleId="Heading${k + 1}"><w:name w:val="heading ${k + 1}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>` +
        `<w:pPr><w:keepNext/><w:spacing w:before="${once}" w:after="${sonra}"/><w:outlineLvl w:val="${k}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr></w:style>`).join('');
    const im = ['•', '◦', '▪'].map((c, k) => `<w:lvl w:ilvl="${k}"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="${c}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${567 + k * 425}" w:hanging="283"/></w:pPr></w:lvl>`).join('');
    return zipYaz([
        ['[Content_Types].xml', BAS + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>'],
        ['_rels/.rels', BAS + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
        ['word/_rels/document.xml.rels', BAS + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>'],
        ['word/document.xml', BAS + `<w:document ${NS}><w:body>${govde.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`],
        ['word/styles.xml', BAS + `<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${bas}</w:styles>`],
        ['word/numbering.xml', BAS + `<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${im}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`],
    ]);
}

// Markdown işaretleri .txt dosyasında çöp gibi durur.
const sadeMetin = (md) => md.replace(/^#{1,4}\s+/gm, '').replace(/\*\*(?=\S)([\s\S]+?)(?<=\S)\*\*/g, '$1');

function dosyaAdi(ad) {
    let a = String(ad || '').normalize('NFC').replace(/\.(docx|md|txt)$/i, '')
        .replace(/[\u0000-\u001f\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 120);
    if (!a || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(a)) a = 'Belge';
    return a;
}

function dosyaYaz(klasor, ad, bicim, metin) {
    fs.mkdirSync(klasor, { recursive: true });
    const icerik = bicim === 'docx' ? docxYaz(metin) : Buffer.from((bicim === 'txt' ? sadeMetin(metin) : metin).trim() + '\n', 'utf8');
    const kok = dosyaAdi(ad);
    for (let i = 1; i < 1000; i++) {
        const yol = path.join(klasor, `${kok}${i > 1 ? ` (${i})` : ''}.${bicim}`);
        try {
            // wx: dosya varsa hata ver. Önce bakıp sonra yazmak yarışa açık.
            fs.writeFileSync(yol, icerik, { flag: 'wx', mode: 0o600 });
            return yol;
        } catch (e) { if (e.code !== 'EEXIST') throw e; }
    }
    throw new Error('ad');
}

function ciktiKlasoru() {
    const k = process.env.ORTU_CIKTI;
    // Ayar boşsa bazı sürümler "${user_config.…}" yazısını olduğu gibi veriyor.
    if (k && !k.includes('${') && path.isAbsolute(k)) return k;
    return path.join(os.homedir(), 'Downloads');
}

module.exports = { dosyaYaz, docxYaz, dosyaAdi, ciktiKlasoru };
