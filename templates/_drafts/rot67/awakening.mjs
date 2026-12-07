// B01 editorial campaign. Only original source cutout + typography + lighting fields.
const stage=document.getElementById('awakening-stage'),runway=stage.closest('.maison-runway'),root=document.documentElement;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,p)=>{const x=clamp((p-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
let frame=0,enabled=false;
function sync(){frame=0;if(!enabled)return;const p=clamp(-runway.getBoundingClientRect().top/Math.max(1,runway.offsetHeight-stage.clientHeight)),paper=smooth(.19,.40,p),blue=smooth(.57,.79,p),dark=smooth(0,.22,p),pivot=smooth(.54,.68,p)*(1-smooth(.68,.81,p));const close=smooth(.77,.91,p),statement=smooth(.79,.92,p);
const vars={'--paper-open':paper,'--blue-open':blue,'--dark-light':dark,'--dark-mask':1-dark,'--hero-scale':mix(.92,1.08,smooth(.32,.57,p)),'--title-shift':(mix(-65,0,smooth(.24,.44,p))+mix(0,-36,smooth(.49,.65,p)))+'px','--paper-shift':(-stage.clientWidth*.065*pivot)+'px','--paper-turn':(-13*pivot)+'deg','--close-scale':mix(.96,1.06,close),'--declaration':statement,'--seam':Math.sin(blue*Math.PI)*.50,'--progress':p,'--rail':smooth(.91,.99,p)};
for(const [k,v] of Object.entries(vars))stage.style.setProperty(k,String(v));
stage.dataset.shot=p.toFixed(4);stage.dataset.paper=paper.toFixed(3);stage.dataset.blue=blue.toFixed(3);stage.dataset.declaration=statement.toFixed(3);stage.dataset.composition=p<.19?'noir':p<.4?'opening':p<.57?'ivory':p<.79?'turn':'cobalt';stage.dataset.firstFrame='true';
}
function schedule(){if(enabled&&!frame)frame=requestAnimationFrame(sync)}
function configure(){enabled=!reduced.matches&&!compact.matches;stage.dataset.renderer=enabled?'editorial':'static';root.classList.toggle('maison-motion',enabled);if(enabled)sync();else{for(const name of ['--paper-open','--blue-open','--paper-shift','--paper-turn','--dark-light','--dark-mask','--hero-scale','--title-shift','--close-scale','--declaration','--seam','--rail'])stage.style.removeProperty(name);stage.dataset.firstFrame='true';stage.dataset.composition='ivory-static';}}
configure();addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});for(const q of [reduced,compact])q.addEventListener('change',configure);addEventListener('pageshow',schedule);
