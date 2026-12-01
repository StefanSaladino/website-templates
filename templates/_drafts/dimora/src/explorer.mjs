import {VIEWS, resolve, adjacent} from './views.mjs';
const $=id=>document.getElementById(id),frames=[$('frame-a'),$('frame-b')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
let current=VIEWS[0],slot=0,lang='it',serial=0,historyTrail=[],busy=false,opened=false;
const text=(v,k)=>v[k+(lang==='it'?'It':'En')];
const hash=()=>resolve(location.hash.slice(1));
function setLanguage(value){lang=value==='en'?'en':'it';document.documentElement.lang=lang;for(const e of document.querySelectorAll('[data-it][data-en]'))e.textContent=e.dataset[lang];for(const b of document.querySelectorAll('[data-lang]'))b.setAttribute('aria-pressed',String(b.dataset.lang===lang));render();}
function render(){
 $('view-title').textContent=current[lang];$('view-number').textContent=current.number+' / '+String(VIEWS.length).padStart(2,'0');$('view-zone').textContent=current.area==='inside'?(lang==='it'?'INTERNO':'INTERIOR'):(lang==='it'?'ESTERNO':'EXTERIOR');$('view-subtitle').textContent=text(current,'sub');$('back').disabled=!historyTrail.length;
 $('neighbors').replaceChildren(...adjacent(current.id).map(v=>makeButton(v,false)));
 $('index-list').replaceChildren(...VIEWS.map(v=>makeButton(v,true)));
 frames[slot].alt='Edith Farnsworth House — '+current[lang]+' — Victor Grigas';
 $('visual').dataset.view=current.id;document.title='DIMORA — '+current[lang];
}
function makeButton(v,index){const b=document.createElement('button');b.type='button';b.dataset.view=v.id;const num=document.createElement('span');num.className='neighbor-num';num.textContent=v.number;const label=document.createElement('span');label.textContent=v[lang];b.append(num,label);if(index)b.setAttribute('aria-current',String(v.id===current.id));b.addEventListener('click',()=>{closeIndex(false);navigate(v.id,{record:true,focus:true});});return b;}
function closeIndex(focus=true){if(!opened)return;opened=false;$('view-index').hidden=true;$('overview').setAttribute('aria-expanded','false');if(focus)$('overview').focus();}
function openIndex(){opened=true;$('view-index').hidden=false;$('overview').setAttribute('aria-expanded','true');$('close-index').focus();}
async function navigate(id,{record=false,focus=false,replace=false,back=false}={}){
 const next=resolve(id),token=++serial;const from=current;
 $('error').hidden=true;busy=true;$('visual').dataset.busy='true';
 // Keep the committed photograph visible until its replacement is decoded.
 const probe=new Image();probe.src=next.src;
 try{await probe.decode();}catch{if(token===serial){busy=false;$('visual').dataset.busy='false';$('error').hidden=false;if(!record)history.replaceState(null,'','#'+current.id);}return;}
 if(token!==serial)return;
 const outgoing=frames[slot],incoming=frames[1-slot];
 incoming.hidden=false;incoming.className='frame'+(next.portrait?' is-portrait':'');incoming.src=next.src;incoming.alt='';
 try{await incoming.decode();}catch{if(token===serial){incoming.hidden=true;busy=false;$('visual').dataset.busy='false';$('error').hidden=false;}return;}
 if(token!==serial)return;
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));if(token!==serial)return;
 incoming.classList.add('is-incoming');
 if(!reduced.matches)await new Promise(r=>setTimeout(r,690));
 if(token!==serial){incoming.classList.remove('is-incoming');return;}
 outgoing.hidden=true;outgoing.className='frame';outgoing.alt='';incoming.className='frame is-current'+(next.portrait?' is-portrait':'');slot=1-slot;
 if(record&&from.id!==next.id){if(back)historyTrail.pop();else historyTrail.push(from.id);history.pushState({view:next.id},'','#'+next.id);}else if(replace)history.replaceState({view:next.id},'','#'+next.id);
 current=next;busy=false;$('visual').dataset.busy='false';render();$('status').textContent=next[lang];if(focus){$('view-title').tabIndex=-1;$('view-title').focus({preventScroll:true});}
}
// Serialize transition requests; last requested viewpoint wins without reusing a
// visible incoming layer during its dissolve.
let queued=null;const perform=navigate;navigate=function(id,opts={}){if(busy){queued=[id,opts];return;}return perform(id,opts).finally(()=>{if(queued){const [n,o]=queued;queued=null;navigate(n,o);}});};
$('controls').hidden=false;$('language').hidden=false;
$('overview').addEventListener('click',()=>opened?closeIndex():openIndex());$('close-index').addEventListener('click',()=>closeIndex());document.addEventListener('keydown',e=>{if(e.key==='Escape')closeIndex();});
$('back').addEventListener('click',()=>{if(historyTrail.length)navigate(historyTrail.at(-1),{record:true,focus:true,back:true});});
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();closeIndex(false);navigate('approach',{record:true,focus:true});});
for(const b of document.querySelectorAll('[data-lang]'))b.addEventListener('click',()=>setLanguage(b.dataset.lang));
addEventListener('popstate',()=>{historyTrail=[];navigate(hash().id);});addEventListener('hashchange',()=>{if(hash().id!==current.id)navigate(hash().id);});
$('visual').dataset.busy='false';render();if(location.hash&&hash().id!=='approach')navigate(hash().id,{replace:true});else history.replaceState({view:'approach'},'','#approach');
