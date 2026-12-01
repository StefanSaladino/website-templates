// Two physical layers: one committed shot, one adjacent/prepared or incoming shot.
// The committed image is never cleared until the incoming shot has become opaque.
const scenes=[...document.querySelectorAll('.scene')],journey=document.querySelector('#journey'),motion=document.querySelector('#motion'),layers=[...document.querySelectorAll('.film-layer')],mq=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width:760px)');
const records=layers.map(layer=>({layer,img:layer.querySelector('img'),v:layer.querySelector('video'),hold:layer.querySelector('.film-hold'),index:-1,epoch:0,posterReady:false,frameReady:false,codec:'',failed:false,playing:false,blocked:false,playPending:false,playAttempt:0,advanceStarted:false,lastTime:0,lastProgress:0,recoveries:0,forceWebm:false}));
let lang='it',paused=false,enabled=false,active=-1,committed=null,pending=null,raf=0,fade=0,deadline=0,direction=1,lastY=0;
const credits=document.querySelector('#credits');
const sound=document.querySelector('#sound'),score=document.querySelector('#score');
let soundOn=true,soundRequest=0,soundPending=false,soundFailed=false,soundBlocked=false;
const creditsInView=()=>credits.getBoundingClientRect().top<=innerHeight*.56;
function soundLabel(){
 sound.setAttribute('aria-pressed',String(soundOn&&!soundBlocked));
 sound.dataset.pending=String(soundBlocked);
 const label=soundFailed?(lang==='it'?'Audio non disponibile; riprova':'Sound unavailable; retry'):soundBlocked?(lang==='it'?'Attiva audio':'Enable sound'):(lang==='it'?(soundOn?'Disattiva audio':'Attiva audio'):(soundOn?'Mute sound':'Enable sound'));
 sound.setAttribute('aria-label',label);sound.title=label;
 sound.querySelector('.sound-label').textContent=lang==='it'?'Audio':'Sound';
}
function pauseScore(){
 if(score.paused&&!soundPending)return;
 soundRequest++;soundPending=false;score.pause();
}
function syncScore(gesture=false){
 const allowed=soundOn&&enabled&&!paused&&!document.hidden&&!creditsInView()&&journey.getBoundingClientRect().top<innerHeight;
 if(!allowed){pauseScore();return;}
 if(score.ended||!score.paused||(!gesture&&(soundPending||soundBlocked)))return;
 if(!score.getAttribute('src'))score.src='assets/skyward.mp3';
 const req=++soundRequest;soundPending=true;
 score.play().then(()=>{
  if(req!==soundRequest)return;soundPending=false;soundBlocked=false;soundFailed=false;journey.dataset.sound='playing';soundLabel();
 }).catch(e=>{
  if(req!==soundRequest)return;soundPending=false;
  if(e.name==='AbortError')return;
  if(e.name==='NotAllowedError'){soundBlocked=true;journey.dataset.sound='awaiting-gesture';soundLabel();return;}
  soundOn=false;soundFailed=true;soundBlocked=false;journey.dataset.sound='unavailable';soundLabel();
 });
}
sound.addEventListener('click',()=>{
 if(soundOn&&soundBlocked){syncScore(true);return;}
 if(soundOn&&score.ended){score.currentTime=0;syncScore(true);return;}
 soundOn=!soundOn;
 if(soundOn){if(soundFailed){score.load();}soundFailed=false;soundBlocked=false;syncScore(true);}
 else{soundBlocked=false;pauseScore();journey.dataset.sound='off';}
 soundLabel();
});
score.addEventListener('ended',()=>{soundLabel();journey.dataset.sound='ended';});
score.addEventListener('error',()=>{soundOn=false;soundFailed=true;soundBlocked=false;soundLabel();journey.dataset.sound='unavailable';});
score.addEventListener('pause',()=>{if(soundOn&&!soundBlocked&&!score.ended)journey.dataset.sound='paused';});
score.addEventListener('playing',()=>{soundBlocked=false;soundFailed=false;soundLabel();journey.dataset.sound='playing';});
// Use the actual replay gesture to authorize resuming audio on mobile.
// Move to the opening before asking the media element to play; a delayed
// scroll callback can lose the transient user activation on iOS.
document.addEventListener('click',e=>{
 const link=e.target.closest('a[href="#apertura"]');
 if(!link||!link.closest('#credits,.closing'))return;
 if(!enabled)return; // keep native hash navigation for reduced-motion mode
 e.preventDefault();userNavigation();paused=false;
 scenes[0].scrollIntoView({behavior:'instant',block:'start'});
 if(score.readyState>0)score.currentTime=0;
 // Always restart, including when the soundtrack was muted or blocked.
 active=-1;committed=pending=null;clearTimeout(fade);clearTimeout(deadline);for(const r of records)clear(r);
 delete journey.dataset.prepared;delete journey.dataset.lastAutoFrom;
 update();retryFilmFromGesture();syncScore(true);
});

