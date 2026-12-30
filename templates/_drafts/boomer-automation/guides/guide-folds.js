(()=>{'use strict';const reduce=matchMedia('(prefers-reduced-motion: reduce)');const ease='cubic-bezier(.25,.6,.3,1)';
function closedHeight(d,sum){const cs=getComputedStyle(d);return sum.offsetHeight+parseFloat(cs.borderTopWidth)+parseFloat(cs.borderBottomWidth)}
document.querySelectorAll('details.js-fold').forEach(d=>{const sum=d.querySelector(':scope>summary');if(!sum)return;let anim=null;
sum.addEventListener('click',e=>{if(reduce.matches||document.documentElement.classList.contains('motion-reduced')||!d.animate)return;e.preventDefault();
const start=d.offsetHeight;if(anim){anim.cancel();anim=null}
const opening=!d.open||d.classList.contains('is-closing');d.classList.remove('is-closing');d.style.overflow='hidden';
let end;if(opening){d.open=true;d.style.height='auto';end=d.offsetHeight}else{end=closedHeight(d,sum);d.classList.add('is-closing')}
anim=d.animate({height:[start+'px',end+'px']},{duration:opening?460:380,easing:ease});
anim.onfinish=()=>{anim=null;if(!opening){d.open=false;d.classList.remove('is-closing')}d.style.height='';d.style.overflow=''};
anim.oncancel=()=>{d.style.height='';d.style.overflow=''}})})})();
