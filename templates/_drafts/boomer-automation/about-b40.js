/* B40 About: reveals, lion through-line, story that lights up, founder strip. */
(()=>{"use strict";
const root=document.documentElement,mq=matchMedia('(prefers-reduced-motion: reduce)');
const reduced=()=>mq.matches||root.classList.contains('motion-reduced');
const clamp=v=>Math.max(0,Math.min(1,v));
/* reveals */
const rev=document.querySelectorAll('.ab-reveal');
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px',threshold:.08});rev.forEach(e=>io.observe(e))}else rev.forEach(e=>e.classList.add('is-in'));
/* story words */
const story=document.querySelector('[data-light]');const words=[];
if(story){story.querySelectorAll('p').forEach(p=>{const walk=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);const nodes=[];while(walk.nextNode())nodes.push(walk.currentNode);nodes.forEach(n=>{const f=document.createDocumentFragment();n.textContent.split(/(\s+)/).forEach(t=>{if(!t)return;if(/^\s+$/.test(t)){f.appendChild(document.createTextNode(t));return}const w=document.createElement('span');w.className='ab-w';w.textContent=t;words.push(w);f.appendChild(w)});n.parentNode.replaceChild(f,n)})});story.classList.add('is-split')}
/* lion + thread + branch */
const lions=[...document.querySelectorAll('[data-draw]')];
const thread=document.querySelector('.ab-thread'),line=thread&&thread.querySelector('.ab-thread-line');
const grid=document.querySelector('[data-strip]'),branch=grid&&grid.querySelector('.ab-branch'),bpath=branch&&branch.querySelector('path');
const cards=grid?[...grid.querySelectorAll('.ab-founder')]:[];
function layout(){if(!thread||!grid||!branch)return;const tr=thread.getBoundingClientRect(),gr=grid.getBoundingClientRect();const lx=line.getBoundingClientRect().left+1;const h=56;const top=gr.top-tr.top-h;line.style.height=Math.max(0,top)+'px';branch.style.top=-h+'px';branch.style.left=(lx-gr.left)+'px';const xs=cards.map(c=>{const ph=c.querySelector('.ab-photo').getBoundingClientRect();return ph.left+ph.width/2-lx});const w=Math.max(...xs)+4;branch.setAttribute('width',w);branch.setAttribute('height',h);branch.setAttribute('viewBox',`0 0 ${w} ${h}`);const m=h*0.45;const segs=[`M1 0 V${m} H${xs[xs.length-1]}`].concat(xs.map(x=>`M${x} ${m} V${h}`));branch.innerHTML=segs.map(q=>`<path pathLength="1" d="${q}"/>`).join('');req()}
const phone=matchMedia('(max-width: 860px)');const t0=performance.now();const introP=()=>clamp(0.3+0.7*((performance.now()-t0-250)/1400));
function intro(){req();if(introP()<1)requestAnimationFrame(intro)}
let ticking=false;
function frame(){ticking=false;const vh=innerHeight;if(reduced()){root.classList.add('ab-static');lions.forEach(l=>l.querySelectorAll('.ab-lion-line').forEach(x=>x.style.strokeDashoffset=''));if(branch)branch.querySelectorAll('path').forEach(x=>x.style.strokeDashoffset='');return}root.classList.remove('ab-static');
lions.forEach(l=>{const r=l.getBoundingClientRect();const p=l.classList.contains('ab-lion-hero')?(phone.matches?Math.max(clamp(0.3+scrollY/(vh*0.12)),introP()):clamp(0.3+scrollY/(vh*0.55))):clamp((vh*0.92-r.top)/(r.height*0.9+vh*0.15));l.querySelectorAll('.ab-lion-line').forEach(x=>x.style.strokeDashoffset=(1-p).toFixed(4));l.classList.toggle('is-whole',p>0.97)});
if(line){const r=thread.getBoundingClientRect();const lh=parseFloat(line.style.height)||1;line.style.transform=`scaleY(${clamp((vh*0.62-r.top)/lh).toFixed(4)})`}
if(branch){const r=branch.getBoundingClientRect();{const q=clamp((vh*0.62-r.top)/(r.height+140));const ps=branch.querySelectorAll('path');ps.forEach((x,k)=>x.style.strokeDashoffset=(1-(k===0?clamp(q*1.6):clamp(q*1.6-0.6))).toFixed(4))}}
if(story&&words.length){const r=story.getBoundingClientRect();const p=clamp((vh*0.78-r.top)/(r.height*0.92));const lit=Math.round(p*words.length);for(let i=0;i<words.length;i++)words[i].classList.toggle('on',i<lit)}}
const req=()=>{if(!ticking){ticking=true;requestAnimationFrame(frame)}};
addEventListener('scroll',req,{passive:true});addEventListener('resize',()=>{layout();req()});mq.addEventListener('change',req);
new MutationObserver(req).observe(root,{attributes:true,attributeFilter:['class']});
/* founder strip */
if(grid){const set=i=>{if(i<0){grid.removeAttribute('data-active')}else grid.setAttribute('data-active',i);cards.forEach((c,k)=>c.classList.toggle('is-active',k===i));setTimeout(()=>{layout();req()},650)};
const wide=matchMedia('(min-width: 861px)');
cards.forEach((c,i)=>{c.addEventListener('mouseenter',()=>{if(wide.matches)set(i)});c.addEventListener('focusin',()=>set(i));c.addEventListener('click',()=>set(c.classList.contains('is-active')&&!wide.matches?-1:i))});
grid.addEventListener('mouseleave',()=>{if(wide.matches&&!grid.contains(document.activeElement))set(-1)});
grid.addEventListener('focusout',e=>{if(!grid.contains(e.relatedTarget))set(-1)});
if('IntersectionObserver' in window){const io2=new IntersectionObserver(es=>es.forEach(e=>{if(!wide.matches)e.target.classList.toggle('is-active',e.isIntersecting)}),{rootMargin:'-35% 0px -35% 0px'});cards.forEach(c=>io2.observe(c))}}
(document.fonts&&document.fonts.ready||Promise.resolve()).then(()=>{layout();req()});layout();req();if(phone.matches)requestAnimationFrame(intro);
})();
