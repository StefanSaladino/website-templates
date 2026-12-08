import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch();const base='http://127.0.0.1:8765/templates/_drafts/rot67/';
try{
 for(const width of [1440,390]){
  const p=await browser.newPage({viewport:{width,height:width===390?844:900}}),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(base+'now/');const scene=p.locator('[data-pork]');assert.equal(await scene.count(),1);
  assert(await scene.locator('.pork-portrait img').evaluate(e=>e.decode().then(()=>e.naturalWidth>=300)));
  await p.mouse.click(8,100);
  // Approach from the end of HUSS without jumping to the call itself.
  await scene.evaluate(e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY-innerHeight*1.1,behavior:'instant'}));
  await p.waitForFunction(()=>document.querySelector('[data-pork]').dataset.state==='waiting');
  await scene.evaluate(e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY-innerHeight*.90,behavior:'instant'}));
  const wait=async state=>p.waitForFunction(s=>document.querySelector('[data-pork]').dataset.state===s,state);
  await wait('shutdown');assert.equal(await scene.getAttribute('data-takeover'),'true');assert.equal(await scene.locator('.pork-stage').evaluate(e=>getComputedStyle(e).position),'fixed');
  assert.equal(await scene.locator('.pork-feed-snapshot').count(),1,'CRT transition must use real final Feed frame');
  await wait('incoming');assert.equal(await scene.getAttribute('data-attempt'),'1');
  await p.waitForFunction(()=>document.querySelector('[data-pork]').dataset.ringReady==='true'&&document.querySelector('[data-pork]').dataset.ringPlaying==='true');
  await p.waitForTimeout(10500);assert.equal(await scene.getAttribute('data-state'),'incoming','Call must not expire before visitor answers');
  await scene.evaluate(e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY-innerHeight*1.1,behavior:'instant'}));
  await p.waitForFunction(()=>document.querySelector('[data-pork]').dataset.takeover==='false');assert.equal(await scene.getAttribute('data-state'),'incoming');
  await scene.evaluate(e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY+3,behavior:'instant'}));
  await p.waitForFunction(()=>document.querySelector('[data-pork]').dataset.takeover==='true');assert.equal(await scene.getAttribute('data-state'),'incoming');
  await scene.locator('[data-pork-action=decline]').click();await wait('missed');assert.equal(await scene.getAttribute('data-ring-playing'),'false');await wait('incoming');assert.equal(await scene.getAttribute('data-attempt'),'2');await p.waitForFunction(()=>document.querySelector('[data-pork]').dataset.ringPlaying==='true');
  await scene.locator('[data-pork-action=answer]').click();await wait('connected');assert(await scene.locator('[data-pork-time]').isVisible());
  assert(await scene.locator('.pork-portrait').evaluate(e=>e.getBoundingClientRect().width>=innerWidth-2),'Connected portrait must fill viewport width');
  assert.equal(await scene.getAttribute('data-ring-playing'),'false');
  await p.waitForFunction(()=>Number(document.querySelector('[data-pork]').dataset.faceFrames||0)>5);
  await p.waitForFunction(()=>document.querySelector('[data-pork]').dataset.beat==='answered');
  assert.match(await scene.locator('[data-pork-line]').textContent(),/actually answered/);
  await p.waitForFunction(()=>document.querySelector('[data-pork]').dataset.beat==='warning');
  assert.match(await scene.locator('[data-pork-line]').textContent(),/not supposed/);
  await wait('ended');assert(await scene.locator('[data-pork-action=replay]').isVisible());assert.equal(await scene.getAttribute('data-attempt'),'2');
  await scene.locator('[data-pork-action=replay]').click();await wait('incoming');
  await scene.locator('[data-pork-action=decline]').click();await wait('missed');await wait('incoming');
  await scene.locator('[data-pork-action=decline]').click();await wait('missed');
  assert.equal(await scene.locator('[data-pork-line]').textContent(),'Fine. I’ll tell the owner.');
  await scene.locator('[data-pork-line]').evaluate(el=>{window.porkLineChanges=0;new MutationObserver(()=>window.porkLineChanges++).observe(el,{childList:true,characterData:true,subtree:true})});
  await wait('ended');
  assert.equal(await scene.locator('[data-pork-line]').textContent(),'Fine. I’ll tell the owner.');assert.equal(await p.evaluate(()=>window.porkLineChanges),0);
  assert.equal(await scene.getAttribute('data-attempt'),'2');
  await scene.locator('[data-pork-action=replay]').click();await wait('incoming');await scene.locator('[data-pork-action=skip]').click();await wait('ended');
  assert.deepEqual(errors,[]);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  for(const route of ['', 'cast/']){await p.goto(base+route);assert.equal(await p.locator('[data-pork]').count(),1);assert.equal(await p.locator('[data-thermostat]').count(),0)}
  console.log('PASS John Pork answer / callback / end / skip',width);await p.close();
 }
 for(const config of [{reducedMotion:'reduce',viewport:{width:390,height:844}},{viewport:{width:844,height:390}}]){
  const p=await browser.newPage(config),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(base+'now/');const scene=p.locator('[data-pork]');
  await scene.scrollIntoViewIfNeeded();
  await p.waitForFunction(()=>{const e=document.querySelector('[data-pork]');return e.dataset.state==='incoming'&&e.dataset.attempt==='1'});
  const answer=scene.locator('[data-pork-action=answer]');await answer.waitFor({state:'visible'});
  assert(await scene.locator('[data-pork-action=decline]').isVisible());
  assert(!await p.locator('html').evaluate(e=>e.classList.contains('pork-motion')));
  await answer.click();await p.waitForFunction(()=>document.querySelector('[data-pork]').dataset.state==='connected');
  assert.equal(await scene.locator('.pork-portrait img').evaluate(e=>getComputedStyle(e).transform),'none');
  await scene.locator('[data-pork-action=end]').click();await p.waitForFunction(()=>document.querySelector('[data-pork]').dataset.state==='ended');
  assert(await scene.locator('[data-pork-action=replay]').isVisible());assert.deepEqual(errors,[]);
  await p.close();console.log('PASS John Pork accessible static answer and end',JSON.stringify(config));
 }
}finally{await browser.close()}
