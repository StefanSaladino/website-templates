// Initial camera study: photographic plate only, no invented bicycle geometry.
// C04 will use the measured real front-wheel centre for the iris.
const frame=document.querySelector('.bike-frame'),hero=document.querySelector('.hero'),img=document.querySelector('#bike'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let pending=0;const clamp=n=>Math.max(0,Math.min(1,n));
function paint(){pending=0;if(reduced.matches){img.style.removeProperty('--bike-x');img.style.removeProperty('--bike-scale');return}const b=hero.getBoundingClientRect();if(b.bottom<=0||b.top>=innerHeight)return;const p=clamp(-b.top/Math.max(1,b.height));img.style.setProperty('--bike-x',(-p*12).toFixed(2)+'px');img.style.setProperty('--bike-scale',(1+p*.075).toFixed(4));document.body.dataset.cameraProgress=p.toFixed(4)}
function queue(){if(!pending)pending=requestAnimationFrame(paint)}
addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});reduced.addEventListener('change',queue);img.addEventListener('load',queue);queue();
