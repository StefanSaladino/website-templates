"use strict";
const art=document.querySelector('.art'),fine=matchMedia('(hover:hover) and (pointer:fine)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');let x=0,y=0,tx=0,ty=0,frame=0;
const clamp=n=>Math.max(-1,Math.min(1,n));
function paint(){frame=0;x+=(tx-x)*.16;y+=(ty-y)*.16;if(Math.abs(tx-x)<.001)x=tx;if(Math.abs(ty-y)<.001)y=ty;for(const [k,v] of Object.entries({bx:x*12,by:y*8,br:x*.8,cx:-x*17,cy:-y*11,cr:-x*1.1}))art.style.setProperty('--'+k,v.toFixed(3)+(k.endsWith('r')?'deg':'px'));if(x!==tx||y!==ty)frame=requestAnimationFrame(paint);else art.removeAttribute('data-moving')}
function queue(){art.setAttribute('data-moving','');if(!frame)frame=requestAnimationFrame(paint)}
function reset(){cancelAnimationFrame(frame);frame=0;x=y=tx=ty=0;paint()}
art.addEventListener('pointermove',e=>{if(!fine.matches||reduced.matches||e.pointerType!=='mouse')return;const b=art.getBoundingClientRect();tx=clamp((e.clientX-b.left)/b.width*2-1);ty=clamp((e.clientY-b.top)/b.height*2-1);queue()},{passive:true});art.addEventListener('pointerleave',()=>{tx=ty=0;queue()});fine.addEventListener('change',reset);reduced.addEventListener('change',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
const roasts=document.querySelector('.roasts'),controls=roasts.querySelector('.roast-options'),buttons=[...controls.querySelectorAll('button')],panels=[...roasts.querySelectorAll('article')];let request=0;async function select(name){const n=++request;const pic=roasts.querySelector('[data-photo="'+name+'"]');if(!pic)return;try{await pic.decode()}catch{return}if(n!==request)return;roasts.dataset.active=name;roasts.querySelector('.roast-word').textContent=name==='filter'&&document.documentElement.lang==='it'?'FILTRO':name.toUpperCase();const heroPouch=art.querySelector('.pouch');heroPouch.src=pic.getAttribute('src');heroPouch.alt=document.documentElement.lang==='it'?'Confezione in carta kraft con scritta STICAZZI '+(name==='filter'?'Filter':'Espresso'):'Real kraft coffee pouch with STICAZZI '+(name==='filter'?'Filter':'Espresso')+' lettering';panels.forEach(p=>p.hidden=p.dataset.panel!==name);buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.roast===name)))};roasts.dataset.enhanced='true';controls.hidden=false;select(location.hash==='#filter'?'filter':'espresso');controls.addEventListener('click',e=>{const b=e.target.closest('button[data-roast]');if(b)select(b.dataset.roast)});window.addEventListener('hashchange',()=>{if(location.hash==='#filter')select('filter')});
// N03: reversible restrained text travel over fixed photographic frames; native scroll.
const chapters=[...document.querySelectorAll('.photo-chapter')];let chapterFrame=0;
function paintChapters(){chapterFrame=0;const h=innerHeight;for(const c of chapters){const b=c.getBoundingClientRect();const t=reduced.matches?0:Math.max(0,Math.min(1,b.top/(h*.75)));c.querySelector('.chapter-copy').style.setProperty('--entrance',(t*18).toFixed(2)+'px')}}
function queueChapters(){if(!chapterFrame)chapterFrame=requestAnimationFrame(paintChapters)}
addEventListener('scroll',queueChapters,{passive:true});addEventListener('resize',queueChapters,{passive:true});reduced.addEventListener('change',queueChapters);queueChapters();

