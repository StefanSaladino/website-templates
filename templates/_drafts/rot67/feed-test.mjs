import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch();const base='http://127.0.0.1:8765/templates/_drafts/rot67/';
try{
 for(const width of [1440,390]){
  const p=await browser.newPage({viewport:{width,height:width===390?844:900}}),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(base+'now/');await p.waitForFunction(()=>document.documentElement.classList.contains('feed-active'));
  const feed=p.locator('[data-feed]');assert(await feed.locator('.feed-monitor-glass').isVisible());
  const scroll=async q=>{await p.evaluate(q=>{const e=document.querySelector('[data-feed]');scrollTo(0,e.getBoundingClientRect().top+scrollY+q*(e.offsetHeight-e.querySelector('.feed-stage').offsetHeight))},q);await p.waitForFunction(q=>Math.abs(Number(document.querySelector('[data-feed]').dataset.feedProgress)-q)<.025,q)};
  await scroll(.14);const low=Number(await feed.getAttribute('data-huss-push'));
  await scroll(.26);const high=Number(await feed.getAttribute('data-huss-push'));assert(high>low+.6,'Pushup zoom must increase');
  await scroll(.38);assert(Number(await feed.getAttribute('data-huss-push'))<.2,'Pushup must return');
  await scroll(.89);assert.equal(await feed.getAttribute('data-huss-rep'),'3');
  assert.deepEqual(errors,[]);
  for(const route of ['', 'cast/']){await p.goto(base+route);assert.equal(await p.locator('[data-feed]').count(),1);assert(await p.locator('[data-feed] .feed-coast-bridge img').evaluate(e=>e.complete&&e.naturalWidth>0))}
  console.log('PASS feed',width);await p.close();
 }
 const p=await browser.newPage({reducedMotion:'reduce'});await p.goto(base+'now/');assert(await p.locator('.feed-monitor-glass').isVisible());assert(!await p.locator('html').evaluate(e=>e.classList.contains('feed-active')));await p.close();
}finally{await browser.close()}
