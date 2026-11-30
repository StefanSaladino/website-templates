import {createClock,smooth,representation} from './clock.mjs?v=A05b';
import {createRenderer} from './photo-fragments.mjs?v=A06d';
function geometry(el){
 const b=el.getBoundingClientRect(),s=getComputedStyle(el),m=new DOMMatrixReadOnly(s.transform);
 return {x:b.left+b.width/2,y:b.top+b.height/2,w:parseFloat(s.width),angle:Math.atan2(m.b,m.a)*180/Math.PI};
}
export function installDissolution(){
 const body=document.body,source=document.querySelector('#product'),target=document.querySelector('#form-product'),form=document.querySelector('.form'),track=document.querySelector('.form-track');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(new URLSearchParams(location.search).get('particles')==='off')return;
 const canvas=document.createElement('canvas');canvas.className='particle-field';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');body.append(canvas);
 let renderer=null,clock=createClock(),frame=0,ready=false,initializing=false,generation=0,anchor=null,lastRep='',thresholdDirty=true,resizeDirty=false,lastProgress='',lastPhase='';
 const set=(name,value)=>{if(body.dataset[name]!==value)body.dataset[name]=value};
 function stats(){const s=renderer.stats();set('particleAllocations',String(s.allocations));set('particleDraws',String(s.draws))}
 const clear=()=>{canvas.hidden=true;lastRep='';lastProgress='';lastPhase='';delete body.dataset.particleWarm;delete body.dataset.particleAllocations;delete body.dataset.particleDraws;delete body.dataset.particlesReady;delete body.dataset.particleRepresentation;delete body.dataset.particleCount;delete body.dataset.particleProgress;delete body.dataset.particlePhase};
 function fallback(){generation++;ready=false;cancelAnimationFrame(frame);frame=0;renderer?.dispose();renderer=null;anchor=null;clock=createClock();clear();body.dataset.particleRenderer='static'}
 function stationary(){
  const q=geometry(target),r=form.getBoundingClientRect();
  // Fixed sticky scene geometry even after a rapid jump beyond the track.
  return {...q,y:q.y-r.top};
 }
 function current(){
  const owner=body.dataset.journeyOwner;
  return geometry(owner==='hero'?source:owner==='transit'?document.querySelector('.journey-product'):target);
 }
 function position(){return .45-track.getBoundingClientRect().top/innerHeight}
 function mix(a,b,t){return Object.fromEntries(['x','y','w','angle'].map(k=>[k,a[k]+(b[k]-a[k])*t]))}
 function draw(state){
  const progress=state.progress.toFixed(5);if(progress!==lastProgress){lastProgress=progress;set('particleProgress',progress)}if(state.phase!==lastPhase){lastPhase=state.phase;set('particlePhase',state.phase)}
  const rep=representation(state.progress);
  if(rep==='particles'){
   if(!anchor)anchor=stationary();
   // Close the final gap to the live shared-element pose after a fast reverse scroll.
   const blend=state.progress>=.18?0:1-smooth(0,.18,state.progress);
   const q=blend===0?anchor:mix(anchor,current(),blend);
   if(!renderer.draw(q,state.progress)){fallback();return}
   if(lastRep!=='particles'){set('particleRepresentation','particles');lastRep='particles';stats()}
  }else{
   if(lastRep!==rep){renderer.clear();set('particleRepresentation',rep);lastRep=rep;stats()}
   if(rep==='photo')anchor=null;
  }
 }
 function tick(){
  frame=0;if(!ready||document.hidden)return;
  if(resizeDirty){resizeDirty=false;renderer.prepare();stats();if(anchor)anchor=stationary();thresholdDirty=true}
  const now=performance.now();let state;
  if(thresholdDirty){thresholdDirty=false;const prev=clock.state();state=clock.observe(position(),now);if(prev.target===0&&state.target===1&&!anchor)anchor=stationary()}
  else state=clock.tick(now);
  draw(state);if(ready&&state.active)queue();
 }
 function queue(){if(!frame&&ready&&!document.hidden)frame=requestAnimationFrame(tick)}
 function observe(){thresholdDirty=true;queue()}
 function resize(){resizeDirty=true;observe()}
 async function init(){
  if(initializing||ready||reduced.matches)return;
  initializing=true;const g=++generation;
  try{
   await source.decode();if(g!==generation||reduced.matches)return;
   renderer=createRenderer(canvas,source);
   // Keep a transparent, already-allocated compositing surface mounted throughout.
   canvas.hidden=false;
   const warmStart=performance.now(),q=geometry(source);
   const warmed=await renderer.warm({x:innerWidth*.5,y:innerHeight*.5,w:q.w,angle:q.angle});
   if(g!==generation||reduced.matches)return;
   if(!warmed){fallback();return}
   renderer.prepare();renderer.clear();
   set('particleWarm',String(Math.round(performance.now()-warmStart)));
   stats();ready=true;set('particleRenderer','webgl2');set('particlesReady','');set('particleCount',String(renderer.count));
   clock=createClock();clock.visibility(!document.hidden,performance.now());observe();
  }catch{fallback()}finally{initializing=false;if(g!==generation&&!ready&&!reduced.matches&&body.dataset.particleRenderer!=='static')init()}
 }
 addEventListener('scroll',observe,{passive:true});addEventListener('resize',resize,{passive:true});
 if(window.visualViewport)visualViewport.addEventListener('resize',resize,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(!ready)return;const state=clock.visibility(!document.hidden,performance.now());if(document.hidden){cancelAnimationFrame(frame);frame=0}else{observe()}});
 reduced.addEventListener('change',()=>{if(reduced.matches)fallback();else init()});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});canvas.addEventListener('webglcontextrestored',init);
 if(reduced.matches)body.dataset.particleRenderer='static';else init();
}
