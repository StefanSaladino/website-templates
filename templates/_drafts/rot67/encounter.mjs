// D06.2: scroll only triggers the encounter. The entrance is a finite wall-clock animation.
const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
const coast=document.getElementById('coast-layer'),homeStage=document.getElementById('awakening-stage'),homeRunway=homeStage?.closest('.campaign-runway'),dest=document.getElementById('coast-destination'),destRunway=document.getElementById('coast-encounter-runway');
const all=[...document.querySelectorAll('[data-encounter="tralalero"]')];
const staticMode=()=>reduce.matches||compact.matches;
const scrollYNow=()=>window.scrollY||document.documentElement.scrollTop;
let active=null,raf=0,locked=null,unlockTimer=0,previous=scrollYNow(),intent=0;
function showCard(e,show){const b=e.querySelector('.encounter-character'),card=e.querySelector('.encounter-card');e.dataset.card=show?'open':'closed';b.setAttribute('aria-expanded',String(show));card.inert=!show;card.setAttribute('aria-hidden',String(!show));}
function mark(e,state){e.dataset.state=state;const b=e.querySelector('.encounter-character');b.disabled=state==='waiting'||state==='entering';}
function staticEncounter(e){mark(e,'settled');showCard(e,true);e.querySelector('.encounter-skip').hidden=true;}
for(const e of all){
 const b=e.querySelector('.encounter-character'),card=e.querySelector('.encounter-card');
 b.addEventListener('click',()=>{if(e.dataset.state==='settled'){showCard(e,e.dataset.card!=='open');e.dismissAt=scrollYNow()}});
 e.querySelector('.encounter-close').addEventListener('click',()=>{showCard(e,false);b.focus({preventScroll:true})});
 e.addEventListener('keydown',event=>{if(event.key==='Escape'){if(active===e)finish(e);else if(e.dataset.card==='open'){showCard(e,false);b.focus({preventScroll:true})}}});
 e.querySelector('.encounter-skip').addEventListener('click',()=>finish(e));
 if(staticMode()||e.dataset.scope==='fallback')staticEncounter(e);else{mark(e,'waiting');showCard(e,false)}
}
if(dest&&!staticMode())root.classList.add('encounter-motion');
function resolve(){
 if(staticMode())return null;
 if(homeStage&&root.classList.contains('coast-motion')&&Number(homeStage.dataset.encounterDistance)>0){
  const start=homeRunway.getBoundingClientRect().top+scrollYNow()+Number(homeStage.dataset.storyDistance)+Number(homeStage.dataset.coastDistance),length=Number(homeStage.dataset.encounterDistance);
  return {e:coast.querySelector('[data-encounter]'),start,trigger:start+length*.12,end:start+length};
 }
 if(dest&&destRunway){const start=destRunway.getBoundingClientRect().top+scrollYNow(),length=Math.max(1,destRunway.offsetHeight-dest.clientHeight);return {e:dest.querySelector('[data-encounter]'),start,trigger:start+length*.12,end:start+length}}
 return null;
}
function prevent(e){if(locked!==null&&e.cancelable){e.preventDefault();}}
function key(e){if(locked!==null&&['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key)&&!(e.target instanceof HTMLElement&&e.target.closest('button,a,input,textarea,select,[contenteditable]')))prevent(e);if(locked!==null&&e.key==='Escape'&&active){e.preventDefault();finish(active)}}
function lock(y){locked=Math.round(y);root.classList.add('encounter-lock');window.scrollTo(0,locked);addEventListener('wheel',prevent,{passive:false});addEventListener('touchmove',prevent,{passive:false});addEventListener('keydown',key,{capture:true});}
function unlock(){clearTimeout(unlockTimer);locked=null;root.classList.remove('encounter-lock');removeEventListener('wheel',prevent);removeEventListener('touchmove',prevent);removeEventListener('keydown',key,{capture:true});}
function finish(e){if(active!==e)return;active=null;mark(e,'settled');e.querySelector('.encounter-skip').hidden=true;showCard(e,true);e.dismissAt=scrollYNow();e.querySelector('.encounter-announcement').textContent='Tralalero Tralala discovered. Character information available.';unlock();e.dispatchEvent(new CustomEvent('rot67:encounter-complete',{bubbles:true}));}
function enter(e,y){if(active||e.dataset.state!=='waiting')return;active=e;mark(e,'entering');showCard(e,false);lock(y);e.querySelector('.encounter-skip').hidden=false;e.querySelector('.encounter-announcement').textContent='Tralalero is arriving. Press Escape or Skip entrance to continue immediately.';const actor=e.querySelector('.encounter-character');actor.addEventListener('animationend',event=>{if(event.target===actor&&event.animationName==='tralalero-arrival')finish(e)},{once:true});unlockTimer=setTimeout(()=>finish(e),2700);}
function draw(){raf=0;const info=resolve(),y=scrollYNow();if(locked!==null){if(Math.abs(y-locked)>1)window.scrollTo(0,locked);previous=locked;return}
 if(!info){if(homeStage&&!root.classList.contains('coast-motion')){const e=document.querySelector('[data-scope="fallback"]');if(e)staticEncounter(e)}previous=y;return}
 const {e,start,trigger,end}=info;
 if(e.dataset.state==='waiting'&&y>=trigger&&((previous<trigger&&y>previous)||(y<=end+2&&intent>0)))enter(e,trigger);
 else if(e.dataset.state==='settled'&&e.dataset.card==='open'&&y>(e.dismissAt??trigger)+Math.max(60,innerHeight*.09))showCard(e,false);
 if(e.dataset.state==='settled'&&y<start-2&&e.dataset.card==='open')showCard(e,false);
 previous=scrollYNow();intent=0;
}
function schedule(){if(!raf)raf=requestAnimationFrame(draw)}
addEventListener('scroll',()=>{if(locked!==null&&Math.abs(scrollYNow()-locked)>1)window.scrollTo(0,locked);schedule()},{passive:true});
addEventListener('wheel',e=>{if(e.deltaY>0)intent=1;schedule()},{passive:true});
addEventListener('touchstart',()=>{intent=1},{passive:true});
addEventListener('resize',()=>{if(active){const i=resolve();if(i)locked=Math.round(i.trigger)}schedule()},{passive:true});
function preference(){if(staticMode()){if(active)finish(active);root.classList.remove('encounter-motion');all.forEach(staticEncounter)}else{if(dest)root.classList.add('encounter-motion');schedule()}}
for(const q of [reduce,compact])q.addEventListener('change',preference);
addEventListener('pagehide',()=>{if(active)finish(active);unlock()});
addEventListener('pageshow',()=>{unlock();schedule()});schedule();
