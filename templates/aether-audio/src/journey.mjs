// A04: geometric shared element handoff. The particle clock remains separate.
export const START=.88, END=.03;
export const clamp=(v)=>Math.max(0,Math.min(1,v));
export function journeyProgress(edge,height){if(edge>=height*START)return 0;if(edge<=height*END)return 1;return clamp((height*START-edge)/(height*(START-END)))}
export function pose(a,b,p){
 const t=p*p*(3-2*p),mix=(x,y)=>x+(y-x)*t;
 return {x:mix(a.x,b.x),y:mix(a.y,b.y),w:mix(a.w,b.w),angle:mix(a.angle,b.angle),shadow:1-t};
}
function geometry(el){
 const box=el.getBoundingClientRect(),style=getComputedStyle(el),m=new DOMMatrixReadOnly(style.transform);
 return {x:box.left+box.width/2,y:box.top+box.height/2,w:parseFloat(style.width),angle:Math.atan2(m.b,m.a)*180/Math.PI};
}
function visibleHeight(el,h){const r=el.getBoundingClientRect();return Math.max(0,Math.min(r.bottom,h)-Math.max(r.top,0))}
export function installJourney(){
 const hero=document.querySelector('.hero'),source=document.querySelector('#product'),target=document.querySelector('#form-product');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const traveling=new Image();traveling.className='journey-product';traveling.alt='';traveling.setAttribute('aria-hidden','true');traveling.hidden=true;document.body.append(traveling);
 let frame=0;
 function owner(value){if(document.body.dataset.journeyOwner!==value){document.body.dataset.journeyOwner=value;traveling.hidden=value!=='transit'}}
 function ready(img){return img.complete&&img.naturalWidth>0}
 function fallback(p,h){const a=visibleHeight(source,h),b=visibleHeight(target,h);return a===0&&b>0?'form':b===0&&a>0?'hero':p<.5?'hero':'form'}
 function paint(){
  frame=0;const h=innerHeight,p=journeyProgress(hero.getBoundingClientRect().bottom,h);
  const progress=p.toFixed(6);if(document.body.dataset.journeyProgress!==progress)document.body.dataset.journeyProgress=progress;
  if(p<=0){owner('hero');return}if(p>=1){owner('form');return}
  if(reduced.matches||document.hidden){owner(fallback(p,h));return}
  if(!ready(source)||!ready(target)||!ready(traveling)){owner(fallback(p,h));return}
  const a=geometry(source),b=geometry(target);if(!(a.w>0&&b.w>0)){owner(fallback(p,h));return}
  const q=pose(a,b,p),height=q.w*source.naturalHeight/source.naturalWidth;
  traveling.style.width=q.w.toFixed(4)+'px';
  traveling.style.transform='translate3d('+(q.x-q.w/2).toFixed(4)+'px,'+(q.y-height/2).toFixed(4)+'px,0) rotate('+q.angle.toFixed(4)+'deg)';
  traveling.style.filter=q.shadow<.001?'none':'drop-shadow(0 '+(26*q.shadow).toFixed(2)+'px '+(28*q.shadow).toFixed(2)+'px rgba(0,0,0,'+(.333*q.shadow).toFixed(4)+'))';
  owner('transit');
 }
 function queue(){if(!frame)frame=requestAnimationFrame(paint)}
 for(const img of [source,target,traveling]){img.addEventListener('load',queue);img.addEventListener('error',queue)}
 traveling.src=source.getAttribute('src');
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});
 reduced.addEventListener('change',queue);document.addEventListener('visibilitychange',queue);
 if(window.visualViewport){visualViewport.addEventListener('resize',queue,{passive:true});visualViewport.addEventListener('scroll',queue,{passive:true})}
 const observer=new ResizeObserver(queue);observer.observe(hero);observer.observe(target);observer.observe(source);
 paint();return queue;
}
