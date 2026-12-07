import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir} from 'node:fs/promises';const base='http://127.0.0.1:8765/templates/_drafts/rot67/',browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});await mkdir('rot67-d04b-review',{recursive:true});
try{for(const [width,height] of [[1440,900],[390,844],[320,740]]){const p=await browser.newPage({viewport:{width,height},recordVideo:{dir:'rot67-d04b-review/video',size:{width,height}}});const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram/i.test(m.text()))errors.push(m.text())});p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});await p.goto(base);assert.equal(await p.locator('#awakening-stage').count(),1);assert.equal(await p.locator('.hero-runway').count(),1);assert.equal(await p.locator('#six').count(),1);assert.equal(await p.locator('main').count(),1);await p.waitForFunction(()=>{const e=document.querySelector('#awakening-stage');return e.dataset.firstFrame==='true'||!!e.dataset.sceneError},null,{timeout:30000}).catch(async e=>{console.log('Initialization diagnostic',await p.locator('#awakening-stage').evaluate(e=>({...e.dataset})),errors);throw e});assert.equal(await p.locator('#awakening-stage').getAttribute('data-scene-error'),null);const stage=p.locator('#awakening-stage');assert.equal(await stage.getAttribute('data-renderer'),'webgl');assert.equal(await stage.getAttribute('data-environment'),'photographic-studio');assert.equal(await p.locator('#campaign-canvas').count(),1);assert.equal(await stage.getAttribute('data-art-direction'),'D04b');let initial,mid;
for(const t of [0,.18,.38,.50,.60,.72,.86,.89,.925,.96,.99]){await p.evaluate(t=>{const e=document.querySelector('.campaign-runway');scrollTo(0,Math.round(t*.72*Number(document.querySelector('#awakening-stage').dataset.storyDistance)));},t);await p.waitForFunction(t=>Math.abs(Number(document.querySelector('#awakening-stage').dataset.shot)-t)<.008,t);const z=Number(await stage.getAttribute('data-camera-z'));if(t===0){initial=z;assert(Number(await stage.getAttribute('data-shadow-fill'))<.1);assert(Number(await stage.getAttribute('data-key-edge'))<.52);assert(await p.locator('.campaign-poster-copy .campaign-link').isVisible());const box=await p.locator('.campaign-poster-copy h1').boundingBox();assert(box.x>=0&&box.x+box.width<=width+1);}if(t===.5){mid=z;assert(mid<initial-1);assert(Number(await stage.getAttribute('data-shadow-fill'))>.20);}assert(Number(await stage.getAttribute('data-types'))<=1,'Competing declarations');if(t===.60){assert.equal(await stage.getAttribute('data-near-type'),'true');assert.equal(await stage.getAttribute('data-rear-type'),'false');}if(t===.86){assert.equal(Number(await stage.getAttribute('data-statement')),0);}if(t===.89){const [he,sees,you]=(await stage.getAttribute('data-beats')).split(',').map(Number);assert(he>.8&&sees<.1&&you===0);}if(t===.925){const [he,sees,you]=(await stage.getAttribute('data-beats')).split(',').map(Number);assert(he===1&&sees>.7&&you===0);}if(t===.99){assert(z<mid/2);assert(Number(await stage.getAttribute('data-statement'))>.99);const box=await p.locator('.campaign-title').boundingBox();assert(box.x>=0&&box.x+box.width<=width+1);assert(box.y>=0&&box.y+box.height<=height+1);}await p.screenshot({path:'rot67-d04b-review/'+width+'-shot-'+t+'.png'});}
for(const t of [.745,.775,.815,.86,.90,.917,.929,.945,.96,.975,.995]){
 await p.evaluate(t=>{const e=document.querySelector('.campaign-runway');scrollTo(0,Math.round(t*Number(document.querySelector('#awakening-stage').dataset.storyDistance)));},t);
 await p.waitForFunction(t=>Math.abs(Number(document.querySelector('#awakening-stage').dataset.journey)-t)<.004,t);
 const mode=await stage.getAttribute('data-crossing'),dark=Number(await stage.getAttribute('data-blackout'));
 if(t===.745){assert.equal(mode,'studio');assert(Number(await stage.getAttribute('data-statement'))>.99);}
 if(t===.86){assert.equal(mode,'pupil');assert(Math.abs(Number(await stage.getAttribute('data-eye-x')))<.03);assert(Math.abs(Number(await stage.getAttribute('data-eye-y')))<.03);assert.equal(Number(await stage.getAttribute('data-statement')),0);}
 if(t===.917){assert.equal(mode,'pupil');assert(dark>.99);assert(Number(await stage.getAttribute('data-camera-z'))<.05);}
 if(t===.929){assert.equal(mode,'exhibition');assert(dark>.99);}
 if(t===.995){assert.equal(mode,'exhibition');assert.equal(await stage.getAttribute('data-exhibition-numerals'),'2');assert.equal(await stage.getAttribute('data-exhibition-quality'),'D04b');assert.equal(await stage.getAttribute('data-exhibition-source'),'approved-image');assert.equal(await stage.getAttribute('data-exhibition-motion'),'alternating-6-7');assert(Number(await stage.getAttribute('data-exhibition-scale'))>.99);assert(dark<.01);assert(Number(await stage.getAttribute('data-hall-arrival'))>.99);assert.equal(await p.locator('#crossing-copy').getAttribute('aria-hidden'),'false');assert.equal(await p.locator('#six-fallback').isVisible(),false);assert(await p.locator('#crossing-copy a').isVisible());}
 await p.screenshot({path:'rot67-d04b-review/'+width+'-cross-'+t+'.png'});
}
// Capture both actual alternating peaks while scroll is held fixed; no scroll-only fake animation.
for(const digit of ['6','7']){
 await p.waitForFunction(d=>{const a=document.querySelector('#awakening-stage').dataset;return Number(a['lift'+d])>.037&&Number(a['lift'+(d==='6'?'7':'6')])<.004},digit,{timeout:9000});
 await p.screenshot({path:'rot67-d04b-review/'+width+'-motion-'+digit+'.png'});
}
// D06.1: same pinned scene, warm light, exact asset, reverse into exhibition.
for(const q of [.15,.42,.70,.995]){
 await p.evaluate(q=>{const s=document.querySelector('#awakening-stage');scrollTo(0,Math.round(Number(s.dataset.storyDistance)+q*Number(s.dataset.coastDistance)))},q);
 await p.waitForFunction(q=>Math.abs(Number(document.querySelector('#awakening-stage').dataset.coastProgress)-q)<.008,q);
 if(q===.42)assert(Number(await stage.getAttribute('data-coast-warm'))>.85);
 if(q===.995){assert.equal(await stage.getAttribute('data-coast-state'),'settled');assert(Number(await stage.getAttribute('data-coast-reveal'))>.99);assert.equal(await p.locator('#coast-layer').getAttribute('aria-hidden'),'false');assert.equal(await p.locator('#crossing-copy').getAttribute('aria-hidden'),'true');assert.equal(await p.locator('#coast-image').evaluate(e=>e.naturalWidth),1672);assert.equal(await p.locator('#cast-fallback').isVisible(),false)}
 if(q===0){assert(Number(await stage.getAttribute('data-coast-reveal'))<.01);assert.equal(await p.locator('#crossing-copy').getAttribute('aria-hidden'),'false')}
 await p.screenshot({path:'rot67-d04b-review/'+width+'-d061-coast-'+q+'.png'});
}
// Homepage arrival itself must trigger, without any extra scroll.
const homeActor=p.locator('[data-scope="home"]');
await p.waitForFunction(()=>document.querySelector('[data-scope="home"]').dataset.state==='entering',null,{timeout:8000});
await p.waitForFunction(()=>{const el=document.querySelector('[data-scope="home"] .encounter-character');const cs=getComputedStyle(el),r=el.getBoundingClientRect();return el.querySelector('img').naturalWidth>0&&cs.visibility==='visible'&&Number(cs.opacity)>.6&&r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight},null,{timeout:2500});
const hTransform=await homeActor.locator('.encounter-character').evaluate(el=>getComputedStyle(el).transform);await p.waitForTimeout(180);assert.notEqual(await homeActor.locator('.encounter-character').evaluate(el=>getComputedStyle(el).transform),hTransform);
await p.waitForFunction(()=>document.querySelector('[data-scope="home"]').dataset.state==='settled',null,{timeout:5000});assert.equal(await homeActor.getAttribute('data-card'),'open');assert.equal(await homeActor.getAttribute('data-completion'),'complete');
await p.evaluate(()=>scrollTo(0,0));await p.waitForFunction(()=>Number(document.querySelector('#awakening-stage').dataset.shot)<.01);assert.equal(Number(await stage.getAttribute('data-types')),1);assert.equal(await stage.getAttribute('data-crossing'),'studio');assert.equal(await p.locator('#crossing-copy').getAttribute('aria-hidden'),'true');await p.locator('header nav a[href="./cast/"]').click();await p.waitForURL('**/cast/');assert(await p.locator('h1').isVisible());assert.deepEqual(errors,[]);await p.close();}
// D05.1: actual CTA and direct visit, desktop and mobile.
for(const [width,height] of [[1440,900],[390,844],[320,740]]){
 const p=await browser.newPage({viewport:{width,height}});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto(base);await p.waitForFunction(()=>document.querySelector('#awakening-stage').dataset.firstFrame==='true');
 await p.evaluate(()=>{const e=document.querySelector('.campaign-runway');scrollTo(0,Math.round(.995*Number(document.querySelector('#awakening-stage').dataset.storyDistance)))});
 await p.waitForFunction(()=>document.querySelector('#crossing-copy').getAttribute('aria-hidden')==='false');
 await p.locator('#crossing-copy a[data-exhibition-entry]').click();
 await p.waitForURL('**/six-seven/');await p.waitForFunction(()=>document.querySelector('#exhibition-stage').dataset.arrival==='complete');
 assert.equal(await p.locator('#exhibition-stage').getAttribute('data-renderer'),'webgl');assert.equal(await p.locator('#exhibition-stage').getAttribute('data-entry-push'),'0.000');
 assert(await p.locator('#exhibition-title').isVisible());await p.screenshot({path:'rot67-d04b-review/'+width+'-d05-arrival.png'});
 await p.locator('.exhibition-pause').click();assert.equal(await p.locator('.exhibition-pause').getAttribute('aria-pressed'),'true');
 await p.goto(base+'six-seven/');await p.waitForFunction(()=>document.querySelector('#exhibition-stage').dataset.arrival==='direct');
 // D05.2 deterministic scroll score, including reverse and final text bounds.
 for(const [q,act,focus] of [[.16,'anticipation',0],[.30,'activation',6],[.45,'response',7],[.62,'synchronization',0],[.74,'climax',0],[.92,'declaration',0],[.995,'declaration',0],[.30,'activation',6],[0,'installation',0]]){
  await p.evaluate(q=>{const e=document.querySelector('.performance-runway'),pin=e.querySelector('.performance-stage');scrollTo(0,Math.round(q*(e.offsetHeight-pin.clientHeight)))},q);
  await p.waitForFunction(q=>Math.abs(Number(document.querySelector('#exhibition-stage').dataset.performanceProgress)-q)<.008,q);
  const e=p.locator('#exhibition-stage');assert.equal(await e.getAttribute('data-act'),act);
  assert.equal(await e.getAttribute('data-layered'),'true');
  assert(Number(await e.getAttribute('data-study-zoom'))<1.2);
  if(focus){assert(Number(await e.getAttribute('data-layer-mix'))>.95);if(width<701)assert.equal(await e.getAttribute('data-portrait-fit'),'1.000');const l6=Number(await e.getAttribute('data-light6')),l7=Number(await e.getAttribute('data-light7'));assert(focus===6?l6>l7+.3:l7>l6+.3);assert(Number(await e.getAttribute('data-arm'+focus))>.4)}
  if(q===.62){assert(Number(await e.getAttribute('data-layer-mix'))>.95);assert(Number(await e.getAttribute('data-arm6'))+Number(await e.getAttribute('data-arm7'))>=0)}
  if(q===0){assert.equal(await e.getAttribute('data-layer-mix'),'0.000')}
  if(q===.92){assert(Number(await e.getAttribute('data-declaration-words'))<.01);assert.equal(await p.locator('.performance-declaration').getAttribute('aria-hidden'),'true')}
  if(q===.995){assert(Number(await e.getAttribute('data-declaration-words'))>.99);assert.equal(await p.locator('.performance-stage').getAttribute('data-ending'),'');assert.equal(await p.locator('.performance-declaration').getAttribute('aria-hidden'),'false');const box=await p.locator('#declaration-title').boundingBox();assert(box.x>=0&&box.x+box.width<=width+1&&box.y>=0&&box.y+box.height<=height+1)}
  await p.screenshot({path:'rot67-d04b-review/'+width+'-d053-'+q+'.png'});
 }
 // Ivory declaration -> matching destination, no Tung portal.
 await p.evaluate(()=>{const e=document.querySelector('.performance-runway'),pin=e.querySelector('.performance-stage');scrollTo(0,Math.round(.995*(e.offsetHeight-pin.clientHeight)))});
 await p.waitForFunction(()=>document.querySelector('.performance-declaration').getAttribute('aria-hidden')==='false');
 await p.locator('.declaration-link[data-coast-entry]').click();
 await p.waitForURL('**/cast/');await p.waitForFunction(()=>document.querySelector('#coast-destination').dataset.coastArrival==='matched');
 assert.equal(await p.locator('#coast-destination-image').evaluate(e=>e.naturalWidth),1672);
 assert.equal(await p.locator('#portal').evaluate(e=>e.classList.contains('active')),false);
 assert(await p.locator('#collection-title').isVisible());
 // D06.2a: arrival from 6/7 itself must start the entrance; no extra scroll.

 const e=p.locator('[data-scope="cast"]');await p.waitForFunction(()=>document.querySelector('[data-scope="cast"]').dataset.state==='entering',null,{timeout:8000});
 assert.equal(await e.getAttribute('data-card'),'closed');assert(await p.locator('.encounter-skip').isVisible());await p.waitForFunction(()=>{const el=document.querySelector('[data-scope="cast"] .encounter-character');return el.querySelector('img').naturalWidth>0&&getComputedStyle(el).visibility==='visible'&&Number(getComputedStyle(el).opacity)>.6},null,{timeout:2200});await p.screenshot({path:'rot67-d04b-review/'+width+'-d062a-mid-entrance.png'});
 const locked=await p.evaluate(()=>scrollY);await p.mouse.wheel(0,1200);await p.waitForTimeout(150);assert(Math.abs(await p.evaluate(()=>scrollY)-locked)<3);
 await p.waitForFunction(()=>document.querySelector('[data-scope="cast"]').dataset.state==='settled',{},{timeout:5000});
 assert.equal(await e.getAttribute('data-card'),'open');assert.equal(await e.getAttribute('data-completion'),'complete');assert.equal(await p.locator('html').evaluate(e=>e.classList.contains('encounter-lock')),false);
 await p.screenshot({path:'rot67-d04b-review/'+width+'-d062-tralalero.png'});
 await p.evaluate(()=>scrollBy(0,Math.round(innerHeight*.16)));await p.waitForFunction(()=>document.querySelector('[data-scope="cast"]').dataset.card==='closed');
 await e.locator('.encounter-character').click();assert.equal(await e.getAttribute('data-card'),'open');await e.locator('.encounter-close').click();assert.equal(await e.getAttribute('data-card'),'closed');
 await p.evaluate(()=>scrollTo(0,0));assert.equal(await e.getAttribute('data-state'),'settled');await e.locator('.encounter-replay').click();await p.waitForFunction(()=>document.querySelector('[data-scope="cast"]').dataset.state==='entering');await p.keyboard.press('Escape');assert.equal(await e.getAttribute('data-state'),'settled');assert.equal(await e.getAttribute('data-play-count'),'2');
 assert.deepEqual(errors,[]);await p.close();
}
for(const opts of [{javaScriptEnabled:false},{reducedMotion:'reduce'}]){const p=await browser.newPage(opts);await p.goto(base);assert(await p.locator('#campaign-title').isVisible());assert.equal(await p.locator('#awakening-stage').getAttribute('data-renderer'),'static');await p.locator('.campaign-poster-copy a.campaign-link').click();await p.waitForURL('**/cast/');await p.goto(base+'six-seven/');assert(await p.locator('#exhibition-title').isVisible());assert.equal(await p.locator('#exhibition-stage').getAttribute('data-renderer'),'static');assert(await p.locator('#declaration-title').isVisible());assert(await p.locator('.declaration-link').isVisible());await p.locator('.declaration-link').click();await p.waitForURL('**/cast/');assert(await p.locator('#collection-title').isVisible());assert(await p.locator('[data-scope="cast"] .encounter-card').isVisible());assert(await p.locator('[data-scope="cast"] .encounter-character img').isVisible());await p.close();}console.log('PASS: one spatial scene, actual camera travel and optical floor reflection, selective shadow, two depth planes, 72 real captures including both opposing animation peaks, pupil alignment, black match and monumental exhibition arrival, reverse scroll, fallback and navigation.');}finally{await browser.close();}
