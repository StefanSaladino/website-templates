import {VIEWS, resolve, adjacent} from './views.mjs';
import {projectPoint} from './geometry.mjs';
import {createPhotoDetail} from './photo-detail.mjs';
const $=id=>document.getElementById(id),frames=[$('frame-a'),$('frame-b')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
const visual=$('visual'),title=$('view-title'),index=$('view-index'),overview=$('overview');
const valid=new Set(VIEWS.map(v=>v.id));
const hotspots=$('hotspots');
function renderHotspots(){
 const frame=frames[slot];
 const focused=hotspots.contains(document.activeElement)?document.activeElement.dataset.view:null;
 hotspots.replaceChildren();
 if(busy||opened||!frame.naturalWidth||visual.dataset.ready!=='true'){hotspots.hidden=true;return;}
 const rect=frame.getBoundingClientRect(),box=visual.getBoundingClientRect(),style=getComputedStyle(frame);
 const pos=style.objectPosition.split(/\s+/).map(v=>v.endsWith('%')?parseFloat(v)/100:.5);
 for(const anchor of current.hotspots){
  const point=projectPoint(anchor,rect.width,rect.height,frame.naturalWidth,frame.naturalHeight,style.objectFit,pos[0],pos[1]);
  if(!point)continue;
  const x=rect.left-box.left+point.x,y=rect.top-box.top+point.y;
  if(x<26||x>box.width-26||y<70||y>box.height-48)continue;
  const b=document.createElement('button');b.type='button';b.className='hotspot';b.dataset.view=anchor.target;b.style.left=x+'px';b.style.top=y+'px';b.setAttribute('aria-label',anchor.label);
  const marker=document.createElement('span');marker.className='hotspot-mark';marker.setAttribute('aria-hidden','true');marker.textContent='›';
  const label=document.createElement('span');label.className='hotspot-label';label.textContent=anchor.label;
 if(x<100)b.classList.add('label-right');else if(x>box.width-100)b.classList.add('label-left');
  b.append(marker,label);b.addEventListener('click',()=>request(anchor.target,{record:true,focus:true,origin:b,anchor}));hotspots.append(b);
 }
 hotspots.hidden=!hotspots.childElementCount;
 if(focused&&!hotspots.hidden){const target=[...hotspots.children].find(b=>b.dataset.view===focused);if(target)target.focus({preventScroll:true});}
}

let current=VIEWS[0],slot=0,historyTrail=[],busy=false,opened=false,queued=null,activeRequest=null,routeRevision=0;
const hash=()=>location.hash.slice(1);
const viewHash=()=>valid.has(hash())?hash():null;
const focusTitle=()=>{title.tabIndex=-1;title.focus({preventScroll:true});};
function render(){
 const focused=document.activeElement,focusView=focused?.dataset?.view,focusIndex=focused?.closest('#index-list');
 title.textContent=current.title;
 $('view-subtitle').textContent=current.subtitle;$('back').disabled=!historyTrail.length;
 const next=current.hotspots[0]?.target||({exterior:'porch',hearth:'living'}[current.id]);
 const destinations=adjacent(current.id).sort((a,b)=>Number(b.id===next)-Number(a.id===next));
 $('neighbors').replaceChildren(...destinations.map(v=>makeButton(v,false,v.id===next)));
 $('index-list').replaceChildren(...VIEWS.map(v=>makeButton(v,true)));
 frames[slot].alt='Edith Farnsworth House — '+current.title+' — Victor Grigas';
 visual.dataset.view=current.id;document.title='DIMORA — '+current.title;
 if(focusView){const target=(focusIndex?$('index-list'):$('neighbors')).querySelector('[data-view="'+focusView+'"]');if(target&&!target.closest('[hidden]'))target.focus({preventScroll:true});}
}
function makeButton(v,inIndex,primary=false){
 const b=document.createElement('button');b.type='button';b.dataset.view=v.id;
 const label=document.createElement('span');label.textContent=v.title;b.append(label);
 if(primary)b.classList.add('primary-destination');
 if(inIndex&&v.id===current.id)b.setAttribute('aria-current','true');
 b.addEventListener('click',()=>{const origin=inIndex?overview:b;closeIndex(false);request(v.id,{record:true,focus:true,origin});});
 return b;
}
const indexBackground=[$('controls'),document.querySelector('.masthead'),document.querySelector('.skip'),document.querySelector('.view-caption'),document.querySelector('.site-footer'),$('visual')];
function closeIndex(restore=true){
 if(!opened)return;opened=false;index.hidden=true;overview.setAttribute('aria-expanded','false');
 for(const el of indexBackground)el.inert=false;
 renderHotspots();if(restore)overview.focus({preventScroll:true});
}
function openIndex(){
 if(opened)return;opened=true;index.hidden=false;overview.setAttribute('aria-expanded','true');
 for(const el of indexBackground)el.inert=true;renderHotspots();$('close-index').focus({preventScroll:true});
}
function setBusy(value){busy=value;visual.dataset.busy=String(value);detail.setAvailable(!value&&visual.dataset.ready==='true');renderHotspots();}
function failure(req){
 $('error').hidden=false;
 if(req.route&&req.revision===routeRevision)history.replaceState({view:current.id},'','#'+current.id);
 if(req.focus){const target=req.origin;if(target?.isConnected&&!target.closest('[hidden],[inert]'))target.focus({preventScroll:true});else overview.focus({preventScroll:true});}
}
function updateHistory(req,from,next){
 if(req.revision!==routeRevision)return;
 if(req.record&&from.id!==next.id){
  if(req.back)historyTrail.pop();else historyTrail.push(from.id);
  history.pushState({view:next.id},'','#'+next.id);
 }else if(req.replace)history.replaceState({view:next.id},'','#'+next.id);
}
async function perform(req){
 const next=resolve(req.id),from=current;
 $('error').hidden=true;
 if(next.id===current.id){updateHistory(req,from,next);if(req.focus)focusTitle();return;}
 const outgoing=frames[slot],incoming=frames[1-slot];
 // Decode the actual incoming image while the committed image remains visible.
 // A failed image never removes or obscures the committed photograph.
 incoming.hidden=true;incoming.className='frame'+(next.portrait?' is-portrait':'');incoming.alt='';incoming.dataset.view=next.id;incoming.src=next.src;
 try{await incoming.decode();}catch{failure(req);return;}
 incoming.hidden=false;
 const anchor=req.anchor||from.hotspots.find(h=>h.target===next.id);
 const center=anchor?((anchor.x*100)+'% '+(anchor.y*100)+'%'):'50% 50%';
 outgoing.style.transformOrigin=center;incoming.style.transformOrigin='50% 50%';
 if(!reduced.matches)incoming.classList.add('is-arriving');
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 incoming.classList.add('is-incoming');
 if(!reduced.matches){outgoing.classList.add('is-leaving');incoming.classList.remove('is-arriving');}
 if(!reduced.matches)await new Promise(r=>setTimeout(r,690));
 outgoing.hidden=true;outgoing.className='frame';outgoing.alt='';outgoing.style.removeProperty('transform-origin');
 incoming.className='frame is-current'+(next.portrait?' is-portrait':'');incoming.style.removeProperty('transform-origin');slot=1-slot;
 updateHistory(req,from,next);
 current=next;render();visual.dataset.ready='true';$('status').textContent=next.title;
 if(req.focus&&!queued)focusTitle();
}
function request(id,opts={}){
 const req={id:resolve(id).id,revision:routeRevision,...opts};
 if(activeRequest){if(activeRequest.id===req.id&&!queued&&activeRequest.revision===req.revision)return;queued=req;return;}
 activeRequest=req;setBusy(true);
 perform(req).finally(()=>{activeRequest=null;setBusy(false);if(queued){const next=queued;queued=null;request(next.id,next);}});
}
function followRoute(){
 const id=viewHash();if(!id)return;
 // popstate and hashchange can describe the same navigation.
 if((activeRequest?.route&&activeRequest.id===id&&activeRequest.revision===routeRevision)||(queued?.route&&queued.id===id&&queued.revision===routeRevision))return;
 if(!busy&&current.id===id)return;
 routeRevision++;historyTrail=[];detail.close();closeIndex(false);request(id,{route:true,revision:routeRevision});
}
const detail=createPhotoDetail(()=>current);
$('controls').hidden=false;
overview.addEventListener('click',openIndex);$('close-index').addEventListener('click',()=>closeIndex());
document.addEventListener('keydown',e=>{
 if(!opened)return;
 if(e.key==='Escape'){e.preventDefault();closeIndex();return;}
 if(e.key==='Tab'){
  const buttons=[...index.querySelectorAll('button:not([disabled])')],first=buttons[0],last=buttons.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 }
});
$('back').addEventListener('click',()=>{if(historyTrail.length)request(historyTrail.at(-1),{record:true,focus:true,back:true,origin:$('back')});});
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();closeIndex(false);request('approach',{record:true,focus:true,origin:e.currentTarget});});
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();closeIndex(false);$('main').focus({preventScroll:true});$('main').scrollIntoView({block:'start',behavior:'instant'});});
addEventListener('popstate',followRoute);addEventListener('hashchange',followRoute);
setBusy(false);render();
const initial=viewHash();
if(!initial)history.replaceState({view:'approach'},'','#approach');
async function opening(){
 visual.dataset.ready='loading';
 try{
  await frames[0].decode();
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  visual.dataset.ready='true';detail.setAvailable(!busy);renderHotspots();
 }catch{visual.dataset.ready='error';$('error').hidden=false;}
 if(initial&&initial!=='approach'&&!activeRequest&&current.id==='approach')request(initial,{replace:true,route:true});

}
new ResizeObserver(()=>renderHotspots()).observe(visual);
window.addEventListener('resize',renderHotspots,{passive:true});
opening();
