// Two physical layers: one committed shot, one adjacent/prepared or incoming shot.
// The committed image is never cleared until the incoming shot has become opaque.
const scenes=[...document.querySelectorAll('.scene')],journey=document.querySelector('#journey'),motion=document.querySelector('#motion'),layers=[...document.querySelectorAll('.film-layer')],mq=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width:760px)');
const records=layers.map(layer=>({layer,img:layer.querySelector('img'),v:layer.querySelector('video'),index:-1,epoch:0,posterReady:false,frameReady:false,codec:'',failed:false,playing:false}));
let lang='it',paused=false,enabled=false,active=-1,committed=null,pending=null,raf=0,fade=0,deadline=0,direction=1,lastY=0;
const credits=document.querySelector('#credits');
const sound=document.querySelector('#sound'),score=document.querySelector('#score');
let soundOn=false,soundRequest=0,soundFailed=false,soundPending=false;
function soundLabel(){
 sound.setAttribute('aria-pressed',String(soundOn));
 const label=lang==='it'?(soundOn?'Audio attivo':'Attiva audio'):(soundOn?'Sound on':'Enable sound');
 sound.setAttribute('aria-label',soundFailed?(lang==='it'?'Audio non disponibile; riprova':'Sound unavailable; retry'):label);
 sound.querySelector('.sound-label').textContent=lang==='it'?'Audio':'Sound';
}
function pauseScore(){soundRequest++;soundPending=false;if(!score.paused)score.pause();}
function syncScore(){
 const allowed=soundOn&&enabled&&!paused&&!document.hidden&&journey.getBoundingClientRect().bottom>0&&journey.getBoundingClientRect().top<innerHeight;
 if(!allowed){pauseScore();return;}
 if(score.ended||soundPending||!score.paused)return;
 if(!score.getAttribute('src'))score.src='assets/skyward.mp3';
 const req=++soundRequest;soundPending=true;
 score.play().then(()=>{if(req!==soundRequest)return;soundPending=false;journey.dataset.sound='playing';}).catch(e=>{if(req!==soundRequest)return;soundPending=false;if(e.name==='AbortError')return;soundOn=false;soundFailed=true;journey.dataset.sound='unavailable';soundLabel();});
}
sound.addEventListener('click',()=>{
 soundOn=!soundOn;soundFailed=false;
 if(soundOn){if(score.ended)score.currentTime=0;syncScore();}
 else{pauseScore();journey.dataset.sound='off';}
 soundLabel();
});
score.addEventListener('ended',()=>{soundOn=false;soundLabel();journey.dataset.sound='ended';});
score.addEventListener('error',()=>{soundOn=false;soundFailed=true;soundLabel();journey.dataset.sound='unavailable';});
score.addEventListener('pause',()=>{if(soundOn)journey.dataset.sound='paused';});
score.addEventListener('playing',()=>{journey.dataset.sound='playing';});
document.addEventListener('click',e=>{if(e.target.closest('.credits-replay')&&soundOn){score.currentTime=0;syncScore();}});
let autoTarget=null,autoTimer=0,manualAt=-Infinity,queuedEnd=null;
function stopAuto(cancelScroll=false){
 const hadTarget=autoTarget!==null;autoTarget=null;clearTimeout(autoTimer);delete journey.dataset.autoAdvance;
 if(cancelScroll){queuedEnd=null;if(hadTarget)window.scrollTo({top:scrollY,behavior:'instant'});}
 else if(queuedEnd){const r=queuedEnd;queuedEnd=null;requestAnimationFrame(()=>advance(r));}
}
function userNavigation(){manualAt=performance.now();stopAuto(true);}
function chapterAtViewport(){const y=innerHeight*.56;let i=0;for(let k=0;k<scenes.length;k++)if(scenes[k].getBoundingClientRect().top<=y)i=k;return i;}
function advance(r){
 if(!canPlay()||r!==committed||r.index!==active||!r.v.ended||chapterAtViewport()!==r.index||performance.now()-manualAt<450)return false;
 if(autoTarget!==null){queuedEnd=r;return false;}
 const next=scenes[r.index+1]||credits;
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
const visible=()=>!document.hidden&&journey.getBoundingClientRect().bottom>0&&journey.getBoundingClientRect().top<innerHeight;
const canPlay=()=>enabled&&!paused&&!mq.matches&&visible();
const spare=()=>records.find(r=>r!==committed);
function language(next){lang=next;document.documentElement.lang=next;for(const el of document.querySelectorAll('[data-it][data-en]'))el.textContent=el.dataset[next];for(const id of ['it','en'])document.querySelector('#lang-'+id).setAttribute('aria-pressed',String(next===id));motionLabel();soundLabel();try{localStorage.setItem('oltre-language',next)}catch{}}
function motionLabel(){motion.textContent=paused?(lang==='it'?'Riprendi film':'Resume film'):(lang==='it'?'Pausa film':'Pause film');motion.setAttribute('aria-pressed',String(paused));}
function stopAll(){for(const r of records)r.v.pause();}
function clear(r){if(!r)return;r.epoch++;r.index=-1;r.posterReady=r.frameReady=r.failed=r.playing=false;r.v.onplaying=r.v.onended=r.v.onerror=r.v.onloadeddata=null;r.v.pause();r.v.removeAttribute('src');r.v.load();r.layer.classList.remove('is-active','is-incoming','is-revealed','is-playing','is-prepared');}
function state(r){if(r.index!==active)return;journey.dataset.codec=r.codec||'poster';journey.dataset.playback=r.v.ended?'ended':r.playing&&r.frameReady?'video':'poster';if(r.failed)journey.dataset.mediaError='Video unavailable; original frame retained';else delete journey.dataset.mediaError;}
function firstFrame(r,epoch){
 const done=()=>{if(r.epoch!==epoch)return;r.frameReady=true;r.layer.classList.add('is-playing');if(r===pending)reveal(r);if(r===committed)state(r);};
 // loadeddata already represents decoded pixels; requestVideoFrameCallback is
 // not used for preloading a paused element (it may never fire).
 if(r.v.readyState>=2)done();
}
function loadVideo(r,epoch,autoPlay){
 const v=r.v,slug=scenes[r.index].id;let fallback=!v.canPlayType('video/mp4; codecs="avc1.640028"');
 const source=()=>{r.codec=fallback?'vp9':'h264';r.frameReady=false;r.failed=false;r.layer.classList.remove('is-playing');v.src='assets/'+slug+(fallback?'-720.webm':'-'+mode()+'.mp4');v.load();};
 const fail=()=>{if(epoch!==r.epoch)return;if(!fallback){fallback=true;source();if(r===pending||r===committed)start(r);return;}r.failed=true;if(r===pending&&r.posterReady)reveal(r);if(r===committed)state(r);};
 v.muted=true;v.defaultMuted=true;v.playsInline=true;v.preload='auto';
 v.onloadeddata=()=>firstFrame(r,epoch);
 v.onplaying=()=>{if(epoch!==r.epoch)return;if(!canPlay()||(r!==pending&&r!==committed)){v.pause();return;}r.playing=true;firstFrame(r,epoch);state(r);if(r===committed)prepareAdjacent();};
 v.onended=()=>{if(epoch!==r.epoch||r.index!==active||(r!==pending&&r!==committed))return;r.playing=false;journey.dataset.playback='ended';advance(r);};
 v.onerror=fail;r.retry=fail;source();if(autoPlay)start(r);
}
function start(r){if(!r||!canPlay()||r.index<0||r.failed)return;const epoch=r.epoch;r.v.play().catch(e=>{if(epoch!==r.epoch||!canPlay()||e.name==='AbortError')return;if(e.name==='NotSupportedError')r.retry?.();else {r.failed=true;if(r===pending&&r.posterReady)reveal(r);if(r===committed)state(r);}});}
function prepare(r,i,play=false){
 clear(r);r.index=i;const epoch=r.epoch;r.layer.classList.add('is-prepared');r.img.src='assets/'+scenes[i].id+'.jpg';
 r.img.decode().then(()=>{if(epoch!==r.epoch)return;r.posterReady=true;if(r===pending&&(!canPlay()||r.failed||r.frameReady))reveal(r);}).catch(()=>{if(epoch===r.epoch&&r===pending&&r.frameReady)reveal(r);});
 if(enabled&&!mq.matches&&!paused&&visible())loadVideo(r,epoch,play);
}
function settle(r){
 clearTimeout(fade);clearTimeout(deadline);if(!r||r!==pending)return;
 const previous=committed;r.layer.classList.remove('is-incoming','is-revealed','is-prepared');r.layer.classList.add('is-active');committed=r;pending=null;journey.dataset.transition='settled';journey.dataset.committed=String(r.index);if(previous&&previous!==r)clear(previous);state(r);if(r.v.ended)advance(r);else prepareAdjacent();
}
function reveal(r){
 if(r!==pending||r.layer.classList.contains('is-incoming')||(!r.posterReady&&!r.frameReady))return;
 clearTimeout(deadline);r.layer.classList.remove('is-prepared');
 if(!committed){settle(r);return;}
 // The outgoing layer remains opaque through the entire fade.
 r.layer.classList.add('is-incoming');journey.dataset.transition='dissolving';const epoch=r.epoch;
 requestAnimationFrame(()=>{if(r===pending&&r.epoch===epoch){r.layer.classList.add('is-revealed');fade=setTimeout(()=>settle(r),780);}});
}
function prepareAdjacent(){
 if(!canPlay()||pending||!committed||!committed.frameReady||navigator.connection?.saveData)return;
 const i=committed.index+direction;if(i<0||i>=scenes.length)return;
 const boundary=direction>0?scenes[i].getBoundingClientRect().top:scenes[committed.index].getBoundingClientRect().top;
 if(direction>0&&boundary>innerHeight*1.7||direction<0&&boundary< -innerHeight*.7)return;
 const r=spare();if(r.index!==i)prepare(r,i);
 journey.dataset.prepared=String(i);
}
function choose(i){
 if(i===active)return;active=i;journey.dataset.chapter=String(i);journey.dataset.playback='poster';journey.dataset.transition='preparing';delete journey.dataset.mediaError;delete journey.dataset.prepared;
 if(pending){if(pending.layer.classList.contains('is-revealed'))settle(pending);else{clearTimeout(deadline);clearTimeout(fade);clear(pending);pending=null;}}
 if(committed?.index===i){start(committed);state(committed);journey.dataset.transition='settled';return;}
 if(committed)committed.v.pause();
 const r=spare();pending=r;if(r.index!==i)prepare(r,i,true);else if(canPlay())start(r);
 if(!committed&&r.posterReady||r.frameReady||(!canPlay()&&r.posterReady))reveal(r);
 // A slow connection may fall back to the authentic poster, but never black.
 deadline=setTimeout(()=>{if(r===pending&&r.posterReady)reveal(r);},1400);
}
function update(){
 raf=0;syncScore();if(!enabled)return;const y=innerHeight*.56;let i=0;const pos=scrollY;if(Math.abs(pos-lastY)>2)direction=pos>lastY?1:-1;lastY=pos;
 if(autoTarget&&(Math.abs(autoTarget.getBoundingClientRect().top)<5||(autoTarget===credits&&scrollY+innerHeight>=document.documentElement.scrollHeight-5)))stopAuto();
 if(!visible()){stopAll();if(credits.getBoundingClientRect().top<=innerHeight*.56){journey.dataset.playback='credits';}return;}
 i=chapterAtViewport();
 choose(i);const r=pending||committed;if(canPlay()&&r&&r.v.paused&&!r.v.ended)start(r);prepareAdjacent();
}
function schedule(){if(!raf)raf=requestAnimationFrame(update);}
function configure(){queuedEnd=null;stopAuto(true);enabled=!mq.matches;document.body.classList.toggle('motion-enabled',enabled);motion.hidden=!enabled;sound.hidden=!enabled;syncScore();active=-1;committed=pending=null;clearTimeout(fade);clearTimeout(deadline);for(const r of records)clear(r);delete journey.dataset.prepared;if(enabled)update();else journey.dataset.playback='still';}
motion.addEventListener('click',()=>{paused=!paused;motionLabel();syncScore();if(paused){stopAuto(true);stopAll();if(pending?.posterReady)reveal(pending);return;}const r=pending||committed;if(r){if(!r.v.getAttribute('src')||r.failed){loadVideo(r,r.epoch,true);}else if(r.v.ended){if(!advance(r)){r.v.currentTime=0;start(r);}}else start(r);}schedule();});
document.querySelector('#lang-it').addEventListener('click',()=>language('it'));document.querySelector('#lang-en').addEventListener('click',()=>language('en'));
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});mq.addEventListener('change',configure);document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAuto(true);stopAll();pauseScore();}else schedule();});try{if(localStorage.getItem('oltre-language')==='en')lang='en'}catch{}language(lang);configure();
