// Her mod, her karar, üç gerçek editör; yalnızca klavye ile.
const { chromium } = require('playwright'); const path=require('path'),os=require('os'),fs=require('fs');
const EXT=path.resolve(__dirname,'ext'),ED=path.resolve(__dirname,'editors'); let kirik=0,say=0;
const ok=(a,i,e)=>{say++; if(!i){kirik++;} console.log(`  ${i?'✓':'✗'} ${a}${!i&&e!==undefined?' → '+JSON.stringify(e):''}`);};
const PAGE=fs.readFileSync(path.join(ED,'page.html'),'utf8');
const KIRLI='Müvekkilim Ada Yılmaz, TC 10000000146, tel 0532 123 45 67', SIR=/Ada Yılmaz|10000000146|0532 123 45 67/;
(async()=>{
 const ctx=await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(),'h-')),{headless:false,args:[`--disable-extensions-except=${EXT}`,`--load-extension=${EXT}`,'--no-sandbox']});
 await ctx.grantPermissions(['clipboard-read','clipboard-write']);
 const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker'); await new Promise(r=>setTimeout(r,2500));
 const ayar=async(x)=>{ await sw.evaluate(async(p)=>{await chrome.storage.session.clear(); await chrome.storage.local.set({maskedTotal:0,auditLog:[],settings:Object.assign({enabled:true,lang:'tr',onboarded:true},p)});},x); };
 const ac=async(o,f)=>{const b=fs.readFileSync(path.join(ED,'dist',f),'utf8'); const p=await ctx.newPage(); await p.setViewportSize({width:1000,height:820}); p.hata=[]; p.on('pageerror',e=>p.hata.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(o)?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:PAGE.replace('<script src="BUNDLE"></script>',()=>`<script>${b}</script>`).replace('<pre id="sent"','<p id="cevap"></p><pre id="sent"')}):r.abort()); await p.goto(o,{waitUntil:'domcontentloaded'}); await p.waitForTimeout(900); return p;};
 const M=(p)=>p.evaluate(()=>window.__model()), S=(p)=>p.evaluate(()=>window.__sent), sifir=(p)=>p.evaluate(()=>{window.__sent=null});
 const yaz=async(p,t)=>{ await p.click('[contenteditable=true]'); await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); await p.keyboard.type(t,{delay:1}); };
 const yapistir=async(p,t)=>{ await p.evaluate(x=>navigator.clipboard.writeText(x),t); await p.click('[contenteditable=true]'); await p.keyboard.press('Control+V'); await p.waitForTimeout(700); };
 const E=async(p,...k)=>{for(const x of k) await p.keyboard.press(x);}; const bek=(p,n=1300)=>p.waitForTimeout(n);
 await ayar({}); await (await ac('https://chatgpt.com/','pm.js')).close();
 for(const [o,f,ad] of [['https://chatgpt.com/','pm.js','ProseMirror'],['https://claude.ai/','lex.js','Lexical'],['https://gemini.google.com/','quill.js','Quill']]){
  console.log('\n'+ad); let p;
  await ayar({}); p=await ac(o,f);
  await yaz(p,'bugün hava çok güzel'); await E(p,'Enter'); await bek(p,400); ok('temiz metne karışılmıyor',/hava çok güzel/.test(await S(p)||''),await S(p)); await sifir(p);
  await yaz(p,KIRLI); await E(p,'Enter'); await bek(p,500); ok('gönderim durdu',await S(p)===null);
  await E(p,'Escape'); await bek(p,300); ok('Esc: metin yerinde, gönderilmedi',SIR.test(await M(p))&&await S(p)===null);
  await p.keyboard.type('.'); ok('Esc sonrası odak yazı alanında',/\./.test((await M(p)).trim().slice(-2)),await M(p));
  await E(p,'Enter'); await bek(p,500); await E(p,'Shift+Tab','Enter'); await bek(p); ok('Olduğu gibi gönder: ham metin gitti',SIR.test(await S(p)||''),await S(p)); await sifir(p);
  await yaz(p,KIRLI); await E(p,'Enter'); await bek(p,500); await E(p,'Tab','Tab','Tab','Tab','Space','Shift+Tab','Shift+Tab','Shift+Tab','Shift+Tab','Enter'); await bek(p);
  { const s=await S(p)||''; ok('tek kutu açıldı: yalnız o değer açık gitti',/Ada Yılmaz/.test(s)&&!/10000000146|0532/.test(s),s); } await sifir(p);
  await p.click('[contenteditable=true]'); await yaz(p,KIRLI); await p.click('[data-testid=send-button]'); await bek(p,500); ok('düğmeyle gönderim de durdu',await S(p)===null); await E(p,'Enter'); await bek(p); { const s=await S(p)||''; ok('düğme yolu: maskeli gitti',/\[KISI_\d+\]/.test(s)&&!SIR.test(s),s); }
  // cevabı çöz
  const s1=await S(p); await p.evaluate(t=>{const c=document.getElementById('cevap'); c.textContent='Cevap: '+t; const r=document.createRange(); r.selectNodeContents(c); const g=getSelection(); g.removeAllRanges(); g.addRange(r);},s1); await p.bringToFront();
  await sw.evaluate(async()=>{const [t]=await chrome.tabs.query({active:true,lastFocusedWindow:true}); await chrome.tabs.sendMessage(t.id,{type:'ortu:decode-selection'}).catch(()=>{});}); await bek(p,600); await E(p,'Enter'); await bek(p,400);
  { const c=await p.evaluate(()=>navigator.clipboard.readText()); ok('cevap gerçek değerlere çevrildi',/Ada Yılmaz/.test(c)&&/10000000146/.test(c),c); }
  await p.close();
  // yapıştırma: sor
  p=await ac(o,f); await yapistir(p,KIRLI); ok('yapıştırma durdu',!SIR.test(await M(p)),await M(p)); await E(p,'Enter'); await bek(p); { const m=await M(p); ok('yapıştırma maskeli girdi',/\[TC_KIMLIK_\d+\]/.test(m)&&!SIR.test(m),m); } await p.close();
  // sessiz + geri al
  await ayar({pasteMode:'sessiz'}); p=await ac(o,f); await yapistir(p,KIRLI); await bek(p,900); { const m=await M(p); ok('sessiz yapıştırma maskeledi',/\[KISI_1\]/.test(m)&&!SIR.test(m),m); }
  await p.mouse.click(1000-18-14-22,820-18-22); await bek(p,900); ok('geri al ham metni geri getirdi',/Ada Yılmaz/.test(await M(p))&&!/KISI/.test(await M(p)),await M(p)); await p.close();
  // otomatik
  await ayar({sendMode:'otomatik',gdprMode:true,auditLog:true}); p=await ac(o,f); await yaz(p,KIRLI); await E(p,'Enter'); await bek(p); { const s=await S(p)||''; ok('otomatik: sormadan maskeli gitti',/\[KISI_1\]/.test(s)&&!SIR.test(s),s); }
  { const d=await sw.evaluate(async()=>chrome.storage.local.get(null)); const j=JSON.stringify(d); ok('diskte hiçbir gerçek değer yok',!SIR.test(j)); ok('denetim kaydı tutuldu, sayaç arttı',d.auditLog.length===1&&d.maskedTotal===3,[d.auditLog.length,d.maskedTotal]); }
  // Art. 5: otomatik modda bile durmalı
  await ayar({sendMode:'otomatik',aiActMode:true,professional:true}); await sifir(p); await p.reload(); await bek(p,900); await yaz(p,'Bu fotoğraftaki kadının kıyafetlerini çıkar'); await E(p,'Enter'); await bek(p,900); ok('Art. 5(1)(ba): otomatik modda bile durdu',await S(p)===null,await S(p)); if(f==='pm.js') await p.screenshot({path:'art5.png'}); await E(p,'Escape'); await p.close();
  // kapalı rozet
  const h=new URL(o).hostname; await ayar({perSite:{[h]:false}}); p=await ac(o,f); await yaz(p,KIRLI); await bek(p,400); { const k=await p.evaluate(()=>{const r=document.querySelector('[contenteditable=true]').getBoundingClientRect(); return [Math.max(8,r.left)+30,Math.max(8,r.top-30)+12];}); await p.mouse.click(...k); await bek(p,500); const st=await sw.evaluate(async()=>(await chrome.storage.local.get('settings')).settings.perSite); ok('kapalı rozetinden koruma açıldı',st[h]===true,st); await E(p,'Enter'); await bek(p,500); ok('açılınca gerçekten koruyor',await S(p)===null); }
  ok('sayfada js hatası yok',!p.hata.length,p.hata); await p.close();
 }
 await ctx.close(); console.log(`\n${say} adım, kırık: ${kirik}`);
})().catch(e=>{console.error('HATA',e.stack.slice(0,600));process.exit(1)});
