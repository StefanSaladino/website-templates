import {createClock,smooth,representation,DOWN,UP} from './clock.mjs?v=A05';
import {createRenderer} from './photo-fragments.mjs?v=A05';
const clamp=(v)=>Math.max(0,Math.min(1,v));
function geometry(el){
 const b=el.getBoundingClientRect(),s=getComputedStyle(el),m=new DOMMatrixReadOnly(s.transform);
 return {x:b.left+b.width/2,y:b.top+b.height/2,w:parseFloat(s.width),angle:Math.atan2(m.b,m.a)*180/Math.PI};
}
export function installDissolution(){
 const body=document.body,source=document.querySelector('#product'),target=document.querySelector('#form-product'),form=document.querySelector('.form'),track=document.querySelector('.form-track');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(new URLSearchParams(location.search).get('particles')==='off')return;
 const canvas=document.createElement('canvas');canvas.className='particle-field';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');body.append(canvas);
 let renderer=null,clock=createClock(),frame=0,ready=false,initializing=false,generation=0,anchor=null;
 const clear=()=>{canvas.hidden=true;delete body.dataset.particlesReady;delete body.dataset.particleRepresentation;delete body.dataset.particleCount;delete body.dataset.particleProgress;delete body.dataset.particlePhase};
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
  body.dataset.particleProgress=state.progress.toFixed(5);body.dataset.particlePhase=state.phase;
  const rep=representation(state.progress);
  if(rep==='particles'){
   if(!anchor)anchor=stationary();
   // Close the final gap to the live shared-element pose after a fast reverse scroll.
   const blend=1-smooth(0,.18,state.progress);
   const q=mix(anchor,current(),blend);
   if(!renderer.draw(q,state.progress)){fallback();return}
   canvas.hidden=false;body.dataset.particleRepresentation='particles';
  }else{
   canvas.hidden=true;body.dataset.particleRepresentation=rep;
   if(rep==='photo')anchor=null;
  }
 }
 function tick(now){frame=0;if(!ready||document.hidden)return;const state=clock.tick(now);draw(state);if(ready&&state.active)queue()}
 function queue(){if(!frame&&ready&&!document.hidden)frame=requestAnimationFrame(tick)}
 function observe(){
  if(!ready)return;const prev=clock.state(),state=clock.observe(position(),performance.now());
  if(prev.target===0&&state.target===1&&!anchor)anchor=stationary();
  if(!document.hidden){draw(state);if(state.active)queue()}
 }
 function resize(){if(!ready)return;if(anchor)anchor=stationary();observe()}
 async function init(){
  if(initializing||ready||reduced.matches)return;
  initializing=true;const g=++generation;
  try{
   await source.decode();if(g!==generation||reduced.matches)return;
   renderer=createRenderer(canvas,source);ready=true;body.dataset.particleRenderer='webgl2';body.dataset.particlesReady='';body.dataset.particleCount=String(renderer.count);
   clock=createClock();clock.visibility(!document.hidden,performance.now());observe();
  }catch{fallback()}finally{initializing=false;if(g!==generation&&!ready&&!reduced.matches&&body.dataset.particleRenderer!=='static')init()}
 }
 addEventListener('scroll',observe,{passive:true});addEventListener('resize',resize,{passive:true});
 if(window.visualViewport)visualViewport.addEventListener('resize',resize,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(!ready)return;const state=clock.visibility(!document.hidden,performance.now());if(document.hidden){cancelAnimationFrame(frame);frame=0}else{draw(state);observe()}});
 reduced.addEventListener('change',()=>{if(reduced.matches)fallback();else init()});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});canvas.addEventListener('webglcontextrestored',init);
 if(reduced.matches)body.dataset.particleRenderer='static';else init();
}
