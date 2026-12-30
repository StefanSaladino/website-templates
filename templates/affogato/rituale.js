'use strict';
const $ = s => document.querySelector(s);
const scroller = $('#scroll'), surface = $('main'), canvas = $('canvas'), ctx = canvas.getContext('2d');
const hint = $('#hint'), play = $('#play'), slider = $('input'), sheet = $('#sheet');
const film=$('#film');
const foley=window.createFoley?.($('#sound'),film);
const steps = [...document.querySelectorAll('nav button')];
const still = new Image(), reduced = matchMedia('(prefers-reduced-motion: reduce)');
const last = 359, clamp = x => Math.min(last, Math.max(0, Math.round(x*2)/2));
const span = () => Math.max(1, scroller.scrollHeight - scroller.clientHeight);
const copy = {
 it:{
  skip:'Vai ai controlli di riproduzione', skipRecipe:'Vai alla ricetta',
  stages:['La coppa','Il gelato','L’espresso','Il cioccolato','Il pistacchio','L’affogato'],
  title:'Affogato al caffè', recipe:'La ricetta', short:'Ricetta', discover:'Scopri la ricetta', begin:'Scorri per iniziare',
  scene:'Due palline di gelato alla vaniglia, espresso, cioccolato fondente e pistacchi in una coppa di vetro.',
  preparation:'Preparazione', progress:'Avanzamento', start:'Riproduci', again:'Rivedi', pause:'Pausa', back:'Torna alla coppa', close:'Chiudi la ricetta',
  less:'Una porzione in meno', more:'Una porzione in più', portions:'Porzioni', scoops:'palline',
  vanilla:'Gelato alla vaniglia', coffee:'Caffè espresso', chocolate:'Cioccolato fondente', nuts:'Pistacchi sgusciati', method:'Procedimento',
  one:'Per ogni porzione, metti due palline di gelato in una coppa fredda.',
  two:'Prepara un espresso e versalo subito sul gelato, partendo dalla pallina più alta.',
  three:'Aggiungi il cioccolato a scaglie e i pistacchi tritati. Servi subito, mentre il caffè è ancora caldo.',
  error:'Caricamento interrotto. Riprova.'
 },
 en:{
  skip:'Skip to playback controls', skipRecipe:'Skip to recipe',
  stages:['The coupe','Gelato','Espresso','Chocolate','Pistachio','Affogato'],
  title:'Espresso affogato', recipe:'The recipe', short:'Recipe', discover:'View the recipe', begin:'Scroll to begin',
  scene:'Two scoops of vanilla gelato, espresso, dark chocolate and pistachios in a glass coupe.',
  preparation:'Preparation', progress:'Progress', start:'Play', again:'Replay', pause:'Pause', back:'Back to the coupe', close:'Close recipe',
  less:'One fewer serving', more:'One more serving', portions:'Servings', scoops:'scoops',
  vanilla:'Vanilla gelato', coffee:'Espresso', chocolate:'Dark chocolate', nuts:'Shelled pistachios', method:'Method',
  one:'For each serving, place two scoops of gelato in a chilled coupe.',
  two:'Pull a shot of espresso and pour it over the gelato straight away, starting at the top scoop.',
  three:'Finish with chocolate shavings and chopped pistachios. Serve while the espresso is still hot.',
  error:'Couldn’t load the shot. Try again.'
 }
};
let lang = 'it', servings = 1, stage = -1;
let live = -1, goal = 0, ready = false, direction = 1, playing = false;
let playOrigin = 0, raf = 0, target = 0, cursor = 0, previous = 0, drag = null;
const portrait = matchMedia('(max-aspect-ratio:112/100)');
const compact = matchMedia('(max-width:540px)');
const label = (el, text) => el.setAttribute('aria-label',text);
const stageOf = n => n < 41 ? 0 : n < 108 ? 1 : n < 241 ? 2 : n < 279 ? 3 : n < 316 ? 4 : 5;
function quantities(){
 const words = copy[lang];
 $('#amount').value = servings;
 $('#serves').textContent = words.portions;
 $('#less').disabled = servings === 1;
 $('#more').disabled = servings === 8;
 $('#scoops').textContent = (servings*2)+' '+words.scoops;
 $('#ml').textContent = servings*30+' ml';
 $('#choc').textContent = servings*5+' g';
 $('#nut').textContent = servings*5+' g';
}
function playbackLabel(){
 const words = copy[lang];
 const text = playing ? words.pause : live === last ? words.again : words.start;
 if(play.title === text)return;
 label(play,text);
 play.title = text;
 $('#play path').setAttribute('d',playing?'M4 2H8V16H4Z M11 2H15V16H11Z':live===last?'M8 2L1 7L8 11V8C16 6 17 16 6 16C19 20 22 3 8 5Z':'M4 2L15 9 4 16Z');
}
function display(n,force=false){
 const current = stageOf(n);
 const title = copy[lang].stages[current];
 if(stage !== current || force){
  stage = current;
  steps.forEach((b,i) => {
   if(i===current)b.setAttribute('aria-current','step');
   else b.removeAttribute('aria-current');
  });
  $('#caption').textContent = title;
  $('#counter').textContent = '0'+(current+1);
 }
 const start=$('#start'), finish=$('#finish');
 if(start.hidden!==(n>16||playing)) start.hidden=n>16||playing;
 if(finish.hidden!==(n<346)) finish.hidden=n<346;
 if(slider.valueAsNumber!==n)slider.value=n;
 slider.setAttribute('aria-valuetext',title+' · '+Math.round(n/last*100)+'%');
 slider.style.setProperty('--p',n/last*100+'%');
 playbackLabel();
}
function language(code){
 lang = code;
 const words = copy[code];
 document.documentElement.lang = code;
 document.title = words.title;
 document.querySelectorAll('[data-t]').forEach(el => el.textContent = words[el.dataset.t]);
 if(compact.matches)$('header [data-recipe] span').textContent = words.short;
 document.querySelectorAll('#language button').forEach(b=>b.setAttribute('aria-pressed',String(b.lang===code)));
 steps.forEach((b,i)=>b.textContent=words.stages[i]);
 foley?.label(lang);
 label($('#track'),lang==='it'?'Riproduzione':'Playback');
 label(scroller,words.preparation);
 label(canvas,words.scene);
 label($('nav'),words.preparation);
 label(slider,words.progress);
 for(const id of ['less','more','close'])label($('#'+id),words[id]);
 quantities();
 display(Math.max(0,live),true);
}
document.querySelectorAll('#language button').forEach(b => b.onclick=()=>{
 language(b.lang);
 try{localStorage.setItem('affogato.language',lang)}catch{}
});
compact.addEventListener('change',()=>language(lang));
$('#more').onclick=()=>{servings=Math.min(8,servings+1);quantities()};
$('#less').onclick=()=>{servings=Math.max(1,servings-1);quantities()};
for(const b of document.querySelectorAll('[data-recipe]'))b.onclick = ()=>{
 stop();
 if(reduced.matches){$('#recipeName').focus();sheet.scrollIntoView();return}
 sheet.showModal();sheet.scrollTop=0;
};
$('#close').onclick=$('#return').onclick=()=>sheet.close();
sheet.addEventListener('click',e=>{
 if(e.target===sheet && e.clientX>sheet.getBoundingClientRect().right)sheet.close();
});
// Keep the camera continuous, even on displays faster than the source rate.
// The canvas contains only the moving ingredients, over the static glass.
const lens = $('#lens');
const lowerShadow = $('#lower-shadow'), upperShadow = $('#upper-shadow');
const cache = createFrameCache(
  () => { if (ready && live !== goal) schedule(); },
  index => { if (Math.abs(goal*2-index)<2) hint.textContent=copy[lang].error; }
);
function smooth(a,b,t){
 const x=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return x*x*(3-2*x);
}
// Zero velocity and acceleration at the edges of each camera move.
function ease(a,b,t){
 const x=Math.min(1,Math.max(0,(t-a)/(b-a)));
 return x*x*x*(10+x*(6*x-15));
}
function camera(frame){
 const t=frame/30;
 // Match the two projected shadows to the rendered scoop arrivals.
 // Keeping them inside the lens preserves registration during the push-in.
 lowerShadow.style.opacity=(.84*smooth(.96,1.37,t)+.16*smooth(4.24,7.65,t)).toFixed(3);
 upperShadow.style.opacity=(.86*smooth(2.32,2.94,t)+.14*smooth(4.45,7.65,t)).toFixed(3);
 const zoom=.102*ease(0,3.86,t)+.231*ease(2.53,6.74,t)-.119*ease(6.94,9.79,t)-.214*ease(9.26,11.67,t);
 lens.style.transform='scale('+(1+zoom*(portrait.matches ? .42 : 1))+')';
}
function present(speed){
 const index=Math.round(cursor*2);
 goal=index/2;
 const opening=index<30;
 cache.plan(opening?34:index,opening?1:direction,speed,reduced.matches || (opening&&!playing&&target===0));
 if(!ready)return;
 let n=index;
 if(!opening && !cache.get(n)){
  // Stay on the approach side of a pending sample. Late decodes must not
  // reverse the direction of a gesture.
  const approach=Math.sign(index-2*live)||direction;
  for(let gap=1;gap<=6;gap++){
   const candidate=index-gap*approach;
   if((candidate-2*live)*approach<0)break;
   if(cache.get(candidate)){n=candidate;break}
  }
  if(!cache.get(n) && index%2 && cache.get(index+approach))n=index+approach;
  if(!cache.get(n))return;
 }
 if(opening){
  if(live>=15)ctx.clearRect(0,0,canvas.width,canvas.height);
 }else if(live!==n/2){
  ctx.drawImage(cache.get(n),0,0);
 }
 camera(Math.abs(n-index)<=2?cursor:n/2);
 if(live!==n/2){
  live=n/2;
  if(!reduced.matches)foley?.advance(live);
  if(hint.textContent)hint.textContent='';
  display(live);
 }
}

