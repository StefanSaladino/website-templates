'use strict';
// N01: rigid 2D transforms only. No drag, zoom, image distortion or scroll capture.
const stage=document.querySelector('.product-stage');
const fine=matchMedia('(hover: hover) and (pointer: fine)');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let frame=0,x=0,y=0,tx=0,ty=0;
function draw(){frame=0;x+=(tx-x)*.17;y+=(ty-y)*.17;if(Math.abs(tx-x)<.001)x=tx;if(Math.abs(ty-y)<.001)y=ty;stage.style.setProperty('--mx',(-x*13).toFixed(3)+'px');stage.style.setProperty('--my',(-y*9).toFixed(3)+'px');stage.style.setProperty('--nx',(x*19).toFixed(3)+'px');stage.style.setProperty('--ny',(y*12).toFixed(3)+'px');stage.style.setProperty('--mr',(x*1.7).toFixed(3)+'deg');stage.style.setProperty('--nr',(-x*1.5).toFixed(3)+'deg');if(x!==tx||y!==ty){frame=requestAnimationFrame(draw)}else{stage.removeAttribute('data-moving')}}
function queue(){stage.setAttribute('data-moving','');if(!frame)frame=requestAnimationFrame(draw)}
function reset(){cancelAnimationFrame(frame);frame=0;x=y=tx=ty=0;draw()}
stage.addEventListener('pointermove',e=>{if(!fine.matches||reduced.matches||e.pointerType!=='mouse')return;const r=stage.getBoundingClientRect();tx=Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1));ty=Math.max(-1,Math.min(1,(e.clientY-r.top)/r.height*2-1));queue()},{passive:true});
stage.addEventListener('pointerleave',()=>{tx=ty=0;queue()});fine.addEventListener('change',reset);reduced.addEventListener('change',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
const roast=document.querySelector('.roast-stage'),controls=roast.querySelector('.roast-options'),buttons=[...controls.querySelectorAll('button')],panels=[...roast.querySelectorAll('[data-panel]')];
function select(name){if(!panels.some(p=>p.dataset.panel===name))return;roast.dataset.active=name;panels.forEach(p=>p.hidden=p.dataset.panel!==name);buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.roast===name)))}
controls.hidden=false;select(location.hash==='#filter'?'filter':'espresso');controls.addEventListener('click',e=>{const b=e.target.closest('button[data-roast]');if(b)select(b.dataset.roast)});window.addEventListener('hashchange',()=>{if(location.hash==='#filter')select('filter')});
