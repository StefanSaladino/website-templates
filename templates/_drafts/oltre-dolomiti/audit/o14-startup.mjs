import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const url='http://127.0.0.1:8080/templates/_drafts/oltre-dolomiti/';
const dir='templates/_drafts/oltre-dolomiti/audit/';
const video=async p=>p.waitForFunction(()=>{const j=document.querySelector('#journey'),v=document.querySelector('.film-layer.is-active video');return j.dataset.chapter==='0'&&j.dataset.playback==='video'&&v&&!v.paused&&v.currentTime>.2&&v.videoWidth>0},null,{timeout:30000});
const audio=async p=>p.waitForFunction(()=>{const a=document.querySelector('#score');return !a.paused&&a.currentTime>.2&&document.querySelector('#journey').dataset.sound==='playing'},null,{timeout:15000});
const policy=async(p,both)=>p.addInitScript(both=>{
 let activated=false;
 document.addEventListener('click',e=>{if(e.isTrusted)activated=true},{capture:true});
 const play=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(){
  if(!activated&&(this.tagName==='AUDIO'||both&&this.tagName==='VIDEO')){
   if(this.tagName==='VIDEO')this.autoplay=false;
   return Promise.reject(new DOMException('Autoplay denied by test policy','NotAllowedError'));
  }
  return play.call(this);
 };
},both);
const options={viewport:{width:390,height:844},isMobile:true,hasTouch:true};
async function check(b,label){
 const p=await b.newPage(options);await policy(p,false);await p.goto(url);await video(p);
 await p.waitForFunction(()=>document.querySelector('#journey').dataset.sound==='awaiting-gesture');
 assert.equal(await p.locator('#sound').getAttribute('data-pending'),'true');
 assert.equal(await p.locator('#score').evaluate(a=>a.paused),true);
 await p.touchscreen.tap(195,200);await audio(p);await video(p);
 await p.locator('#sound').click();assert.equal(await p.locator('#score').evaluate(a=>a.paused),true);
 await p.touchscreen.tap(195,200);await p.waitForTimeout(350);assert.equal(await p.locator('#score').evaluate(a=>a.paused),true);
 assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
 await p.locator('#sound').click();await audio(p);
 await p.screenshot({path:dir+'o14-'+label+'-audio-unlocked.png'});await p.close();
 const q=await b.newPage(options);await policy(q,true);await q.goto(url);
 await q.waitForFunction(()=>document.querySelector('#motion').dataset.blocked==='true'&&document.querySelector('#journey').dataset.sound==='awaiting-gesture');
 assert.equal(await q.locator('.scene button,.scene a').count(),0);
 await q.touchscreen.tap(195,200);await video(q);await audio(q);await q.close();
 console.log('O14 POLICY INDEPENDENCE PASS',label);
}
const chrome=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try{
 const p=await chrome.newPage(options);await p.goto(url);await video(p);await audio(p);assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'true');await p.close();console.log('O14 DEFAULT AUDIBLE AUTOPLAY PASS (PERMISSIVE POLICY)');
 await check(chrome,'chromium');
 const q=await chrome.newPage({reducedMotion:'reduce'}),requests=[];q.on('request',r=>{if(/\.(mp4|webm|mp3)(\?|$)/.test(r.url()))requests.push(r.url())});await q.goto(url);await q.waitForTimeout(350);assert.deepEqual(requests,[]);assert.equal(await q.locator('#sound').isVisible(),false);await q.close();
}finally{await chrome.close();}
const safari=await webkit.launch({headless:true});try{await check(safari,'webkit');}finally{await safari.close();}
