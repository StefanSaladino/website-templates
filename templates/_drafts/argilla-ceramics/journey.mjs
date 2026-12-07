// Native scrolling, reversible photo-only movement. Never covers the editable canvas.
const plate=document.querySelector('.artisan-frame');
const motion=matchMedia('(prefers-reduced-motion: reduce)'),desktop=matchMedia('(min-width: 761px)');
let active=false,raf=0;
function draw(){raf=0;if(!active||motion.matches||!desktop.matches){plate.style.removeProperty('--photo-scale');return;}const rect=plate.getBoundingClientRect();const p=Math.max(0,Math.min(1,(innerHeight-rect.top)/(innerHeight+rect.height)));plate.style.setProperty('--photo-scale',(1+.085*p).toFixed(5));}
function request(){if(!raf)raf=requestAnimationFrame(draw);}
new IntersectionObserver(([e])=>{active=e.isIntersecting;request();}).observe(plate);
addEventListener('scroll',()=>{if(active&&!motion.matches&&desktop.matches)request();},{passive:true});
addEventListener('resize',request,{passive:true});motion.addEventListener('change',request);desktop.addEventListener('change',request);
