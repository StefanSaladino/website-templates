import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const url='http://127.0.0.1:8080/templates/_drafts/oltre-dolomiti/',dir='templates/_drafts/oltre-dolomiti/audit/';
const moving=async p=>p.waitForFunction(()=>{const j=document.querySelector('#journey'),v=document.querySelector('.film-layer.is-active video');return j.dataset.chapter==='0'&&j.dataset.playback==='video'&&v&&!v.paused&&v.currentTime>.2},null,{timeout:30000});
async function run(b,label){
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 // Require an actual trusted activation, then require decoded moving pixels.
 await p.addInitScript(()=>{let activated=false;for(const event of ['touchend','click'])document.addEventListener(event,e=>{if(e.isTrusted)activated=true},{capture:true});const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!activated){if(this.tagName==='VIDEO')this.autoplay=false;return Promise.reject(new DOMException('Restricted mobile policy','NotAllowedError'));}return play.call(this);};});
 await p.goto(url);await p.waitForFunction(()=>document.querySelector('#motion').dataset.blocked==='true');
 await p.touchscreen.tap(190,210);await moving(p);await p.waitForFunction(()=>!document.querySelector('#score').paused);
 await p.locator('#sound').click();assert(await p.locator('#score').evaluate(a=>a.paused));
 await p.locator('#motion').click();assert(await p.locator('video').evaluateAll(v=>v.every(x=>x.paused)));
 await p.locator('#credits').evaluate(e=>e.scrollIntoView({behavior:'instant',block:'start'}));
 try{await p.waitForFunction(()=>document.querySelector('#journey').dataset.playback==='credits'&&document.querySelector('#credits').getBoundingClientRect().top<=innerHeight*.56);}catch(e){console.error('O15 CREDITS DIAGNOSTIC',await p.evaluate(()=>({state:{...document.querySelector('#journey').dataset},scrollY,innerHeight,docHeight:document.documentElement.scrollHeight,footer:document.querySelector('#credits').getBoundingClientRect().toJSON(),journey:document.querySelector('#journey').getBoundingClientRect().toJSON(),motionHidden:document.querySelector('#motion').hidden,videos:[...document.querySelectorAll('video')].map(v=>({time:v.currentTime,paused:v.paused,ended:v.ended,ready:v.readyState}))})));await p.screenshot({path:dir+'o15-'+label+'-credits-failure.png'});throw e;}
 assert(!(await p.locator('#motion').isVisible()));assert(!(await p.locator('#sound').isVisible()));
 assert.equal(await p.locator('#credits details').count(),1);assert.equal(await p.locator('#credits details').getAttribute('open'),null);
 await p.screenshot({path:dir+'o15-'+label+'-footer.png'});
 await p.locator('#credits summary').click();assert(await p.locator('#credits a[href="https://creativecommons.org/licenses/by/4.0/"]').isVisible());assert.equal(await p.locator('#credits details li a').count(),5);
 await p.locator('#credits summary').click();await p.locator('.credits-replay').click();await moving(p);
 assert(await p.locator('#score').evaluate(a=>a.paused));assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
 assert(await p.locator('#motion').isVisible());await p.close();console.log('O15 RESTRICTED MOBILE / MUTED REPLAY / CREDITS PASS',label);
}
for(const [engine,label] of [[chromium,'chromium'],[webkit,'webkit']]){const b=await engine.launch({headless:true});try{await run(b,label);}finally{await b.close();}}
