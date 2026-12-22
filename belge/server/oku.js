// Örtü Belge — ortak belge okuyucuyu Node'daki pdf.js ile bağlar.
require('./motor.js');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

// Pakette ../vendor, depoda ../../vendor.
const PDFJS = [path.join(__dirname, '..', 'vendor', 'pdfjs'), path.join(__dirname, '..', '..', 'vendor', 'pdfjs')]
    .find((d) => fs.existsSync(path.join(d, 'pdf.min.mjs')));

const pdfjsYukle = PDFJS && (async () => {
    // Claude masaüstü sunucuyu Electron'un yardımcı sürecinde çalıştırıyor. pdf.js
    // orayı tarayıcı sanıp Worker arıyor; işleyici hazır verilince aramıyor.
    globalThis.pdfjsWorker ??= await import(pathToFileURL(path.join(PDFJS, 'pdf.worker.min.mjs')).href);
    return import(pathToFileURL(path.join(PDFJS, 'pdf.min.mjs')).href);
});

module.exports = { belgeOku: (ad, buf) => ortuBelgeOku(ad, buf, pdfjsYukle) };