// A manual gesture skips the empty lead-in used in timed playback.
let scrollSpan=span(),position=null;
const at=y=>y<=0?0:Math.min(last,16.5+(last-16.5)*y/scrollSpan);
function place(n){
 const y=n===0?0:Math.max(1,Math.round(scrollSpan*(n-16.5)/(last-16.5)));
 if(position===y)return;
 scroller.scrollTop=y;
 position=scroller.scrollTop;
}
let velocity=0;
function schedule(){
 if(!raf)raf=requestAnimationFrame(tick);
}
// Normal Play uses the same 720 frames on the media clock. Scroll input
// hands the current image straight back to the seekable canvas.
let native=false, nativeReady=false, token=0, watchdog=0;
let canPlay=Boolean(film.canPlayType('video/mp4; codecs="avc1.640020, mp4a.40.2"'));
function followFilm(){
 if(!nativeReady || film.seeking)return;
 const n=clamp(film.currentTime*30);
 camera(film.currentTime*30);
 if(live!==n){
  cursor=target=goal=live=n;
  place(n);display(n);
 }
}
function releaseFilm(){
 clearTimeout(watchdog);
 token++;
 if(!native)return;
 followFilm();
 if(nativeReady && film.readyState>=2 && !film.seeking){
  try{ctx.drawImage(film,0,0)}catch{live=-1}
 }
 native=nativeReady=false;
 film.pause();
 lens.classList.remove('running');
}
function useFrames(){
 if(!native)return;
 releaseFilm();
 canPlay=false;
 playOrigin=performance.now()-cursor/.03;
 schedule();
}
film.addEventListener('error',useFrames);
film.addEventListener('playing',()=>{
 if(!native)return;
 clearTimeout(watchdog);
 nativeReady=true;
 hint.textContent='';
 lens.classList.add('running');
 followFilm();
});
film.addEventListener('waiting',()=>{
 if(native){
  clearTimeout(watchdog);
  watchdog=setTimeout(useFrames,5000);
 }
});
film.addEventListener('ended',()=>{
 if(!native)return;
 stop();
 cursor=target=goal=last;
 place(last);camera(last);display(last);
});
film.addEventListener('pause',()=>{
 if(native && !film.ended && film.paused)stop();
});
function stop(){
 scroller.removeEventListener('wheel',takeWheel);
 releaseFilm();
 foley?.stop();
 cancelAnimationFrame(raf);
 raf=previous=velocity=0;
 playing=false;
 target=cursor=goal;
 display(Math.max(live,0));
}
function jump(n,scrub=false){
 if(playing || (raf&&!scrub))stop();else if(!scrub)foley?.stop();
 velocity=0;
 target=cursor=clamp(n);
 if(cursor!==goal)direction=Math.sign(cursor-goal);
 goal=cursor;
 place(cursor);
 schedule();
}
function tick(time){
 raf=0;
 if(native){
  followFilm();
  if(native)schedule();
  return;
 }
 const dt=previous?Math.max(1,Math.min(50,time-previous)):16.67;
 previous=time;
 const start=cursor;
 if(playing){
  // Slow the fallback clock on stalls instead of skipping whole landings.
  if(cursor-live>2 && cursor>15 && !hint.textContent)playOrigin=time-cursor/.03;
  cursor=Math.min(last,cursor+2,Math.max(cursor,(time-playOrigin)*.03));
  place(cursor);
 }else if(cursor!==target){
  // Critically damped response with a velocity limit for large wheel steps.
  // Drop opposing momentum on reversal, so the playhead cannot overshoot.
  const offset=cursor-target;
  if(velocity*offset>0)velocity=0;
  const rate=.029;
  const term=velocity+rate*offset;
  const decay=Math.exp(-rate*dt);
  const next=target+(offset+term*dt)*decay;
  velocity=(velocity-rate*term*dt)*decay;
  const maxStep=dt*(.115+Math.abs(offset)*.004);
  const step=Math.min(maxStep,Math.abs(next-cursor),Math.abs(offset));
  cursor-=Math.sign(offset)*step;
  if(Math.abs(cursor-target)<.035){cursor=target;velocity=0}
 }
 if(cursor!==start)direction=Math.sign(cursor-start);
 present(cursor===target&&!playing ? 0 : Math.abs(cursor-start)*2);
 if(playing&&cursor>=last){
  scroller.removeEventListener('wheel',takeWheel);
  playing=false;target=cursor;
  display(Math.max(0,live));
 }
 if(playing||cursor!==target)schedule();
 else previous=0;
}
function glide(n){
 if(cursor===0 && n>0)cursor=15;
 target=n;
 schedule();
}
function interrupt(){
 if(playing)stop();
 position=null;
}
scroller.addEventListener('scroll',()=>{
 if(reduced.matches||playing||scroller.scrollTop===position||sheet.open)return;
 position=null;
 glide(at(scroller.scrollTop));
},{passive:true});
// Listen for a cancellable wheel event only while the film controls the
// scroll position. Otherwise leave scrolling entirely native.
function takeWheel(e){
 if(!playing || e.ctrlKey || !e.deltaY)return;
 const unit=e.deltaMode===1?16:e.deltaMode===2?scroller.clientHeight:1;
 if(e.cancelable)e.preventDefault();
 stop();
 const from=position??scroller.scrollTop;
 scroller.scrollTop=Math.max(0,Math.min(scrollSpan,from+e.deltaY*unit));
 position=null;
 glide(at(scroller.scrollTop));
}
scroller.addEventListener('touchmove',interrupt,{passive:true});
surface.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||e.target.closest('input,button')||reduced.matches)return;
 interrupt();
 if(e.pointerType==='touch')return;
 surface.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,y:e.clientY,from:scroller.scrollTop,scale:scrollSpan/Math.max(650,scroller.clientHeight*2.36)};
});
surface.addEventListener('pointermove',e=>{
 if(e.pointerId!==drag?.id)return;
 scroller.scrollTop=drag.from+(drag.y-e.clientY)*drag.scale;
 glide(at(scroller.scrollTop));
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,e=>{
 if(e.pointerId===drag?.id)drag=null;
});
function run(){
 if(playing){stop();return}
 stop();
 if(goal===last){
  jump(0);present(0);
 }
 playOrigin=performance.now()-cursor/.03;
 playing=true;
 scroller.addEventListener('wheel',takeWheel,{passive:false});
 direction=1;
 if(canPlay){
  const id=++token;
  native=true;
  watchdog=setTimeout(useFrames,5000);
  try{
   if(!film.hasAttribute('src'))film.src='pour.mp4';
   film.currentTime=cursor/30;
   film.play().catch(()=>{if(id===token)useFrames()});
  }catch{useFrames()}
 }
 display(Math.max(0,live));
 schedule();
}
play.onclick=$('#start').onclick=run;
slider.oninput=()=>jump(+slider.value,true);
steps.forEach((b,i)=>b.onclick=()=>jump([0,92,157,260,314,last][i]));
window.addEventListener('keydown',e=>{
 if(e.code==='Space' && !sheet.open&&!reduced.matches&&!e.target.closest('button,input')){
  e.preventDefault();if(!e.repeat)run();return;
 }
 if(sheet.open||reduced.matches||e.target===slider||e.metaKey||e.altKey||e.ctrlKey)return;
 const n={ArrowDown:Math.max(20,goal+3),ArrowUp:goal<=20?0:goal-3,PageDown:goal+36,PageUp:goal-36,Home:0,End:last}[e.key];
 if(n!==undefined){e.preventDefault();jump(n)}
});
function placeLanguages(){
 const controls=$('#language');
 const mobile=portrait.matches && !reduced.matches;
 if(mobile)$('#track').prepend(controls);
 else $('header').append(controls);
 if(live>=0)camera(live);
}
portrait.addEventListener('change',placeLanguages);
let oldHeight=scroller.clientHeight;
window.addEventListener('resize',()=>{
 if(oldHeight!==scroller.clientHeight&&!reduced.matches){
  oldHeight=scroller.clientHeight;scrollSpan=span();position=null;place(goal);
 }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
function motion(){
 stop();
 placeLanguages();
 if(sheet.open)sheet.close();
 if(reduced.matches){
  scroller.append(sheet);sheet.setAttribute('open','');
  scroller.scrollTop=0;
  cursor=target=goal=last;schedule();
 }else{
  document.body.append(sheet);
  scrollSpan=span();position=null;jump(0);
 }
}
reduced.addEventListener('change',motion);
try{if(localStorage.getItem('affogato.language')==='en')lang='en'}catch{}
language(lang);
still.onload=()=>{
 ready=true;schedule();
};
still.onerror=()=>hint.textContent=copy[lang].error;
still.src='coppa.webp?v=finale-1';
motion();