// N04b — exclusive ownership across the entire hero/roast sequence.
// The fixed traveling copy is displayed only after its photograph is ready.
const hero=document.querySelector('.hero'),source=art.querySelector('.pouch');
const travel=document.createElement('img');travel.className='travel-pouch';travel.alt='';travel.setAttribute('aria-hidden','true');travel.hidden=true;document.body.append(travel);
let journeyFrame=0;
const unit=n=>Math.max(0,Math.min(1,n));
const mix=(a,b,t)=>a+(b-a)*t;
function owner(name){
 if(document.body.dataset.pouchOwner!==name)document.body.dataset.pouchOwner=name;
 document.body.toggleAttribute('data-pouch-transit',name==='transit');
 travel.hidden=name!=='transit';
}
function geometry(el){const r=el.getBoundingClientRect();const m=new DOMMatrixReadOnly(getComputedStyle(el).transform);return{x:r.left+r.width/2,y:r.top+r.height/2,w:el.offsetWidth,h:el.offsetHeight,angle:Math.atan2(m.b,m.a)*180/Math.PI}}
function visibleHeight(el,h){const r=el.getBoundingClientRect();return Math.max(0,Math.min(r.bottom,h)-Math.max(r.top,0))}
function fallbackOwner(target,h,p){
 if(!target)return 'hero';
 const a=visibleHeight(source,h),b=visibleHeight(target,h);
 if(a===0&&b>0)return 'roast';
 if(b===0&&a>0)return 'hero';
 return p<.5?'hero':'roast';
}
function paintJourney(){journeyFrame=0;
 const h=innerHeight,edge=hero.getBoundingClientRect().bottom,p=unit((h*.86-edge)/(h*.72));
 const target=roasts.querySelector('[data-photo="'+roasts.dataset.active+'"]');
 const src=source.getAttribute('src');
 if(travel.getAttribute('src')!==src)travel.src=src;
 if(reduced.matches||h<420||document.hidden){owner(fallbackOwner(target,h,p));return}
 if(p<=0){owner('hero');return}
 if(p>=1){owner('roast');return}
 if(!source.complete||!source.naturalWidth||!target||!target.complete||!target.naturalWidth||!travel.complete||!travel.naturalWidth){owner(fallbackOwner(target,h,p));return}
 const from=geometry(source),to=geometry(target),t=p*p*(3-2*p);
 if(!from.w||!to.w){owner(fallbackOwner(target,h,p));return}
 const w=mix(from.w,to.w,t),height=w*source.naturalHeight/source.naturalWidth;
 travel.style.width=w.toFixed(3)+'px';
 travel.style.transform='translate3d('+(mix(from.x,to.x,innerWidth>760?unit(t*1.65):t)-w/2).toFixed(3)+'px,'+(mix(from.y,to.y,t)-height/2).toFixed(3)+'px,0) rotate('+mix(from.angle,to.angle,t).toFixed(3)+'deg)';
 // Fade the original hero shadow away before the roast handoff; the roast
 // endpoint uses a separate soft radial ground shadow, not a filter.
 const shadow=.60*Math.pow(Math.max(0,1-t/.8),2);
 travel.style.filter=shadow<.005?'none':'drop-shadow(16px 23px 20px rgba(16,9,7,'+shadow.toFixed(3)+'))';
 owner('transit');
}
function queueJourney(){if(!journeyFrame)journeyFrame=requestAnimationFrame(paintJourney)}
addEventListener('scroll',queueJourney,{passive:true});addEventListener('resize',queueJourney,{passive:true});reduced.addEventListener('change',queueJourney);document.addEventListener('visibilitychange',queueJourney);
if(window.visualViewport){visualViewport.addEventListener('resize',queueJourney,{passive:true});visualViewport.addEventListener('scroll',queueJourney,{passive:true})}
source.addEventListener('load',queueJourney);travel.addEventListener('load',queueJourney);travel.addEventListener('error',queueJourney);roasts.querySelectorAll('[data-photo]').forEach(img=>img.addEventListener('load',queueJourney));
const observer=new MutationObserver(queueJourney);observer.observe(roasts,{attributes:true,attributeFilter:['data-active']});
paintJourney();
function closingMotion(){const section=document.querySelector('.closing');const p=reduced.matches?0:unit(section.getBoundingClientRect().top/(innerHeight*.85));section.style.setProperty('--closing-setup',(p*24).toFixed(2)+'px')}
addEventListener('scroll',closingMotion,{passive:true});addEventListener('resize',closingMotion,{passive:true});reduced.addEventListener('change',closingMotion);closingMotion();
