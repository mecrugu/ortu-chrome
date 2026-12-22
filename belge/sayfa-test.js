const { chromium } = require('playwright'); const path=require('path');
// Onay sayfasını gerçek tarayıcıda sürer (Playwright gerektirir).
const B=path.join(__dirname,'/'); const { onayAc, Oturum } = require(B+'server/onay.js');
let kirik=0; const ok=(a,s,e='')=>{ if(!s) kirik++; console.log((s?'  ✓ ':'  ✗ ')+a+(s?'':' → '+JSON.stringify(e))); };
(async()=>{
  const br=await chromium.launch();
  for (const [dil,dosya] of [['tr','kira.docx'],['en','consultancy.docx'],['es','arrendamiento.pdf']]) {
    const o=new Oturum('BXT'); let u; const s=await onayAc(o,{ac:async(x)=>{u=x;}});
    const cx=await br.newContext({locale:dil,viewport:{width:1280,height:860}}); const p=await cx.newPage(); const hata=[],istek=[];
    p.on('console',m=>m.type()==='error'&&hata.push(m.text())); p.on('pageerror',e=>hata.push(String(e))); p.on('request',r=>istek.push(r.url()));
    await p.goto(u); await p.screenshot({path:`belge-${dil}-1.png`});
    await p.setInputFiles('#dosya',B+'ornekler/taranmis.pdf'); await p.waitForSelector('#hata:not([hidden])'); if(dil==='tr') await p.screenshot({path:'belge-hata.png'});
    await p.setInputFiles('#dosya',B+'ornekler/'+dosya); await p.waitForSelector('#onay:not([hidden])'); await p.waitForTimeout(150); await p.screenshot({path:`belge-${dil}-2.png`});
    const n=await p.locator('#liste li').count(); ok(dil+': liste dolu',n>=7,n);
    if (dil==='tr') {
      // metinde seçip maskele
      const secildi=await p.evaluate(()=>{ const t=[...document.getElementById('metin').childNodes].find(x=>x.nodeType===3&&x.data.includes('Sayaçlar')); const r=document.createRange(); const i=t.data.indexOf('Sayaçlar'); r.setStart(t,i); r.setEnd(t,i+8); const s=getSelection(); s.removeAllRanges(); s.addRange(r); t.parentNode.dispatchEvent(new MouseEvent('mouseup',{bubbles:true})); return s.toString(); });
      await p.waitForSelector('#cubuk:not([hidden])'); await p.screenshot({path:'belge-secim.png'});
      await p.locator('#cubuk button',{hasText:'Diğer'}).click(); await p.waitForFunction(()=>!document.getElementById('metin').textContent.includes('Sayaçlar')); ok('seçilen metin maskelendi',secildi==='Sayaçlar');
      // birini açık bırak
      await p.locator('#liste li',{hasText:'İstanbul'}).last().locator('input').click(); await p.waitForSelector('#durum.acik'); ok('açık bırakılan uyarısı',(await p.textContent('#durum')).includes('1 değer açık'));
      await p.click('#gGercek'); await p.screenshot({path:'belge-gercek.png'}); await p.click('#gMaske');
      // yenileyince kaldığı yerden
      await p.reload(); await p.waitForSelector('#onay:not([hidden])'); ok('yenileyince seçim korunuyor',await p.locator('#durum.acik').count()===1&&!(await p.textContent('#metin')).includes('Sayaçlar'));
      await p.fill('#ekleDeger','taşınmazı'); await p.press('#ekleDeger','Enter'); await p.waitForFunction(()=>!document.getElementById('metin').textContent.includes('taşınmazı')); ok('yazarak ekleme',true);
      await p.setViewportSize({width:480,height:900}); await p.waitForTimeout(100); await p.screenshot({path:'belge-dar.png'}); const tasma=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth); ok('dar ekranda taşma yok',tasma<=0,tasma); await p.setViewportSize({width:1280,height:860});
    }
    await p.click('#gonder'); await p.waitForSelector('#bitti:not([hidden])'); await p.screenshot({path:`belge-${dil}-3.png`});
    const r=await s.sonuc; ok(dil+': onay geldi',r.durum==='onay'); ok(dil+': sayfa içerikten arındı',!(await p.content()).includes('[')||!(await p.evaluate(()=>document.body.innerText)).match(/BXT|Yılmaz|Carter|Ramírez/));
    if(dil==='tr') ok('açık bırakılan gitti, seçilen gitmedi',r.metin.includes('İstanbul')&&!r.metin.includes('Sayaçlar')&&!r.metin.includes('taşınmazı'));
    ok(dil+': yalnızca yerel istek',istek.every(x=>x.startsWith('http://127.0.0.1:')),istek); const h=hata.filter(x=>!/422|favicon/.test(x)); ok(dil+': konsol temiz',h.length===0,h);
    await cx.close();
  }
  console.log('kırık:',kirik); await br.close(); process.exit(0);
})().catch(e=>{console.log('HATA',e.message);process.exit(1)});
