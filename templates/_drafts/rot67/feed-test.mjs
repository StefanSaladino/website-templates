import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch();const base='http://127.0.0.1:8765/templates/_drafts/rot67/';
try{
 for(const width of [1440,390]){
  const p=await browser.newPage({viewport:{width,height:width===390?844:900}}),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(base+'now/');await p.waitForFunction(()=>document.documentElement.classList.contains('feed-active'));
  const feed=p.locator('[data-feed]');assert(await feed.locator('.feed-monitor-glass').isVisible());
  await p.waitForFunction(()=>document.querySelector('[data-feed]').dataset.hussRig==='ready');
  const audioAvailable=await p.evaluate(async()=>{try{return (await fetch('../assets/huss-original.mp3',{method:'HEAD'})).ok}catch{return false}});
  assert(audioAvailable,'Original-source MP3 was not packaged');await feed.locator('.huss-sound').click();await p.waitForFunction(()=>document.querySelector('.huss-sound').getAttribute('aria-pressed')==='true');
  const scroll=async q=>{await p.evaluate(q=>{const e=document.querySelector('[data-feed]');scrollTo(0,e.getBoundingClientRect().top+scrollY+q*(e.offsetHeight-e.querySelector('.feed-stage').offsetHeight))},q);await p.waitForFunction(q=>Math.abs(Number(document.querySelector('[data-feed]').dataset.feedProgress)-q)<.025,q)};
  await scroll(.14);const low=Number(await feed.getAttribute('data-huss-push'));
  const sample=()=>feed.locator('.huss-pose').evaluate(el=>el.toDataURL());const poseBefore=await sample();const shoulderBefore=Number(await feed.getAttribute('data-huss-shoulder-y'));const handBefore=await feed.getAttribute('data-huss-hand-y');
  await scroll(.26);const high=Number(await feed.getAttribute('data-huss-push'));assert(high>low+.6,'Pushup zoom must increase');assert.notEqual(await sample(),poseBefore,'Character pixels must actually move');assert(Number(await feed.getAttribute('data-huss-shoulder-y'))>shoulderBefore+7.5,'Shoulder must descend');assert.equal(await feed.getAttribute('data-huss-hand-y'),handBefore,'Palm must remain fixed');
  await scroll(.38);assert(Number(await feed.getAttribute('data-huss-push'))<.2,'Pushup must return');
  assert.equal(await feed.getAttribute('data-huss-cue-index'),'2','First rep must use the confirmed second HUSS cue');
  await scroll(.62);assert.equal(await feed.getAttribute('data-huss-cue-index'),'2','Second rep retains its original cue');
  await scroll(.89);assert.equal(await feed.getAttribute('data-huss-cue-index'),'3','Third rep retains its original cue');assert.equal(await feed.getAttribute('data-huss-rep'),'3');assert(Number(await feed.getAttribute('data-hussSoundEvents'))>=1||Number(await feed.getAttribute('data-huss-sound-events'))>=1);if(audioAvailable)assert(Number(await feed.getAttribute('data-huss-audio-played'))>=1);
  const thermo=p.locator('[data-thermostat]');
  const tune=async q=>{await p.evaluate(q=>{const e=document.querySelector('[data-thermostat]');scrollTo(0,e.getBoundingClientRect().top+scrollY+q*(e.offsetHeight-e.querySelector('.feed-thermo-stage').offsetHeight))},q);await p.waitForFunction(q=>Math.abs(Number(document.querySelector('[data-thermostat]').dataset.thermoProgress)-q)<.025,q)};
  await tune(.1);const before=Number(await thermo.getAttribute('data-thermo-focus'));
  await tune(.44);assert(Number(await thermo.getAttribute('data-thermo-focus'))>before+.7);
  assert((await thermo.locator('[data-thermo-question]').textContent()).includes('TRALALERO'));
  await tune(.85);assert.equal(await thermo.getAttribute('data-thermo-evidence'),'2');assert((await thermo.locator('[data-thermo-question]').textContent()).includes('PATAPIM'));
  for(const img of await thermo.locator('.thermo-figurine img').all())assert(await img.evaluate(e=>e.complete&&e.naturalWidth>0));
  await tune(.40);assert.equal(await thermo.getAttribute('data-thermo-evidence'),'1');
  assert.deepEqual(errors,[]);
  for(const route of ['', 'cast/']){await p.goto(base+route);assert.equal(await p.locator('[data-feed]').count(),1);assert.equal(await p.locator('[data-thermostat]').count(),1);assert(await p.locator('[data-feed] .huss-art').evaluate(e=>e.complete&&e.naturalWidth>0));assert(await p.locator('.huss-hijack .hijack-art').evaluate(e=>e.complete&&e.naturalWidth>0))}
  const aircraft=p.locator('[data-scope="cast"][data-encounter="bombardiro"] .encounter-rest-art');assert(await aircraft.evaluate(e=>e.complete&&e.naturalWidth>300&&e.naturalWidth/e.naturalHeight>1.4));assert(await aircraft.getAttribute('src').then(s=>s.includes('d071d')));console.log('PASS feed',width);await p.close();
 }
 const p=await browser.newPage({reducedMotion:'reduce'});await p.goto(base+'now/');assert(await p.locator('[data-feed] .feed-monitor-glass').isVisible());assert(!await p.locator('html').evaluate(e=>e.classList.contains('feed-active')));await p.close();
}finally{await browser.close()}
