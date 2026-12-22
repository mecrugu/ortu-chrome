// İlk açılış akışı: kurulumda kendi açılıyor mu, dört adım çalışıyor mu,
// seçimler kaydediliyor mu, ikinci kurulumda bir daha açılmıyor mu?
const { chromium } = require('playwright');
const path=require('path'), os=require('os'), fs=require('fs');
const EXT=path.resolve(__dirname,'ext');

let kirik=0;
const ok=(ad,iyi,ek)=>{console.log(`  ${iyi?'✓':'✗'} ${ad}${ek?' → '+ek:''}`); if(!iyi)kirik++;};

(async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ortu-w-'));
  const ctx=await chromium.launchPersistentContext(dir,{headless:false,
    args:[`--disable-extensions-except=${EXT}`,`--load-extension=${EXT}`,'--no-sandbox']});
  let sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker');
  const extId=new URL(sw.url()).host;
  await new Promise(r=>setTimeout(r,1500));

  // Kurulumda kendiliğinden açılan sekme
  const acik = ctx.pages().map(p=>p.url());
  ok('kurulumda karşılama sekmesi açıldı', acik.some(u=>u.includes('welcome.html')), acik.join(' '));

  const p = ctx.pages().find(x=>x.url().includes('welcome.html'))
          || await (async()=>{const q=await ctx.newPage(); await q.goto(`chrome-extension://${extId}/src/welcome.html`); return q;})();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewportSize({width:760,height:720});
  await p.waitForTimeout(700);

  const basligi = () => p.locator('section:not([hidden]) h1').textContent();

  // 1. adım — dil
  ok('1. adım dil soruyor', /dil|language|idioma/i.test(await basligi()), await basligi());
  await p.locator('#lang button', {hasText:'Español'}).click();
  await p.waitForTimeout(400);
  ok('dil seçimi arayüzü çeviriyor', /idioma/i.test(await basligi()), await basligi());
  await p.screenshot({path:'wel-1.png'});

  // 2. adım — kapsam
  await p.locator('#next').click(); await p.waitForTimeout(350);
  ok('2. adım kapsam soruyor', /enmascarar|maskele|mask/i.test(await basligi()), await basligi());
  const ipucu = await p.locator('#profileHint').textContent();
  ok('seçili kapsamın açıklaması görünüyor', ipucu.trim().length > 30);
  await p.locator('#profile button', {hasText:'Todo'}).click();
  await p.waitForTimeout(300);
  ok('kapsam değişince açıklama da değişiyor', (await p.locator('#profileHint').textContent()) !== ipucu);
  await p.locator('#profile button', {hasText:'Equilibrado'}).click();
  await p.waitForTimeout(250);
  await p.screenshot({path:'wel-2.png'});

  // 3. adım — canlı deneme
  await p.locator('#next').click(); await p.waitForTimeout(500);
  const metin = await p.locator('#try').inputValue();
  ok('örnek metin seçili dilde geldi', /María|DNI/.test(metin), JSON.stringify(metin.slice(0,46)));
  const cipler = await p.locator('#chips .chip').allTextContents();
  ok('yakalananlar rozet olarak listelendi', cipler.length >= 5, cipler.join(' | '));
  const cikti = await p.locator('#out').textContent();
  ok('maskeli çıktı jetonlu', /\[PERSONA_1\]|\[DNI_NIE_1\]/.test(cikti), JSON.stringify(cikti.slice(0,52)));
  ok('gerçek değer çıktıda kalmadı', !/María García|12345678Z/.test(cikti));
  ok('sınırlar uyarısı görünüyor', /no todos los datos personales/i.test(await p.locator('section[data-step="3"] .note').textContent()));
  await p.locator('#try').fill('Mi amigo Joaquín Ruiz vive en Calle Mayor 3.');
  await p.waitForTimeout(400);
  ok('kullanıcı yazınca canlı güncelleniyor', /\[PERSONA_1\]/.test(await p.locator('#out').textContent()));
  await p.screenshot({path:'wel-3.png'});

  // 4. adım
  await p.locator('#next').click(); await p.waitForTimeout(350);
  ok('4. adım kapanış', /listo|hazır|set/i.test(await basligi()), await basligi());
  ok('son düğme "Empezar"', (await p.locator('#next').textContent()).trim() === 'Empezar');
  await p.screenshot({path:'wel-4.png'});

  // Geri gitme
  await p.locator('#back').click(); await p.waitForTimeout(300);
  ok('geri düğmesi önceki adıma dönüyor', /funciona/i.test(await basligi()), await basligi());
  await p.locator('#next').click(); await p.waitForTimeout(300);

  // Bitir. Sayfa kendini kapatır, bu yüzden ona bir daha dokunulmuyor.
  const oncekiSayfa = ctx.pages().length;
  await p.locator('#next').click().catch(()=>{});
  await new Promise(r=>setTimeout(r,1200));
  ok('bitirince sekme kapandı', ctx.pages().length < oncekiSayfa || p.isClosed());

  const s = await sw.evaluate(async()=> (await chrome.storage.local.get('settings')).settings);
  ok('seçimler kaydedildi', s.lang==='es' && s.profile==='dengeli', `lang=${s.lang} profile=${s.profile}`);
  ok('onboarded işaretlendi', s.onboarded === true);
  ok('js hatası yok', errs.length===0, errs.join(' | '));
  await ctx.close();

  // ── İkinci kurulum: aynı profil, eklenti yeniden yükleniyor ──────────
  // Ayar zaten varsa tanıtım BİR DAHA açılmamalı. Paketlenmemiş eklenti
  // her açılışta 'install' sebebiyle gelir; yalnızca sebebe bakan bir
  // kontrol kullanıcıyı her seferinde karşılama sayfasına düşürürdü.
  console.log('');
  const ctx2=await chromium.launchPersistentContext(dir,{headless:false,
    args:[`--disable-extensions-except=${EXT}`,`--load-extension=${EXT}`,'--no-sandbox']});
  (ctx2.serviceWorkers()[0]||await ctx2.waitForEvent('serviceworker'));
  await new Promise(r=>setTimeout(r,2000));
  const acik2 = ctx2.pages().map(x=>x.url());
  ok('ikinci kurulumda tanıtım AÇILMADI', !acik2.some(u=>u.includes('welcome.html')), acik2.join(' '));
  await ctx2.close();

  console.log(`\nkırık adım: ${kirik}`);
  process.exit(kirik?1:0);
})().catch(e=>{console.error('HARNESS ERROR:',e.message);process.exit(1)});
