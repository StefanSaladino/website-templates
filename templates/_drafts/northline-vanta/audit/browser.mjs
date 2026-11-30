import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('/tmp/vanta-review',{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
  const page=await browser.newPage({viewport,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8080/templates/_drafts/northline-vanta/',{waitUntil:'networkidle'});
  await page.waitForSelector('#ride-track.is-motion');await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.iceTexture==='ready');
  const scroll=async p=>{await page.evaluate(p=>{const t=document.querySelector('#ride-track'),hero=t.firstElementChild;window.scrollTo({top:Math.round((t.offsetHeight-hero.offsetHeight)*p),behavior:'instant'})},p);await page.waitForTimeout(150)};
  await scroll(0);await page.screenshot({path:'/tmp/vanta-review/'+viewport.width+'-opening.png'});
  await scroll(.15);
  const opening=await page.locator('#pad-left').evaluate(e=>e.style.transform);
  await scroll(.42);
  assert.notEqual(await page.locator('#pad-left').evaluate(e=>e.style.transform),opening);
  await scroll(.66);
  await page.waitForFunction(()=>{const t=Number(document.querySelector('#ride-track').dataset.glideProgress);return t>.38&&t<.72&&!document.querySelector('#ice-spray').hidden},{},{timeout:4000});
  const sprayStats=await page.locator('#ice-spray').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let visible=0,strong=0,max=0;for(let i=3;i<d.length;i+=4){const a=d[i];if(a>30)visible++;if(a>100)strong++;max=Math.max(max,a)}return {visible,strong,max,area:c.width*c.height}});
  console.log('photographic spray pixels',viewport,sprayStats);
  assert.ok(sprayStats.visible>=80&&sprayStats.strong>=15&&sprayStats.max>=130,JSON.stringify(sprayStats));
  await page.screenshot({path:'/tmp/vanta-review/'+viewport.width+'-spray.png'});
  await page.waitForFunction(()=>Number(document.querySelector('#ride-track').dataset.glideProgress)>.95,{},{timeout:6000});
  const bounds=await page.evaluate(()=>{const s=document.querySelector('#hero-stage').getBoundingClientRect(),t=document.querySelector('#hero-text').getBoundingClientRect();return {s:{l:s.left,r:s.right,t:s.top,b:s.bottom},t:{l:t.left,r:t.right,t:t.top,b:t.bottom},pads:[...document.querySelectorAll('.rigid-pad')].map(e=>{const q=e.getBoundingClientRect();return {l:q.left,r:q.right,t:q.top,b:q.bottom}}),movement:document.querySelector('#ride-track').dataset.movement,overflow:document.documentElement.scrollWidth>innerWidth}});
  const seal=await page.evaluate(()=>{const t=document.querySelector('#ride-track');return {gap:Number(t.dataset.sealGap),ground:Number(t.dataset.ground),contact:t.dataset.contactY.split(',').map(Number),angles:[...document.querySelectorAll('.rigid-pad')].map(e=>Math.atan2(new DOMMatrix(getComputedStyle(e).transform).b,new DOMMatrix(getComputedStyle(e).transform).a)*180/Math.PI)}});assert.ok(seal.gap<=.1&&seal.gap>=-10,JSON.stringify(seal));assert.ok(seal.contact.every(y=>Math.abs(y-seal.ground)<1),JSON.stringify(seal));assert.ok(Math.abs(seal.angles[0]-90)<.01&&Math.abs(seal.angles[1]+90)<.01,JSON.stringify(seal));console.log('actual photo seal',viewport,seal);assert.equal(bounds.movement,'seal');assert.equal(bounds.overflow,false);assert.ok(bounds.s.l>=bounds.t.r-2||bounds.s.t>=bounds.t.b-2);
  for(const p of bounds.pads)assert.ok(p.l>=bounds.s.l-2&&p.r<=bounds.s.r+2&&p.t>=bounds.s.t-2&&p.b<=bounds.s.b+2,JSON.stringify(bounds));
  assert.equal(await page.locator('#ice-contact').isVisible(),true);await page.screenshot({path:'/tmp/vanta-review/'+viewport.width+'-seal.png'});
  await scroll(.40);await page.waitForFunction(()=>Number(document.querySelector('#ride-track').dataset.glideProgress)===0,{},{timeout:6000});assert.equal(await page.locator('#ice-spray').isVisible(),false);
  const construction=page.locator('#construction');
  assert.equal(await construction.evaluate(e=>e.tagName),'SECTION');
  assert.ok(await construction.evaluate(e=>!!(e.compareDocumentPosition(document.querySelector('#customize'))&Node.DOCUMENT_POSITION_FOLLOWING)));
  const views=construction.locator('article figure img');
  assert.equal(await views.count(),5);
  for(let i=0;i<5;i++){const img=views.nth(i);await img.scrollIntoViewIfNeeded();await img.evaluate(e=>e.decode());assert.equal(await img.isVisible(),true);assert.ok(await img.evaluate(e=>e.naturalWidth>0));if(viewport.width===390||viewport.width===1440)await page.screenshot({path:'/tmp/vanta-review/'+viewport.width+'-photo-'+i+'.png'});}
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.locator('#zone').selectOption('zone-1');await page.locator('#swatches button').first().click();assert.match(await page.locator('#photo-status').innerText(),/1 coloured areas/);
  await page.locator('#reset-all').click();assert.match(await page.locator('#photo-status').innerText(),/0 coloured areas/);
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  await page.waitForFunction(()=>!document.querySelector('#ride-track').classList.contains('is-motion'),{}, {timeout:6000}).catch(async e=>{console.error('preference state',await page.evaluate(()=>({media:matchMedia('(prefers-reduced-motion: reduce)').matches,motion:document.querySelector('#ride-track').className,button:document.querySelector('#motion-toggle').textContent,sentinel:getComputedStyle(document.querySelector('#motion-preference-sentinel')).animationName})));throw e});
  assert.equal(await page.locator('#ice-contact').isVisible(),false);assert.equal(await page.locator('#hero-photo').isVisible(),true);
  await page.locator('#motion-toggle').click();await page.waitForSelector('#ride-track.is-motion');await page.locator('#motion-toggle').click();await page.waitForFunction(()=>!document.querySelector('#ride-track').classList.contains('is-motion'));
  assert.deepEqual(errors,[]);console.log('PASS actual-photo interaction '+viewport.width+'x'+viewport.height);await page.close();
 }
}finally{await browser.close()}
