import * as THREE from '../vendor/three.module.js';
import {createExhibition,drawExhibition,readEntry,smooth,clamp} from '../exhibition.mjs?v=d05c';
const root=document.documentElement,stage=document.getElementById('exhibition-stage'),canvas=document.getElementById('exhibition-canvas'),runway=document.getElementById('performance-runway'),pin=runway.querySelector('.performance-stage'),button=pin.querySelector('.exhibition-pause'),editorial=stage.querySelector('.exhibition-editorial'),study=stage.querySelector('.study-copy'),declaration=pin.querySelector('.performance-declaration'),chapter=pin.querySelector('.performance-chapter');
const lerp=(a,b,t)=>a+(b-a)*t,prop=(k,v)=>pin.style.setProperty(k,String(v));
const frames=[[0,1,.637,.49,0,.2,1],[.15,1,.637,.49,0,.3,1],[.27,1.82,.47,.43,.68,.4,.62],[.38,1.82,.47,.43,.68,.93,.62],[.51,1.82,.78,.40,.68,.4,.62],[.60,1.82,.78,.40,.68,.93,.62],[.72,1.02,.637,.49,.30,.55,1],[.82,1.02,.637,.49,.36,.85,1],[.90,1.02,.637,.49,.48,1,.85],[1,1.02,.637,.49,.48,1,.85]];
function score(p){let i=0;while(i<frames.length-2&&p>frames[i+1][0])i++;const f=frames[i],n=frames[i+1],q=smooth(f[0],n[0],p);return f.slice(1).map((v,j)=>lerp(v,n[j+1],q))}
function progress(){return clamp(-runway.getBoundingClientRect().top/Math.max(1,runway.offsetHeight-pin.clientHeight))}
function paint(p){
 const intro=1-smooth(.12,.24,p),six=smooth(.20,.29,p)*(1-smooth(.39,.45,p)),seven=smooth(.44,.51,p)*(1-smooth(.61,.68,p)),duet=smooth(.66,.74,p)*(1-smooth(.84,.91,p)),ivory=smooth(.855,.94,p),declarationWords=smooth(.945,.985,p);
 prop('--intro-act',intro);prop('--study-act',Math.max(six,seven));prop('--study-shift',((1-Math.max(six,seven))*24)+'px');prop('--duet-act',duet);prop('--ivory-act',ivory);prop('--declaration-words',declarationWords);prop('--cinema-scrim',Math.max(six,seven,duet));prop('--performance-progress',p*100+'%');
 const isSeven=p>=.425,number=isSeven?'7':'6';
 if(pin.dataset.study!==number){study.querySelector('.study-index').textContent=isSeven?'FORM / 07':'FORM / 06';study.querySelector('.study-word').textContent=isSeven?'Seven.':'Six.';study.querySelector('.study-description').textContent=isSeven?'A study in distinction.':'A study in proportion.';pin.dataset.study=number}
 pin.dataset.act=p>=.89?'declaration':p>=.66?'performance':p>=.20?'studies':'installation';chapter.textContent=({installation:'01 / 04 — INSTALLATION',studies:'02 / 04 — STUDIES',performance:'03 / 04 — PERFORMANCE',declaration:'04 / 04 — DECLARATION'})[pin.dataset.act];
 stage.dataset.performanceProgress=p.toFixed(4);stage.dataset.act=pin.dataset.act;
 editorial.inert=intro<.12;declaration.inert=declarationWords<.92;declaration.setAttribute('aria-hidden',String(declarationWords<.92));
 const ending=p>=.94&&document.activeElement!==button;button.inert=ending;pin.toggleAttribute('data-ending',ending);stage.dataset.declarationWords=declarationWords.toFixed(3);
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
 const [studyZoom,fx,fy,studyLight,studySweep,motionScale]=score(p),portraitFit=stage.clientWidth<701?smooth(.07,.21,p):0;
 const [six,seven]=drawExhibition(renderer,ex,{aspect:stage.clientWidth/stage.clientHeight,mobile:stage.clientWidth<701,push,elapsed,studyZoom,studyFocus:[fx,fy],studyLight,studySweep,motionScale,portraitFit});
 stage.dataset.portraitFit=portraitFit.toFixed(3);
 stage.dataset.studyZoom=studyZoom.toFixed(3);stage.dataset.studyFocus=fx.toFixed(3);stage.dataset.studyLight=studyLight.toFixed(3);
 stage.dataset.entryPush=push.toFixed(3);stage.dataset.lift6=six.toFixed(4);stage.dataset.lift7=seven.toFixed(4);
 if((!paused&&p<.94)||arriving)schedule();
}
function size(){if(!renderer||failed)return;renderer.setSize(stage.clientWidth,stage.clientHeight,false);schedule()}
button.addEventListener('click',()=>{paused=!paused;button.setAttribute('aria-pressed',String(paused));button.textContent=paused?'Play motion':'Pause motion';last=0;schedule()});
async function init(){if(reduced.matches||compact.matches){fallback();return}
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<701?1.55:1.85));renderer.outputColorSpace=THREE.SRGBColorSpace;
 ex=await createExhibition(renderer);if(reduced.matches||compact.matches){fallback();return}
 root.classList.add('performance-motion');renderer.setSize(stage.clientWidth,stage.clientHeight,false);stage.dataset.renderer='webgl';stage.dataset.arrival=arriving?'matched':'direct';button.hidden=false;
 if(arriving){root.classList.add('exhibition-arriving');stage.style.setProperty('--arrival-dark','1');stage.style.setProperty('--arrival-copy','0')}
 draw(performance.now());if(!arriving)clearArrival();
 new IntersectionObserver(([e])=>{active=e.isIntersecting;last=0;if(active)schedule();else{cancelAnimationFrame(raf);raf=0}}).observe(runway);
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});addEventListener('scroll',schedule,{passive:true});addEventListener('resize',size,{passive:true});document.addEventListener('visibilitychange',()=>{last=0;schedule()});for(const q of [reduced,compact])q.addEventListener('change',()=>{if(q.matches)fallback();else if(!reduced.matches&&!compact.matches)location.reload()});init().catch(fallback);
