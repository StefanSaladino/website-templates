// Presentation only: no dependency on or mutation of the particle clock or ownership.
export function installCampaign(){
 const detail=document.querySelector('.detail'),finale=document.querySelector('.finale'),crop=document.querySelector('.detail-window');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let frame=0;
 const clamp=n=>Math.max(0,Math.min(1,n));
 const observer=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting&&!reduced.matches){e.target.dataset.entered='';observer.unobserve(e.target)}}},{threshold:.15});
 function observe(){if(reduced.matches){observer.disconnect();for(const el of [detail,finale])el.removeAttribute('data-entered')}else for(const el of [detail,finale])if(!el.hasAttribute('data-entered'))observer.observe(el)}
 function paint(){
  frame=0;
  if(reduced.matches){crop.style.removeProperty('--detail-x');crop.style.removeProperty('--detail-y');crop.style.removeProperty('--detail-scale');finale.style.removeProperty('--finale-shift');return}
  const h=innerHeight,b=crop.getBoundingClientRect(),f=finale.getBoundingClientRect();
  if(b.top<h&&b.bottom>0){const p=clamp((h-b.top)/(h+b.height));crop.style.setProperty('--detail-x',((p-.5)*3).toFixed(2)+'%');crop.style.setProperty('--detail-y',((p-.5)*5).toFixed(2)+'%');crop.style.setProperty('--detail-scale',(1.035+(1-p)*.045).toFixed(4))}
  if(f.top<h&&f.bottom>0){const p=clamp((h-f.top)/(h+f.height));finale.style.setProperty('--finale-shift',((.5-p)*8).toFixed(2)+'%')}
 }
 function queue(){if(!frame)frame=requestAnimationFrame(paint)}
 reduced.addEventListener('change',()=>{observe();queue()});addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});observe();queue();
}
