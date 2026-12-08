import {sceneAudio} from './scene-audio.mjs?v=audio2';
// D07.3f1 — opt-in finale, deliberately separate from all scroll controllers.
const exit=document.querySelector('[data-final-exit]');
if(exit){
 const button=exit.querySelector('[data-final-return]');
 const root=document.documentElement,home=new URL(button.dataset.home,document.baseURI);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
 const quiet=()=>{try{return root.dataset.rotSound==='muted'||sessionStorage.getItem('rot67-sound')==='off'}catch{return root.dataset.rotSound==='muted'}};
 const still=()=>reduced.matches||compact.matches;
 let active=false,layer=null,timers=[],audio=null,master=null,art=null,observer=null,impactPoint=null;
 const after=(ms,fn)=>{const id=setTimeout(()=>{timers=timers.filter(x=>x!==id);if(active)fn()},ms);timers.push(id)};
 // Fetch the existing, credited cutout before the reveal, but never put it on screen.
 art=new Image();art.src=button.dataset.figure;art.decode?.().catch(()=>{});
 function closeAudio(){if(audio){try{master?.disconnect()}catch{}audio=null;master=null}}
 function prepareAudio(){
  if(quiet())return;
  try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audio=sceneAudio();if(!audio)return;master=audio.createGain();master.gain.value=.55;master.connect(audio.destination);audio.resume().catch(()=>{})}catch{closeAudio()}
 }
 function sound(kind){
  if(quiet()||!audio||audio.state!=='running'||!master)return;
  try{
   const t=audio.currentTime,duration=kind==='strike'?.42:.24;
   const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate),samples=buffer.getChannelData(0);
   let smooth=0;
   for(let i=0;i<samples.length;i++){const p=i/samples.length,white=Math.random()*2-1;smooth=.82*smooth+.18*white;
    samples[i]=kind==='strike'?(white*.48+smooth*.52)*Math.exp(-p*7.4)*(1+.22*Math.sin(p*91)):smooth*Math.sin(p*Math.PI)*.85}
   const n=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain();n.buffer=buffer;filter.type=kind==='strike'?'highpass':'bandpass';filter.frequency.value=kind==='strike'?1450:680;g.gain.value=kind==='strike'?.38:.2;n.connect(filter);filter.connect(g);g.connect(master);n.start(t);n.onended=()=>{n.disconnect();filter.disconnect();g.disconnect()};
   if(kind==='strike'){const osc=audio.createOscillator(),gain=audio.createGain();osc.type='sine';osc.frequency.setValueAtTime(135,t);osc.frequency.exponentialRampToValueAtTime(39,t+.16);gain.gain.setValueAtTime(.48,t);gain.gain.exponentialRampToValueAtTime(.001,t+.19);osc.connect(gain);gain.connect(master);osc.start(t);osc.stop(t+.2);osc.onended=()=>{osc.disconnect();gain.disconnect()}}
  }catch{}
 }
 function drawGlass(canvas){
  const w=layer.clientWidth||innerWidth,h=layer.clientHeight||innerHeight,d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  const c=canvas.getContext('2d');if(!c)return;c.scale(d,d);
  const cx=w*(impactPoint?.x??.51),cy=h*(impactPoint?.y??.49),reach=Math.hypot(w,h)*1.15;
  let seed=1729;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const spokes=[],count=22;
  for(let i=0;i<count;i++){
   const angle=(i+random()*.55)*Math.PI*2/count,pts=[[cx,cy]];
   for(let j=1;j<=9;j++){const r=reach*Math.pow(j/9,1.65),a=angle+(random()-.5)*.19;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}
   spokes.push(pts);
  }
  function trace(pts,color,width){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.lineJoin='bevel';c.stroke()}
  for(let i=0;i<count;i++){
   const points=spokes[i],next=spokes[(i+1)%count];
   for(let j=1;j<7;j++){if(random()<.16)continue;const a=points[j],b=next[j+(random()<.35?1:0)],mid=[(a[0]+b[0])*.5+(random()-.5)*22,(a[1]+b[1])*.5+(random()-.5)*22];trace([a,mid,b],'rgba(202,219,216,.48)',.75);
    if(j<4&&random()<.65){c.beginPath();c.moveTo(cx,cy);c.lineTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.closePath();c.fillStyle='rgba(185,208,208,'+(random()*.065)+')';c.fill()}}
   trace(points,'rgba(0,0,0,.9)',3.5);trace(points,'rgba(226,240,235,.92)',1.35);
  }
  for(let i=0;i<23;i++){const a=random()*Math.PI*2,r=6+random()*39;trace([[cx,cy],[cx+Math.cos(a)*r,cy+Math.sin(a)*r],[cx+Math.cos(a+.4)*r*1.3,cy+Math.sin(a+.4)*r*1.3]],'rgba(240,245,238,.83)',.8)}
 }
 function cleanup(restoreFocus=false){
  active=false;impactPoint=null;timers.forEach(clearTimeout);timers=[];observer?.disconnect();observer=null;layer?.remove();layer=null;button.disabled=false;closeAudio();
  if(restoreFocus)button.focus({preventScroll:true});
 }
 function reset(){
  // Full home navigation resets all independent scene controllers; sound and first-play history stay intact.
  try{sessionStorage.setItem('rot67-final-return','1');sessionStorage.removeItem('rot67-arrival')}catch{}
  try{history.scrollRestoration='manual'}catch{}
  window.scrollTo({top:0,behavior:'instant'});
  if(location.pathname===home.pathname&&!location.search&&!location.hash){location.reload()}else{location.assign(home.href)}
 }
 function begin(){
  if(active)return;active=true;button.disabled=true;prepareAudio();
  window.dispatchEvent(new Event('rot67-final-return-start'));
  layer=document.createElement('div');layer.className='final-return-effect';layer.dataset.phase='quiet';layer.setAttribute('aria-hidden','true');
  const scene=document.createElement('div');scene.className='final-return-scene';
  // Use the original photographed pixels for both the body and its only bat.
  const ns='http://www.w3.org/2000/svg',rig=document.createElementNS(ns,'svg');
  rig.setAttribute('class','final-return-rig');rig.setAttribute('viewBox','0 0 1170 1180');rig.setAttribute('aria-hidden','true');
  // Hand-traced source-space arm/bat region. The body mask removes the same pixels.
  const armPath='M530 453 L578 466 L580 550 L579 648 L577 715 L574 755 L548 790 L515 853 L464 944 L409 1040 L366 1114 L348 1147 L293 1145 L280 1107 L291 1060 L342 986 L399 899 L462 806 L502 742 L521 711 L520 660 L529 590 L527 509 Z';
  rig.innerHTML='<defs><clipPath id="return-arm-clip"><path d="'+armPath+'"/></clipPath><mask id="return-body-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1170" height="1180"><rect width="1170" height="1180" fill="white"/><path d="'+armPath+'" fill="black"/></mask></defs><g mask="url(#return-body-mask)"><image class="return-body-image" width="1170" height="1180"/></g><g class="return-arm-joint"><g clip-path="url(#return-arm-clip)"><image class="return-arm-image" width="1170" height="1180"/></g><circle class="return-contact" cx="320" cy="1110" r="1" fill="transparent"/></g>';
  for(const im of rig.querySelectorAll('image')){im.setAttribute('href',art.src);im.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',art.src)}
  scene.append(rig);
  const glass=document.createElement('canvas');glass.className='final-return-crack';
  const shards=document.createElementNS(ns,'svg');shards.setAttribute('class','final-return-shards');shards.setAttribute('viewBox','0 0 1000 1000');shards.setAttribute('preserveAspectRatio','none');
  layer.append(scene,glass,shards);document.body.append(layer);
  function hit(){
   // Keep the contact point in viewport space before changing the rig's state.
   if(!still()){const pt=rig.querySelector('.return-contact').getBoundingClientRect(),bounds=layer.getBoundingClientRect();
    if(Number.isFinite(pt.left)&&bounds.width&&bounds.height)impactPoint={x:Math.max(.10,Math.min(.90,(pt.left-bounds.left)/bounds.width)),y:Math.max(.12,Math.min(.88,(pt.top-bounds.top)/bounds.height))}}
   layer.dataset.phase='impact';drawGlass(glass);sound('strike');
   if(!still()){const x=(impactPoint?.x??.51)*1000,y=(impactPoint?.y??.49)*1000;
    for(let i=0;i<17;i++){const angle=i*Math.PI*2/17,r=75+(i%4)*30,dx=Math.cos(angle),dy=Math.sin(angle),p=document.createElementNS(ns,'polygon');
     p.setAttribute('points',[[x+dx*r*.35,y+dy*r*.35],[x+Math.cos(angle-.14)*r,y+Math.sin(angle-.14)*r],[x+Math.cos(angle+.2)*r*1.25,y+Math.sin(angle+.2)*r*1.25]].map(q=>q.join(',')).join(' '));
     p.style.setProperty('--shard-x',dx*95+'px');p.style.setProperty('--shard-y',dy*65+100+'px');p.style.setProperty('--shard-r',(i%2?-1:1)*(9+i%6*8)+'deg');shards.append(p)}
   }
  }
  observer=new MutationObserver(()=>{if(quiet())closeAudio()});observer.observe(root,{attributes:true,attributeFilter:['data-rot-sound']});
  if(still()){
   hit();after(420,()=>{layer.dataset.phase='black';after(280,reset)});return;
  }
  after(65,()=>{layer.dataset.phase='lunge';after(320,()=>sound('swing'));after(610,()=>{hit();after(480,()=>{layer.dataset.phase='black';after(220,reset)})})});
 }
 button.hidden=false;button.addEventListener('click',begin);
 addEventListener('keydown',e=>{if(active&&e.key==='Escape'){e.preventDefault();cleanup(true)}});
 addEventListener('resize',()=>{if(active&&layer?.dataset.phase==='impact')drawGlass(layer.querySelector('canvas'))},{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)cleanup()});
 addEventListener('pagehide',()=>cleanup());
 addEventListener('pageshow',()=>{if(active)cleanup()});
 for(const q of [reduced,compact])q.addEventListener('change',()=>{if(active)cleanup(true)});
}
