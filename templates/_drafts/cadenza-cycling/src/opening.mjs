import {installSpeed} from './speed.mjs?v=C05';
import {clamp,ease,iris,wheelFromRect} from './motion.mjs?v=C04';
const body=document.body,track=document.querySelector('.ride-track'),stage=document.querySelector('.ride-stage'),hero=document.querySelector('.hero'),img=document.querySelector('#bike'),road=document.querySelector('.road'),roadImage=road.querySelector('img'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let frame=0,ready=false,initializing=false,anchor=null,lastState='';
const speed=installSpeed({stage,track,roadImage,reduced});
const fixed=(n)=>n.toFixed(3)+'px';
function set(el,key,value){if(el.style.getPropertyValue(key)!==value)el.style.setProperty(key,value)}
function state(value){if(lastState===value)return;lastState=value;body.dataset.portalState=value;hero.inert=value==='road';road.inert=value!=='road';if(value==='road'){hero.setAttribute('aria-hidden','true');road.removeAttribute('aria-hidden')}else{hero.removeAttribute('aria-hidden');road.setAttribute('aria-hidden','true')}}
function reset(){speed.stop();ready=false;cancelAnimationFrame(frame);frame=0;delete body.dataset.portalReady;delete body.dataset.portalState;delete body.dataset.portalProgress;lastState='';hero.inert=false;road.inert=false;hero.removeAttribute('aria-hidden');road.removeAttribute('aria-hidden');anchor?.remove();anchor=null;road.id='road';for(const k of ['--bike-x','--bike-scale'])img.style.removeProperty(k);for(const k of ['--iris-r','--iris-x','--iris-y','--iris-opacity','--road-copy','--road-offset'])road.style.removeProperty(k)}
function paint(){
 frame=0;if(!ready||reduced.matches||document.hidden)return;
 const bounds=stage.getBoundingClientRect(),h=stage.clientHeight,w=stage.clientWidth;
 if(!h||!w)return;
 const travel=clamp(-track.getBoundingClientRect().top/h,0,1.1),p=clamp((travel-.08)/.91);
 // Move the photographic plate as a rigid camera move, not a fabricated spinning wheel.
 const camera=ease(clamp(travel/.65));set(img,'--bike-x',fixed(-camera*Math.min(34,w*.035)));set(img,'--bike-scale',(1+camera*.095).toFixed(5));
 const rect=img.getBoundingClientRect(),wheel=wheelFromRect({left:rect.left-bounds.left,top:rect.top-bounds.top,width:rect.width,height:rect.height},{width:img.naturalWidth,height:img.naturalHeight});
 const q=iris(wheel,{w,h},p);
 set(road,'--iris-x',fixed(q.x));set(road,'--iris-y',fixed(q.y));set(road,'--iris-r',fixed(q.r));set(road,'--iris-opacity',String(ease(clamp(p/.12))));
 const text=ease(clamp((p-.66)/.30));set(road,'--road-copy',String(text));set(road,'--road-offset',fixed((1-text)*20));
 body.dataset.portalProgress=p.toFixed(5);body.dataset.cameraProgress=camera.toFixed(5);
 state(p>=1?'road':p>0?'iris':'bicycle');speed.observe();
}
function queue(){if(ready&&!frame)frame=requestAnimationFrame(paint)}
async function init(){
 if(initializing||ready||reduced.matches)return;initializing=true;
 try{await Promise.all([img.decode(),roadImage.decode()]);if(reduced.matches)return;
  const hash=location.hash;road.id='road-scene';anchor=document.createElement('span');anchor.id='road';anchor.className='road-anchor';anchor.setAttribute('aria-hidden','true');track.append(anchor);body.dataset.portalReady='';ready=true;paint();
  if(hash==='#road')anchor.scrollIntoView();speed.init();
 }catch{reset()}finally{initializing=false}
}
addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});window.visualViewport?.addEventListener('resize',queue,{passive:true});document.addEventListener('visibilitychange',queue);reduced.addEventListener('change',()=>{if(reduced.matches)reset();else init()});
init();

import {installEditorial} from './editorial.mjs?v=C06';
installEditorial();
