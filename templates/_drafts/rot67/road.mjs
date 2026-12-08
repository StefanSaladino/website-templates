// D07.3a — a one-shot cinematic handoff; scroll remains native, no navigation trap.
const root=document.documentElement;
const road=document.querySelector('[data-road]'),pork=document.querySelector('[data-pork]');
if(road&&pork){
 const stage=road.querySelector('.road-stage'),photo=road.querySelector('img'),canvas=road.querySelector('canvas'),ctx=canvas.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
 const motion=()=>!reduced.matches&&!compact.matches;
 const muted=()=>{try{return root.dataset.rotSound==='muted'||sessionStorage.getItem('rot67-sound')==='off'}catch{return root.dataset.rotSound==='muted'}};
 let phase='waiting',startedAt=0,entered=false,active=false,auto=0,frame=0,context=null,bed=null,birds=0,lastBird=0,lastPaint=0;
 const vh=()=>innerHeight;
 const truck=road.querySelector('.road-truck'),truckArt=truck.querySelector('img'),dust=truck.querySelector('.road-dust');
 let engine=null,approach=0,arrived=false,enteredAt=0,lastScroll=scrollY,lastMotion=performance.now(),lastProgress=0;
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>x*x*(3-2*x);
 function stopEngine(){if(!engine)return;const e=engine;engine=null;try{e.g.gain.setTargetAtTime(0,context.currentTime,.045);e.o.stop(context.currentTime+.22);e.sub.stop(context.currentTime+.22);e.n.stop(context.currentTime+.22)}catch{}road.dataset.engine='off'}
 function updateEngine(p,moving){
  if(!active||document.hidden||muted()||context?.state!=='running'||!motion()||p<=.005){stopEngine();return}
  if(!engine){
   const o=context.createOscillator(),sub=context.createOscillator(),g=context.createGain(),filter=context.createBiquadFilter(),ng=context.createGain(),n=context.createBufferSource();
   const b=context.createBuffer(1,context.sampleRate*2,context.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*.4;
   n.buffer=b;n.loop=true;ng.gain.value=.13;o.type='sawtooth';sub.type='triangle';filter.type='lowpass';filter.frequency.value=180;g.gain.value=0;
   o.connect(filter);sub.connect(filter);n.connect(ng);ng.connect(filter);filter.connect(g);g.connect(context.destination);o.start();sub.start();n.start();
   engine={o,sub,n,g,filter,ng};let count=0;const done=()=>{if(++count===3){o.disconnect();sub.disconnect();n.disconnect();ng.disconnect();filter.disconnect();g.disconnect()}};o.onended=sub.onended=n.onended=done;road.dataset.engine='on';
  }
  const e=engine,t=context.currentTime,brake=clamp((p-.84)/.16),rpm=moving?50+28*Math.sin(p*Math.PI):39;
  e.o.frequency.setTargetAtTime(rpm*(1-.22*brake),t,.15);e.sub.frequency.setTargetAtTime(rpm*.5,t,.15);
  e.filter.frequency.setTargetAtTime(105+240*p*(1-.55*brake),t,.14);e.g.gain.setTargetAtTime((.012+.075*p)*(moving?1:.55),t,.18);
 }
 function drive(r,v,now){
  const distance=Math.max(1,road.offsetHeight-v);
  const raw=clamp((-r.top/distance-.16)/.69);
  // Leave an unhurried pond beat even when the visitor scrolls quickly.
  const ready=phase==='calm'&&now-startedAt>=3000;
  const target=ready?raw:0;
  approach=target;
  const p=ease(target),mobile=innerWidth<700;
  const x=(mobile?88:94)-(mobile?38:37)*p;
  const y=63+29*p;
  const size=(mobile?7:5)+(mobile?78:61)*Math.pow(p,1.5);
  const braking=clamp((target-.86)/.14);
  truck.style.setProperty('--truck-x',x+'%');truck.style.setProperty('--truck-y',y+'%');truck.style.setProperty('--truck-width',size+'%');
  truck.style.setProperty('--truck-opacity',String(clamp(target*14)));
  truck.style.setProperty('--truck-pitch',(-1.3*Math.sin(braking*Math.PI))+'deg');
  truck.style.setProperty('--truck-bounce',(Math.sin(target*58)*(1-braking)*1.6)+'px');
  truck.style.setProperty('--dust',String(Math.sin(target*Math.PI)*.22));
  road.dataset.truckProgress=target.toFixed(3);
  road.dataset.truckState=target<=.005?'waiting':target>=.999?'parked':'approaching';
  if(Math.abs(lastProgress-target)>.0005){lastMotion=now;lastProgress=target}
  const moving=now-lastMotion<230&&target<.999;
  updateEngine(target,moving);
  if(target>=.999&&!arrived){arrived=true;road.dataset.arrivals=String(Number(road.dataset.arrivals||0)+1)}
  if(target<.92)arrived=false;
 }
 const phaseTo=p=>{if(phase!==p){phase=p;road.dataset.phase=p}};
 function stopAmbience(){
  if(bed){const old=bed;bed=null;const t=context.currentTime;old.gain.gain.cancelScheduledValues(t);old.gain.gain.setTargetAtTime(0,t,.075);setTimeout(()=>{try{old.noise.stop()}catch{}old.noise.disconnect();old.filter.disconnect();old.water.disconnect();old.waterFilter.disconnect();old.gain.disconnect()},350)}
  clearTimeout(birds);birds=0;road.dataset.ambience='off';
 }
 function chirp(){
  if(!bed||!active||muted()||context?.state!=='running')return;
  const now=context.currentTime;
  for(const d of [0,.17,.38]){const o=context.createOscillator(),g=context.createGain(),t=now+d;o.type='sine';o.frequency.setValueAtTime(2300+d*420,t);o.frequency.exponentialRampToValueAtTime(3900-d*600,t+.055);o.frequency.exponentialRampToValueAtTime(2650,t+.13);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.012,t+.035);g.gain.exponentialRampToValueAtTime(.001,t+.14);o.connect(g);g.connect(bed.gain);o.start(t);o.stop(t+.15);o.onended=()=>{o.disconnect();g.disconnect()}}
  birds=setTimeout(chirp,3500+Math.random()*3300);
 }
 function startAmbience(){
  if(bed||!active||muted()||context?.state!=='running'||(phase!=='air'&&phase!=='reveal'&&phase!=='calm'))return;
  // Quiet procedural ambience, not an attributed field recording.
  const rate=context.sampleRate,buffer=context.createBuffer(1,rate*4,rate),data=buffer.getChannelData(0);
  let s=0;for(let i=0;i<data.length;i++){s=.975*s+.025*(Math.random()*2-1);data[i]=s*2.8}
  const noise=context.createBufferSource(),water=context.createBufferSource(),filter=context.createBiquadFilter(),waterFilter=context.createBiquadFilter(),gain=context.createGain();
  noise.buffer=water.buffer=buffer;noise.loop=water.loop=true;water.playbackRate.value=1.6;
  filter.type='lowpass';filter.frequency.value=330;waterFilter.type='bandpass';waterFilter.frequency.value=780;waterFilter.Q.value=.5;
  noise.connect(filter);filter.connect(gain);water.connect(waterFilter);waterFilter.connect(gain);gain.connect(context.destination);
  gain.gain.setValueAtTime(0,context.currentTime);gain.gain.linearRampToValueAtTime(.22,context.currentTime+1.1);noise.start();water.start();bed={noise,water,filter,waterFilter,gain};
  road.dataset.ambience='on';chirp();
 }
 function unlock(){if(muted())return;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;context??=new A();context.resume().then(startAmbience).catch(()=>{})}catch{}}
 function paint(now){
  if(!ctx||!photo.complete||!photo.naturalWidth||!motion()||now-lastPaint<65)return;lastPaint=now;
  const W=canvas.width,H=canvas.height,t=now/1000;ctx.clearRect(0,0,W,H);ctx.save();
  // Follow the photographed shoreline, not the grass or trees. Source pixel displacement only.
  ctx.beginPath();[[0,.64],[.07,.61],[.17,.57],[.24,.55],[.34,.54],[.46,.54],[.59,.55],[.72,.56],[.86,.58],[1,.60],[1,.628],[.86,.61],[.73,.597],[.60,.60],[.49,.64],[.36,.67],[.20,.70],[.07,.71],[0,.705]].forEach(([x,y],i)=>i?ctx.lineTo(x*W,y*H):ctx.moveTo(x*W,y*H));ctx.closePath();ctx.clip();ctx.globalAlpha=.78;
  for(let y=Math.floor(H*.53);y<H*.72;y+=2){const dx=1.5*Math.sin(y*.14+t*1.9)+.7*Math.sin(y*.46-t*2.2);ctx.drawImage(photo,0,y/H*photo.naturalHeight,photo.naturalWidth,2/H*photo.naturalHeight,dx,y,W,2.2)}
  ctx.restore();road.dataset.rippleFrames=String(Number(road.dataset.rippleFrames||0)+1);
 }
 function begin(force=false){
  if(entered)return;entered=true;startedAt=performance.now();clearTimeout(auto);auto=0;
  phaseTo(motion()?'cut':'calm');
  if(force&&motion()){road.dataset.cover='true';window.scrollTo({top:road.getBoundingClientRect().top+scrollY,behavior:'instant'})}
  draw(performance.now());
 }
 function draw(now){
  frame=0;const r=road.getBoundingClientRect(),v=vh(),inRange=r.top<=v*.80&&r.bottom>=v*.75;
  active=inRange;
  if(!entered&&inRange){begin(false);return}
  const elapsed=now-startedAt;
  if(entered&&motion()){
   if(elapsed>=2350)phaseTo('calm');
   else if(elapsed>=1050)phaseTo('reveal');
   else if(elapsed>=790)phaseTo('air');
   else if(elapsed>=180)phaseTo('black');
   road.dataset.cover=String(inRange&&(r.top>0||phase!=='calm'));
  }else{road.dataset.cover='false';if(entered)phaseTo('calm')}
  if(active&&entered&&(phase==='air'||phase==='reveal'||phase==='calm'))startAmbience();else if(bed)stopAmbience();
  if(active&&entered&&(phase==='reveal'||phase==='calm'))paint(now);
  if(active&&entered&&motion())drive(r,v,now);else stopEngine();
  if(active&&entered&&motion())schedule();
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
 function checkEnd(){
  clearTimeout(auto);auto=0;
  if(entered||!motion()||pork.dataset.state!=='ended'||pork.dataset.takeover!=='true')return;
  // Give the approved single decline punchline time to land before the automatic cut.
  auto=setTimeout(()=>{if(!entered&&pork.dataset.state==='ended'&&pork.dataset.takeover==='true')begin(true)},2200);
 }
 const stateObserver=new MutationObserver(checkEnd);stateObserver.observe(pork,{attributes:true,attributeFilter:['data-state','data-takeover']});
 addEventListener('rot67-road-enter',()=>begin(true));
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});visualViewport?.addEventListener('resize',schedule,{passive:true});
 for(const ev of ['pointerup','keydown'])addEventListener(ev,unlock,{passive:true});
 const soundObserver=new MutationObserver(()=>{if(muted()){stopAmbience();stopEngine()}else unlock()});soundObserver.observe(root,{attributes:true,attributeFilter:['data-rot-sound']});
 for(const q of [reduced,compact])q.addEventListener('change',()=>{checkEnd();schedule()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAmbience();stopEngine()}else{schedule();unlock()}});
 addEventListener('pagehide',()=>{stopEngine();stopAmbience();cancelAnimationFrame(frame);clearTimeout(auto);frame=auto=0;context?.close().catch(()=>{});context=null});addEventListener('pageshow',()=>{schedule();unlock()});
 unlock();schedule();
}
