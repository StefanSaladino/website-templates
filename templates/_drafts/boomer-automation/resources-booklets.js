(()=>{'use strict';const root=document.documentElement,books=[...document.querySelectorAll('.res-booklet')];if(!books.length)return;root.classList.add('booklets-live');requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.add('booklets-ready')));
const touch=matchMedia('(hover: none), (pointer: coarse)');
function openAll(){books.forEach(b=>b.classList.add('is-open'))}
if(!('IntersectionObserver' in window)){if(touch.matches)openAll();return}
const io=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting&&touch.matches){const b=e.target;setTimeout(()=>b.classList.add('is-open'),180);io.unobserve(b)}}},{threshold:.7});
books.forEach(b=>io.observe(b))})();
