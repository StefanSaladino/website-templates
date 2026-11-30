import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:390,height:844},{width:1440,height:900},{width:844,height:390}]){
  const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8080/templates/_drafts/fuse-goaltending/');
  await page.locator('#app').waitFor({state:'visible'});
  assert(await page.locator('#zone').isDisabled());
  assert.equal(await page.locator('.construction-scene').count(),5);
  // Synthetic 2x2 pixel fixtures are tests only; never served as product photographs.
  const png=async(mask=false)=>Buffer.from(await page.evaluate(mask=>{const c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');x.fillStyle=mask?'#000':'#ddd';x.fillRect(0,0,2,2);if(mask){x.fillStyle='#fff';x.fillRect(0,0,1,2)}return c.toDataURL('image/png').split(',')[1]},mask),'base64');
  await page.locator('#setup summary').click();
  await page.locator('#photo-file').setInputFiles({name:'test-fixture.png',mimeType:'image/png',buffer:await png()});
  await page.locator('#custom-photo').waitFor({state:'visible'});
  assert(await page.locator('#apply').isDisabled());
  await page.locator('#mask-file').setInputFiles({name:'test-mask.png',mimeType:'image/png',buffer:await png(true)});
  await page.waitForFunction(()=>!document.querySelector('#apply').disabled);
  await page.locator('#swatches button[aria-label="red"]').click();
  const read=()=>page.evaluate(()=>['hero-photo','custom-photo'].map(id=>Array.from(document.getElementById(id).getContext('2d').getImageData(0,0,2,2).data)));
  let pixels=await read();assert.deepEqual(pixels[0],pixels[1]);assert(pixels[0][0]>pixels[0][1]);assert.deepEqual(pixels[0].slice(4,8),[221,221,221,255]);
  await page.locator('#zone').selectOption('zone-2');assert(await page.locator('#apply').isDisabled());
  await page.locator('#reset-all').click();pixels=await read();assert.deepEqual(pixels[0].slice(0,8),[221,221,221,255,221,221,221,255]);
  await page.locator('.finale-cta').click();await page.waitForFunction(()=>location.hash==='#customize');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log('3 viewport browser checks passed');
 // Test manifest-driven motion with non-product fixtures intercepted locally.
 for(const viewport of [{width:390,height:844},{width:1440,height:900},{width:844,height:390}]){
  const page=await browser.newPage({viewport,reducedMotion:'no-preference'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const png=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=40;c.height=48;const ctx=c.getContext('2d');ctx.fillStyle='#ddd';ctx.fillRect(0,0,40,48);return c.toDataURL('image/png').split(',')[1]}),'base64');
  await page.route('**/assets/local/**',route=>{const url=route.request().url();if(url.endsWith('/manifest.json'))return route.fulfill({json:{publish:false,sourceImage:'front-pair.png',size:[40,48],splitBoxes:{left:[0,0,20,48],right:[20,0,40,48]},splitSeam:[[0,20],[48,20]],masks:{}}});return route.fulfill({contentType:'image/png',body:png})});
  await page.goto('http://127.0.0.1:8080/templates/_drafts/fuse-goaltending/');
  await page.locator('#pad-left').waitFor({state:'visible'});
  await page.waitForFunction(()=>document.querySelector('#pad-left').style.transform.length>0);
  const go=async p=>page.evaluate(p=>{const t=document.querySelector('#ride-track'),h=t.firstElementChild,head=document.querySelector('header').getBoundingClientRect().height;scrollTo({top:scrollY+t.getBoundingClientRect().top-head+p*(t.offsetHeight-h.offsetHeight),behavior:'instant'})},p);
  const get=()=>page.evaluate(()=>{const t=document.querySelector('#ride-track');return {p:Number(t.dataset.glideProgress),phase:t.dataset.glidePhase,scroll:scrollY,left:document.querySelector('#pad-left').getBoundingClientRect().x}});
  await go(.65);await page.waitForFunction(()=>Number(document.querySelector('#ride-track').dataset.glideProgress)>.2);
  const a=await get();await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.glidePhase==='settled');const b=await get();assert.equal(a.scroll,b.scroll);assert(b.left>a.left+2);
  await go(.3);await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.glidePhase==='ready');assert.equal((await get()).p,0);
  await go(.65);await page.waitForFunction(()=>Number(document.querySelector('#ride-track').dataset.glideProgress)>.2);await go(.3);await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.glidePhase==='returning');await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.glidePhase==='ready');
  for(const p of [0,.17,.36,.51,.65,.79,.95]){await go(p);await page.waitForTimeout(60);assert(await page.evaluate(()=>{const a=document.querySelector('#hero-text').getBoundingClientRect(),s=document.querySelector('#hero-stage').getBoundingClientRect();return a.right<=s.left+1||a.bottom<=s.top+1}));}
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#hero-photo').waitFor({state:'visible'});assert(await page.locator('#pad-left').isHidden());assert(!await page.locator('#ride-track').evaluate(e=>e.classList.contains('is-motion')));assert.deepEqual(errors,[]);await page.close();
 }
 console.log('3 viewport autonomous glide checks passed');

}finally{await browser.close()}
