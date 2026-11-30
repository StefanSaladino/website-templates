// Editorial motion is independent of the portal and speed clock.
export function installEditorial(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),cadence=document.querySelector('.cadence'),finish=document.querySelector('.finish'),figures=[...document.querySelectorAll('.craft-figure')],windows=figures.map(f=>f.querySelector('.craft-window'));
 const chapters=[cadence,...figures,finish];let frame=0;
 const clamp=n=>Math.max(0,Math.min(1,n));
 const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting&&!reduced.matches){e.target.dataset.entered='';observer.unobserve(e.target)}},{threshold:.12});
 function configure(){if(reduced.matches){observer.disconnect();for(const e of chapters)e.removeAttribute('data-entered')}else for(const e of chapters)if(!e.hasAttribute('data-entered'))observer.observe(e)}
 function write(el,k,v){if(el.style.getPropertyValue(k)!==v)el.style.setProperty(k,v)}
 function paint(){
  frame=0;
  if(reduced.matches){for(const w of windows){w.style.removeProperty('--crop-y');w.style.removeProperty('--crop-scale')}finish.style.removeProperty('--finish-y');return}
  const h=innerHeight;
  for(const w of windows){const r=w.getBoundingClientRect();if(r.top>=h||r.bottom<=0)continue;const t=clamp((h-r.top)/(h+r.height));write(w,'--crop-y',((t-.5)*Math.min(16,r.height*.04)).toFixed(2)+'px');write(w,'--crop-scale',(1.025+(1-t)*.03).toFixed(4))}
  const f=finish.getBoundingClientRect();if(f.top<h&&f.bottom>0){const t=clamp((h-f.top)/(h+f.height));write(finish,'--finish-y',((t-.5)*Math.min(36,f.height*.07)).toFixed(2)+'px')}
 }
 function queue(){if(!frame&&!document.hidden)frame=requestAnimationFrame(paint)}
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});reduced.addEventListener('change',()=>{configure();queue()});document.addEventListener('visibilitychange',queue);configure();queue();
}
