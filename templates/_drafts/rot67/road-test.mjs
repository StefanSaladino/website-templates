import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch();const base='http://127.0.0.1:8765/templates/_drafts/rot67/';
try{
 for(const width of [1440,390]){
 const p=await browser.newPage({viewport:{width,height:width===390?844:900}}),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto(base+'now/');const road=p.locator('[data-road]'),pork=p.locator('[data-pork]');
 assert.equal(await road.count(),1);assert(await road.locator('img').evaluate(e=>e.decode().then(()=>e.naturalWidth>=1280)));
 await p.mouse.click(8,100);
 await pork.evaluate(e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY+3,behavior:'instant'}));
 await p.waitForFunction(()=>document.querySelector('[data-pork]').dataset.state==='incoming');
 await pork.locator('[data-pork-action=skip]').click();
 await p.waitForFunction(()=>['cut','black'].includes(document.querySelector('[data-road]').dataset.phase));
 assert.equal(await road.getAttribute('data-cover'),'true');
 assert.equal(await road.locator('.road-veil').evaluate(e=>getComputedStyle(e).opacity),'1');
 await p.waitForFunction(()=>document.querySelector('[data-road]').dataset.phase==='reveal');
 await p.waitForFunction(()=>document.querySelector('[data-road]').dataset.phase==='calm');
 await p.waitForFunction(()=>Number(document.querySelector('[data-road]').dataset.rippleFrames||0)>2);
 await p.waitForFunction(()=>document.querySelector('[data-road]').dataset.ambience==='on');
 assert.equal(await pork.getAttribute('data-ring-playing'),'false');
 await p.evaluate(()=>document.documentElement.dataset.rotSound='muted');
 await p.waitForFunction(()=>document.querySelector('[data-road]').dataset.ambience==='off');
 await road.evaluate(e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY-innerHeight*1.1,behavior:'instant'}));
 await p.waitForFunction(()=>document.querySelector('[data-road]').dataset.cover==='false');
 assert.deepEqual(errors,[]);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 for(const route of ['', 'cast/']){await p.goto(base+route);assert.equal(await p.locator('[data-road]').count(),1);assert.equal(await p.locator('[data-road] img').evaluate(e=>e.decode().then(()=>e.naturalWidth>=1280)),true)}
 console.log('PASS road blackout / reveal / live water / mute / backscroll / routes',width);await p.close()
 }
 const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await p.goto(base+'now/');const road=p.locator('[data-road]');await road.scrollIntoViewIfNeeded();
 await p.waitForFunction(()=>document.querySelector('[data-road]').dataset.phase==='calm');
 assert.equal(await road.getAttribute('data-cover'),'false');assert.equal(await road.locator('.road-veil').evaluate(e=>getComputedStyle(e).display),'none');
 assert.equal(await road.locator('.road-picture').evaluate(e=>getComputedStyle(e).animationName),'none');
 console.log('PASS road reduced-motion static reveal');await p.close();
 // Automatic handoff on real call end (not only Continue).
 const a=await browser.newPage({viewport:{width:390,height:844}});
 await a.goto(base+'now/');const pork=a.locator('[data-pork]');
 await pork.evaluate(e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY+3,behavior:'instant'}));
 await a.waitForFunction(()=>document.querySelector('[data-pork]').dataset.state==='incoming');
 await pork.locator('[data-pork-action=answer]').click();
 await a.waitForFunction(()=>document.querySelector('[data-pork]').dataset.state==='ended');
 await a.waitForFunction(()=>document.querySelector('[data-road]').dataset.phase==='calm');
 console.log('PASS automatic completed-call handoff');await a.close();
}finally{await browser.close()}
