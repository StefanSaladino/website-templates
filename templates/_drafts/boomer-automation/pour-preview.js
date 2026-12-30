/* Silent looping pour on the Affogato preview. Plays only while the preview is on screen,
   never with reduced motion or data saver; the still image stays underneath. */
(()=>{
 const root=document.documentElement,rm=matchMedia('(prefers-reduced-motion: reduce)');
 const save=!!(navigator.connection&&navigator.connection.saveData);
 const reduced=()=>rm.matches||root.classList.contains('motion-reduced');
 document.querySelectorAll('video[data-pour]').forEach(v=>{
  let seen=false;const art=v.closest('.artwork');
  const want=()=>seen&&!reduced()&&!save&&!document.hidden&&(!art||!root.classList.contains('cinema-active')||art.dataset.visible==='true');
  const sync=()=>{
   if(want()){
    if(!v.getAttribute('src')){v.addEventListener('loadedmetadata',()=>{try{v.currentTime=1.7}catch{}},{once:true});v.src=v.dataset.pour}
    const p=v.play();if(p)p.catch(()=>{});
   }else{if(!v.paused)v.pause();if(reduced())v.classList.remove('is-playing')}
  };
  v.addEventListener('playing',()=>v.classList.add('is-playing'));
  new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;sync()},{rootMargin:'160px 0px'}).observe(v.parentElement);
  if(art)new MutationObserver(sync).observe(art,{attributes:true,attributeFilter:['data-visible','hidden']});
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',sync);
  if(rm.addEventListener)rm.addEventListener('change',sync);
 });
})();
