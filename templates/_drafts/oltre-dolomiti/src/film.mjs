const scenes=[...document.querySelectorAll('.scene')],journey=document.querySelector('#journey'),motion=document.querySelector('#motion'),layers=[...document.querySelectorAll('.film-layer')],mq=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width:760px)');
let lang='it',paused=false,active=-1,slot=1,token=0,raf=0,enabled=false,fadeTimer=0;
function language(next){lang=next;document.documentElement.lang=next;for(const el of document.querySelectorAll('[data-it][data-en]'))el.textContent=el.dataset[next];for(const id of ['it','en'])document.querySelector('#lang-'+id).setAttribute('aria-pressed',String(next===id));motionLabel();try{localStorage.setItem('oltre-language',next)}catch{}}
function motionLabel(){motion.textContent=paused?(lang==='it'?'Riprendi film':'Resume film'):(lang==='it'?'Pausa film':'Pause film');motion.setAttribute('aria-pressed',String(paused));}
function canPlay(){return !paused&&!document.hidden&&!mq.matches&&enabled&&journey.getBoundingClientRect().bottom>0;}
function stopAll(){for(const l of layers)l.querySelector('video').pause();}
function clearLayer(l){const v=l.querySelector('video');v.onplaying=v.onended=v.onerror=null;v.pause();v.removeAttribute('src');v.load();l.classList.remove('is-active','is-incoming','is-revealed','is-playing');}
function reveal(next,old,run){if(run!==token)return;next.classList.add('is-incoming');requestAnimationFrame(()=>{if(run!==token)return;next.classList.add('is-revealed');fadeTimer=setTimeout(()=>{if(run!==token)return;next.classList.add('is-active');next.classList.remove('is-incoming','is-revealed');clearLayer(old);},780);});}
function choose(i){
 if(i===active)return;const first=active<0;active=i;clearTimeout(fadeTimer);const old=layers[slot],next=layers[slot=1-slot],slug=scenes[i].id,run=++token;
 if(!first){old.classList.add('is-active');old.classList.remove('is-incoming','is-revealed');old.querySelector('video').pause();}
 clearLayer(next);const v=next.querySelector('video'),img=next.querySelector('img');journey.dataset.chapter=String(i);journey.dataset.playback='poster';delete journey.dataset.mediaError;
 img.src='assets/'+slug+'.jpg';const ready=img.decode().catch(()=>{}).then(()=>{if(run!==token)return;if(first)next.classList.add('is-active');else reveal(next,old,run);});
 if(!canPlay())return;
 const mp4=v.canPlayType('video/mp4; codecs="avc1.640028"');let fallback=!mp4;
 const setSource=()=>{v.src='assets/'+slug+(fallback?'-720.webm':(small.matches?'-720':'-1080')+'.mp4');journey.dataset.codec=fallback?'vp9':'h264';};
 const attempt=()=>{if(run!==token||!canPlay())return;v.play().catch(e=>{if(run!==token)return;if(e.name==='NotSupportedError'&&!fallback){fallback=true;setSource();attempt();return;}journey.dataset.mediaError=e.name+': '+e.message;});};
 v.muted=true;v.defaultMuted=true;v.playsInline=true;v.preload='auto';
 v.onplaying=()=>{if(run!==token||!canPlay()){v.pause();return;}ready.then(()=>{if(run===token&&canPlay()){next.classList.add('is-playing');journey.dataset.playback='video';}});};
 v.onended=()=>{if(run===token)journey.dataset.playback='ended';};
 v.onerror=()=>{if(run!==token)return;if(!fallback){fallback=true;setSource();attempt();return;}journey.dataset.mediaError=String(v.error?.code)+': '+(v.error?.message||'Video unavailable');next.classList.remove('is-playing');journey.dataset.playback='poster';};
 setSource();attempt();
}
function update(){raf=0;if(!enabled)return;const y=innerHeight*.56;let i=0;for(let k=0;k<scenes.length;k++)if(scenes[k].getBoundingClientRect().top<=y)i=k;if(journey.getBoundingClientRect().bottom<=0){stopAll();return;}choose(i);if(canPlay()&&journey.dataset.playback==='video'){const v=layers[slot].querySelector('video');if(v.paused&&!v.ended)v.play().catch(()=>{});}}
function schedule(){if(!raf)raf=requestAnimationFrame(update);}
function configure(){enabled=!mq.matches;document.body.classList.toggle('motion-enabled',enabled);motion.hidden=!enabled;active=-1;token++;clearTimeout(fadeTimer);for(const l of layers)clearLayer(l);if(enabled)update();else journey.dataset.playback='still';}
motion.addEventListener('click',()=>{paused=!paused;motionLabel();if(paused){stopAll();return;}const v=layers[slot].querySelector('video');if(v.getAttribute('src')&&!v.ended)v.play().catch(()=>{});else{active=-1;update();}});
document.querySelector('#lang-it').addEventListener('click',()=>language('it'));document.querySelector('#lang-en').addEventListener('click',()=>language('en'));addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});mq.addEventListener('change',configure);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAll();else if(canPlay()){const v=layers[slot].querySelector('video');if(v.getAttribute('src')&&!v.ended)v.play().catch(()=>{});else{active=-1;update();}}});try{if(localStorage.getItem('oltre-language')==='en')lang='en'}catch{}language(lang);configure();
