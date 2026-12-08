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
  assert(audioAvailable,'Original-source MP3 was not packaged');assert.equal(await feed.locator('.huss-sound').getAttribute('aria-pressed'),'true');await feed.locator('.feed-monitor-glass').click();await p.waitForFunction(()=>document.documentElement.dataset.rotSound==='ready');
  const scroll=async q=>{await p.evaluate(q=>{const e=document.querySelector('[data-feed]');scrollTo(0,e.getBoundingClientRect().top+scrollY+q*(e.offsetHeight-e.querySelector('.feed-stage').offsetHeight))},q);await p.waitForFunction(q=>Math.abs(Number(document.querySelector('[data-feed]').dataset.feedProgress)-q)<.025,q)};
  await scroll(.14);const low=Number(await feed.getAttribute('data-huss-push'));
  const sample=()=>feed.locator('.huss-pose').evaluate(el=>el.toDataURL());const poseBefore=await sample();const shoulderBefore=Number(await feed.getAttribute('data-huss-shoulder-y'));const handBefore=await feed.getAttribute('data-huss-hand-y');
  await scroll(.26);const high=Number(await feed.getAttribute('data-huss-push'));assert(high>low+.6,'Pushup zoom must increase');assert.notEqual(await sample(),poseBefore,'Character pixels must actually move');assert(Number(await feed.getAttribute('data-huss-shoulder-y'))>shoulderBefore+7.5,'Shoulder must descend');assert.equal(await feed.getAttribute('data-huss-hand-y'),handBefore,'Palm must remain fixed');
  await scroll(.38);assert(Number(await feed.getAttribute('data-huss-push'))<.2,'Pushup must return');
  assert.equal(await feed.getAttribute('data-huss-cue-index'),'2','First rep must use the confirmed second HUSS cue');
  await scroll(.62);assert.equal(await feed.getAttribute('data-huss-cue-index'),'2','Second rep retains its original cue');
  await scroll(.89);assert.equal(await feed.getAttribute('data-huss-cue-index'),'3','Third rep retains its original cue');assert.equal(await feed.getAttribute('data-huss-rep'),'3');assert(Number(await feed.getAttribute('data-hussSoundEvents'))>=1||Number(await feed.getAttribute('data-huss-sound-events'))>=1);if(audioAvailable)assert(Number(await feed.getAttribute('data-huss-audio-played'))>=1);
  assert.equal(await p.locator('[data-thermostat], #feed-channels, [data-aero]').count(),0);
  assert.deepEqual(errors,[]);
  for(const route of ['', 'cast/']){await p.goto(base+route);assert.equal(await p.locator('[data-feed]').count(),1);assert.equal(await p.locator('[data-thermostat], #feed-channels, [data-aero]').count(),0);assert(await p.locator('[data-feed] .huss-art').evaluate(e=>e.complete&&e.naturalWidth>0));assert(await p.locator('.huss-hijack .hijack-art').evaluate(e=>e.complete&&e.naturalWidth>0))}
  const introResult=await p.evaluate(async()=>{const res=await fetch('../assets/huss-intro.mp3');if(res.status===404)return 'missing';if(!res.ok)return 'bad';const c=new AudioContext();try{const b=await c.decodeAudioData(await res.arrayBuffer());return b.duration>=2.1&&b.duration<=6.2?'decoded':'bad'}finally{await c.close()}});
  assert.notEqual(introResult,'bad','Packaged spoken intro must decode and have the correct length');console.log('INTRO',introResult);
  await p.evaluate(()=>{const e=document.querySelector('[data-feed]');const vh=e.querySelector('.feed-stage').clientHeight;scrollTo(0,e.getBoundingClientRect().top+scrollY-vh+vh*1.18*.60)});
  await p.waitForFunction(()=>document.querySelector('[data-feed]').dataset.hijackCover==='true');
  assert.equal(await p.locator('.huss-hijack').evaluate(e=>getComputedStyle(e).opacity),'1');
  assert.equal(await p.locator('[data-feed] .feed-stage').evaluate(e=>getComputedStyle(e).visibility),'hidden');
  const aircraft=p.locator('[data-scope="cast"][data-encounter="bombardiro"] .encounter-rest-art');assert(await aircraft.evaluate(e=>e.complete&&e.naturalWidth>300&&e.naturalWidth/e.naturalHeight>1.4));assert(await aircraft.getAttribute('src').then(s=>s.includes('d071d')));console.log('PASS feed',width);await p.close();
 }
 const p=await browser.newPage({reducedMotion:'reduce'});await p.goto(base+'now/');assert(await p.locator('[data-feed] .feed-monitor-glass').isVisible());assert(!await p.locator('html').evaluate(e=>e.classList.contains('feed-active')));await p.close();
}finally{await browser.close()}
