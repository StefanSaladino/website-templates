// A fixed duplicate of the *actual current coast* takes over before the section
// boundary, not a second empty beach block. Released only after the Feed is pinned.
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
export function createHussBridge(scene){
 if(scene.dataset.feedScope==='now')return ()=>{};
 const layer=document.createElement('div');layer.className='huss-hijack';layer.setAttribute('aria-hidden','true');layer.inert=true;
 const art=document.createElement('img');art.className='hijack-art';art.src=new URL('./assets/huss-static.webp',import.meta.url).href;art.alt='';art.decoding='async';
 layer.append(art);
 const tear=document.createElement('div');tear.className='hijack-tear';layer.append(tear);
 for(const [y,h] of [[19,6],[46,11],[78,4]]){const band=document.createElement('div');band.className='hijack-band';band.style.setProperty('--band-y',y+'%');band.style.setProperty('--band-h',h+'%');layer.append(band)}
 const label=document.createElement('span');label.className='hijack-status';label.textContent='TRANSMISSION INTERRUPTED';layer.append(label);document.body.append(layer);
 let snapshot=null,original=null;
 function copyCoast(source){
  snapshot?.remove();snapshot=source.cloneNode(true);snapshot.removeAttribute('id');snapshot.className='coast-scene feed-coast-snapshot';snapshot.inert=true;snapshot.setAttribute('aria-hidden','true');
  for(const el of snapshot.querySelectorAll('[id]'))el.removeAttribute('id');
  snapshot.querySelectorAll('.coast-live-art').forEach(el=>el.remove());
  // Keep the settled actors and camera framing from the true scene.
  const img=source.querySelector('.coast-art'),copy=snapshot.querySelector('.coast-art');
  if(img&&copy){const css=getComputedStyle(img);copy.style.objectPosition=css.objectPosition;copy.style.transform=css.transform;copy.style.transformOrigin=css.transformOrigin}
  for(const el of snapshot.querySelectorAll('.encounter')){el.dataset.card='closed';el.querySelector('.encounter-character')?.setAttribute('tabindex','-1')}
  layer.prepend(snapshot);original=source;
 }
 function hide(){layer.dataset.active='false';layer.style.opacity='0';scene.dataset.hijack='inactive';scene.dataset.hijackCover='false';scene.dataset.hijackProgress='0';snapshot?.remove();snapshot=null;original=null}
 return (still)=>{
  if(still){hide();return}
  const vh=scene.querySelector('.feed-stage').clientHeight||innerHeight,r=scene.getBoundingClientRect();
  const q=(vh-r.top)/(vh*1.18);
  const source=document.getElementById('coast-destination')||(document.documentElement.classList.contains('coast-motion')?document.getElementById('coast-layer'):document.querySelector('.coast-fallback'));
  if(q<=0||q>=1||!source||document.documentElement.classList.contains('encounter-lock')){hide();return q>=1?1:0}
  if(!snapshot||source!==original)copyCoast(source);
  const interference=smooth((q-.27)/.06),clear=smooth((q-.95)/.05);
  // Sharp signal break without repetitive full-screen flashes.
  const cut=smooth((q-.34)/.16),tearStrength=interference*(1-clear),shift=(Math.sin(q*49)+Math.sin(q*21)*.55)*13*tearStrength;
  layer.style.opacity=String(1-clear);layer.dataset.active='true';
  label.style.visibility=q>=.95?'hidden':'visible';
  scene.dataset.hijackCover=q<.95?'true':'false';
  layer.style.setProperty('--hijack-static',String(cut));layer.style.setProperty('--hijack-tear',String(tearStrength*(1-.37*cut)));
  layer.style.setProperty('--hijack-controls',String(1-smooth(q/.15)));layer.style.setProperty('--hijack-shift',shift.toFixed(1)+'px');
  label.textContent=q>=.27&&q<.95&&scene.dataset.hussIntroAvailable!=='true'?'In this town, everyone is out partying except me.':'TRANSMISSION INTERRUPTED';
  scene.dataset.hijack=q<.27?'coast':q<.5?'interference':q<.84?'static':'release';scene.dataset.hijackProgress=q.toFixed(3);
  return q;
 };
}
