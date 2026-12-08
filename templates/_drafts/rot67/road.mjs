import {sceneAudio} from './scene-audio.mjs?v=audio2';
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
 // The actual pickup is revealed in the original confrontation footage, never as a synthetic sprite.
 const confrontation=road.querySelector('.road-confrontation'),video=confrontation.querySelector('video'),play=confrontation.querySelector('[data-road-play]'),caption=confrontation.querySelector('[data-road-caption]'),skip=confrontation.querySelector('[data-road-skip]');
 const lines=[[.162,2.351,'Who told you that you could scroll here?'],[2.565,4.177,'I thought it was a public website.'],[4.811,5.281,'Public?'],[5.525,7.035,'Yeah. THIS?! Yeah.'],[7.229,8.313,"Public?! It ain't!"],[8.557,10.204,"This ain't no public website."],[10.328,12.38,'This is a priiiiiiivate website!'],[12.674,13.849,'HIT THE ROAD, DUDE!']];
 let confronting=false,finished=false,requested=false,blocked=false,clipGeneration=0;
 // D07.3c3: only a genuine completed playback unlocks Skip for this browsing session.
 let viewed=false;try{viewed=sessionStorage.getItem('rot67-road-completed')==='1'}catch{}
 function syncSkip(){skip.hidden=!viewed&&!finished;skip.textContent=finished?'Continue':'Skip confrontation';road.dataset.confrontationViewed=String(viewed)}
 syncSkip();
 const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Safari/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg|Android/.test(navigator.userAgent))||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const media=[video.dataset.mp4,video.dataset.webm];if(!apple&&video.canPlayType('video/webm; codecs="vp9, opus"'))media.reverse();
 let mediaIndex=0;video.src=media[mediaIndex];
 const driveSpan=()=>Math.max(1,Math.min(road.offsetHeight-stage.clientHeight,stage.clientHeight*2.3));
 const clipFrame=video.closest('.road-clip-frame');
 function fitClip(){if(!video.videoWidth||!video.videoHeight)return;clipFrame.style.setProperty('--clip-aspect',String(video.videoWidth/(video.videoHeight*.54)))}
 video.addEventListener('loadedmetadata',fitClip);fitClip();
 function syncCaption(){const t=video.currentTime;const line=lines.find(c=>t>=c[0]&&t<c[1])?.[2]||'';if(caption.textContent!==line)caption.textContent=line;caption.hidden=!line;road.dataset.dialogueTime=t.toFixed(2)}
 function showPlay(label){play.textContent=label;play.hidden=false}
 function playClip(explicit=false){
  if(!confronting||finished||document.hidden)return;
  if(explicit){blocked=false;video.muted=muted()}
  else if(blocked)return;
  video.muted=muted();const ticket=++clipGeneration;requested=true;
  video.play().then(()=>{if(ticket!==clipGeneration)return;if(!confronting){video.pause();return}play.hidden=true;road.dataset.dialogue='playing'}).catch(()=>{if(ticket!==clipGeneration||video.error)return;blocked=true;showPlay('Play confrontation');road.dataset.dialogue='ready'});
 }
 function leaveClip(){if(!confronting)return;confronting=false;++clipGeneration;video.pause();confrontation.hidden=true;road.dataset.dialogue='paused';requested=false}
 function enterClip(){
  if(confronting)return;confronting=true;confrontation.hidden=false;syncSkip();road.dataset.dialogue=finished?'ended':'ready';stopEngine();stopAmbience();syncCaption();
  if(finished)showPlay('Replay confrontation');else if(motion())playClip();else showPlay('Play confrontation');
 }
 function finishClip(){finished=true;video.pause();road.dataset.dialogue='ended';showPlay('Replay confrontation');caption.hidden=true;syncSkip()}
 function completeClip(){viewed=true;try{sessionStorage.setItem('rot67-road-completed','1')}catch{}finishClip();if(confronting&&active&&!document.hidden)beginExpulsion()}
 video.addEventListener('timeupdate',syncCaption);video.addEventListener('ended',completeClip);
 video.addEventListener('playing',()=>{if(confronting&&!finished)road.dataset.dialogue='playing'});
 video.addEventListener('error',()=>{
  const code=video.error?.code||0;road.dataset.mediaError=String(code);
  if(mediaIndex+1<media.length){mediaIndex++;video.src=media[mediaIndex];video.load();blocked=false;if(confronting&&!finished)playClip();return}
  ++clipGeneration;road.dataset.dialogue='error';showPlay('Retry confrontation')
 });
 play.addEventListener('click',()=>{if(!confronting){requested=true;enterClip()}if(finished){video.currentTime=0;finished=false;syncSkip()}if(video.error){mediaIndex=0;video.src=media[mediaIndex];video.load()}playClip(true)});
 skip.addEventListener('click',()=>{if(!viewed&&!finished)return;finishClip();beginExpulsion()});
 confrontation.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(viewed||finished){finishClip();skip.focus()}else{++clipGeneration;video.pause();blocked=true;showPlay('Resume confrontation');road.dataset.dialogue='ready';play.focus()}});

 let engine=null,approach=0,arrived=false,arrivalCue=0,parkedAt=0;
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
  const progress=clamp(-r.top/driveSpan()),ready=phase==='calm'&&now-startedAt>=3000;
  if(!ready||progress<.09){arrivalCue=0;parkedAt=0;arrived=false}
  else if(progress>=.16&&!arrivalCue){arrivalCue=now}
  const elapsed=arrivalCue?Math.max(0,now-arrivalCue):0;
  const raw=arrivalCue?clamp(elapsed/1250):0;
  approach=raw;
  road.dataset.truckProgress=raw.toFixed(3);
  road.dataset.truckState=!arrivalCue?'waiting':raw>=.999?'parked':'approaching';
  updateEngine(arrivalCue?Math.max(.06,raw):0,!!arrivalCue&&elapsed<1250);
  if(raw>=.999&&!arrived){arrived=true;parkedAt=now;road.dataset.arrivals=String(Number(road.dataset.arrivals||0)+1)}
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
  if(confronting||bed||!active||muted()||context?.state!=='running'||(phase!=='air'&&phase!=='reveal'&&phase!=='calm'))return;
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
 function unlock(){if(muted())return;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;context=sceneAudio();if(!context)return;context.resume().then(startAmbience).catch(()=>{})}catch{}}
 function paint(now){
  if(!ctx||!photo.complete||!photo.naturalWidth||!motion()||now-lastPaint<65)return;lastPaint=now;
  const ratio=Math.min(1,960/Math.max(1,stage.clientWidth),960/Math.max(1,stage.clientHeight));
  const W=Math.max(1,Math.round(stage.clientWidth*ratio)),H=Math.max(1,Math.round(stage.clientHeight*ratio)),t=now/1000;
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  const sw=photo.naturalWidth,sh=photo.naturalHeight,k=Math.max(W/sw,H/sh),ox=(W-sw*k)*.5,oy=(H-sh*k)*.57;
  ctx.clearRect(0,0,W,H);ctx.save();
  // Map the photographed water polygon into exactly the same object-fit: cover crop.
  ctx.beginPath();[[0,.64],[.07,.61],[.17,.57],[.24,.55],[.34,.54],[.46,.54],[.59,.55],[.72,.56],[.86,.58],[1,.60],[1,.628],[.86,.61],[.73,.597],[.60,.60],[.49,.64],[.36,.67],[.20,.70],[.07,.71],[0,.705]].forEach(([x,y],i)=>i?ctx.lineTo(ox+x*sw*k,oy+y*sh*k):ctx.moveTo(ox+x*sw*k,oy+y*sh*k));ctx.closePath();ctx.clip();ctx.globalAlpha=.62;
  for(let y=Math.max(0,Math.floor(oy+sh*k*.53));y<Math.min(H,oy+sh*k*.72);y+=2){const dx=1.1*Math.sin(y*.14+t*1.9)+.6*Math.sin(y*.46-t*2.2),sy=(y-oy)/k;if(sy>=0&&sy+2/k<=sh)ctx.drawImage(photo,0,sy,sw,2/k,ox+dx,y,sw*k,2.2)}
  ctx.restore();road.dataset.rippleFrames=String(Number(road.dataset.rippleFrames||0)+1);
 }
 let porkIntercepted=false;
 function begin(force=false){
  if(entered)return;entered=true;startedAt=performance.now();clearTimeout(auto);auto=0;
  phaseTo(motion()?'cut':'calm');
  if(force&&motion()){road.dataset.cover='true';window.scrollTo({top:road.getBoundingClientRect().top+scrollY,behavior:'instant'})}
  draw(performance.now());
 }
 function draw(now){
  frame=0;const r=road.getBoundingClientRect(),v=vh(),inRange=r.top<=v*.80&&r.bottom>=Math.min(v,stage.clientHeight)*.55;
  active=inRange;
  if(!entered&&inRange){
   // One automatic correction at the boundary, never a repeated scroll trap.
   if(motion()&&!porkIntercepted&&pork.dataset.state!=='ended'&&r.top> -v*1.25){porkIntercepted=true;dispatchEvent(new Event('rot67-pork-intercept'));return}
   if(pork.dataset.takeover==='true'&&pork.dataset.state!=='ended'){road.dataset.cover='false';return}
   begin(false);return
  }
  const elapsed=now-startedAt;
  if(entered&&motion()){
   if(elapsed>=2350)phaseTo('calm');
   else if(elapsed>=1050)phaseTo('reveal');
   else if(elapsed>=790)phaseTo('air');
   else if(elapsed>=180)phaseTo('black');
   road.dataset.cover=String(inRange&&(r.top>0||phase!=='calm'));
  }else{road.dataset.cover='false';if(entered)phaseTo('calm')}
  const runwayProgress=clamp(-r.top/driveSpan());
  if(active&&entered&&motion()&&!confronting)drive(r,v,now);
  const showClip=active&&entered&&phase==='calm'&&(motion()?runwayProgress>=.94&&arrived&&now-parkedAt>=380:requested);
  if(showClip)enterClip();else if(motion())leaveClip();
  if(active&&entered&&!confronting&&(phase==='air'||phase==='reveal'||phase==='calm'))startAmbience();else if(bed)stopAmbience();
  if(active&&entered&&!confronting&&(phase==='reveal'||phase==='calm'))paint(now);
  if(!active||!entered||!motion()||confronting)stopEngine();
  if(!motion()&&active&&entered&&phase==='calm'&&!confronting){confrontation.hidden=false;showPlay('Play confrontation');road.dataset.dialogue='ready'}
  if(!active&&confronting)leaveClip();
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
 for(const ev of ['touchend','pointerup','keydown','click'])addEventListener(ev,unlock,{passive:true});
 const soundObserver=new MutationObserver(()=>{video.muted=muted();if(muted()){stopAmbience();stopEngine()}else if(!confronting)unlock()});
 addEventListener('rot67-audio-state',()=>{if(!muted()&&!confronting)startAmbience()});soundObserver.observe(root,{attributes:true,attributeFilter:['data-rot-sound']});
 for(const q of [reduced,compact])q.addEventListener('change',()=>{checkEnd();schedule()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAmbience();stopEngine();video.pause();if(confronting&&!finished)showPlay('Resume confrontation')}else{schedule();if(!confronting)unlock()}});
 addEventListener('pagehide',()=>{video.pause();stopEngine();stopAmbience();cancelAnimationFrame(frame);clearTimeout(auto);frame=auto=0;context=null});addEventListener('pageshow',()=>{schedule();unlock()});

 // D07.3d1: hand off on genuine playback completion, no input lock.
 const expulsion=document.querySelector('[data-expulsion]');
 const expStage=expulsion.querySelector('.expulsion-stage'),expWorld=expulsion.querySelector('.expulsion-world'),expPhoto=expulsion.querySelector('.expulsion-photo');
 let expBusy=false,expTimer=0,expSettle=0,expFrame=0,expAt=0;
 let departurePrevious=null,departureTime=0,departureBeat=0,departureBus=null;
 function stopDepartureSound(){
  if(departureBus&&context){try{departureBus.gain.cancelScheduledValues(context.currentTime);departureBus.gain.setTargetAtTime(0,context.currentTime,.035)}catch{}}
  departureBeat=0;departurePrevious=null;
 }
 function gravelStep(volume){
  if(muted()||document.hidden||!motion()||!context||context.state!=='running')return;
  try{
   const t=context.currentTime,dur=.19,buffer=context.createBuffer(1,Math.ceil(context.sampleRate*dur),context.sampleRate),data=buffer.getChannelData(0);
   for(let i=0;i<data.length;i++){const p=i/data.length;data[i]=(Math.random()*2-1)*(.4+.6*Math.random())*Math.exp(-p*4.4)}
   const n=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();n.buffer=buffer;filter.type='bandpass';filter.frequency.value=720+Math.random()*350;filter.Q.value=.65;
   if(!departureBus||departureBus.context!==context){departureBus=context.createGain();departureBus.gain.value=0;departureBus.connect(context.destination)}
   departureBus.gain.setTargetAtTime(1,t,.025);gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(volume,t+.018);gain.gain.exponentialRampToValueAtTime(.0001,t+dur);
   n.connect(filter);filter.connect(gain);gain.connect(departureBus);n.start(t);n.stop(t+dur);n.onended=()=>{n.disconnect();filter.disconnect();gain.disconnect()};
  }catch{}
 }
 function frameExpulsion(){
  expFrame=0;
  const w=expStage.clientWidth,h=expStage.clientHeight;if(!w||!h)return;
  const rect=expulsion.getBoundingClientRect(),travel=Math.max(1,expulsion.offsetHeight-h),now=performance.now();
  const visible=rect.top<h&&rect.bottom>0,animated=motion()&&expulsion.dataset.phase!=='swing';
  const raw=animated?clamp(-rect.top/travel):0;
  // Warning -> turn toward the photographed bend -> forward walk -> darkness.
  const turn=ease(clamp((raw-.09)/.24)),walk=clamp((raw-.33)/.55),fade=ease(clamp((raw-.83)/.17));
  const ratio=expPhoto.naturalWidth&&expPhoto.naturalHeight?expPhoto.naturalWidth/expPhoto.naturalHeight:1.5;
  const zoom=1+.55*ease(walk);
  const worldW=Math.max(w*1.08,h*ratio*1.08)*zoom,worldH=worldW/ratio;
  const targetX=.34+.32*turn+.035*ease(walk),targetY=.64+.145*turn+.028*ease(walk);
  const stride=walk>0&&walk<1?Math.sin(walk*Math.PI*22):0;
  const amplitude=Math.min(3,h*.004)*Math.sin(walk*Math.PI);
  const x=Math.min(0,Math.max(w-worldW,w*.5-targetX*worldW+stride*amplitude*.7));
  const y=Math.min(0,Math.max(h-worldH,h*.58-targetY*worldH+Math.cos(walk*Math.PI*44)*amplitude));
  expWorld.style.setProperty('--world-w',worldW+'px');expWorld.style.setProperty('--world-h',worldH+'px');
  expWorld.style.setProperty('--camera-x',x+'px');expWorld.style.setProperty('--camera-y',y+'px');
  expStage.style.setProperty('--departure-fade',String(fade));
  expStage.style.setProperty('--departure-sign-fade',String(1-ease(clamp((walk-.04)/.23))));
  expulsion.dataset.departureProgress=raw.toFixed(3);
  if(expulsion.dataset.phase!=='swing')expulsion.dataset.phase=fade>.98?'dark':fade>.01?'fading':walk>0?'departing':turn>.01?'redirect':'sign';
  if(!visible||!animated||document.hidden||muted()){stopDepartureSound();return}
  if(departurePrevious!==null&&walk>0&&walk<1&&walk>departurePrevious+.002){
   // Footsteps are distance-driven and rate-limited; never loop while stationary.
   departureBeat+=Math.min(.12,walk-departurePrevious);
   if(departureBeat>=.077&&now-departureTime>220){gravelStep(.09*(1-fade));departureBeat=0;departureTime=now}
  }else if(walk<departurePrevious||walk===0||walk===1){departureBeat=0}
  departurePrevious=walk;
 }
 function scheduleExpulsion(){if(!expFrame)expFrame=requestAnimationFrame(frameExpulsion)}
 function whoosh(){
  if(muted()||!motion()||!context||context.state!=='running')return;
  try{const dur=.48,t=context.currentTime,b=context.createBuffer(1,Math.ceil(context.sampleRate*dur),context.sampleRate),a=b.getChannelData(0);let noise=0;
   for(let i=0;i<a.length;i++){noise=.62*noise+.38*(Math.random()*2-1);a[i]=noise}
   const n=context.createBufferSource(),f=context.createBiquadFilter(),g=context.createGain();n.buffer=b;f.type='bandpass';f.frequency.setValueAtTime(280,t);f.frequency.exponentialRampToValueAtTime(1900,t+.16);f.frequency.exponentialRampToValueAtTime(340,t+dur);f.Q.value=.65;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.14,t+.15);g.gain.exponentialRampToValueAtTime(.001,t+dur);n.connect(f);f.connect(g);g.connect(context.destination);n.start(t);n.stop(t+dur);n.onended=()=>{n.disconnect();f.disconnect();g.disconnect()}}catch{}
 }
 function releaseExpulsion(){
  clearTimeout(expTimer);clearTimeout(expSettle);expTimer=expSettle=0;expBusy=false;delete road.dataset.expulsionOut;
  expulsion.dataset.phase='sign';frameExpulsion();
 }
 function beginExpulsion(){
  if(expBusy||document.hidden)return;
  if(!motion()){expulsion.scrollIntoView({behavior:'instant',block:'start'});frameExpulsion();return}
  expBusy=true;expAt=scrollY;stopEngine();stopAmbience();
  // Hold the final frame briefly, then swing away. No scroll/input interception.
  expTimer=setTimeout(()=>{
   if(document.hidden||Math.abs(scrollY-expAt)>Math.max(80,innerHeight*.28)){releaseExpulsion();return}
   road.dataset.expulsionOut='true';whoosh();
   expTimer=setTimeout(()=>{
    if(document.hidden||Math.abs(scrollY-expAt)>Math.max(80,innerHeight*.28)){releaseExpulsion();return}
    expulsion.dataset.phase='swing';frameExpulsion();
    expulsion.scrollIntoView({behavior:'instant',block:'start'});
    expAt=scrollY;expSettle=setTimeout(releaseExpulsion,660);
   },175);
  },120);
 }
 expPhoto.addEventListener('error',()=>{expulsion.dataset.photo='unavailable';if(!expPhoto.dataset.fallback){expPhoto.dataset.fallback='true';expPhoto.src=expPhoto.dataset.localFallback}});
 expPhoto.addEventListener('load',()=>{if(!expPhoto.dataset.fallback)expulsion.dataset.photo='ready';scheduleExpulsion()});
 addEventListener('scroll',scheduleExpulsion,{passive:true});addEventListener('resize',scheduleExpulsion,{passive:true});
 const departureSoundObserver=new MutationObserver(()=>{if(muted())stopDepartureSound()});departureSoundObserver.observe(root,{attributes:true,attributeFilter:['data-rot-sound']});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopDepartureSound();else scheduleExpulsion()});
 addEventListener('pagehide',()=>{stopDepartureSound();releaseExpulsion();cancelAnimationFrame(expFrame);expFrame=0});
 addEventListener('pageshow',scheduleExpulsion);
 for(const q of [reduced,compact])q.addEventListener('change',()=>{if(expBusy)releaseExpulsion();stopDepartureSound();scheduleExpulsion()});
 addEventListener('rot67-final-return-start',()=>{stopDepartureSound();stopEngine();stopAmbience()});
 scheduleExpulsion();
 unlock();schedule();
}
