import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
const root=new URL('.',import.meta.url),base='http://127.0.0.1:8765/templates/_drafts/argilla-ceramics/';
const ledger=JSON.parse(await readFile(new URL('sources.json',root),'utf8'));
const browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('argilla-a04-review',{recursive:true});
async function page(options={}){
 const p=await browser.newPage(options);
 // Use verified original photographs in review, not a substitute or live CDN performance test.
 await p.route('https://images.pexels.com/**',async route=>{const id=new URL(route.request().url()).pathname.match(/\/photos\/(\d+)\//)?.[1],s=ledger.photos.find(x=>String(x.pexelsId)===id);if(!s)return route.abort();return route.fulfill({contentType:'image/jpeg',body:await readFile(new URL('media-review/'+s.id+'.jpg',root))});});
 return p;
}
async function ready(p){const c=p.locator('#wheel');await p.waitForFunction(()=>document.querySelector('#wheel').dataset.ready==='webgl');await c.scrollIntoViewIfNeeded();await p.waitForFunction(()=>Number(document.querySelector('#wheel').dataset.frames)>0);assert(await p.locator('#fallback').isHidden(),'fallback must not be visible during live WebGL');return c;}
async function point(p,c){const b=await c.boundingBox();const q=await p.evaluate(async ({width,height})=>(await import('./wheel/math.mjs')).screenPoint(.55,1.1,0,width,height),b);return {x:b.x+q.x,y:b.y+q.y};}
try{
 for(const [w,h] of [[320,780],[390,844],[768,1024],[1440,900],[844,390]]){
  const p=await page({viewport:{width:w,height:h},deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.goto(base);await p.locator('.opening-photo img').evaluate(im=>im.decode());
  assert((await p.locator('.opening-photo img').evaluate(im=>im.currentSrc)).includes(w<700?'6611271':'6611300'));
  if(w<700&&h>=700){const cta=await p.locator('.opening-copy .text-link').boundingBox();assert(cta.y+cta.height<=h,'primary opening CTA must fit the portrait first viewport');}
  await p.screenshot({path:'argilla-a04-review/opening-'+w+'x'+h+'.png'});
  await p.locator('.artisan-frame').scrollIntoViewIfNeeded();await p.locator('.artisan-frame img').evaluate(im=>im.decode());await p.screenshot({path:'argilla-a04-review/artisan-'+w+'x'+h+'.png'});
  await p.locator('.handoff-bridge a').click();const c=await ready(p);
  const before=await c.screenshot();const q=await point(p,c),original=await c.getAttribute('data-profile');
  await p.mouse.move(q.x,q.y);await p.mouse.down();await p.mouse.move(q.x+25,q.y,{steps:4});await p.mouse.up();
  await p.waitForFunction(s=>document.querySelector('#wheel').dataset.profile!==s,original);
  await p.waitForTimeout(100);assert.notDeepEqual(await c.screenshot(),before);
  const edited=await c.getAttribute('data-profile');
  await p.locator('.finish').scrollIntoViewIfNeeded();await p.waitForTimeout(250);await c.scrollIntoViewIfNeeded();assert.equal(await c.getAttribute('data-profile'),edited);
  await p.screenshot({path:'argilla-a04-review/wheel-'+w+'x'+h+'.png'});
  await p.locator('#reset').click();assert.equal(await c.getAttribute('data-profile'),original);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  for(const im of await p.locator('main img').all()){await im.scrollIntoViewIfNeeded();await im.evaluate(i=>i.decode());}
  await p.screenshot({path:'argilla-a04-review/full-'+w+'x'+h+'.png',fullPage:true});assert.deepEqual(errs,[]);await p.close();
 }
 const p=await page({viewport:{width:390,height:844},hasTouch:true,isMobile:true});await p.goto(base);const c=await ready(p);
 assert.equal(await c.evaluate(el=>getComputedStyle(el).touchAction),'pan-y');await p.locator('#edit').click();assert.equal(await c.evaluate(el=>getComputedStyle(el).touchAction),'none');await c.scrollIntoViewIfNeeded();const q=await point(p,c),orig=await c.getAttribute('data-profile');const session=await p.context().newCDPSession(p);await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[q]});await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:q.x+30,y:q.y}]});await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForFunction(s=>document.querySelector('#wheel').dataset.profile!==s,orig);await p.locator('#edit').click();assert.equal(await c.evaluate(el=>getComputedStyle(el).touchAction),'pan-y');await p.close();
 const reduced=await page({viewport:{width:1440,height:900},reducedMotion:'reduce'});await reduced.goto(base);await reduced.locator('.artisan-frame').scrollIntoViewIfNeeded();assert.equal(await reduced.locator('.artisan-frame img').evaluate(im=>getComputedStyle(im).transform),'none');assert(await reduced.locator('#spin').isDisabled());await reduced.close();
 const nojs=await page({javaScriptEnabled:false,viewport:{width:390,height:844}});await nojs.goto(base);assert(await nojs.locator('#fallback').isVisible());assert(await nojs.locator('#commission').isVisible());await nojs.close();
 const nogpu=await page({viewport:{width:390,height:844}});await nogpu.addInitScript(()=>{const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:old.call(this,type,...args);};});await nogpu.goto(base);await nogpu.waitForFunction(()=>document.querySelector('#wheel').dataset.ready==='fallback');assert(await nogpu.locator('#fallback').isVisible());assert(await nogpu.locator('#wheel').isHidden());await nogpu.locator('#radius-4').fill('1.02');assert((await nogpu.locator('#wheel').getAttribute('data-profile')).includes('1.02'));await nogpu.screenshot({path:'argilla-a04-review/fallback.png',fullPage:true});await nogpu.close();
 console.log('Five viewport compositions, image decode, mesh pixel response, retained shape, touch mode, reduced motion, no JS/GPU passed.');
}finally{await browser.close();}
