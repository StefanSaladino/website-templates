import * as THREE from '../vendor/three.module.js';
import {createExhibition,drawExhibition,readEntry,smooth,clamp} from '../exhibition.mjs?v=d053';
const root=document.documentElement,stage=document.getElementById('exhibition-stage'),canvas=document.getElementById('exhibition-canvas'),runway=document.getElementById('performance-runway'),pin=runway.querySelector('.performance-stage'),button=pin.querySelector('.exhibition-pause'),editorial=stage.querySelector('.exhibition-editorial'),study=stage.querySelector('.study-copy'),declaration=pin.querySelector('.performance-declaration'),chapter=pin.querySelector('.performance-chapter');
const prop=(k,v)=>pin.style.setProperty(k,String(v));
function progress(){return clamp(-runway.getBoundingClientRect().top/Math.max(1,runway.offsetHeight-pin.clientHeight))}
function paint(p){
 const intro=1-smooth(.08,.18,p),cue=smooth(.24,.33,p)*(1-smooth(.68,.77,p)),ivory=smooth(.86,.94,p),words=smooth(.945,.985,p);
 prop('--intro-act',intro);prop('--study-act',0);prop('--duet-act',cue*.88);prop('--ivory-act',ivory);prop('--declaration-words',words);prop('--cinema-scrim',cue*.6);prop('--performance-progress',p*100+'%');
 const act=p>=.86?'declaration':p>=.72?'climax':p>=.51?'synchronization':p>=.37?'response':p>=.22?'activation':p>=.10?'anticipation':'installation';
 pin.dataset.act=act;stage.dataset.act=act;stage.dataset.performanceProgress=p.toFixed(4);
 chapter.textContent=({installation:'01 — INSTALLATION',anticipation:'02 — STILLNESS',activation:'03 — ACTIVATION',response:'04 — RESPONSE',synchronization:'05 — PERFORMANCE',climax:'06 — RESOLUTION',declaration:'07 — DECLARATION'})[act];
 editorial.inert=intro<.12;declaration.inert=words<.92;declaration.setAttribute('aria-hidden',String(words<.92));
 const ending=p>=.94&&document.activeElement!==button;button.inert=ending;pin.toggleAttribute('data-ending',ending);stage.dataset.declarationWords=words.toFixed(3);
}
function direction(p,elapsed){
 const still=smooth(.10,.20,p),layerMix=smooth(.17,.23,p)*(1-smooth(.78,.84,p));
 const first=smooth(.22,.29,p)*(1-smooth(.35,.47,p)),second=smooth(.37,.44,p)*(1-smooth(.50,.58,p));
 const sync=smooth(.47,.58,p)*(1-smooth(.75,.84,p));
 const climax=smooth(.65,.73,p)*(1-smooth(.78,.84,p));
 const beat=Math.sin(elapsed*Math.PI*2/2.15),sixBeat=Math.max(0,beat),sevenBeat=Math.max(0,-beat);
 const home=1-still,release=1-smooth(.78,.84,p);
 const lift6=(.046*home*sixBeat+.029*first+.035*sync*sixBeat)*release;
 const lift7=(.046*home*sevenBeat+.029*second+.035*sync*sevenBeat)*release;
 const focus=.637-.035*first+.035*second;
 const ambient=1-.66*still+.40*climax+.66*smooth(.78,.84,p);
 const light6=Math.min(1.18,ambient+.78*first+.60*sync*sixBeat+.18*climax);
 const light7=Math.min(1.18,ambient+.78*second+.60*sync*sevenBeat+.18*climax);
 return {layerMix,studyZoom:1+.09*(first+second),studyFocus:[focus,.49],studyLight:still*(1-layerMix)*.55,studySweep:focus,light6,light7,ambient:Math.min(1,ambient),parallax:(-.008*first+.008*second+.004*sync*beat),arm6:.70*first+.82*sync*sixBeat,arm7:.70*second+.82*sync*sevenBeat,figureLight:Math.min(1,ambient+.40*sync+.18*climax),lifts:[lift6,lift7]};
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
const entry=readEntry();let renderer,ex,raf=0,active=true,paused=false,failed=false,elapsed=entry?.elapsed||0,last=0,arrivalStart=null,arriving=!!entry,previous=-1;
function clearArrival(){root.classList.remove('exhibition-arriving');stage.style.removeProperty('--arrival-dark');stage.style.removeProperty('--arrival-copy');arriving=false;}
function fallback(){failed=true;cancelAnimationFrame(raf);raf=0;clearArrival();stage.dataset.renderer='static';root.classList.remove('performance-motion');editorial.inert=false;button.inert=false;pin.removeAttribute('data-ending');declaration.inert=false;declaration.removeAttribute('aria-hidden');pin.removeAttribute('style');button.hidden=true;ex?.dispose();renderer?.dispose()}
function schedule(){if(!raf&&active&&!document.hidden&&!failed&&ex&&!reduced.matches&&!compact.matches)raf=requestAnimationFrame(draw)}
function draw(now){raf=0;if(failed||!ex||!active||document.hidden)return;
 if(arrivalStart===null)arrivalStart=now;
 const dt=last?Math.min(.1,(now-last)/1000):0;last=now;if(!paused)elapsed+=dt;
 const t=arriving?clamp((now-arrivalStart)/1100):1,push=1-smooth(.08,1,t);
 if(arriving){stage.style.setProperty('--arrival-dark',String(1-smooth(0,.38,t)));stage.style.setProperty('--arrival-copy',String(smooth(.55,1,t)));if(t>=1){clearArrival();stage.dataset.arrival='complete'}}
 const p=arriving?0:progress();if(Math.abs(p-previous)>.00005){paint(p);previous=p}
 const shot=direction(p,elapsed),portraitFit=stage.clientWidth<701?smooth(.10,.22,p):0;
 const [six,seven]=drawExhibition(renderer,ex,{aspect:stage.clientWidth/stage.clientHeight,mobile:stage.clientWidth<701,push,elapsed,portraitFit,...shot});
 stage.dataset.portraitFit=portraitFit.toFixed(3);stage.dataset.studyZoom=shot.studyZoom.toFixed(3);stage.dataset.layerMix=shot.layerMix.toFixed(3);stage.dataset.light6=shot.light6.toFixed(3);stage.dataset.light7=shot.light7.toFixed(3);stage.dataset.arm6=shot.arm6.toFixed(3);stage.dataset.arm7=shot.arm7.toFixed(3);
 stage.dataset.entryPush=push.toFixed(3);stage.dataset.lift6=six.toFixed(4);stage.dataset.lift7=seven.toFixed(4);
 if((!paused&&p<.94)||arriving)schedule();
}
function size(){if(!renderer||failed)return;renderer.setSize(stage.clientWidth,stage.clientHeight,false);schedule()}
button.addEventListener('click',()=>{paused=!paused;button.setAttribute('aria-pressed',String(paused));button.textContent=paused?'Play motion':'Pause motion';last=0;schedule()});
async function init(){if(reduced.matches||compact.matches){fallback();return}
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<701?1.55:1.85));renderer.outputColorSpace=THREE.SRGBColorSpace;
 ex=await createExhibition(renderer,{layered:true});if(reduced.matches||compact.matches){fallback();return}
 root.classList.add('performance-motion');renderer.setSize(stage.clientWidth,stage.clientHeight,false);stage.dataset.renderer='webgl';stage.dataset.layered='true';stage.dataset.arrival=arriving?'matched':'direct';button.hidden=false;
 if(arriving){root.classList.add('exhibition-arriving');stage.style.setProperty('--arrival-dark','1');stage.style.setProperty('--arrival-copy','0')}
 draw(performance.now());if(!arriving)clearArrival();
 new IntersectionObserver(([e])=>{active=e.isIntersecting;last=0;if(active)schedule();else{cancelAnimationFrame(raf);raf=0}}).observe(runway);
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});addEventListener('scroll',schedule,{passive:true});addEventListener('resize',size,{passive:true});document.addEventListener('visibilitychange',()=>{last=0;schedule()});for(const q of [reduced,compact])q.addEventListener('change',()=>{if(q.matches)fallback();else if(!reduced.matches&&!compact.matches)location.reload()});init().catch(fallback);
