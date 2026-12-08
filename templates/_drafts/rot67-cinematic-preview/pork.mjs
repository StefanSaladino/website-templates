import {sceneAudio} from './scene-audio.mjs?v=audio2';
// D07.2a: finite fictional call; no real calling API, permissions or scroll lock.
const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
const motion=()=>!reduce.matches&&!compact.matches;
root.classList.toggle('pork-motion',motion());
for(const scene of document.querySelectorAll('[data-pork]')){
 const stage=scene.querySelector('.pork-stage'),status=scene.querySelector('[data-pork-status]'),time=scene.querySelector('[data-pork-time]');
 const incoming=scene.querySelector('.pork-incoming'),connected=scene.querySelector('.pork-connected'),ended=scene.querySelector('.pork-ended');
 let state='waiting',attempt=0,visible=false,started=false,timer=0,clock=0,context=null,ringNode=null,ringBuffer=null,ringLoad=null,raf=0,faceRaf=0;
 const portrait=scene.querySelector('.pork-portrait'),photo=portrait.querySelector('img'),line=scene.querySelector('[data-pork-line]');
 const muted=()=>{try{return root.dataset.rotSound==='muted'||sessionStorage.getItem('rot67-sound')==='off'}catch{return root.dataset.rotSound==='muted'}};
 function clear(keepLine=false){clearTimeout(timer);clearInterval(clock);timer=clock=0;stopRing();cancelAnimationFrame(faceRaf);faceRaf=0;portrait.dataset.live='false';if(!keepLine){scene.dataset.beat='';line.hidden=true;line.textContent=''}}
 function stopRing(){scene.dataset.ringPlaying='false';const n=ringNode;ringNode=null;if(n){try{n.stop()}catch{}try{n.disconnect()}catch{}}}
 // Play the locally packaged recording; use the same mute preference as HUSS.
 function startRing(){
  if(ringNode||!visible||state!=='incoming'||muted()||context?.state!=='running'||!ringBuffer)return;
  const n=context.createBufferSource(),gain=context.createGain();n.buffer=ringBuffer;n.loop=true;gain.gain.value=.46;n.connect(gain);gain.connect(context.destination);ringNode=n;n.onended=()=>{n.disconnect();gain.disconnect();if(ringNode===n)ringNode=null};n.start();
  scene.dataset.rings=String(Number(scene.dataset.rings||0)+1);scene.dataset.ringPlaying='true';
 }
 function unlock(){
  if(muted())return;
  try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;context=sceneAudio();if(!context)return;const c=context;
    ringLoad??=fetch(new URL('./assets/pork-marimba.mp3?v=d072e',import.meta.url)).then(r=>{if(!r.ok)throw Error('Marimba unavailable');return r.arrayBuffer()}).then(b=>c.decodeAudioData(b)).then(b=>{ringBuffer=b;scene.dataset.ringReady='true';startRing()}).catch(()=>{ringLoad=null;scene.dataset.ringReady='false'});
    c.resume().then(startRing).catch(()=>{});
  }catch{}
 }
 // A source-pixel face rig: localized eye blinks and a tiny mouth reaction.
 // Only remap the existing portrait, never draw a replacement character.
 const canvas=document.createElement('canvas');canvas.className='pork-face-live';canvas.width=canvas.height=680;canvas.setAttribute('aria-hidden','true');portrait.insertBefore(canvas,portrait.querySelector('.pork-grain'));
 const ctx=canvas.getContext('2d',{willReadFrequently:true});let patches=null;
 function prepareFace(){
  if(!ctx||!photo.complete||!photo.naturalWidth)return false;
  ctx.drawImage(photo,0,0,680,680);
  patches=[[390,261,27,18,'eye'],[486,254,28,18,'eye'],[448,350,64,20,'mouth']].map(([cx,cy,rx,ry,kind])=>{
    const x=cx-rx,y=cy-ry,w=2*rx+1,h=2*ry+1;
    return {cx,cy,rx,ry,x,y,w,h,kind,base:ctx.getImageData(x,y,w,h),out:ctx.createImageData(w,h)};
  });return true;
 }
 const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
 const pulse=(t,c,w)=>Math.max(0,1-Math.abs(t-c)/w);
 function face(t){
  if(!motion()||!visible||!ctx)return;
  if(!patches&&!prepareFace())return;
  const blink=Math.max(pulse(t,.9,.16),pulse(t,3.25,.16),pulse(t,5.3,.18));
  const react=smooth((t-2.1)/.6)*(1-smooth((t-4.9)/.6));
  ctx.drawImage(photo,0,0,680,680);
  for(const a of patches){
    const {w,h,rx,ry,base,out,kind}=a;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const dx=(x-rx)/rx,dy=(y-ry)/ry,fall=Math.max(0,1-dx*dx-dy*dy),strength=fall*fall;
      let sy=y;
      if(kind==='eye')sy=ry+(y-ry)/(1-.84*blink*strength);
      else sy=y-3.5*react*strength;
      sy=Math.max(0,Math.min(h-1,sy));const sy0=Math.floor(sy),sy1=Math.min(h-1,sy0+1),f=sy-sy0,i=(y*w+x)*4,j=(sy0*w+x)*4,k=(sy1*w+x)*4;
      for(let c=0;c<4;c++)out.data[i+c]=base.data[j+c]*(1-f)+base.data[k+c]*f;
    }
    ctx.putImageData(out,a.x,a.y);
  }
  portrait.dataset.live='true';scene.dataset.faceFrames=String(Number(scene.dataset.faceFrames||0)+1);
 }
 function say(text,beat){line.textContent=text;line.hidden=!text;scene.dataset.beat=beat}
 function cue(hz,seconds=.12){
  if(muted()||context?.state!=='running')return;
  const o=context.createOscillator(),g=context.createGain(),t=context.currentTime;o.type='sine';o.frequency.setValueAtTime(hz,t);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+seconds);o.connect(g);g.connect(context.destination);o.start();o.stop(t+seconds);o.onended=()=>{o.disconnect();g.disconnect()};
 }
 function set(next,message,keepLine=false){clear(keepLine);state=next;scene.dataset.state=next;scene.dataset.attempt=String(attempt);status.textContent=message;incoming.hidden=next!=='incoming';connected.hidden=next!=='connected';ended.hidden=next!=='ended'&&next!=='missed';time.hidden=next!=='connected';if(next==='incoming'&&visible)startRing()}
 function end(message='Call ended',keepLine=false){set('ended',message,keepLine)}
 function call(){attempt++;set('incoming',attempt===2?'Incoming video call · again':'Incoming video call')}
 function decline(){set('missed','Missed call');cue(270);if(attempt===1){say('John Pork is calling back…','callback');timer=setTimeout(()=>{if(state==='missed')call()},2200)}else{say('Fine. I’ll tell the owner.','warning');timer=setTimeout(()=>end('Two missed calls',true),2400)}}
 function answer(){
  set('connected','Connected');cue(720);time.textContent='00:00';const begin=performance.now();let last=-1;
  const tick=now=>{
    if(state!=='connected')return;
    const t=(now-begin)/1000,second=Math.floor(t);
    if(second!==last){last=second;time.textContent='00:'+String(second).padStart(2,'0')}
    if(t<1.6){if(scene.dataset.beat!=='stare')say('','stare')}
    else if(t<3.9){if(scene.dataset.beat!=='answered')say('You actually answered.','answered')}
    else if(t<6.6){if(scene.dataset.beat!=='warning')say('Wait. You’re not supposed to be here.','warning')}
    else if(scene.dataset.beat!=='cut'){say('','cut');cue(210,.23)}
    face(t);faceRaf=requestAnimationFrame(tick)
  };
  faceRaf=requestAnimationFrame(tick);
  timer=setTimeout(()=>{end('Call ended');say('Call disconnected.','disconnected')},7400);
 }
 const crt=scene.querySelector('.pork-crt');
 function captureFeed(){
  const original=document.querySelector('[data-feed] .feed-stage');
  if(!original)return;
  const copy=original.cloneNode(true);
  copy.className+=' pork-feed-snapshot';copy.inert=true;copy.setAttribute('aria-hidden','true');
  copy.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
  copy.querySelectorAll('button,a').forEach(e=>e.setAttribute('tabindex','-1'));
  const originals=original.querySelectorAll('canvas'),copies=copy.querySelectorAll('canvas');
  originals.forEach((c,i)=>{try{copies[i].getContext('2d').drawImage(c,0,0)}catch{}});
  // Freeze the actual final frame; do not recreate or alter the approved feed.
  copy.querySelectorAll('.huss-camera,.huss-pose,.huss-art,.feed-room,.huss-word').forEach((e,i)=>{
   const source=original.querySelectorAll('.huss-camera,.huss-pose,.huss-art,.feed-room,.huss-word')[i];
   if(source){const st=getComputedStyle(source);e.style.transform=st.transform;e.style.visibility=st.visibility;e.style.opacity=st.opacity}
  });
  crt.prepend(copy);
 }
 function begin(){if(started)return;started=true;attempt=0;if(motion()){captureFeed();set('shutdown','');timer=setTimeout(()=>{crt.querySelector('.pork-feed-snapshot')?.remove();call()},1550)}else call()}
 // A rapid swipe crossing the call boundary must not leave the scene stuck waiting.
 addEventListener('rot67-pork-intercept',()=>{if(started&&state==='ended')return;const top=scene.getBoundingClientRect().top+scrollY;window.scrollTo({top,behavior:'instant'});visible=true;scene.dataset.takeover='true';if(!started)begin();schedule()});
 function draw(){
  raf=0;const r=scene.getBoundingClientRect(),vh=window.visualViewport?.height||innerHeight;
  // Stable runway geometry, not the sticky stage's transient visible area.
  // Take over as the final HUSS frame leaves its pin, BEFORE a split screen.
  const takeover=motion()&&r.top<=vh*.98&&r.bottom>=vh*.45;
  const overlap=Math.max(0,Math.min(r.bottom,vh)-Math.max(r.top,0));
  visible=motion()?takeover:overlap>=Math.min(vh,r.height)*.5;
  scene.dataset.takeover=String(takeover);
  if(visible&&!started)begin();
  if(!visible)stopRing();
  if(visible&&state==='incoming')startRing();
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(draw)}
 scene.addEventListener('click',e=>{const action=e.target.closest('[data-pork-action]')?.dataset.porkAction;if(!action)return;if(action==='answer'&&state==='incoming')answer();else if(action==='decline'&&state==='incoming')decline();else if(action==='end')end();else if(action==='replay'){started=true;attempt=0;call()}else if(action==='skip'){e.preventDefault();end('Call ended');const exit=document.getElementById('pork-exit');if(document.querySelector('[data-road]')&&motion())dispatchEvent(new Event('rot67-road-enter'));else exit.scrollIntoView({behavior:'instant',block:'start'});exit.focus({preventScroll:true})}});
 scene.addEventListener('keydown',e=>{if(e.key==='Escape'&&['incoming','connected','missed','shutdown'].includes(state)){e.preventDefault();end('Call ended')}});
 for(const event of ['touchend','pointerup','keydown','click'])addEventListener(event,unlock,{passive:true});
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});window.visualViewport?.addEventListener('resize',schedule,{passive:true});
 const observer=new IntersectionObserver(schedule,{threshold:[0,.25,.55,.8,1]});observer.observe(scene);
 for(const q of [reduce,compact])q.addEventListener('change',()=>{root.classList.toggle('pork-motion',motion());schedule()});
 addEventListener('rot67-audio-state',()=>{if(!muted())startRing()});
 const soundObserver=new MutationObserver(()=>{if(muted())stopRing();else unlock()});soundObserver.observe(root,{attributes:true,attributeFilter:['data-rot-sound']});
 addEventListener('pagehide',()=>{stopRing();context=null;ringLoad=null;ringBuffer=null});addEventListener('pageshow',()=>{schedule();unlock()});
 if(motion())set('waiting','Incoming video call');else begin();
 unlock();schedule();
}
