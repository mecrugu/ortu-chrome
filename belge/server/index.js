#!/usr/bin/env node
// Örtü Belge — giriş noktası. Koşulsuz başlatır.
//
// Claude masaüstü bu dosyayı "node index.js" ile değil, kendi betiğinden
// yükleyerek çalıştırıyor. Alışılmış `require.main === module` koşulu orada
// yanlış çıkıyor ve sunucu sessizce hiç başlamıyor (0.1.0'daki hata).
// Testler bagla.js'i yüklüyor; bu dosyaya koşul eklenmemeli.
require('./bagla.js').baslat();
