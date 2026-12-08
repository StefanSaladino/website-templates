import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch();const base='http://127.0.0.1:8765/templates/_drafts/rot67/';
try{
 for(const width of [1440,390]){
 const p=await browser.newPage({viewport:{width,height:width===390?844:900}}),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto(base+'now/');const road=p.locator('[data-road]'),pork=p.locator('[data-pork]');
 assert.equal(await road.count(),1);assert(await road.locator('.road-picture img').evaluate(e=>e.decode().then(()=>e.naturalWidth>=1280)));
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
 assert(await road.locator('.road-truck-art').evaluate(e=>e.decode().then(()=>e.naturalWidth>=300)));
 assert.equal(await road.getAttribute('data-truck-state'),'waiting');
 await p.waitForTimeout(850);
 const move=async fraction=>road.evaluate((e,f)=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY+Math.min(e.offsetHeight-e.querySelector('.road-stage').clientHeight,e.querySelector('.road-stage').clientHeight*2.3)*f,behavior:'instant'}),fraction);
 await move(.48);await p.waitForFunction(()=>document.querySelector('[data-road]').dataset.truckState==='approaching');
 const far=await road.locator('.road-truck').evaluate(e=>e.getBoundingClientRect().width);
 await p.waitForFunction(()=>document.querySelector('[data-road]').dataset.engine==='on');
 await move(.88);await p.waitForFunction(()=>document.querySelector('[data-road]').dataset.truckState==='parked');
 assert(await road.locator('.road-truck').evaluate(e=>e.getBoundingClientRect().width)>far);
 assert.equal(await road.getAttribute('data-arrivals'),'1');
 await move(.30);await p.waitForFunction(()=>document.querySelector('[data-road]').dataset.truckState==='approaching');
 console.log('PASS truck approach, perspective growth, engine and reversible stop',width);
 await move(.95);await p.waitForFunction(()=>['playing','ready'].includes(document.querySelector('[data-road]').dataset.dialogue));
 const clip=road.locator('video');
 await p.waitForFunction(()=>{const v=document.querySelector('[data-road] video');return v.readyState>=2||document.querySelector('[data-road]').dataset.dialogue==='error'});
 const media=await clip.evaluate(e=>({source:e.currentSrc,ready:e.readyState,error:e.error?.message,mp4:e.canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"'),webm:e.canPlayType('video/webm; codecs="vp9, opus"')}));console.log('Confrontation media',JSON.stringify(media));assert(media.ready>=2,JSON.stringify(media));
 assert(await clip.evaluate(e=>e.duration>=13.8&&e.duration<=14.3&&e.videoWidth>0));
 if(await road.locator('[data-road-play]').isVisible())await road.locator('[data-road-play]').click();
 await p.waitForFunction(()=>document.querySelector('[data-road] video').currentTime>.15);
 await move(1.55);await p.waitForFunction(()=>!document.querySelector('[data-road] video').paused);assert.equal(await road.getAttribute('data-dialogue'),'playing','Fast forward scrolling must retain the dialogue within its extended runway');
 await clip.evaluate(e=>e.currentTime=10.8);
 await p.waitForFunction(()=>document.querySelector('[data-road-caption]').textContent.includes('vate website'));
 assert.equal(await road.getAttribute('data-engine'),'off');
 await clip.evaluate(e=>e.currentTime=e.duration-.2);
 await p.waitForFunction(()=>document.querySelector('[data-road]').dataset.dialogue==='ended');
 assert(await road.locator('[data-road-play]').isVisible());
 await move(.30);await p.waitForFunction(()=>document.querySelector('[data-road] .road-confrontation').hidden);
 console.log('PASS confrontation playback, captions, ending and backscroll',width);
 await p.evaluate(()=>document.documentElement.dataset.rotSound='muted');
 await p.waitForFunction(()=>document.querySelector('[data-road]').dataset.ambience==='off'&&document.querySelector('[data-road]').dataset.engine==='off');
 await road.evaluate(e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY-innerHeight*1.1,behavior:'instant'}));
 await p.waitForFunction(()=>document.querySelector('[data-road]').dataset.cover==='false');
 assert.deepEqual(errors,[]);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 for(const route of ['', 'cast/']){await p.goto(base+route);assert.equal(await p.locator('[data-road]').count(),1);assert.equal(await p.locator('[data-road] .road-picture img').evaluate(e=>e.decode().then(()=>e.naturalWidth>=1280)),true)}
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
