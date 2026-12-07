// ROT67 D06.1 — matching full-frame coastal exposure, no generic Tung portal.
// The source artwork is shared by homepage, route handoff and destination.
const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
const KEY='rot67-coast-arrival',source=new URL('./assets/rot67-coast.webp',import.meta.url).href;
const destination=document.getElementById('coast-destination');
let busy=false,overlay=null,animation=null;
if(destination){
 let state=null;try{state=JSON.parse(sessionStorage.getItem(KEY)||'null');sessionStorage.removeItem(KEY)}catch{}
 if(state&&state.path===location.pathname&&Date.now()-state.time>=0&&Date.now()-state.time<15000&&!reduce.matches&&!compact.matches){
   destination.dataset.coastArrival='matched';root.classList.add('coast-arriving');
   requestAnimationFrame(()=>requestAnimationFrame(()=>{destination.classList.add('coast-arrived');root.classList.remove('coast-arriving')}));
 }else root.classList.remove('coast-arriving');
}
const image=new Image();image.decoding='async';let preload=null;
function load(){if(!preload){image.src=source;preload=image.decode().then(()=>true,()=>false)}return preload}
if(document.querySelector('[data-coast-entry]'))load();
function reset(){animation?.cancel();overlay?.remove();animation=null;overlay=null;busy=false;root.classList.remove('coast-leaving')}
addEventListener('pageshow',e=>{if(e.persisted)reset()});
document.addEventListener('click',async e=>{
 const a=e.target.closest('a[data-coast-entry]');
 if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||a.target||a.hasAttribute('download')||reduce.matches||compact.matches)return;
 const url=new URL(a.href,location.href);if(url.origin!==location.origin||url.pathname===location.pathname)return;
 e.preventDefault();if(busy)return;busy=true;
 const loaded=await Promise.race([load(),new Promise(resolve=>setTimeout(()=>resolve(false),1800))]);
 if(!loaded||reduce.matches||compact.matches){location.assign(url.href);return}
 const match=a.dataset.coastEntry==='match';
 overlay=document.createElement('div');overlay.className='coast-route-overlay';overlay.setAttribute('aria-hidden','true');overlay.dataset.mode=match?'match':'ivory';
 const plate=image.cloneNode();plate.className='coast-art';plate.alt='';overlay.append(plate);document.body.append(overlay);root.classList.add('coast-leaving');
 overlay.dataset.phase='crossing';
 try{
  animation=plate.animate(match?[{opacity:1,transform:'scale(1)'},{opacity:1,transform:'scale(1)'}]:[{opacity:0,transform:'scale(1.075)'},{opacity:.12,offset:.16},{opacity:1,transform:'scale(1)'}],{duration:match?220:1000,easing:'cubic-bezier(.45,0,.25,1)',fill:'forwards'});
  await animation.finished;
 }catch{location.assign(url.href);return}
 overlay.dataset.phase='matched';try{sessionStorage.setItem(KEY,JSON.stringify({path:url.pathname,time:Date.now()}));sessionStorage.removeItem('rot67-arrival')}catch{}
 location.assign(url.href)
});
