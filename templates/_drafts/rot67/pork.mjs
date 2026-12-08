// D07.2a: finite fictional call; no real calling API, permissions or scroll lock.
const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
const motion=()=>!reduce.matches&&!compact.matches;
root.classList.toggle('pork-motion',motion());
for(const scene of document.querySelectorAll('[data-pork]')){
 const stage=scene.querySelector('.pork-stage'),status=scene.querySelector('[data-pork-status]'),time=scene.querySelector('[data-pork-time]');
 const incoming=scene.querySelector('.pork-incoming'),connected=scene.querySelector('.pork-connected'),ended=scene.querySelector('.pork-ended');
 let state='waiting',attempt=0,visible=false,started=false,timer=0,clock=0,ringTimer=0,context=null,nodes=[],raf=0;
 const muted=()=>{try{return root.dataset.rotSound==='muted'||sessionStorage.getItem('rot67-sound')==='off'}catch{return root.dataset.rotSound==='muted'}};
 function clear(){clearTimeout(timer);clearInterval(clock);timer=clock=0;stopRing()}
 function stopRing(){clearInterval(ringTimer);ringTimer=0;for(const n of nodes)try{n.stop()}catch{}nodes=[]}
 // A custom two-pulse ringtone, not a copied commercial ringtone.
 function ring(){
  if(!visible||state!=='incoming'||muted()||context?.state!=='running')return;
  const t=context.currentTime;for(const offset of [0,.32]){for(const hz of [440,660]){const o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(0,t+offset);g.gain.linearRampToValueAtTime(.035,t+offset+.025);g.gain.exponentialRampToValueAtTime(.001,t+offset+.22);o.connect(g);g.connect(context.destination);o.start(t+offset);o.stop(t+offset+.24);nodes.push(o);o.onended=()=>{nodes=nodes.filter(n=>n!==o);o.disconnect();g.disconnect()}}}
  scene.dataset.rings=String(Number(scene.dataset.rings||0)+1);
 }
 function startRing(){if(ringTimer)return;ring();ringTimer=setInterval(ring,1650)}
 function unlock(){if(muted())return;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;context??=new A();context.resume().then(()=>{if(state==='incoming'&&visible){stopRing();startRing()}}).catch(()=>{})}catch{}}
 function set(next,message){clear();state=next;scene.dataset.state=next;scene.dataset.attempt=String(attempt);status.textContent=message;incoming.hidden=next!=='incoming';connected.hidden=next!=='connected';ended.hidden=next!=='ended'&&next!=='missed';time.hidden=next!=='connected';if(next==='incoming'&&visible)startRing()}
 function end(message='Call ended'){set('ended',message)}
 function call(){attempt++;set('incoming',attempt===2?'Incoming video call · again':'Incoming video call')}
 function decline(){set('missed','Missed call');if(attempt===1)timer=setTimeout(()=>{if(state==='missed')call()},1700);else if(attempt>=2)timer=setTimeout(()=>end('Two missed calls'),2200)}
 function answer(){set('connected','Connected');time.textContent='00:00';const begin=performance.now();clock=setInterval(()=>{time.textContent='00:'+String(Math.floor((performance.now()-begin)/1000)).padStart(2,'0')},200);timer=setTimeout(()=>end('Call ended'),4500)}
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
 function draw(){
  raf=0;const r=scene.getBoundingClientRect(),vh=window.visualViewport?.height||innerHeight;
  // Stable runway geometry, not the sticky stage's transient visible area.
  // Take over as the final HUSS frame leaves its pin, BEFORE a split screen.
  const takeover=motion()&&r.top<=vh*.98&&r.bottom>=vh*.82;
  const overlap=Math.max(0,Math.min(r.bottom,vh)-Math.max(r.top,0));
  visible=motion()?takeover:overlap>=Math.min(vh,r.height)*.5;
  scene.dataset.takeover=String(takeover);
  if(visible&&!started)begin();
  if(!visible)stopRing();
  if(visible&&state==='incoming'&&!ringTimer)startRing();
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(draw)}
 scene.addEventListener('click',e=>{const action=e.target.closest('[data-pork-action]')?.dataset.porkAction;if(!action)return;if(action==='answer'&&state==='incoming')answer();else if(action==='decline'&&state==='incoming')decline();else if(action==='end')end();else if(action==='replay'){started=true;attempt=0;call()}else if(action==='skip'){e.preventDefault();end('Call ended');const exit=document.getElementById('pork-exit');exit.scrollIntoView({behavior:motion()?'smooth':'instant',block:'start'});exit.focus({preventScroll:true})}});
 scene.addEventListener('keydown',e=>{if(e.key==='Escape'&&['incoming','connected','missed','shutdown'].includes(state)){e.preventDefault();end('Call ended')}});
 for(const event of ['pointerup','keydown'])addEventListener(event,unlock,{passive:true});
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});window.visualViewport?.addEventListener('resize',schedule,{passive:true});
 const observer=new IntersectionObserver(schedule,{threshold:[0,.25,.55,.8,1]});observer.observe(scene);
 for(const q of [reduce,compact])q.addEventListener('change',()=>{root.classList.toggle('pork-motion',motion());schedule()});
 addEventListener('pagehide',()=>{stopRing();context?.close().catch(()=>{});context=null});addEventListener('pageshow',()=>{schedule();unlock()});
 if(motion())set('waiting','Incoming video call');else begin();
 unlock();schedule();
}
