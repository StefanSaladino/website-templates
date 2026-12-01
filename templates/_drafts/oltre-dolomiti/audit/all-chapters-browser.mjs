import {chromium,webkit} from 'playwright';import assert from 'node:assert/strict';import {existsSync} from 'node:fs';
const url='http://127.0.0.1:8080/templates/_drafts/oltre-dolomiti/',dir='templates/_drafts/oltre-dolomiti/audit/';
const executablePath=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable'].find(existsSync);
async function chapter(p,i,label){
 try{
  await p.waitForFunction(i=>{const j=document.querySelector('#journey'),l=document.querySelector('.film-layer.is-active'),v=l?.querySelector('video');return j.dataset.chapter===String(i)&&j.dataset.committed===String(i)&&j.dataset.transition==='settled'&&j.dataset.playback==='video'&&l?.classList.contains('is-presenting')&&!l?.classList.contains('is-held')&&v&&!v.paused&&v.currentTime>.2&&v.videoWidth>0},i,{timeout:35000});
  const a=await p.locator('.film-layer.is-active video').evaluate(v=>({time:v.currentTime,controls:v.controls,poster:v.hasAttribute('poster'),remote:v.hasAttribute('disableremoteplayback'),pointer:getComputedStyle(v).pointerEvents,muted:v.muted,inline:v.playsInline,tab:v.tabIndex}));
  assert((await p.locator('.film-layer.is-active video').evaluate(v=>v.currentSrc)).includes('/assets/edit/'));assert(!a.controls&&!a.poster&&a.remote&&a.pointer==='none'&&a.muted&&a.inline&&a.tab===-1,JSON.stringify(a));
  await p.waitForFunction(t=>{const v=document.querySelector('.film-layer.is-active video');return v&&!v.paused&&v.currentTime>t+.12},a.time,{timeout:5000});
  assert.equal(await p.locator('.scene a,.scene button').count(),0);
  assert.equal(await p.locator('#motion').getAttribute('data-blocked'),'false');
  await p.screenshot({path:dir+label+'-chapter-'+i+'.png'});
  console.log('CLEAN MOVING CHAPTER PASS',label,i);
 }catch(e){console.error('CHAPTER DIAGNOSTIC',label,i,await p.evaluate(()=>({state:{...document.querySelector('#journey').dataset},scrollY,video:[...document.querySelectorAll('video')].map(v=>({src:v.currentSrc,ready:v.readyState,paused:v.paused,time:v.currentTime,layer:v.parentElement.className,error:v.error?.message}))})));await p.screenshot({path:dir+label+'-failure-'+i+'.png'});throw e;}
}
async function run(browser,label,options){
 const p=await browser.newPage(options);await p.goto(url);
 for(let i=0;i<5;i++)await chapter(p,i,label);
 await p.waitForFunction(()=>document.querySelector('#journey').dataset.lastAutoFrom==='4'&&document.querySelector('#credits').getBoundingClientRect().top<=innerHeight*.56,null,{timeout:35000});
 assert(await p.locator('video').evaluateAll(v=>v.every(x=>x.paused)));console.log('FULL NO-GESTURE FILM PASS',label);
 await p.locator('.credits-replay').click();await chapter(p,0,label+'-replay');
 await p.locator('#motion').click();assert(await p.locator('video').evaluateAll(v=>v.every(x=>x.paused)));
 await p.waitForFunction(()=>{const l=document.querySelector('.film-layer.is-active');return !l.classList.contains('is-presenting')&&l.classList.contains('is-held')});
 await p.locator('#motion').click();await chapter(p,0,label+'-resumed');
 for(const i of [3,1,4,2,0]){await p.locator('[data-scene="'+i+'"]').evaluate(e=>e.scrollIntoView({behavior:'instant',block:'start'}));await chapter(p,i,label+'-manual');if(options.hasTouch){await p.touchscreen.tap(195,160);assert(await p.locator('.film-layer.is-active video').evaluate(v=>!v.paused&&!v.controls));}}
 await p.close();
}
const chrome=await chromium.launch({headless:true,executablePath});
try{await run(chrome,'chromium-mobile',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});}finally{await chrome.close();}
const safari=await webkit.launch({headless:true});
try{await run(safari,'webkit-mobile',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});}finally{await safari.close();}
