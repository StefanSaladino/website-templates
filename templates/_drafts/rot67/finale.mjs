import {sceneAudio} from './scene-audio.mjs?v=audio2';
// D07.3f3 — source-pixel two-joint strike. Audio and other scene controllers unchanged.
function returnPose(w,h,t){
 const base=Math.min(h/930,w/420),face={x:640,y:245},shoulder={x:550,y:493};
 // Each beat is camera framing, projected arm reach and bat direction.
 // At the contact beat the actual tip is locked to viewport centre, not clamped.
 const beats=[
 [0,1.53,.29,.82,0,.20,-.21,.24,.86],
 [.23,.77,.29,.90,-.01,.22,-.29,.26,1],
 [.46,.75,.27,.93,-.08,.055,-.34,-.13,1],
 [.65,.77,.26,.95,-.03,-.17,-.26,-.23,1],
 [.73,.77,.26,.95,-.03,-.17,-.26,-.23,1],
 [.91,.77,.225,1.13,-.12,.035,0,0,1.65],
 [1.03,.77,.225,1.13,-.12,.035,0,0,1.65],
 [1.20,.79,.25,1.07,-.02,.12,-.22,.06,1.05],
 [1.44,.79,.25,1.07,-.02,.12,-.22,.06,1.05]
 ];
 let i=0;while(i<beats.length-2&&t>beats[i+1][0])i++;
 const a=beats[i],b=beats[i+1],u=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));
 const smooth=u*u*(3-2*u),q=i===4?u*u:smooth;
 function key(k){
  const s=base*k[3],x=w*k[1]-face.x*s,y=h*k[2]-face.y*s;
  const sh={x:x+shoulder.x*s,y:y+shoulder.y*s};
  const grip={x:sh.x+w*k[4],y:sh.y+h*k[5]};
  const hit=k[0]===.91||k[0]===1.03;
  return {s,x,y,sh,grip,tip:hit?{x:w*.51,y:h*.54}:{x:grip.x+w*k[6],y:grip.y+h*k[7]},width:s*k[8]};
 }
 const A=key(a),B=key(b),mix=(x,y)=>x+(y-x)*q,point=(x,y)=>({x:mix(x.x,y.x),y:mix(x.y,y.y)});
 return {s:mix(A.s,B.s),x:mix(A.x,B.x),y:mix(A.y,B.y),sh:point(A.sh,B.sh),grip:point(A.grip,B.grip),tip:point(A.tip,B.tip),width:mix(A.width,B.width)};
}
function segmentMatrix(a,b,p,q,cross){
 const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l;
 const vx=q.x-p.x,vy=q.y-p.y,len=Math.hypot(vx,vy),tx=len>1e-5?vx/len:ux,ty=len>1e-5?vy/len:uy;
 const along=Math.max(.0001,len/l),A=tx*along*ux+ty*cross*uy,B=ty*along*ux-tx*cross*uy,C=tx*along*uy-ty*cross*ux,D=ty*along*uy+tx*cross*ux;
 return [A,B,C,D,p.x-A*a.x-C*a.y,p.y-B*a.x-D*a.y];
}
const exit=document.querySelector('[data-final-exit]');
if(exit){
 const button=exit.querySelector('[data-final-return]');
 const root=document.documentElement,home=new URL(button.dataset.home,document.baseURI);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
 const quiet=()=>{try{return root.dataset.rotSound==='muted'||sessionStorage.getItem('rot67-sound')==='off'}catch{return root.dataset.rotSound==='muted'}};
 const still=()=>reduced.matches||compact.matches;
 let active=false,layer=null,timers=[],audio=null,master=null,art=null,observer=null,impactPoint=null,frame=0,drawPose=null,lastPoseTime=0;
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
  const spokes=[],count=15;
  for(let i=0;i<count;i++){
   const angle=(i+random()*.55)*Math.PI*2/count,pts=[[cx,cy]];
   for(let j=1;j<=9;j++){const r=reach*Math.pow(j/9,1.65),a=angle+(random()-.5)*.19;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}
   spokes.push(pts);
  }
  function trace(pts,color,width){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.lineJoin='bevel';c.stroke()}
  for(let i=0;i<count;i++){
   const points=spokes[i],next=spokes[(i+1)%count];
   for(let j=1;j<6;j++){if(random()<.25)continue;const a=points[j],b=next[j+(random()<.35?1:0)],mid=[(a[0]+b[0])*.5+(random()-.5)*22,(a[1]+b[1])*.5+(random()-.5)*22];trace([a,mid,b],'rgba(202,219,216,.48)',.75);
    if(j<4&&random()<.65){c.beginPath();c.moveTo(cx,cy);c.lineTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.closePath();c.fillStyle='rgba(185,208,208,'+(random()*.065)+')';c.fill()}}
   trace(points,'rgba(0,0,0,.8)',2.5);trace(points,'rgba(226,240,235,.88)',.95);
  }
  for(let i=0;i<23;i++){const a=random()*Math.PI*2,r=6+random()*39;trace([[cx,cy],[cx+Math.cos(a)*r,cy+Math.sin(a)*r],[cx+Math.cos(a+.4)*r*1.3,cy+Math.sin(a+.4)*r*1.3]],'rgba(240,245,238,.83)',.8)}
 }
 function cleanup(restoreFocus=false){
  active=false;impactPoint=null;cancelAnimationFrame(frame);frame=0;drawPose=null;lastPoseTime=0;timers.forEach(clearTimeout);timers=[];observer?.disconnect();observer=null;layer?.remove();layer=null;button.disabled=false;closeAudio();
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
  const ns='http://www.w3.org/2000/svg',rig=document.createElementNS(ns,'svg');
  rig.setAttribute('class','final-return-rig');rig.setAttribute('aria-hidden','true');
  // Source-space masks, no duplicate prop. Both moving layers retain the source texture.
  const arm='M530 453 L578 466 L580 550 L579 648 L577 715 L570 748 L543 756 L523 738 L520 660 L529 590 L527 509 Z';
  const bat='M540 709 L575 717 L574 755 L548 790 L515 853 L464 944 L409 1040 L366 1114 L348 1147 L293 1145 L280 1107 L291 1060 L342 986 L399 899 L462 806 L502 742 L521 711 Z';
  rig.innerHTML='<defs><clipPath id="return-arm-clip"><path d="'+arm+'"/></clipPath><clipPath id="return-bat-clip"><path d="'+bat+'"/></clipPath><mask id="return-body-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1170" height="1180"><rect width="1170" height="1180" fill="white"/><path d="'+arm+'" fill="black"/><path d="'+bat+'" fill="black"/></mask></defs><g class="return-body-pose"><g mask="url(#return-body-mask)"><image width="1170" height="1180"/></g></g><g class="return-arm-pose"><g clip-path="url(#return-arm-clip)"><image width="1170" height="1180"/></g></g><g class="return-bat-pose"><g clip-path="url(#return-bat-clip)"><image width="1170" height="1180"/></g></g>';
  for(const im of rig.querySelectorAll('image')){im.setAttribute('href',art.src);im.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',art.src)}
  scene.append(rig);
  const body=rig.querySelector('.return-body-pose'),armNode=rig.querySelector('.return-arm-pose'),batNode=rig.querySelector('.return-bat-pose');
  const shoulder={x:550,y:493},grip={x:549,y:729},tip={x:320,y:1110};
  const glass=document.createElement('canvas');glass.className='final-return-crack';
  const shards=document.createElementNS(ns,'svg');shards.setAttribute('class','final-return-shards');shards.setAttribute('viewBox','0 0 1000 1000');shards.setAttribute('preserveAspectRatio','none');
  layer.append(scene,glass,shards);document.body.append(layer);
  drawPose=t=>{
   lastPoseTime=t;const w=layer.clientWidth||innerWidth,h=layer.clientHeight||innerHeight;
   rig.setAttribute('viewBox','0 0 '+w+' '+h);
   const p=returnPose(w,h,t);
   body.setAttribute('transform','matrix('+[p.s,0,0,p.s,p.x,p.y].join(' ')+')');
   armNode.setAttribute('transform','matrix('+segmentMatrix(shoulder,grip,p.sh,p.grip,p.s).join(' ')+')');
   batNode.setAttribute('transform','matrix('+segmentMatrix(grip,tip,p.grip,p.tip,p.width).join(' ')+')');
   return {x:p.tip.x/w,y:p.tip.y/h};
  };
  function hit(point){
   impactPoint=point;layer.dataset.phase='impact';drawGlass(glass);sound('strike');
   if(!still()){const x=point.x*1000,y=point.y*1000;
    for(let i=0;i<13;i++){const angle=i*Math.PI*2/13,r=65+(i%4)*28,dx=Math.cos(angle),dy=Math.sin(angle),p=document.createElementNS(ns,'polygon');
     p.setAttribute('points',[[x+dx*r*.35,y+dy*r*.35],[x+Math.cos(angle-.14)*r,y+Math.sin(angle-.14)*r],[x+Math.cos(angle+.2)*r*1.25,y+Math.sin(angle+.2)*r*1.25]].map(q=>q.join(',')).join(' '));
     p.style.setProperty('--shard-x',dx*95+'px');p.style.setProperty('--shard-y',dy*65+100+'px');p.style.setProperty('--shard-r',(i%2?-1:1)*(9+i%6*8)+'deg');shards.append(p)}
   }
  }
  observer=new MutationObserver(()=>{if(quiet())closeAudio()});observer.observe(root,{attributes:true,attributeFilter:['data-rot-sound']});
  if(still()){
   drawPose(.23);hit({x:.51,y:.54});after(420,()=>{layer.dataset.phase='black';after(280,reset)});return;
  }
  // One clock for body, arm, bat, sound and fracture. No CSS animation race.
  const beginAt=performance.now();let swung=false,struck=false;
  function tick(now){
   frame=0;if(!active)return;const t=Math.min(1.44,(now-beginAt)/1000);
   if(!struck&&t>=.91){const point=drawPose(.91);hit(point);struck=true}
   else{if(!struck)layer.dataset.phase=t<.065?'quiet':'lunge';drawPose(t)}
   if(!swung&&t>=.73){swung=true;if(!struck)sound('swing')}
   if(t<1.44)frame=requestAnimationFrame(tick);
   else{layer.dataset.phase='black';after(220,reset)}
  }
  drawPose(0);frame=requestAnimationFrame(tick);
 }
 button.hidden=false;button.addEventListener('click',begin);
 addEventListener('keydown',e=>{if(active&&e.key==='Escape'){e.preventDefault();cleanup(true)}});
 addEventListener('resize',()=>{if(!active||!drawPose)return;drawPose(lastPoseTime);if(layer?.dataset.phase==='impact')drawGlass(layer.querySelector('canvas'))},{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)cleanup()});
 addEventListener('pagehide',()=>cleanup());
 addEventListener('pageshow',()=>{if(active)cleanup()});
 for(const q of [reduced,compact])q.addEventListener('change',()=>{if(active)cleanup(true)});
}
