import assert from 'node:assert/strict';import {chromium} from 'playwright';import {readFile} from 'node:fs/promises';
const root=new URL('.',import.meta.url),base='http://127.0.0.1:8765/templates/_drafts/argilla-ceramics/',ledger=JSON.parse(await readFile(new URL('sources.json',root),'utf8'));
const browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3});
 await p.route('https://images.pexels.com/**',async route=>{const id=new URL(route.request().url()).pathname.match(/\/photos\/(\d+)\//)?.[1],s=ledger.photos.find(x=>String(x.pexelsId)===id);return s?route.fulfill({contentType:'image/jpeg',body:await readFile(new URL('media-review/'+s.id+'.jpg',root))}):route.abort();});
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.goto(base);const c=p.locator('#wheel');await p.waitForFunction(()=>document.querySelector('#wheel').dataset.ready==='webgl');await c.scrollIntoViewIfNeeded();await p.waitForFunction(()=>Number(document.querySelector('#wheel').dataset.frames)>0);assert(await p.locator('#fallback').isHidden());
 assert(await c.evaluate(el=>el.width*el.height<=1202000),'canvas pixel budget');
 await p.locator('#alternatives summary').click();const radius=p.locator('#radius-4');await radius.focus();const previous=Number(await radius.inputValue());await p.keyboard.press('ArrowRight');assert(Number(await radius.inputValue())>previous);await p.locator('input[name=glaze][value=olive]').check();const state=await c.getAttribute('data-profile');
 await c.scrollIntoViewIfNeeded();await p.waitForTimeout(150);
 // Exercise actual extension-driven loss and recovery, including state preservation.
 const supports=await c.evaluate(el=>{window.argillaLoss=el.getContext('webgl2').getExtension('WEBGL_lose_context');if(!window.argillaLoss)return false;window.argillaLoss.loseContext();return true;});assert(supports,'context loss extension unavailable in review browser');
 await p.waitForFunction(()=>document.querySelector('#wheel').dataset.ready==='fallback');assert(await p.locator('#fallback').isVisible());assert(await c.isHidden());assert.equal(await c.getAttribute('data-profile'),state);
 await p.waitForTimeout(350);await p.evaluate(()=>window.argillaLoss.restoreContext());await p.waitForFunction(()=>document.querySelector('#wheel').dataset.ready==='webgl');await c.scrollIntoViewIfNeeded();await p.waitForTimeout(200);assert(await p.locator('#fallback').isHidden());assert.equal(await c.getAttribute('data-profile'),state);assert.equal(await c.getAttribute('data-glaze'),'olive');
 await p.locator('#spin').click();await c.scrollIntoViewIfNeeded();await p.waitForTimeout(150);let f=Number(await c.getAttribute('data-frames'));await p.waitForTimeout(250);assert(Number(await c.getAttribute('data-frames'))>f);
 await p.locator('#commission').scrollIntoViewIfNeeded();await p.waitForTimeout(250);f=Number(await c.getAttribute('data-frames'));await p.waitForTimeout(300);assert.equal(Number(await c.getAttribute('data-frames')),f,'offscreen spin must pause');
 await p.locator('#spin').click();await c.scrollIntoViewIfNeeded();await p.waitForTimeout(200);assert.deepEqual(errors,[]);await p.screenshot({path:'argilla-a04-review/a06-recovered-mobile.png'});await p.close();
 const broken=await browser.newPage({viewport:{width:320,height:780}});await broken.route('https://images.pexels.com/**',r=>r.abort());await broken.goto(base);assert(await broken.locator('.opening-copy h1').isVisible());assert(await broken.locator('.opening-copy .text-link').isVisible());assert.equal(await broken.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await broken.close();
 console.log('A06: exclusive fallback, keyboard editing, DPR budget, real WebGL loss/recovery, offscreen pause and failed-photo layout checks passed.');
}finally{await browser.close();}
