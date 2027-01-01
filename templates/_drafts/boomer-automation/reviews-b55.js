/* B57 Client words: each review plays out in its own scene as it comes into view.
   Nothing here listens to scrolling. Small markers inside each scene report when they enter the
   screen, a step is switched on once, and only opacity and transform change after that.
   Without this file, or with reduced motion, every scene shows its finished state. */
(()=>{"use strict";
const root=document.documentElement,mq=matchMedia('(prefers-reduced-motion: reduce)');
const still=()=>mq.matches||root.classList.contains('motion-reduced');
/* Where each step waits: how far down its picture (or quote) must have entered the screen. */
const plan={cellar:['.rv-barrels',[.5,.62,.74,.86]],street:['.rv-houses',[.6,.71,.82,.93]],room:['.pf-told',[.2,.62]],note:['',[.45]],view:['',[]]};
const scenes=[...document.querySelectorAll('[data-review-scene]')].map(el=>{
  const kind=el.dataset.reviewScene,[at,marks]=plan[kind],words=[];
  el.querySelectorAll('[data-light-words]').forEach(p=>{
    const text=p.textContent;p.textContent='';
    text.split(/(\s+)/).forEach(t=>{if(/^\s*$/.test(t)){p.append(t);return}
      const w=document.createElement('span');w.className='rv-w';w.textContent=t;words.push(w);p.append(w)});
  });
  const steps=marks.length,per=Math.ceil(words.length/steps);
  words.forEach((w,i)=>{w.style.transitionDelay=(i%per)*70+'ms'});
  return{el,kind,steps,per,words,lights:[...el.querySelectorAll('.rv-stack picture')].slice(1),host:at?el.querySelector(at):el,marks,now:0,goal:0,timer:0};
});
if(!scenes.length||!('IntersectionObserver' in window))return;
const light=(s,n)=>{s.now=n;s.lights[n-1]?.classList.add('is-lit');s.words.slice((n-1)*s.per,n*s.per).forEach(w=>w.classList.add('on'));if(n===s.steps)s.el.classList.add('is-told')};
/* A fast flick can pass several markers at once; the lights still come on one after another. */
const run=s=>{if(s.timer||s.now>=s.goal)return;light(s,s.now+1);s.timer=setTimeout(()=>{s.timer=0;run(s)},s.lights.length?300:420)};
const seen=new WeakMap(),io=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting&&e.boundingClientRect.top>0)return;
  io.unobserve(e.target);const[s,n]=seen.get(e.target);
  if(n==='clear')s.el.classList.add('is-clear');else if(n>s.goal){s.goal=n;run(s)}
}));
/* Fetch and unpack the pictures one at a time, well before the scene arrives. */
const ready=new IntersectionObserver(es=>es.forEach(async e=>{
  if(!e.isIntersecting)return;ready.unobserve(e.target);
  for(const i of e.target.querySelectorAll('img')){i.loading='eager';try{await i.decode()}catch{}}
}),{rootMargin:'150% 0px'});
const mark=(s,host,top,n)=>{const m=document.createElement('i');m.className='rv-mark';m.setAttribute('aria-hidden','true');m.style.top=top*100+'%';host.append(m);seen.set(m,[s,n]);io.observe(m)};
scenes.forEach(s=>{
  ready.observe(s.el);
  if(still())return;
  s.el.classList.add('rv-live');
  s.marks.forEach((m,i)=>mark(s,s.host,m,i+1));
  const f=s.el.querySelector('.pf-scene');if(f)mark(s,f,.42,'clear');
});
/* Asked for less motion part way through: show everything finished. */
const settle=()=>{if(still())scenes.forEach(s=>{clearTimeout(s.timer);s.goal=s.now=s.steps;s.el.classList.remove('rv-live')})};
mq.addEventListener('change',settle);new MutationObserver(settle).observe(root,{attributes:true,attributeFilter:['class']});
})();
