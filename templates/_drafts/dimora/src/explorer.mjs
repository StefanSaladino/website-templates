import {VIEWS, resolve, adjacent} from './views.mjs';
const $=id=>document.getElementById(id),frames=[$('frame-a'),$('frame-b')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
const visual=$('visual'),title=$('view-title'),index=$('view-index'),overview=$('overview');
const valid=new Set(VIEWS.map(v=>v.id));
let current=VIEWS[0],slot=0,lang='it',historyTrail=[],busy=false,opened=false,queued=null,activeRequest=null,routeRevision=0;
const text=(v,k)=>v[k+(lang==='it'?'It':'En')];
const hash=()=>location.hash.slice(1);
const viewHash=()=>valid.has(hash())?hash():null;
const focusTitle=()=>{title.tabIndex=-1;title.focus({preventScroll:true});};
function setLanguage(value){
 lang=value==='en'?'en':'it';document.documentElement.lang=lang;
 for(const e of document.querySelectorAll('[data-it][data-en]'))e.textContent=e.dataset[lang];
 for(const b of document.querySelectorAll('[data-lang]'))b.setAttribute('aria-pressed',String(b.dataset.lang===lang));
 $('language').setAttribute('aria-label',lang==='it'?'Lingua':'Language');
 document.querySelector('.brand').setAttribute('aria-label',lang==='it'?'DIMORA — torna all’arrivo':'DIMORA — return to the approach');
 render();
}
function render(){
 const focused=document.activeElement,focusView=focused?.dataset?.view,focusIndex=focused?.closest('#index-list');
 title.textContent=current[lang];$('view-number').textContent=current.number+' / '+String(VIEWS.length).padStart(2,'0');
 $('view-zone').textContent=current.area==='inside'?(lang==='it'?'INTERNO':'INTERIOR'):(lang==='it'?'ESTERNO':'EXTERIOR');
 $('view-subtitle').textContent=text(current,'sub');$('back').disabled=!historyTrail.length;
 $('neighbors').replaceChildren(...adjacent(current.id).map(v=>makeButton(v,false)));
 $('index-list').replaceChildren(...VIEWS.map(v=>makeButton(v,true)));
 frames[slot].alt='Edith Farnsworth House — '+current[lang]+' — Victor Grigas';
 visual.dataset.view=current.id;document.title='DIMORA — '+current[lang];
 if(focusView){const target=(focusIndex?$('index-list'):$('neighbors')).querySelector('[data-view="'+focusView+'"]');if(target&&!target.closest('[hidden]'))target.focus({preventScroll:true});}
}
function makeButton(v,inIndex){
 const b=document.createElement('button');b.type='button';b.dataset.view=v.id;
 const num=document.createElement('span');num.className='neighbor-num';num.textContent=v.number;num.setAttribute('aria-hidden','true');
 const label=document.createElement('span');label.textContent=v[lang];b.append(num,label);
 if(inIndex&&v.id===current.id)b.setAttribute('aria-current','true');
 b.addEventListener('click',()=>{const origin=inIndex?overview:b;closeIndex(false);request(v.id,{record:true,focus:true,origin});});
 return b;
}
function closeIndex(restore=true){
 if(!opened)return;opened=false;index.hidden=true;overview.setAttribute('aria-expanded','false');
 $('controls').inert=false;document.querySelector('.masthead').inert=false;
 if(restore)overview.focus({preventScroll:true});
}
function openIndex(){
 if(opened)return;opened=true;index.hidden=false;overview.setAttribute('aria-expanded','true');
 $('controls').inert=true;document.querySelector('.masthead').inert=true;$('close-index').focus({preventScroll:true});
}
function setBusy(value){busy=value;visual.dataset.busy=String(value);}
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
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 incoming.classList.add('is-incoming');
 if(!reduced.matches)await new Promise(r=>setTimeout(r,690));
 outgoing.hidden=true;outgoing.className='frame';outgoing.alt='';
 incoming.className='frame is-current'+(next.portrait?' is-portrait':'');slot=1-slot;
 updateHistory(req,from,next);
 current=next;render();visual.dataset.ready='true';$('status').textContent=next[lang];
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
 routeRevision++;historyTrail=[];closeIndex(false);request(id,{route:true,revision:routeRevision});
}
$('controls').hidden=false;$('language').hidden=false;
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
for(const b of document.querySelectorAll('[data-lang]'))b.addEventListener('click',()=>setLanguage(b.dataset.lang));
addEventListener('popstate',followRoute);addEventListener('hashchange',followRoute);
setBusy(false);setLanguage('it');
const initial=viewHash();
async function opening(){
 visual.dataset.ready='loading';
 try{
  await frames[0].decode();
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  visual.dataset.ready='true';
 }catch{visual.dataset.ready='error';$('error').hidden=false;}
 if(initial&&initial!=='approach'&&!activeRequest&&current.id==='approach')request(initial,{replace:true,route:true});
 else if(!initial)history.replaceState({view:current.id},'','#'+current.id);
}
opening();
