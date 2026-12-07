import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:8765/templates/_drafts/rot67/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 for(const [width,height] of [[1440,900],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))errors.push(r.status()+' '+r.url())});
  for(const route of ['', 'six-seven/']){
   const response=await page.goto(base+route,{waitUntil:'load'});assert(response?.ok(),'Route failed: '+route);
   assert(await page.locator('main').isVisible(),'Missing main content: '+route);
  }
  const response=await page.goto(base+'cast/',{waitUntil:'load'});assert(response?.ok());
  const actor=page.locator('[data-scope="cast"][data-encounter="tralalero"]');
  await page.waitForFunction(()=>document.querySelector('[data-scope="cast"][data-encounter="tralalero"]')?.dataset.state==='settled',null,{timeout:20000});
  assert.equal(await actor.getAttribute('data-completion'),'complete','Entrance did not finish normally');
  assert(await actor.locator('.encounter-rest-art').isVisible(),'Missing settled character');
  assert(await actor.locator('.encounter-rest-art').evaluate(el=>el.complete&&el.naturalWidth>0),'Character image failed');
  assert(!(await page.locator('html').evaluate(el=>el.classList.contains('encounter-lock'))),'Scroll remained locked');
  assert(await actor.locator('.encounter-card').isVisible(),'Character card failed');
  await actor.locator('.encounter-close').click();
  await actor.locator('.encounter-character').click();
  assert.equal(await actor.getAttribute('data-card'),'open','Card cannot reopen');
  // The second encounter begins only after onward scroll, and leaves the first visible.
  const second=page.locator('[data-scope="cast"][data-encounter="patapim"]');
  assert.equal(await second.getAttribute('data-state'),'waiting');
  await page.evaluate(()=>{const run=document.querySelector('#coast-encounter-runway'),scene=document.querySelector('#coast-destination');scrollTo(0,Math.round((run.offsetHeight-scene.clientHeight)*.26))});
  await page.waitForFunction(()=>document.querySelector('[data-scope="cast"][data-encounter="patapim"]').dataset.state==='settled',null,{timeout:18000});
  assert.equal(await second.getAttribute('data-completion'),'complete');
  assert(await second.locator('.encounter-rest-art').evaluate(el=>el.complete&&el.naturalWidth>0));
  assert.equal(await actor.getAttribute('data-state'),'settled');
  assert(await actor.locator('.encounter-rest-art').isVisible());
  assert(await second.locator('.encounter-card').isVisible());
  await second.locator('.encounter-close').click();await actor.locator('.encounter-character').click();
  assert.equal(await actor.getAttribute('data-card'),'open');await second.locator('.encounter-character').click();
  assert.equal(await second.getAttribute('data-card'),'open');assert.equal(await actor.getAttribute('data-card'),'closed');
  assert(!(await page.locator('html').evaluate(el=>el.classList.contains('encounter-lock'))));
  // Last discovery adds the aircraft without replacing the ground characters.
  const third=page.locator('[data-scope="cast"][data-encounter="bombardiro"]');
  assert.equal(await third.getAttribute('data-state'),'waiting');
  assert(await third.locator('.encounter-replay').isVisible(),'Next discovery cue unavailable');
  // Exercise a large swipe beyond the intended threshold rather than an idealized small scroll.
  await page.evaluate(()=>{const run=document.querySelector('#coast-encounter-runway'),scene=document.querySelector('#coast-destination');scrollTo(0,Math.round((run.offsetHeight-scene.clientHeight)*1.15))});
  await page.waitForFunction(()=>document.querySelector('[data-scope="cast"][data-encounter="bombardiro"]').dataset.state==='settled',null,{timeout:18000});
  assert.equal(await third.getAttribute('data-completion'),'complete');
  assert(await third.locator('.encounter-rest-art').evaluate(el=>el.complete&&el.naturalWidth>0));
  assert(await third.locator('.encounter-card').isVisible());
  await third.locator('.encounter-close').click();
  for(const e of [actor,second,third]){
   assert.equal(await e.getAttribute('data-state'),'settled');
   assert(await e.locator('.encounter-rest-art').isVisible());
   await e.locator('.encounter-character').click();
   assert.equal(await e.getAttribute('data-card'),'open');
   await e.locator('.encounter-close').click();
  }
  assert(!(await page.locator('html').evaluate(el=>el.classList.contains('encounter-lock'))));
  assert.deepEqual(errors,[]);
  console.log('PASS essential preview checks',width,height);await page.close();
 }
}finally{await browser.close()}
