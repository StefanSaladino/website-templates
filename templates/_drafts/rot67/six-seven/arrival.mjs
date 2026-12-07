import * as THREE from '../vendor/three.module.js';
import {createExhibition,drawExhibition,readEntry,smooth,clamp} from '../exhibition.mjs?v=d05a';
const root=document.documentElement,stage=document.getElementById('exhibition-stage'),canvas=document.getElementById('exhibition-canvas'),button=stage.querySelector('.exhibition-pause');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
const entry=readEntry();let renderer,ex,raf=0,active=true,paused=false,failed=false,elapsed=entry?.elapsed||0,last=0,arrivalStart=null,arriving=!!entry;
function clearArrival(){root.classList.remove('exhibition-arriving');stage.style.removeProperty('--arrival-dark');stage.style.removeProperty('--arrival-copy');arriving=false;}
function fallback(){failed=true;cancelAnimationFrame(raf);raf=0;clearArrival();stage.dataset.renderer='static';button.hidden=true;ex?.dispose();renderer?.dispose()}
function schedule(){if(!raf&&active&&!document.hidden&&!failed&&ex&&!reduced.matches&&!compact.matches)raf=requestAnimationFrame(draw)}
function draw(now){raf=0;if(failed||!ex||!active||document.hidden)return;
 if(arrivalStart===null)arrivalStart=now;
 const dt=last?Math.min(.1,(now-last)/1000):0;last=now;if(!paused)elapsed+=dt;
 const t=arriving?clamp((now-arrivalStart)/1100):1,push=1-smooth(.08,1,t);
 if(arriving){stage.style.setProperty('--arrival-dark',String(1-smooth(0,.38,t)));stage.style.setProperty('--arrival-copy',String(smooth(.55,1,t)));if(t>=1){clearArrival();stage.dataset.arrival='complete'}}
 const [six,seven]=drawExhibition(renderer,ex,{aspect:stage.clientWidth/stage.clientHeight,mobile:stage.clientWidth<701,push,elapsed});
 stage.dataset.entryPush=push.toFixed(3);stage.dataset.lift6=six.toFixed(4);stage.dataset.lift7=seven.toFixed(4);
 if(!paused||arriving)schedule();
}
function size(){if(!renderer||failed)return;renderer.setSize(stage.clientWidth,stage.clientHeight,false);schedule()}
button.addEventListener('click',()=>{paused=!paused;button.setAttribute('aria-pressed',String(paused));button.textContent=paused?'Play motion':'Pause motion';last=0;schedule()});
async function init(){if(reduced.matches||compact.matches){fallback();return}
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<701?1.55:1.85));renderer.outputColorSpace=THREE.SRGBColorSpace;
 ex=await createExhibition(renderer);if(reduced.matches||compact.matches){fallback();return}
 renderer.setSize(stage.clientWidth,stage.clientHeight,false);stage.dataset.renderer='webgl';stage.dataset.arrival=arriving?'matched':'direct';button.hidden=false;
 if(arriving){root.classList.add('exhibition-arriving');stage.style.setProperty('--arrival-dark','1');stage.style.setProperty('--arrival-copy','0')}
 draw(performance.now());if(!arriving)clearArrival();
 new IntersectionObserver(([e])=>{active=e.isIntersecting;last=0;if(active)schedule();else{cancelAnimationFrame(raf);raf=0}}).observe(stage);
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});addEventListener('resize',size,{passive:true});document.addEventListener('visibilitychange',()=>{last=0;schedule()});for(const q of [reduced,compact])q.addEventListener('change',()=>{if(q.matches)fallback();else if(!reduced.matches&&!compact.matches)location.reload()});init().catch(fallback);
