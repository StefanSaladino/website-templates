// D06.2a: visible-scene entry, never require scrolling an extra hidden threshold.
// Each entrance has a single wall-clock score, a bounded lock and an explicit replay.
const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
const stage=document.getElementById('awakening-stage'),homeRunway=stage?.closest('.campaign-runway'),coast=document.getElementById('coast-layer'),dest=document.getElementById('coast-destination'),destRunway=document.getElementById('coast-encounter-runway'),fallback=document.querySelector('.coast-fallback'),fallbackRunway=document.getElementById('coast-fallback-runway');
const all=[...document.querySelectorAll('[data-encounter]')];
const config={tralalero:{name:'Tralalero Tralala',animation:'tralalero-arrival',duration:3200,fraction:0},patapim:{name:'Brr Brr Patapim',animation:'patapim-arrival',duration:3600,fraction:.25},bombardiro:{name:'Bombardiro Crocodilo',animation:'bombardiro-arrival',duration:4200,fraction:.50}};
const staticMode=()=>reduce.matches||compact.matches;
const yNow=()=>window.scrollY||document.documentElement.scrollTop;
const absoluteTop=e=>e.getBoundingClientRect().top+yNow();
let active=null,raf=0,locked=null,watchdog=0,armed=null,armTimer=0,previous=yNow(),direction=0;
function visible(el){if(!el||!el.getClientRects().length)return false;const r=el.getBoundingClientRect(),v=window.visualViewport?.height||innerHeight;return r.height>0&&Math.min(r.bottom,v)-Math.max(0,r.top)>=Math.min(v,r.height)*.65}
function resolve(target=null){
 let scene,start,length,ready;
 if(stage&&root.classList.contains('coast-motion')&&Number(stage.dataset.storyDistance)>0){
  scene=coast;start=absoluteTop(homeRunway)+Number(stage.dataset.storyDistance)+Number(stage.dataset.coastDistance);length=Number(stage.dataset.encounterDistance);ready=stage.dataset.coastState==='settled'||yNow()>=start-2;
 }else if(dest&&destRunway){scene=dest;start=absoluteTop(destRunway);length=Math.max(1,destRunway.offsetHeight-dest.clientHeight);ready=!root.classList.contains('coast-arriving')&&!root.classList.contains('arrival')}
 else if(fallback&&(!stage||stage.dataset.renderer==='static')&&!root.classList.contains('coast-motion')){scene=fallback;start=absoluteTop(fallbackRunway||fallback);length=Math.max(0,(fallbackRunway?.offsetHeight||fallback.offsetHeight)-fallback.clientHeight);ready=true}
 else return null;
 const actors=[...scene.querySelectorAll('[data-encounter]')],e=target||actors.find(e=>e.dataset.state==='waiting')||actors.at(-1);
 if(!e||!actors.includes(e))return null;
 const fraction=config[e.dataset.encounter].fraction,trigger=start+length*fraction;
 const prior=actors.slice(0,actors.indexOf(e)).every(a=>a.dataset.state==='settled');
 return {e,scene,start:trigger,base:start,length,ready:ready&&prior&&(fraction===0||length===0||yNow()>=trigger-2)};
}
function showCard(e,show){if(show)for(const other of all)if(other!==e&&other.closest('.coast-scene')===e.closest('.coast-scene')&&other.dataset.card==='open')showCard(other,false);const b=e.querySelector('.encounter-character'),card=e.querySelector('.encounter-card');e.dataset.card=show?'open':'closed';b.setAttribute('aria-expanded',String(show));card.inert=!show;card.setAttribute('aria-hidden',String(!show))}
function mark(e,state){e.dataset.state=state;e.querySelector('.encounter-character').disabled=state!=='settled';const play=e.querySelector('.encounter-replay');play.dataset.discovery='false';play.hidden=state==='entering'||state==='loading'||(state==='waiting'&&e.dataset.encounter!=='tralalero');play.textContent=state==='settled'?'Replay '+({tralalero:'Tralalero',patapim:'Patapim',bombardiro:'Bombardiro'}[e.dataset.encounter]):'Play '+({tralalero:'Tralalero',patapim:'Patapim',bombardiro:'Bombardiro'}[e.dataset.encounter])}
function settle(e,open=true){mark(e,'settled');showCard(e,open);e.querySelector('.encounter-skip').hidden=true}
for(const e of all){
 const b=e.querySelector('.encounter-character');
 b.addEventListener('click',()=>{if(e.dataset.state==='settled'){showCard(e,e.dataset.card!=='open');e.dismissAt=yNow()}});
 e.querySelector('.encounter-close').addEventListener('click',()=>{showCard(e,false);b.focus({preventScroll:true})});
 e.addEventListener('keydown',event=>{if(event.key==='Escape'&&e.dataset.card==='open'&&active!==e){showCard(e,false);b.focus({preventScroll:true})}});
 e.querySelector('.encounter-skip').addEventListener('click',()=>finish(e,'skipped'));
 e.querySelector('.encounter-replay').addEventListener('click',()=>{const info=resolve(e);if(info?.e===e&&(!active))enter(info,true)});
 e.imageReady=e.querySelector('.encounter-rest-art').decode().then(()=>true,()=>false);
 e.rigReady=Promise.all([...e.querySelectorAll('.tralalero-rig img,.patapim-rig img')].map(img=>img.decode().then(()=>true,()=>false))).then(results=>results.every(Boolean));
 if(staticMode()){settle(e,e.dataset.encounter==='tralalero');e.dataset.trigger='reduced-motion'}else{mark(e,'waiting');showCard(e,false)}
}
root.classList.add('encounter-ready');
if(dest&&!staticMode())root.classList.add('encounter-motion');
function disarm(){clearTimeout(armTimer);armTimer=0;armed=null}
function prevent(ev){if(locked!==null&&ev.cancelable)ev.preventDefault()}
function key(ev){if(locked===null)return;if(ev.key==='Escape'&&active){ev.preventDefault();finish(active,'skipped');return}if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(ev.key)&&!(ev.target instanceof HTMLElement&&ev.target.closest('button,a,input,textarea,select,[contenteditable]')))prevent(ev)}
function lock(y){locked=Math.max(0,Math.round(y));root.classList.add('encounter-lock');window.scrollTo(0,locked);window.addEventListener('wheel',prevent,{capture:true,passive:false});window.addEventListener('touchmove',prevent,{capture:true,passive:false});window.addEventListener('keydown',key,true)}
function unlock(){clearTimeout(watchdog);watchdog=0;locked=null;root.classList.remove('encounter-lock');window.removeEventListener('wheel',prevent,true);window.removeEventListener('touchmove',prevent,true);window.removeEventListener('keydown',key,true)}
function finish(e,reason='complete'){if(active!==e)return;active=null;if(e.arrivalEnd){e.querySelector('.encounter-character').removeEventListener('animationend',e.arrivalEnd);e.arrivalEnd=null}settle(e);e.dataset.completion=reason;e.dataset.elapsed=String(Math.round(performance.now()-(e.started??performance.now())));e.dismissAt=yNow();e.querySelector('.encounter-announcement').textContent=config[e.dataset.encounter].name+' discovered. Character information available.';root.classList.remove('encounter-opt-in');unlock();schedule();e.dispatchEvent(new CustomEvent('rot67:encounter-complete',{bubbles:true}))}
async function enter(info,manual=false){
 const e=info.e;if(!e||active||(!manual&&e.dataset.state!=='waiting'))return;
 disarm();active=e;
 // Secure the frame first, and wait for decoded source pixels before the animation clock starts.
 const wasWaiting=e.dataset.state==='waiting';
 lock(manual&&!wasWaiting?Math.max(info.base,Math.min(yNow(),info.base+info.length)):info.start);
 if(manual&&staticMode())root.classList.add('encounter-opt-in');
 for(const other of info.scene.querySelectorAll('[data-encounter]'))showCard(other,false);mark(e,'loading');e.dataset.trigger=manual?'manual':'scene-arrival';
 const skip=e.querySelector('.encounter-skip');skip.hidden=false;
 watchdog=setTimeout(()=>finish(e,'asset-timeout'),3800);
 const [loaded,rigged]=await Promise.all([e.imageReady,e.rigReady]);
 if(active!==e)return;
 if(!loaded){finish(e,'asset-failed');return}
 clearTimeout(watchdog);const actor=e.querySelector('.encounter-character');e.dataset.rig=e.dataset.encounter==='bombardiro'?'aircraft':rigged?'ready':'fallback';void actor.offsetWidth;
 // Leg animations bubble to the actor. Remove only on actual completion/skip.
 e.arrivalEnd=ev=>{if(ev.target===actor&&ev.animationName===config[e.dataset.encounter].animation)finish(e)};
 actor.addEventListener('animationend',e.arrivalEnd);
 e.started=performance.now();e.dataset.playCount=String(Number(e.dataset.playCount||0)+1);mark(e,'entering');skip.hidden=false;
 e.querySelector('.encounter-announcement').textContent=config[e.dataset.encounter].name+' is arriving. Press Escape or Skip entrance to continue immediately.';
 watchdog=setTimeout(()=>finish(e,'watchdog'),config[e.dataset.encounter].duration+750);
}
function arm(info,delay){
 if(armed===info.e)return;disarm();armed=info.e;
 armTimer=setTimeout(()=>{const latest=resolve();disarm();if(latest?.e===info.e&&latest.ready&&(visible(latest.scene)||yNow()>=latest.start)&&!staticMode()&&latest.e.dataset.state==='waiting')enter(latest)},delay);
}
function draw(){
 raf=0;const y=yNow(),info=resolve();
 if(locked!==null){if(Math.abs(y-locked)>1)window.scrollTo(0,locked);previous=locked;return}
 if(!info){disarm();previous=y;return}
 const {e,scene,start,ready}=info;
 const actors=[...scene.querySelectorAll('[data-encounter]')],onScreen=visible(scene),crossed=previous<start&&y>=start;
 const waiting=e.dataset.state==='waiting',first=e.dataset.encounter==='tralalero';
 // The next discovery is visible immediately after the preceding entrance;
 // the cue is optional: ordinary onward scrolling remains the primary trigger.
 for(const actor of actors){
   if(actor.dataset.state!=='waiting')continue;
   const next=actor===e&&actors.slice(0,actors.indexOf(actor)).every(a=>a.dataset.state==='settled');
   const play=actor.querySelector('.encounter-replay');
   play.hidden=!next;
   play.textContent=next&&!first?'Discover '+(actor.dataset.encounter==='patapim'?'Patapim':'Bombardiro')+' ↓':'Play entrance';
   play.dataset.discovery=next&&!first?'true':'false';
 }
 if(!staticMode()&&waiting){
   if(!first&&ready&&y>=start-2&&(onScreen||crossed||armed===e)){
     // Do not debounce later discoveries: a fast swipe must not cancel them.
     enter(info);
   }else if(first&&ready&&(onScreen||crossed)){
     if(crossed&&!onScreen)enter(info);else arm(info,420);
   }else if(armed===e&&ready&&y>=start){enter(info)}
   else if(armed&&(!onScreen||!ready))disarm();
 }

 for(const actor of scene.querySelectorAll('[data-encounter]')){if(actor.dataset.state==='settled'&&actor.dataset.card==='open'&&!staticMode()&&actor.dismissAt!==undefined&&y>actor.dismissAt+Math.max(55,innerHeight*.08))showCard(actor,false);if(actor.dataset.state==='settled'&&actor.dataset.card==='open'&&y<info.base-innerHeight*.35)showCard(actor,false)}
 previous=y;direction=0;
}
function schedule(){if(!raf)raf=requestAnimationFrame(draw)}
window.addEventListener('scroll',()=>{if(locked!==null&&Math.abs(yNow()-locked)>1)window.scrollTo(0,locked);else direction=Math.sign(yNow()-previous);schedule()},{passive:true});
window.addEventListener('resize',()=>{if(active){const i=resolve(active);if(i)locked=Math.round(i.start)}schedule()},{passive:true});
window.visualViewport?.addEventListener('resize',schedule,{passive:true});
const observer=new IntersectionObserver(schedule,{threshold:[0,.25,.65,.9]});
for(const el of [coast,dest,fallback].filter(Boolean))observer.observe(el);
const mutations=new MutationObserver(schedule);mutations.observe(root,{attributes:true,attributeFilter:['class']});if(stage)mutations.observe(stage,{attributes:true,attributeFilter:['data-coast-state','data-renderer','data-story-distance','data-coast-distance']});
function preference(){disarm();if(staticMode()){if(active)finish(active,'preference');root.classList.remove('encounter-motion');all.forEach(e=>{settle(e,e.dataset.encounter==='tralalero');e.dataset.trigger='reduced-motion'})}else{if(dest)root.classList.add('encounter-motion');schedule()}}
for(const q of [reduce,compact])q.addEventListener('change',preference);
window.addEventListener('pagehide',()=>{disarm();if(active)finish(active,'pagehide');unlock()});
window.addEventListener('pageshow',()=>{unlock();schedule()});schedule();