let autoTarget=null,autoTimer=0,manualAt=-Infinity,queuedEnd=null;
function stopAuto(cancelScroll=false){
 const hadTarget=autoTarget!==null;autoTarget=null;clearTimeout(autoTimer);delete journey.dataset.autoAdvance;
 if(cancelScroll){queuedEnd=null;if(committed)committed.advanceStarted=false;if(hadTarget)window.scrollTo({top:scrollY,behavior:'instant'});}
 else if(queuedEnd){const r=queuedEnd;queuedEnd=null;requestAnimationFrame(()=>advance(r));}
}
function userNavigation(){manualAt=performance.now();stopAuto(true);}
function chapterAtViewport(){const y=innerHeight*.56;let i=0;for(let k=0;k<scenes.length;k++)if(scenes[k].getBoundingClientRect().top<=y)i=k;return i;}
function advance(r,overlap=false){
 if(!canPlay()||r!==committed||r.index!==active||r.advanceStarted||(!r.v.ended&&!overlap)||chapterAtViewport()!==r.index||performance.now()-manualAt<450)return false;
 if(autoTarget!==null){queuedEnd=r;return false;}
 const next=scenes[r.index+1]||credits;
 r.advanceStarted=true;journey.dataset.handoff=overlap?'overlap':'end';journey.dataset.handoffRemaining=String(Math.max(0,r.v.duration-r.v.currentTime));
 autoTarget=next;journey.dataset.autoAdvance=next.id;journey.dataset.lastAutoFrom=String(r.index);
 // A native scroll keeps the existing transition and text in sync. No
 // intercepting wheel events, synthetic end events, or timer-based clip cuts.
 next.scrollIntoView({behavior:'smooth',block:'start'});
 autoTimer=setTimeout(()=>stopAuto(),2200);return true;
}
addEventListener('wheel',userNavigation,{passive:true});
addEventListener('touchstart',e=>{if(!e.target.closest('button,a,summary'))userNavigation();},{passive:true});
addEventListener('pointerdown',e=>{if(!e.target.closest('button,a,summary'))userNavigation();},{passive:true});
addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key)&&!e.target.closest('button,a,input,summary'))userNavigation();});
document.addEventListener('click',e=>{if(e.target.closest('a[href^="#"]'))userNavigation();});
const mode=()=>small.matches?'720':'1080';
const visible=()=>!document.hidden&&!creditsInView()&&journey.getBoundingClientRect().bottom>0&&journey.getBoundingClientRect().top<innerHeight;
const canPlay=()=>enabled&&!paused&&!mq.matches&&visible();
const spare=()=>records.find(r=>r!==committed);
function language(next){lang=next;document.documentElement.lang=next;document.querySelector("#language-nav").setAttribute("aria-label",next==="it"?"Lingua":"Language");for(const el of document.querySelectorAll('[data-it][data-en]'))el.textContent=el.dataset[next];for(const id of ['it','en'])document.querySelector('#lang-'+id).setAttribute('aria-pressed',String(next===id));motionLabel();soundLabel();try{localStorage.setItem('oltre-language',next)}catch{}}
function motionLabel(){const target=pending||committed,blocked=!!(target?.blocked||target?.failed);motion.dataset.blocked=String(blocked);motion.textContent=blocked&&!paused?(lang==='it'?'Avvia film':'Play film'):paused?(lang==='it'?'Riprendi film':'Resume film'):(lang==='it'?'Pausa film':'Pause film');motion.setAttribute('aria-pressed',String(paused));}
function holdRealFrame(r){
 if(!r||r.index<0||(!r.layer.classList.contains('is-active')&&!r.layer.classList.contains('is-incoming')&&r!==pending))return;
 const v=r.v,c=r.hold;
 // A single authentic frame, captured only when playback stops or stalls.
 // On platforms that cannot draw it, use the actual source poster instead.
 if(v.readyState>=2&&v.videoWidth&&v.videoHeight){
  try{const w=Math.min(v.videoWidth,1280);c.width=w;c.height=Math.round(v.videoHeight*w/v.videoWidth);const ctx=c.getContext('2d');if(!ctx)throw Error('No canvas context');ctx.drawImage(v,0,0,c.width,c.height);r.layer.classList.add('is-held');}
  catch{r.layer.classList.remove('is-held');}
 }
 r.layer.classList.remove('is-presenting');
}
function showMotion(r){r.layer.classList.remove('is-held');r.layer.classList.add('is-presenting');}
function progress(r){
 const now=performance.now(),v=r.v;
 if(!canPlay()||v.paused||v.ended)return;
 if(v.currentTime>r.lastTime+.025){r.lastTime=v.currentTime;r.lastProgress=now;r.playing=true;showMotion(r);state(r);}
}
function recoverStall(){
 const r=pending||committed;
 if(!canPlay()||!r||r.index!==active||r.failed||r.blocked||r.v.ended||!r.v.getAttribute('src'))return;
 progress(r);
 if(performance.now()-r.lastProgress<3500)return;
 if(r.recoveries>=2){r.failed=true;r.v.autoplay=false;r.v.pause();holdRealFrame(r);state(r);motionLabel();return;}
 // Release the competing decoder before reloading. Keep the actual frame
 // over the surface, and retry once with the alternative codec if needed.
 const other=records.find(x=>x!==r);
 if(other&&other!==committed)clear(other);
 if(r===pending&&committed){committed.v.autoplay=false;committed.v.pause();}
 r.recoveries++;r.lastProgress=performance.now();r.lastTime=0;
 holdRealFrame(r);r.epoch++;r.playPending=false;r.playing=false;r.frameReady=false;r.blocked=false;
 if(r.recoveries===2)r.forceWebm=r.codec!=='vp9';
 journey.dataset.recovery=String(r.recoveries);
 loadVideo(r,r.epoch,true);
}
setInterval(recoverStall,500);
function stopAll(){for(const r of records){r.v.autoplay=false;r.v.pause();}}
function clear(r){if(!r)return;r.epoch++;r.index=-1;r.posterReady=r.frameReady=r.failed=r.playing=r.blocked=r.playPending=r.advanceStarted=false;r.lastTime=0;r.lastProgress=performance.now();r.recoveries=0;r.forceWebm=false;r.v.autoplay=false;r.v.onplaying=r.v.onended=r.v.onerror=r.v.onloadeddata=r.v.ontimeupdate=r.v.onpause=r.v.onwaiting=null;r.v.pause();if(r.v.hasAttribute('src')){r.v.removeAttribute('src');r.v.load();}r.layer.classList.remove('is-active','is-incoming','is-revealed','is-playing','is-prepared','is-starting','is-priming','is-presenting','is-held');r.hold.width=1;r.hold.height=1;}
function state(r){if(creditsInView()){journey.dataset.playback='credits';return;}if(r.index!==active)return;journey.dataset.codec=r.codec||'poster';journey.dataset.playback=r.v.ended?'ended':r.playing&&r.frameReady?'video':'poster';if(r.failed)journey.dataset.mediaError='Video unavailable; original frame retained';else delete journey.dataset.mediaError;}
function firstFrame(r,epoch){
 const done=()=>{if(r.epoch!==epoch)return;r.frameReady=true;r.layer.classList.add('is-playing');r.layer.classList.remove('is-starting');if(r===pending)reveal(r);if(r===committed)state(r);};
 // loadeddata already represents decoded pixels; requestVideoFrameCallback is
 // not used for preloading a paused element (it may never fire).
 if(r.v.readyState>=2)done();
}
function loadVideo(r,epoch,autoPlay){
 const v=r.v,slug=scenes[r.index].id;let fallback=r.forceWebm||!v.canPlayType('video/mp4; codecs="avc1.640028"');
 const source=()=>{r.codec=fallback?'vp9':'h264';r.frameReady=false;r.failed=false;r.layer.classList.remove('is-playing','is-presenting');r.lastProgress=performance.now();const path='assets/edit/'+slug+(fallback?'-720.webm':'-'+mode()+'.mp4');if(v.getAttribute('src')===path)v.load();else v.src=path;};
 const fail=()=>{if(epoch!==r.epoch)return;if(!fallback){fallback=true;source();if(r===pending||r===committed)start(r);return;}r.failed=true;if(r===pending&&r.posterReady)reveal(r);if(r===committed)state(r);motionLabel();};
 v.muted=true;v.defaultMuted=true;v.setAttribute('muted','');v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.preload='auto';v.controls=false;v.removeAttribute('controls');v.removeAttribute('poster');v.disablePictureInPicture=true;v.disableRemotePlayback=true;v.autoplay=autoPlay&&canPlay();
 v.onloadeddata=()=>firstFrame(r,epoch);
 v.onplaying=()=>{if(epoch!==r.epoch)return;if(!canPlay()||(r!==pending&&r!==committed)){v.pause();return;}r.blocked=false;r.playing=true;r.lastProgress=performance.now();showMotion(r);motionLabel();delete journey.dataset.autoplayBlocked;firstFrame(r,epoch);state(r);if(r===committed)prepareAdjacent();};
 v.onpause=()=>{if(epoch===r.epoch)holdRealFrame(r);};
 v.onwaiting=()=>{if(epoch===r.epoch&&r.playing){r.playing=false;holdRealFrame(r);state(r);}};
 v.onended=()=>{if(epoch!==r.epoch)return;holdRealFrame(r);if(creditsInView()){journey.dataset.playback='credits';return;}if(r.index!==active||(r!==pending&&r!==committed))return;r.playing=false;journey.dataset.playback='ended';advance(r);};
 // Only overlap authentic final frames when the adjacent shot is decoded.
 // The final chapter still runs to EOF, and a slow connection uses normal EOF.
 v.ontimeupdate=()=>{if(epoch!==r.epoch)return;progress(r);if(r===committed&&r.v.currentTime>=.4)prepareAdjacent();if(r!==committed||r.index===scenes.length-1||!Number.isFinite(v.duration)||v.duration-v.currentTime>.85||v.duration-v.currentTime<=0)return;const next=spare();if(next?.index===r.index+1&&next.frameReady&&!next.failed)advance(r,true);};
 v.onerror=fail;r.retry=fail;source();if(autoPlay)start(r);
}
function start(r,explicit=false){
 if(!r||!canPlay()||r.index<0||r.failed||(!explicit&&(r.playPending||r.blocked)))return;
 const epoch=r.epoch,attempt=++r.playAttempt;r.blocked=false;r.v.autoplay=true;r.playPending=true;r.lastProgress=performance.now();
 r.v.play().then(()=>{if(epoch===r.epoch&&attempt===r.playAttempt)r.playPending=false;}).catch(e=>{
  if(epoch!==r.epoch||attempt!==r.playAttempt)return;r.playPending=false;
  if(!canPlay()||e.name==='AbortError')return;
  if(e.name==='NotSupportedError'){r.retry?.();return;}
  if(e.name==='NotAllowedError'){
   r.blocked=true;r.v.autoplay=false;
   if(r===pending&&r.posterReady)reveal(r);
   if(r===committed||r===pending){journey.dataset.autoplayBlocked='true';motionLabel();state(r);}
   return;
  }
  r.failed=true;if(r===pending&&r.posterReady)reveal(r);if(r===committed)state(r);motionLabel();
 });
}
function prepare(r,i,play=false){
 clear(r);r.index=i;const epoch=r.epoch;r.img.src='assets/edit/'+scenes[i].id+'.jpg';
 if(!committed&&r===pending){r.layer.classList.add('is-active','is-starting');}
 else if(r===pending){r.layer.classList.add('is-priming');}
 else r.layer.classList.add('is-prepared');
 r.img.decode().then(()=>{if(epoch!==r.epoch)return;r.posterReady=true;if(r===pending&&(!canPlay()||r.failed||r.frameReady))reveal(r);}).catch(()=>{if(epoch===r.epoch&&r===pending&&r.frameReady)reveal(r);});
 if(enabled&&!mq.matches&&!paused&&visible())loadVideo(r,epoch,play);
}
function settle(r){
 clearTimeout(fade);clearTimeout(deadline);if(!r||r!==pending)return;
 const previous=committed;r.layer.classList.remove('is-incoming','is-revealed','is-prepared','is-priming');r.layer.classList.add('is-active');committed=r;pending=null;journey.dataset.transition='settled';journey.dataset.committed=String(r.index);if(previous&&previous!==r)clear(previous);state(r);motionLabel();if(r.v.ended)advance(r);else prepareAdjacent();
}
function reveal(r){
 if(r!==pending||r.layer.classList.contains('is-incoming')||(!r.posterReady&&!r.frameReady))return;
 clearTimeout(deadline);r.layer.classList.remove('is-prepared','is-priming');
 if(!committed){settle(r);return;}
 // The outgoing layer remains opaque through the entire fade.
 r.layer.classList.add('is-incoming');journey.dataset.transition='dissolving';const epoch=r.epoch;
 requestAnimationFrame(()=>{if(r===pending&&r.epoch===epoch){r.layer.classList.add('is-revealed');fade=setTimeout(()=>settle(r),780);}});
}
function prepareAdjacent(){
 if(!canPlay()||pending||!committed||!committed.frameReady||committed.v.paused||committed.v.currentTime<.4||committed.v.readyState<3||navigator.connection?.saveData)return;
 const i=committed.index+direction;if(i<0||i>=scenes.length)return;
 const boundary=direction>0?scenes[i].getBoundingClientRect().top:scenes[committed.index].getBoundingClientRect().top;
 if(direction>0&&boundary>innerHeight*1.7||direction<0&&boundary< -innerHeight*.7)return;
 const r=spare();if(r.index!==i)prepare(r,i);
 journey.dataset.prepared=String(i);
}
function choose(i){
 if(i===active)return;active=i;journey.dataset.chapter=String(i);journey.dataset.playback='poster';journey.dataset.transition='preparing';delete journey.dataset.mediaError;delete journey.dataset.prepared;delete journey.dataset.recovery;
 if(pending){if(pending.layer.classList.contains('is-revealed'))settle(pending);else{clearTimeout(deadline);clearTimeout(fade);clear(pending);pending=null;}}
 if(committed?.index===i){committed.lastProgress=performance.now();start(committed);state(committed);journey.dataset.transition='settled';return;}
 // During a verified adjacent automatic handoff, let the outgoing tail
 // keep moving beneath the incoming dissolve. Manual navigation cuts audio
 // and playback immediately. The outgoing layer is cleared at settle.
 if(committed&&!(autoTarget===scenes[i]&&committed.advanceStarted&&!committed.v.ended)){committed.v.autoplay=false;committed.v.pause();}
 const r=spare();pending=r;if(r.index!==i)prepare(r,i,true);else {r.layer.classList.remove('is-prepared');r.layer.classList.add('is-priming');if(r.frameReady)reveal(r);if(canPlay())start(r);}
 if(!committed&&r.posterReady||r.frameReady||(!canPlay()&&r.posterReady))reveal(r);motionLabel();
 // A slow connection may fall back to the authentic poster, but never black.
 deadline=setTimeout(()=>{if(r===pending&&r.posterReady)reveal(r);},1400);
}
function update(){
 raf=0;if(!enabled){pauseScore();return;}const y=innerHeight*.56;let i=0;const pos=scrollY;if(Math.abs(pos-lastY)>2)direction=pos>lastY?1:-1;lastY=pos;
 if(autoTarget&&(Math.abs(autoTarget.getBoundingClientRect().top)<5||(autoTarget===credits&&scrollY+innerHeight>=document.documentElement.scrollHeight-5)))stopAuto();
 const atCredits=creditsInView();motion.hidden=sound.hidden=atCredits;
 if(!visible()||atCredits){if(atCredits)journey.dataset.playback='credits';stopAll();pauseScore();return;}
 i=chapterAtViewport();
 const returning=journey.dataset.playback==='credits';choose(i);const r=pending||committed;if(returning&&r)state(r);if(canPlay()&&r&&r.v.paused&&!r.v.ended)start(r);prepareAdjacent();syncScore();
}
function schedule(){if(!raf)raf=requestAnimationFrame(update);}
function configure(){queuedEnd=null;stopAuto(true);enabled=!mq.matches;document.body.classList.toggle('motion-enabled',enabled);motion.hidden=!enabled;sound.hidden=!enabled;if(!enabled)pauseScore();active=-1;committed=pending=null;clearTimeout(fade);clearTimeout(deadline);for(const r of records)clear(r);delete journey.dataset.prepared;if(enabled)update();else journey.dataset.playback='still';}
function retryFilmFromGesture(){
 const r=pending||committed;
 if(!canPlay()||!r)return;
 if(r.failed){r.failed=false;r.blocked=false;r.recoveries=0;r.lastTime=0;r.playPending=false;r.epoch++;loadVideo(r,r.epoch,true);}
 else if(r.blocked||r.playPending||r.v.paused&&!r.v.ended)start(r,true);
 motionLabel();
}
// Do not consume or prevent the visitor's first real interaction. A browser
// that denied autoplay can authorize the film and the independent score here.
function unlockOnGesture(e){
 if(!e.isTrusted||e.target.closest('#motion,.credits-replay'))return;
 if(e.type==='touchend'&&(e.target.closest('button,a,summary')||!((pending||committed)?.blocked||(pending||committed)?.failed||(pending||committed)?.playPending||soundBlocked)))return;
 if(e.type==='keydown'&& !['Enter',' '].includes(e.key))return;
 retryFilmFromGesture();
 if(!e.target.closest('#sound'))syncScore(true);
}
document.addEventListener('touchend',unlockOnGesture,{capture:true,passive:true});
document.addEventListener('click',unlockOnGesture,{capture:true});
document.addEventListener('keydown',unlockOnGesture,{capture:true});
motion.addEventListener('click',()=>{const target=pending||committed;if(!paused&&(target?.blocked||target?.failed||target?.playPending&&target.v.paused)){retryFilmFromGesture();syncScore(true);return;}paused=!paused;motionLabel();syncScore(true);if(paused){stopAuto(true);stopAll();if(pending?.posterReady)reveal(pending);return;}const r=pending||committed;if(r){if(!r.v.getAttribute('src')||r.failed){loadVideo(r,r.epoch,true);}else if(r.v.ended){r.advanceStarted=false;if(!advance(r)){r.v.currentTime=0;start(r,true);}}else start(r,true);}schedule();});
document.querySelector('#lang-it').addEventListener('click',()=>language('it'));document.querySelector('#lang-en').addEventListener('click',()=>language('en'));
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});mq.addEventListener('change',configure);document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAuto(true);stopAll();pauseScore();}else schedule();});addEventListener('pageshow',()=>{if(enabled)schedule();});try{if(localStorage.getItem('oltre-language')==='en')lang='en'}catch{}language(lang);document.querySelector("#language-nav").hidden=false;configure();
