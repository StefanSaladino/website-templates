(()=>{"use strict";
const hero=document.querySelector('.study-a'),svg=hero?.querySelector('.signature-emblem'),light=svg?.querySelector('#emblem-light'),reflection=svg?.querySelector('.emblem-reflection'),frame=hero?.querySelector('.hero-frame'),root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)');
if(!hero||!svg||!light||!reflection||!frame)return;
let tx=0,ty=0,x=0,y=0,scrollTarget=0,scroll=0,raf=0,visible=true,touchTimer=0,last=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function request(){if(!raf&&visible&&!document.hidden&&!reduce.matches&&!root.classList.contains('opening-active'))raf=requestAnimationFrame(draw)}
function draw(now){raf=0;if(!visible||document.hidden||reduce.matches||root.classList.contains('opening-active'))return;
const dt=last?Math.min(48,now-last):16;last=now;const ease=1-Math.exp(-dt/125);x+=(tx-x)*ease;y+=(ty-y)*ease;scroll+=(scrollTarget-scroll)*ease;
svg.style.setProperty('--lion-x',(x*12).toFixed(2)+'px');svg.style.setProperty('--lion-y',(y*9-scroll*12).toFixed(2)+'px');svg.style.setProperty('--lion-rx',(-y*3.1).toFixed(2)+'deg');svg.style.setProperty('--lion-ry',(x*4.2).toFixed(2)+'deg');light.setAttribute('cx',(.46+x*.24).toFixed(4));light.setAttribute('cy',(.34+y*.25+scroll*.12).toFixed(4));reflection.setAttribute('opacity',(.48+Math.min(.22,Math.hypot(x,y)*.14)).toFixed(3));frame.style.setProperty('--ambient-x',((innerWidth<=700?51:67)+x*6).toFixed(2)+'%');frame.style.setProperty('--ambient-y',((innerWidth<=700?31:37)+y*5).toFixed(2)+'%');svg.dataset.lightX=String(x.toFixed(3));svg.dataset.lightY=String(y.toFixed(3));
if(Math.abs(tx-x)+Math.abs(ty-y)+Math.abs(scrollTarget-scroll)>.004)request();else last=0}
function point(e){if(reduce.matches||root.classList.contains('opening-active'))return;const r=hero.getBoundingClientRect();if(r.width<1||r.height<1)return;tx=clamp((e.clientX-r.left)/r.width*2-1,-1,1);ty=clamp((e.clientY-r.top)/r.height*2-1,-1,1);request()}
function neutral(){tx=ty=0;request()}
function reset(){clearTimeout(touchTimer);cancelAnimationFrame(raf);raf=0;last=0;x=y=tx=ty=scroll=scrollTarget=0;['--lion-x','--lion-y','--lion-rx','--lion-ry'].forEach(p=>svg.style.removeProperty(p));frame.style.removeProperty('--ambient-x');frame.style.removeProperty('--ambient-y');light.setAttribute('cx','.46');light.setAttribute('cy','.34');reflection.setAttribute('opacity','.48');svg.dataset.lightX='0';svg.dataset.lightY='0'}
hero.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')point(e)},{passive:true});
hero.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')neutral()},{passive:true});
hero.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){clearTimeout(touchTimer);point(e);touchTimer=setTimeout(neutral,1100)}},{passive:true});
hero.addEventListener('pointercancel',neutral,{passive:true});
addEventListener('scroll',()=>{const r=hero.getBoundingClientRect();scrollTarget=clamp(-r.top/Math.max(r.height,1),0,1);request()},{passive:true});
new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(!visible){cancelAnimationFrame(raf);raf=0;last=0}else request()}).observe(hero);
document.addEventListener('visibilitychange',()=>{last=0;request()});document.addEventListener('boomer:opening-start',reset);document.addEventListener('boomer:opening-end',()=>{reset();request()});reduce.addEventListener('change',()=>{reset();request()});reset();
})();