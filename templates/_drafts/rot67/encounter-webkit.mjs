import {webkit,devices} from 'playwright';
import assert from 'node:assert/strict';
const browser=await webkit.launch();
try{
const page=await browser.newPage({...devices['iPhone 13'],reducedMotion:'no-preference'});
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
await page.goto('http://127.0.0.1:8765/templates/_drafts/rot67/cast/');
const e=page.locator('[data-scope="cast"]');
await page.waitForFunction(()=>document.querySelector('[data-scope="cast"]').dataset.state==='entering',null,{timeout:12000});
await page.waitForFunction(()=>{const a=document.querySelector('[data-scope="cast"] .encounter-character'),s=getComputedStyle(a),r=a.getBoundingClientRect();return a.querySelector('img').naturalWidth>0&&Number(s.opacity)>.7&&s.visibility==='visible'&&r.left<innerWidth&&r.right>0},null,{timeout:2500});
const a=e.locator('.encounter-character');const first=await a.evaluate(el=>getComputedStyle(el).transform);await page.waitForTimeout(200);assert.notEqual(await a.evaluate(el=>getComputedStyle(el).transform),first);
await page.screenshot({path:'rot67-d04b-review/webkit-iphone-entrance.png'});
await page.waitForFunction(()=>document.querySelector('[data-scope="cast"]').dataset.state==='settled',null,{timeout:5000});
assert.equal(await e.getAttribute('data-completion'),'complete');assert.equal(await e.getAttribute('data-card'),'open');assert.equal(await e.getAttribute('data-rig'),'ready');const b=await a.boundingBox();const width=await page.evaluate(()=>innerWidth);assert(b.width<=width*.35+2&&b.x+b.width/2<width*.32);
await page.screenshot({path:'rot67-d04b-review/webkit-iphone-settled.png'});
await page.evaluate(()=>scrollBy(0,160));await page.waitForFunction(()=>document.querySelector('[data-scope="cast"]').dataset.card==='closed');
await a.tap();assert.equal(await e.getAttribute('data-card'),'open');assert.deepEqual(errors,[]);
await page.close();
}finally{await browser.close()}
