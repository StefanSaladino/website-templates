import {speedPosition} from './road-runway.mjs?v=C06c';
import {MAX_ZOOM} from './road-lens.mjs?v=C06b';
import {createSpeedClock} from './motion.mjs?v=C04';
import {createSpeedRenderer} from './speed-renderer.mjs?v=C06b';
// Thresholds are deliberately separate from wheel geometry. Scroll supplies events only.
export function installSpeed({stage,track,roadImage,reduced}){
 const body=document.body,canvas=document.createElement('canvas');canvas.className='speed-field';canvas.setAttribute('aria-hidden','true');roadImage.after(canvas);
 let renderer=null,clock=createSpeedClock(),ready=false,frame=0,generation=0,initializing=false,dirty=false,position=0;
 const write=(k,v)=>{if(body.dataset[k]!==v)body.dataset[k]=v};
 const active=v=>{canvas.toggleAttribute('data-active',v)};
 function stop(){generation++;ready=false;cancelAnimationFrame(frame);frame=0;active(false);renderer?.dispose();renderer=null;clock=createSpeedClock();delete body.dataset.speedReady;delete body.dataset.speedWarm;delete body.dataset.speedProgress;delete body.dataset.speedPhase;delete body.dataset.speedAllocations;roadImage.style.removeProperty('--road-zoom');roadImage.style.removeProperty('transform-origin');write('speedRenderer','static')}
 function threshold(){const h=stage.clientHeight||1;return speedPosition(-track.getBoundingClientRect().top/h)}
 function update(s){
  write('speedProgress',s.p.toFixed(5));write('speedPhase',s.phase);
  // The DOM photograph takes ownership at both endpoints with the same lens framing.
  if(s.p>0&&s.p<1){if(!renderer.draw(s.p)){stop();return}active(true)}else{roadImage.style.setProperty('--road-zoom',s.p===1?String(MAX_ZOOM):'1');active(false)}
 }
 function queue(){if(ready&&!frame&&!document.hidden)frame=requestAnimationFrame(tick)}
 function tick(){frame=0;if(!ready||document.hidden)return;if(dirty){dirty=false;renderer.prepare();write('speedAllocations',String(renderer.stats().allocations))}
  const s=clock.observe(position,performance.now());update(s);if(ready&&s.active)queue()}
 function observe(){position=threshold();queue()}
 async function init(){
  if(initializing||ready||reduced.matches||new URLSearchParams(location.search).get('speed')==='off')return;
  initializing=true;const g=++generation;
  try{await roadImage.decode();if(g!==generation||reduced.matches)return;
   const candidate=createSpeedRenderer(canvas,roadImage,stage);renderer=candidate;const t=performance.now(),warm=await candidate.warm();
   if(g!==generation||reduced.matches)return;
   if(!warm){stop();return}
   ready=true;write('speedRenderer','webgl2');write('speedWarm',String(Math.round(performance.now()-t)));write('speedAllocations',String(renderer.stats().allocations));write('speedReady','');
   clock.visibility(!document.hidden,performance.now());observe();
  }catch{stop()}finally{initializing=false;if(g!==generation&&!reduced.matches&&body.hasAttribute('data-portal-ready')&&body.dataset.speedRenderer!=='static')init()}
 }
 function resize(){dirty=true;observe()}
 addEventListener('resize',resize,{passive:true});window.visualViewport?.addEventListener('resize',resize,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(!ready)return;clock.visibility(!document.hidden,performance.now());if(document.hidden){cancelAnimationFrame(frame);frame=0}else observe()});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop()});canvas.addEventListener('webglcontextrestored',()=>{if(body.hasAttribute('data-portal-ready'))init()});
 return {init,stop,observe};
}
