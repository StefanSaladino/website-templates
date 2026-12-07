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
  const actor=page.locator('[data-scope="cast"]');
  await page.waitForFunction(()=>document.querySelector('[data-scope="cast"]')?.dataset.state==='settled',null,{timeout:20000});
  assert.equal(await actor.getAttribute('data-completion'),'complete','Entrance did not finish normally');
  assert(await actor.locator('.encounter-rest-art').isVisible(),'Missing settled character');
  assert(await actor.locator('.encounter-rest-art').evaluate(el=>el.complete&&el.naturalWidth>0),'Character image failed');
  assert(!(await page.locator('html').evaluate(el=>el.classList.contains('encounter-lock'))),'Scroll remained locked');
  assert(await actor.locator('.encounter-card').isVisible(),'Character card failed');
  await actor.locator('.encounter-close').click();
  await actor.locator('.encounter-character').click();
  assert.equal(await actor.getAttribute('data-card'),'open','Card cannot reopen');
  assert.deepEqual(errors,[]);
  console.log('PASS essential preview checks',width,height);await page.close();
 }
}finally{await browser.close()}
