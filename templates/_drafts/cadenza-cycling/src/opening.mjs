import {roadParallax} from './road-runway.mjs?v=C06c';
import {installSpeed} from './speed.mjs?v=C06c';
import {clamp,ease,wheelJourney} from './motion.mjs?v=C06a';
const body=document.body,track=document.querySelector('.ride-track'),stage=document.querySelector('.ride-stage'),hero=document.querySelector('.hero'),img=document.querySelector('#bike'),road=document.querySelector('.road'),roadImage=road.querySelector('img'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let frame=0,ready=false,initializing=false,anchor=null,lastState='';
const speed=installSpeed({stage,track,roadImage,reduced});
const cameraLayer=document.createElement('div');cameraLayer.className='wheel-camera';cameraLayer.setAttribute('aria-hidden','true');const cameraPhoto=new Image();cameraPhoto.alt='';cameraPhoto.src=img.getAttribute('src');cameraLayer.append(cameraPhoto);stage.insertBefore(cameraLayer,road);
const fixed=(n)=>n.toFixed(3)+'px';
function set(el,key,value){if(el.style.getPropertyValue(key)!==value)el.style.setProperty(key,value)}
function state(value){if(lastState===value)return;lastState=value;body.dataset.portalState=value;hero.inert=value==='road';road.inert=value!=='road';if(value==='road'){hero.setAttribute('aria-hidden','true');road.removeAttribute('aria-hidden')}else{hero.removeAttribute('aria-hidden');road.setAttribute('aria-hidden','true')}}
function reset(){speed.stop();delete body.dataset.wheelCamera;hero.style.removeProperty('--hero-copy');ready=false;cancelAnimationFrame(frame);frame=0;delete body.dataset.portalReady;delete body.dataset.portalState;delete body.dataset.portalProgress;lastState='';hero.inert=false;road.inert=false;hero.removeAttribute('aria-hidden');road.removeAttribute('aria-hidden');anchor?.remove();anchor=null;road.id='road';for(const k of ['--bike-x','--bike-scale'])img.style.removeProperty(k);for(const k of ['--iris-r','--iris-x','--iris-y','--iris-opacity','--road-copy','--road-offset','--road-parallax'])road.style.removeProperty(k)}
function paint(){
 frame=0;if(!ready||reduced.matches||document.hidden)return;
 const bounds=stage.getBoundingClientRect(),h=stage.clientHeight,w=stage.clientWidth;
 if(!h||!w)return;
 const rawTravel=-track.getBoundingClientRect().top/h,travel=clamp(rawTravel,0,1.1),p=clamp((travel-.08)/.91);
 set(road,'--road-parallax',fixed(body.hasAttribute('data-speed-ready')?roadParallax(rawTravel):0));
 // The initial photo is untransformed. Its decoded duplicate becomes a rigid camera plate.
 const rect=img.getBoundingClientRect(),q=wheelJourney({left:rect.left-bounds.left,top:rect.top-bounds.top,width:rect.width,height:rect.height},{width:img.naturalWidth,height:img.naturalHeight},{w,h},p);
 const show=p>0&&p<1;
 if(show){
  set(cameraPhoto,'width',fixed(q.width));
  set(cameraPhoto,'transform','translate3d('+fixed(q.left)+','+fixed(q.top)+',0) scale('+q.scale.toFixed(6)+')');
 }
 body.toggleAttribute('data-wheel-camera',show);
 set(hero,'--hero-copy',String(q.copy));
 set(road,'--iris-x',fixed(q.x));set(road,'--iris-y',fixed(q.y));set(road,'--iris-r',fixed(q.r));set(road,'--iris-opacity',String(q.opacity));
 const text=ease(clamp((p-.83)/.17));set(road,'--road-copy',String(text));set(road,'--road-offset',fixed((1-text)*18));
 body.dataset.portalProgress=p.toFixed(5);body.dataset.cameraProgress=p.toFixed(5);body.dataset.cameraScale=q.scale.toFixed(5);
 state(p>=1?'road':p>0?'iris':'bicycle');speed.observe();
}
function queue(){if(ready&&!frame)frame=requestAnimationFrame(paint)}
async function init(){
 if(initializing||ready||reduced.matches)return;initializing=true;
 try{await Promise.all([img.decode(),cameraPhoto.decode(),roadImage.decode()]);if(reduced.matches)return;
  const hash=location.hash;road.id='road-scene';anchor=document.createElement('span');anchor.id='road';anchor.className='road-anchor';anchor.setAttribute('aria-hidden','true');track.append(anchor);body.dataset.portalReady='';ready=true;paint();
  if(hash==='#road')anchor.scrollIntoView();speed.init();
 }catch{reset()}finally{initializing=false}
}
addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});window.visualViewport?.addEventListener('resize',queue,{passive:true});document.addEventListener('visibilitychange',queue);reduced.addEventListener('change',()=>{if(reduced.matches)reset();else init()});
init();

import {installEditorial} from './editorial.mjs?v=C06';
installEditorial();
