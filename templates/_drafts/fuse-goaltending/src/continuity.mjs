// One native-scroll photographic rail. No invented in-between equipment angles.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function chapterBlend(centres,line){
 if(!centres.length)return {from:0,to:0,mix:0};
 for(let i=0;i<centres.length-1;i++){
  const mid=(centres[i]+centres[i+1])/2,span=Math.max(1,(centres[i+1]-centres[i])*.22);
  if(line<=mid+span)return {from:i,to:i+1,mix:smooth((line-mid+span)/(2*span))};
 }
 return {from:centres.length-1,to:centres.length-1,mix:0};
}
export function enhanceConstruction(root,reduce){
 const articles=[...root.querySelectorAll('.construction-scene')];
 if(articles.length!==5||articles.some(a=>!a.classList.contains('has-photo')))return ()=>{};
 const figures=articles.map(a=>a.querySelector('figure'));
 const stage=document.createElement('div');stage.className='continuity-stage';
 stage.setAttribute('role','group');stage.setAttribute('aria-label','Construction photographs');
 const copy=document.createElement('div');copy.className='continuity-copy';
 let enabled=false,frame=0;
 function paint(){
  frame=0;if(reduce.matches){disable();return}if(!enabled||document.hidden)return;
  const rect=stage.getBoundingClientRect(),mobile=matchMedia('(max-width:760px)').matches;
  const line=mobile?rect.bottom+Math.max(32,(innerHeight-rect.bottom)*.46):rect.top+rect.height*.5;
  const centres=articles.map(a=>{const r=a.getBoundingClientRect();return r.top+r.height*.5});
  const b=chapterBlend(centres,line),active=b.mix<.5?b.from:b.to;
  for(let i=0;i<figures.length;i++){
   const f=figures[i],alpha=b.from===b.to?(i===b.from?1:0):i===b.from?(b.mix<1?1:0):i===b.to?b.mix:0;
   f.style.opacity=String(alpha);f.style.visibility=alpha>0?'visible':'hidden';
   f.style.transform='translateY('+((i===b.to&&b.to!==b.from)?(1-b.mix)*12:(i===b.from?-b.mix*12:0))+'px)';
   f.setAttribute('aria-hidden',String(i!==active));
  }
  root.dataset.activeView=articles[active].dataset.view;
 }
 function queue(){if(reduce.matches){disable();return}if(enabled&&!frame&&!document.hidden)frame=requestAnimationFrame(paint)}
 function disable(){
  if(!enabled)return;enabled=false;if(frame){cancelAnimationFrame(frame);frame=0}
  for(let i=0;i<articles.length;i++){figures[i].removeAttribute('style');figures[i].removeAttribute('aria-hidden');articles[i].append(figures[i]);root.append(articles[i])}
  stage.remove();copy.remove();root.classList.remove('is-continuous');delete root.dataset.activeView;
 }
 function sync(){
  if(reduce.matches){disable();return}
  if(!enabled){enabled=true;for(let i=0;i<articles.length;i++){copy.append(articles[i]);stage.append(figures[i])}root.append(copy,stage);root.classList.add('is-continuous')}
  queue();
 }
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',sync);reduce.addEventListener('change',sync);document.addEventListener('visibilitychange',queue);sync();
 return ()=>{disable();removeEventListener('scroll',queue);removeEventListener('resize',sync);reduce.removeEventListener('change',sync);document.removeEventListener('visibilitychange',queue)};
}
