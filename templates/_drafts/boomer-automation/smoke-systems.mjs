import {chromium,webkit} from 'playwright';import assert from 'node:assert/strict';import {mkdirSync} from 'node:fs';
const base='http://127.0.0.1:8080/templates/_drafts/boomer-automation/',out='boomer-systems-evidence';mkdirSync(out,{recursive:true});
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch();try{
 for(const [width,height] of [[1440,900],[1280,720],[768,1024],[390,844],[320,568]]){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'systems.html');assert.equal(await page.locator('h1').count(),1);assert.equal(await page.locator('[data-journey-panel]').count(),6);assert.equal(await page.locator('[data-mode-choice],.disconnected').count(),0);
 for(let i=0;i<6;i++){assert.equal(await page.locator('.journey-experience').getAttribute('data-stage'),String(i));assert.equal(await page.locator('.journey-panel:visible').count(),1);assert(await page.locator('[data-journey-panel="'+i+'"] h3').isVisible());assert.equal(await page.locator('[data-journey-step][aria-current=step]').count(),1);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));if(i===0||i===3||i===5){await page.locator('.journey-experience').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));await page.screenshot({path:out+'/'+name+'-'+width+'-step-'+i+'.png'})}if(i<5)await page.locator('#journey-next').click()}
 await page.locator('#journey-prev').click();assert.equal(await page.locator('.journey-experience').getAttribute('data-stage'),'4');await page.locator('[data-journey-step="5"]').click();await page.locator('#journey-next').click();assert.equal(await page.locator('.journey-experience').getAttribute('data-stage'),'0');await page.goto(base+'systems.html#route');assert.equal(await page.locator('.journey-experience').getAttribute('data-stage'),'3');assert.deepEqual(errors,[]);await page.close();
 }
 for(const options of [{javaScriptEnabled:false},{reducedMotion:'reduce'}]){const page=await browser.newPage({viewport:{width:390,height:844},...options});await page.goto(base+'systems.html');assert.equal(await page.locator('.journey-panel:visible').count(),options.javaScriptEnabled===false?6:1);if(options.reducedMotion){await page.locator('#journey-next').click();assert.equal(await page.locator('.journey-experience').getAttribute('data-stage'),'1')}await page.close()}
 console.log('PASS Systems '+name);
 }finally{await browser.close()}
}
