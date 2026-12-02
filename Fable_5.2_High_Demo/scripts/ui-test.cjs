/**
 * Kiểm thử giao diện bằng Chromium headless trên bản build (dist/index.html, mở qua file:// — không cần mạng).
 * Chạy:
 *   npm run build
 *   mkdir -p /tmp/pt && cd /tmp/pt && npm init -y && npm i playwright && npx playwright install chromium
 *   NODE_PATH=/tmp/pt/node_modules PROJ=<đường dẫn dự án> node <đường dẫn dự án>/scripts/ui-test.cjs
 * Kích thước kiểm: 1280x720, 1280x800, 1440x900 + chế độ prefers-reduced-motion.
 */
const { chromium } = require('playwright');
const path = require('path');
const PROJ = process.env.PROJ;
const D = require(path.join(PROJ, 'src/data/aqiDemoData.json'));
const URL = 'file://' + path.join(PROJ, 'dist/index.html');
const ORDER = ['Delhi','Gurugram','Lucknow','Jaipur','Amritsar','Hyderabad','Bengaluru','Chennai'];
const addDays=(iso,n)=>{const d=new Date(iso+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const rec=(c,t)=>D.records.find(r=>r.c===c&&r.t===t);
const obs=(c,d)=>{const x=D.daily[c]?.[d];return x&&x.aqi!=null?x.aqi:null};
let pass=0, fail=0; const fails=[];
const ok=(cond,msg)=>{ if(cond){pass++;} else {fail++; fails.push(msg); console.log('  FAIL: '+msg);} };
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const tid=s=>`[data-testid="${s}"]`;

async function setDate(page, iso){ await page.fill(tid('date-input'), iso); await page.evaluate(()=>document.activeElement&&document.activeElement.blur()); }
async function setCity(page, name){ await page.keyboard.press(String(ORDER.indexOf(name)+1)); }
async function domTokens(page){ return page.evaluate(()=>{ const root=document.getElementById('root'); const parts=[root.innerText]; root.querySelectorAll('*').forEach(el=>{ for(const a of el.attributes){ if(['aria-label','title','aria-valuetext','data-ymax','data-x','alt'].includes(a.name)) parts.push(a.value);} }); root.querySelectorAll('svg text').forEach(t=>parts.push(t.textContent)); return parts.join(' \n '); }); }
const hasNum=(txt,n)=> new RegExp('(^|[^0-9,.])'+String(n).replace('.',',')+'($|[^0-9,])').test(txt);
async function overlaps(page){ return page.evaluate(()=>{
  const inter=(a,b)=>!(a.right<=b.left+0.5||b.right<=a.left+0.5||a.bottom<=b.top+0.5||b.bottom<=a.top+0.5);
  const out={ruler:0,rulerOut:0,chart:0,map:0,pageX: document.documentElement.scrollWidth-window.innerWidth, cardOverflow:0};
  const rsvg=document.querySelector('[aria-label="Thước AQI so sánh"] svg').getBoundingClientRect();
  const pills=[...document.querySelectorAll('[data-testid^="ruler-"] > rect')].map(r=>r.getBoundingClientRect());
  for(let i=0;i<pills.length;i++){ if(pills[i].left<rsvg.left-0.5||pills[i].right>rsvg.right+0.5) out.rulerOut++; for(let j=i+1;j<pills.length;j++) if(inter(pills[i],pills[j])) out.ruler++; }
  const cl=[...document.querySelectorAll('[data-testid="bar-forecast"] text, [data-testid="bar-actual"] text, [data-testid^="bar-obs-"] text')].map(t=>t.getBoundingClientRect());
  const csvg=document.querySelector('[data-testid="barchart"]').getBoundingClientRect();
  for(let i=0;i<cl.length;i++){ if(cl[i].left<csvg.left-0.5||cl[i].right>csvg.right+0.5||cl[i].top<csvg.top-0.5) out.chart++; for(let j=i+1;j<cl.length;j++) if(inter(cl[i],cl[j])) out.chart++; }
  const ml=[]; document.querySelectorAll('[data-testid^="map-city-"]').forEach((g,ci)=>{ ml.push({ci,r:g.querySelector('text').getBoundingClientRect()}); ml.push({ci,r:g.querySelector('circle').getBoundingClientRect()}); });
  for(let i=0;i<ml.length;i++) for(let j=i+1;j<ml.length;j++) if(ml[i].ci!==ml[j].ci&&inter(ml[i].r,ml[j].r)) out.map++;
  document.querySelectorAll('[data-testid^="city-name-"]').forEach(n=>{ if(n.scrollWidth>n.clientWidth+0.5) out.cardOverflow++; });
  document.querySelectorAll('[role=radio]').forEach(n=>{ if(n.scrollWidth>n.clientWidth+0.5) out.cardOverflow++; });
  document.querySelectorAll('article').forEach(a=>{ if(a.scrollWidth>a.clientWidth+1||a.scrollHeight>a.clientHeight+1) out.cardOverflow++; });
  return out; }); }

(async()=>{
  const browser=await chromium.launch();
  const sizes=[[1280,720],[1280,800],[1440,900]];
  for(const [w,h] of sizes){
    console.log(`\n=== Viewport ${w}x${h} ===`);
    const ctx=await browser.newContext({viewport:{width:w,height:h}});
    const page=await ctx.newPage();
    const errors=[]; const reqs=[];
    page.on('console',m=>{ if(m.type()==='error') errors.push(m.text()); });
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('request',r=>{ if(!r.url().startsWith('file://')&&!r.url().startsWith('data:')) reqs.push(r.url()); });
    const t0=Date.now(); await page.goto(URL); await page.waitForSelector(tid('barchart')); const loadMs=Date.now()-t0; await sleep(700);
    console.log('  load ms (file://):', loadMs);
    ok(reqs.length===0,'no network requests, got '+reqs.join(','));
    // --- initial hidden state: Ca 1 Gurugram 19/11/2019, y=223
    let txt=await domTokens(page);
    ok(!hasNum(txt,223),'hidden: actual 223 must not appear in DOM text/attrs');
    ok(await page.locator(tid('actual-hidden')).count()===1,'actual card hidden cover');
    ok(await page.locator(tid('bar-actual')).getAttribute('data-state')==='hidden','bar actual hidden');
    ok(await page.locator(tid('ruler-actual')).count()===0,'no ruler actual marker while hidden');
    ok(await page.locator(tid('map-mode-actual_t1')).getAttribute('aria-disabled')==='true','map actual mode locked');
    ok((await page.locator(tid('card-forecast')).innerText()).includes('219,35'),'forecast shows 219,35');
    ok((await page.locator(tid('delta-forecast')).innerText()).replace(/\s+/g,' ').includes('+71,35 so với AQI hôm nay'),'forecast delta text: '+(await page.locator(tid('delta-forecast')).innerText()));
    let o=await overlaps(page); ok(o.pageX<=0,'no horizontal page overflow '+o.pageX); ok(o.ruler+o.rulerOut+o.chart+o.map+o.cardOverflow===0,'no overlaps initial '+JSON.stringify(o));
    const docH=await page.evaluate(()=>document.documentElement.scrollHeight); console.log('  page height:',docH,'viewport',h);
    await page.screenshot({path:path.join(PROJ,`docs/screenshots/${w}x${h}-1-hidden.png`)});
    // header vs content: sticky header must not cover first panel at scroll 0
    const hb=await page.evaluate(()=>{const a=document.querySelector('header').getBoundingClientRect();const b=document.querySelector('main section').getBoundingClientRect();return [a.bottom,b.top];}); ok(hb[1]>=hb[0],'header does not overlap timeline '+hb);
    const ymaxHidden=await page.locator(tid('barchart')).getAttribute('data-ymax');
    // --- reveal with Space
    await page.keyboard.press('Space'); await sleep(600);
    ok((await page.locator(tid('actual-value')).innerText())==='223','reveal shows 223');
    ok((await page.locator(tid('delta-actual')).innerText()).replace(/\s+/g,' ').includes('+75 so với AQI hôm qua'),'actual delta text');
    ok(await page.locator(tid('outcome-l3')).getAttribute('data-code')==='TP','L3 TP'); ok(await page.locator(tid('outcome-base')).getAttribute('data-code')==='FN','Base FN');
    ok((await page.locator(tid('outcome-l3')).innerText()).includes('✓ Báo đúng'),'outcome label text');
    ok(await page.locator(tid('ruler-actual')).count()===1,'ruler actual marker after reveal');
    o=await overlaps(page); ok(o.ruler+o.rulerOut+o.chart+o.map+o.cardOverflow===0,'no overlaps revealed '+JSON.stringify(o));
    console.log('  ymax hidden/revealed (Ca1):',ymaxHidden, await page.locator(tid('barchart')).getAttribute('data-ymax'));
    await page.screenshot({path:path.join(PROJ,`docs/screenshots/${w}x${h}-2-revealed.png`)});
    await page.keyboard.press('Space'); await sleep(200); ok(await page.locator(tid('actual-hidden')).count()===1,'Space hides again');
    // --- keys 1..8
    for(let i=1;i<=8;i++){ await page.keyboard.press(String(i)); await sleep(60);
      ok(await page.locator(tid('city-btn-'+i)).getAttribute('aria-pressed')==='true','key '+i+' selects '+ORDER[i-1]);
      ok(await page.locator(tid('map-ring')).getAttribute('data-city')===ORDER[i-1],'ring on '+ORDER[i-1]);
      ok((await page.locator(tid('pair-label')).innerText()).includes('19/11/2019'),'date kept on city change'); }
    // click each map cylinder
    for(let i=1;i<=8;i++){ await page.locator(tid('map-city-'+i)).click(); await sleep(40); ok(await page.locator(tid('city-btn-'+i)).getAttribute('aria-pressed')==='true','map click selects '+i); }
    // Space after mouse click on a city button => reveal (not swallowed)
    await page.locator(tid('city-btn-2')).click(); await page.keyboard.press('Space'); await sleep(150);
    ok(await page.locator(tid('actual-value')).count()===1,'Space after mouse click reveals'); ok(await page.locator(tid('city-btn-2')).getAttribute('aria-pressed')==='true','city unchanged after Space');
    await page.keyboard.press('Space');
    // --- typing digits inside date input must not switch city
    await page.locator(tid('date-input')).focus(); await page.keyboard.press('5'); await sleep(60);
    ok(await page.locator(tid('city-btn-2')).getAttribute('aria-pressed')==='true','digit in date input does not change city');
    await setDate(page,'2019-12-25'); ok((await page.locator(tid('pair-label')).innerText()).includes('t = 25/12/2019'),'free date pick works');
    await setDate(page,'2020-05-01'); ok(await page.locator(tid('date-error')).count()===1,'out-of-range date shows error'); ok((await page.locator(tid('pair-label')).innerText()).includes('t = 25/12/2019'),'out-of-range keeps current date');
    // Ctrl+digit ignored; shortcuts toggle
    await page.keyboard.press('Control+3'); ok(await page.locator(tid('city-btn-2')).getAttribute('aria-pressed')==='true','Ctrl+3 ignored');
    await page.keyboard.press('?'); await page.locator(tid('shortcuts-toggle')).uncheck(); await page.keyboard.press('Escape'); await sleep(60); ok(await page.locator(tid('help-pop')).count()===0,'Esc closes shortcuts popover even from checkbox'); await page.evaluate(()=>document.activeElement.blur());
    await page.keyboard.press('3'); ok(await page.locator(tid('city-btn-2')).getAttribute('aria-pressed')==='true','shortcuts off: digit ignored');
    await page.locator(tid('help-btn')).click(); await page.locator(tid('shortcuts-toggle')).check(); await page.locator(tid('help-btn')).click(); await page.evaluate(()=>document.activeElement.blur());
    // --- modal: keys blocked, context kept, focus returns
    await page.locator(tid('case-3')).click(); await sleep(100);
    await page.locator(tid('detail-btn')).click(); await sleep(400);
    ok((await page.locator(tid('drawer-context')).innerText()).includes('Delhi · t = 18/10/2019'),'drawer context');
    await page.keyboard.press('4'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Space'); await sleep(80);
    txt=await page.locator(tid('drawer')).innerText(); ok(!/(^|[^0-9,])170($|[^0-9,])/.test(txt),'drawer hidden: no actual 170'); ok(txt.includes('đang ẩn'),'drawer error column hidden');
    if(w===1280&&h===720) await page.screenshot({path:path.join(PROJ,`docs/screenshots/${w}x${h}-3-drawer.png`)});
    for(const tb of ['results','method','limits','case']){ await page.locator(tid('tab-'+tb)).click(); await sleep(120); }
    const dh=await page.evaluate(()=>{const d=document.querySelector('[role=dialog]').getBoundingClientRect();return [d.top,d.bottom,window.innerHeight,d.left,d.right,window.innerWidth];}); ok(dh[0]>=0&&dh[1]<=dh[2]+0.5&&dh[4]<=dh[5]+0.5,'drawer fits viewport '+dh);
    await page.keyboard.press('Escape'); await sleep(350);
    ok(await page.locator(tid('drawer')).count()===0,'Esc closes drawer');
    ok(await page.locator(tid('city-btn-1')).getAttribute('aria-pressed')==='true','city kept after drawer (keys blocked in modal)');
    ok((await page.locator(tid('pair-label')).innerText()).includes('t = 18/10/2019'),'date kept after drawer'); ok(await page.locator(tid('actual-hidden')).count()===1,'still hidden after drawer');
    ok(await page.evaluate(()=>document.activeElement&&document.activeElement.getAttribute('data-testid'))==='detail-btn','focus returns to detail button');
    await page.evaluate(()=>document.activeElement.blur());
    await page.keyboard.press('d'); await sleep(300); ok(await page.locator(tid('drawer')).count()===1,'D opens drawer'); await page.locator(tid('drawer-close')).click(); await sleep(300); await page.evaluate(()=>document.activeElement.blur());
    // --- near threshold: Ca 2
    await page.locator(tid('case-2')).click(); await sleep(500);
    ok((await page.locator(tid('card-forecast')).innerText()).includes('165,973826'),'near threshold shows 6 decimals');
    ok(await page.locator(tid('alert-l3')).getAttribute('data-alert')==='0','165,973826 < 166 → no alert (raw value)');
    ok(await page.locator(tid('alert-base')).getAttribute('data-alert')==='1','baseline 160 ≥ 160 → alert');
    o=await overlaps(page); ok(o.ruler+o.rulerOut+o.chart+o.cardOverflow===0,'no overlaps near-threshold '+JSON.stringify(o));
    await page.keyboard.press('Space'); await sleep(550);
    ok(await page.locator(tid('outcome-l3')).getAttribute('data-code')==='FN','Ca2 L3 FN'); ok(await page.locator(tid('outcome-base')).getAttribute('data-code')==='TP','Ca2 base TP');
    o=await overlaps(page); ok(o.ruler+o.rulerOut+o.chart+o.cardOverflow===0,'no overlaps near-threshold revealed '+JSON.stringify(o));
    if(w===1280&&h===720) await page.screenshot({path:path.join(PROJ,`docs/screenshots/${w}x${h}-4-near.png`)});
    await page.locator(tid('thr-201')).click(); await sleep(200);
    ok(await page.locator(tid('outcome-base')).getAttribute('data-code')==='FN','Ca2 base FN at 201'); ok((await page.locator(tid('card-forecast')).innerText()).includes('165,97'),'not near 201 → 2 decimals');
    await page.locator(tid('thr-f2')).click(); await page.evaluate(()=>document.activeElement.blur());
    // --- overflow > 500: Ca 5
    await page.locator(tid('case-5')).click(); await sleep(500);
    txt=await domTokens(page); ok(!hasNum(txt,659),'Ca5 hidden: 659 not in DOM');
    const y5h=await page.locator(tid('barchart')).getAttribute('data-ymax');
    await page.keyboard.press('Space'); await sleep(600);
    ok((await page.locator(tid('ruler-actual')).textContent()).includes('659 »'),'overflow marker shows real number with » : '+(await page.locator(tid('ruler-actual')).textContent()));
    ok(Number(await page.locator(tid('barchart')).getAttribute('data-ymax'))>=659,'bar axis expands beyond 659');
    console.log('  ymax hidden/revealed (Ca5):',y5h, await page.locator(tid('barchart')).getAttribute('data-ymax'));
    o=await overlaps(page); ok(o.ruler+o.rulerOut+o.chart+o.cardOverflow===0,'no overlaps overflow '+JSON.stringify(o));
    await page.screenshot({path:path.join(PROJ,`docs/screenshots/${w}x${h}-5-over500.png`)});
    await page.keyboard.press('ArrowRight'); await sleep(600); // t=03/11: AQI(t)=659, L3=650,96 both > 500
    ok((await page.locator(tid('ruler-base')).textContent()).includes('659 »')&&(await page.locator(tid('ruler-l3')).textContent()).includes('650,96 »'),'two markers in >500 zone with real numbers');
    o=await overlaps(page); ok(o.ruler+o.rulerOut+o.chart+o.cardOverflow===0,'no overlaps double overflow '+JSON.stringify(o));
    ok(await page.locator(tid('actual-hidden')).count()===1,'arrow key re-hides actual');
    // map L3 mode & actual mode
    await page.locator(tid('map-mode-pred_l3')).click(); await sleep(550); o=await overlaps(page); ok(o.map===0,'map labels no overlap in L3 mode '+o.map);
    if(w===1280&&h===720) await page.screenshot({path:path.join(PROJ,`docs/screenshots/${w}x${h}-6-mapL3.png`)});
    await page.locator(tid('map-mode-actual_t1')).click({force:true}); ok((await page.locator(tid('map-caption')).innerText()).startsWith('Dự báo L3'),'locked actual map mode cannot be chosen while hidden');
    await page.locator(tid('map-mode-aqi_t')).click(); await page.evaluate(()=>document.activeElement.blur());
    // --- missing data: Ca 6
    await page.locator(tid('case-6')).click(); await sleep(500);
    ok(await page.locator(tid('forecast-missing')).count()===1,'missing forecast message'); ok((await page.locator(tid('card-today')).innerText()).includes('80'),'AQI(t)=80 still shown');
    ok((await page.locator(tid('pair-label')).innerText()).includes('Amritsar')&&(await page.locator(tid('pair-label')).innerText()).includes('t = 25/08/2019'),'missing keeps selection');
    txt=await page.locator(tid('card-forecast')).innerText(); ok(!/\d{2,3},\d\d/.test(txt.replace('25/08/2019','').replace('26/08/2019','')),'no stale forecast number in missing card: '+txt.replace(/\n/g,' | '));
    ok(await page.locator(tid('bar-forecast')).getAttribute('data-missing')==='1','bar forecast missing marker'); ok(await page.locator(tid('ruler-l3')).count()===0,'no L3 marker on ruler');
    await page.keyboard.press('Space'); await sleep(400); ok(await page.locator(tid('actual-missing')).count()===1,'revealed: actual missing stated'); ok(await page.locator(tid('outcome-na')).count()===1,'no outcome evaluation');
    await page.screenshot({path:path.join(PROJ,`docs/screenshots/${w}x${h}-7-missing.png`)});
    await page.keyboard.press('ArrowRight'); await sleep(500); // t = 26/08: AQI(t) missing
    ok(await page.locator(tid('today-missing')).count()===1,'AQI(t) missing stated'); ok(await page.locator(tid('map-city-5')).getAttribute('data-missing')==='1','map Amritsar missing (not 0)');
    ok((await page.locator(tid('map-city-5')).textContent()).includes('thiếu'),'map shows "thiếu"'); ok(await page.locator(tid('bar-obs-9')).getAttribute('data-missing')==='1','bar t missing');
    o=await overlaps(page); ok(o.ruler+o.rulerOut+o.chart+o.cardOverflow+o.map===0,'no overlaps missing '+JSON.stringify(o));
    // --- holdout split separate + restore
    await page.locator(tid('split-holdout')).click(); await sleep(450);
    ok((await page.locator(tid('pair-label')).innerText()).includes('t = 26/05/2020'),'holdout restores its own date'); ok(await page.locator(tid('date-input')).getAttribute('min')==='2020-02-29','holdout date range');
    await page.locator(tid('split-test')).click(); await sleep(300); ok((await page.locator(tid('pair-label')).innerText()).includes('t = 26/08/2019'),'back to test date');
    await page.evaluate(()=>document.activeElement.blur());
    // --- always reveal + randomized sweep for overlaps/values
    await page.locator(tid('always-reveal')).click(); await page.evaluate(()=>document.activeElement.blur());
    let seed=w*7+h; const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
    const N=w===1280&&h===720?70:35; let bad=0, valBad=0, worst=[];
    const special=[['Delhi','2020-03-20','holdout'],['Gurugram','2019-07-02','test'],['Lucknow','2020-01-19','test'],['Delhi','2019-11-13','test'],['Gurugram','2019-11-15','test'],['Delhi','2019-12-29','test']];
    for(let k=0;k<N;k++){
      let c,t,s; if(k<special.length){[c,t,s]=special[k];} else { s=rnd()<0.7?'test':'holdout'; const cal=D.calendar[s]; t=addDays(cal[Math.floor(rnd()*cal.length)],-1); c=ORDER[Math.floor(rnd()*8)]; }
      const cur=await page.locator(tid('split-'+s)).getAttribute('aria-checked'); if(cur!=='true'){ await page.locator(tid('split-'+s)).click(); await page.evaluate(()=>document.activeElement.blur()); }
      await setDate(page,t); await setCity(page,c); await sleep(520);
      const o2=await overlaps(page); const b=o2.ruler+o2.rulerOut+o2.chart+o2.cardOverflow+o2.map+(o2.pageX>0?1:0); if(b){bad++; worst.push(`${c} ${t} ${s} ${JSON.stringify(o2)}`);} 
      const r=rec(c,t); if(r&&r.s===s){ const av=await page.locator(tid('actual-value')).innerText().catch(()=>null); if(av!==String(r.y)) {valBad++; worst.push(`value ${c} ${t}: ${av} vs ${r.y}`);} 
        const code=(p,th)=>(p>=th?(r.y>=201?'TP':'FP'):(r.y>=201?'FN':'TN')); const c1=await page.locator(tid('outcome-l3')).getAttribute('data-code'); const c2=await page.locator(tid('outcome-base')).getAttribute('data-code'); if(c1!==code(r.l3,166)||c2!==code(r.aqi,160)){valBad++; worst.push(`outcome ${c} ${t}`);} }
    }
    ok(bad===0,`random sweep ${N} cases: overlaps in ${bad} — ${worst.slice(0,6).join(' || ')}`); ok(valBad===0,'random sweep values/outcomes match data: '+valBad);
    // near 201 in 201-mode
    await page.locator(tid('split-holdout')).click(); await page.evaluate(()=>document.activeElement.blur()); await setDate(page,'2020-03-20'); await setCity(page,'Delhi'); await page.locator(tid('thr-201')).click(); await sleep(500);
    ok((await page.locator(tid('card-forecast')).innerText()).includes('200,945807'),'near 201 shows 200,945807'); ok(await page.locator(tid('alert-l3')).getAttribute('data-alert')==='0','200,945807 < 201 no alert'); ok(await page.locator(tid('outcome-l3')).getAttribute('data-code')==='FN','→ FN at 201');
    o=await overlaps(page); ok(o.ruler+o.rulerOut+o.chart+o.cardOverflow===0,'no overlaps near-201 '+JSON.stringify(o));
    if(w===1440) await page.screenshot({path:path.join(PROJ,`docs/screenshots/${w}x${h}-8-near201.png`)});
    // perf: 30 day steps
    await page.evaluate(()=>document.activeElement.blur()); const p0=Date.now(); for(let i=0;i<30;i++) await page.keyboard.press('ArrowRight'); await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))); console.log('  30 day-steps ms:',Date.now()-p0);
    ok(errors.length===0,'no console errors: '+errors.slice(0,3).join(' | '));
    await ctx.close();
  }
  // === motion: ring glides (normal) vs instant (reduced)
  console.log('\n=== Motion ===');
  for(const rm of ['no-preference','reduce']){
    const ctx=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:rm}); const page=await ctx.newPage(); await page.goto(URL); await page.waitForSelector(tid('barchart')); await sleep(600);
    const read=()=>page.evaluate(()=>{const m=new DOMMatrix(getComputedStyle(document.querySelector('[data-testid="map-ring"]')).transform);const b=document.querySelector('[data-testid="bar-forecast"] rect');return {x:m.m41,y:m.m42,h:+b.getAttribute('height')};});
    const a=await read(); await page.keyboard.press('8'); await sleep(rm==='reduce'?60:120); const mid=await read(); await sleep(900); const end=await read();
    console.log(`  ${rm}: ring start (${a.x.toFixed(1)},${a.y.toFixed(1)}) → @~100ms (${mid.x.toFixed(1)},${mid.y.toFixed(1)}) → end (${end.x.toFixed(1)},${end.y.toFixed(1)}); bar h ${a.h.toFixed(1)} → ${mid.h.toFixed(1)} → ${end.h.toFixed(1)}`);
    const moving=Math.abs(mid.x-end.x)>1||Math.abs(mid.y-end.y)>1;
    if(rm==='reduce'){ ok(!moving,'reduced motion: ring jumps instantly'); ok(Math.abs(mid.h-end.h)<0.01,'reduced motion: bars instant'); ok(await page.locator(tid('card-forecast')).isVisible(),'content visible under reduced motion'); await page.keyboard.press('Space'); await sleep(60); ok(await page.locator(tid('actual-value')).isVisible(),'reveal immediate under reduced motion'); }
    else { ok(moving,'normal: ring is mid-glide at ~100ms'); ok(Math.abs(end.x-a.x)>5,'ring ended at new city'); }
    await ctx.close();
  }
  await browser.close();
  console.log(`\nRESULT pass=${pass} fail=${fail}`); if(fail) console.log(fails.join('\n'));
})().catch(e=>{console.error('SCRIPT ERROR',e);process.exit(1)});
