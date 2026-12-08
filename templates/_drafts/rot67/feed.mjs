import './coast-life.mjs?v=d071c';
import {createHussRig} from './huss-rig.mjs?v=d071d';
import {createHussBridge} from './huss-bridge.mjs';
import {createHussSound} from './huss-sound.mjs?v=d071d';
// D07.1: scroll controls three reversible pushup reps, not a perpetual zoom.
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
const feeds=[...document.querySelectorAll('[data-feed]')],clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const thermostats=[...document.querySelectorAll('[data-thermostat]')];
let raf=0;
const rigs=new Map(feeds.map(e=>[e,createHussRig(e,()=>schedule())]));
const bridges=new Map(feeds.map(e=>[e,createHussBridge(e)]));
const sounds=new Map(feeds.map(e=>[e,createHussSound(e)]));
function draw(){
 raf=0;const still=reduce.matches||compact.matches;
 document.documentElement.classList.toggle('feed-active',!still&&(feeds.length+thermostats.length)>0);
 for(const e of feeds){
  const stage=e.querySelector('.feed-stage'),r=e.getBoundingClientRect(),length=Math.max(1,e.offsetHeight-stage.offsetHeight);
  const p=still?1:clamp(-r.top/length),hasBridge=e.dataset.feedScope!=='now';
  bridges.get(e)(still);
  const transition=1;
  const exercise=still?1:clamp((p-(hasBridge?.26:.14))/(hasBridge?.62:.72));
  const cycle=exercise*3,rep=Math.min(3,Math.floor(cycle+1e-5)),phase=cycle-Math.floor(cycle);
  const push=still?0:Math.pow(.5-.5*Math.cos(2*Math.PI*phase),.8);
  const pulse=still?0:smooth((push-.35)/.65);
  const noise=hasBridge&&!still?Math.sin(Math.PI*transition)*.92:0;
  const vars={'--bridge':hasBridge&&!still?1-transition:0,'--bridge-noise':noise,'--bridge-scale':1+noise*.10,'--push':push,'--rep-glow':pulse,'--camera-scale':1+push*.045,'--camera-y':(-push*Math.min(7,stage.clientHeight*.009))+'px','--room-scale':1+push*.034,'--party':.87+.13*Math.cos(cycle*Math.PI*2)};
  for(const [key,value] of Object.entries(vars))e.style.setProperty(key,String(value));
  e.dataset.feedProgress=p.toFixed(3);e.dataset.hussRep=String(rep);e.dataset.hussPush=push.toFixed(3);
  if(!still)rigs.get(e)(push);
  const visible=r.top<stage.clientHeight*.1&&r.bottom>=stage.clientHeight*.7;
  sounds.get(e)(cycle,visible,still);
  const caption=e.querySelector('[data-huss-caption]');
  const text=still||exercise>=.995?'While they were out partying btw.':p<(hasBridge?.26:.14)?'Everybody goes out partying.':exercise<.06?'Except me.':'Except me.';
  if(caption.textContent!==text)caption.textContent=text;
  for(const badge of e.querySelectorAll('[data-rep]')){const n=Number(badge.dataset.rep);badge.dataset.done=String(n<=rep);badge.dataset.current=String(exercise>0&&exercise<1&&n===rep+1)}
 }
 for(const e of thermostats){
  const stage=e.querySelector('.feed-thermo-stage'),p=still?0.42:clamp(-e.getBoundingClientRect().top/Math.max(1,e.offsetHeight-stage.offsetHeight));
  const approach=smooth((p-.06)/.30),retune=smooth((p-.54)/.08),second=smooth((p-.62)/.19);
  const focus=approach*(1-.62*retune)+.62*second;
  const noise=still?0:Math.max(Math.sin(Math.PI*smooth(p/.08)),Math.sin(Math.PI*retune))*.72;
  const swap=p>=.58;
  const scale=still?1:1+focus*1.17;
  const vars={'--thermo-scale':scale,'--thermo-x':0+'px','--thermo-y':(still?0:focus*stage.clientHeight*.025)+'px','--thermo-noise':noise,'--trala-alpha':swap?0:1,'--pat-alpha':swap?1:0};
  for(const [key,value] of Object.entries(vars))e.style.setProperty(key,String(value));
  e.dataset.thermoProgress=p.toFixed(3);e.dataset.thermoFocus=focus.toFixed(3);e.dataset.thermoEvidence=swap?'2':'1';
  const set=(sel,value)=>{const el=e.querySelector(sel);if(el.textContent!==value)el.textContent=value};
  set('[data-thermo-temp]',swap?'17':'21');
  set('[data-thermo-label]',p<.22?'CASE 02 / UNEXPLAINED OBJECT':swap?'EVIDENCE 02 / PATAPIM':'EVIDENCE 01 / TRALALERO');
  set('[data-thermo-question]',p<.22?'What was General Grant doing on the thermostat?':swap?'WHAT WAS PATAPIM DOING ON THE THERMOSTAT?':'WHAT WAS TRALALERO DOING ON THE THERMOSTAT?');
  set('[data-thermo-status]',p<.22?'Investigate the thermostat.':swap?'The temperature has dropped. No explanation.':'An unauthorized shark has been located.');
  for(const badge of e.querySelectorAll('[data-evidence]'))badge.dataset.found=String(Number(badge.dataset.evidence)<=(p<.22?0:swap?2:1));
 }
}
const schedule=()=>{if(!raf)raf=requestAnimationFrame(draw)};
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});window.visualViewport?.addEventListener('resize',schedule,{passive:true});reduce.addEventListener('change',schedule);compact.addEventListener('change',schedule);addEventListener('pageshow',schedule);draw();
