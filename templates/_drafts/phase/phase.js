'use strict';
const version=5;
const $=s=>document.querySelector(s);
const stage=$('main'),glass=$('#glass'),shadow=$('#shadow'),poster=$('#poster'),canvas=$('#glass canvas');
const seek=$('#seek'),play=$('#play'),text=$('#text'),cue=$('#cue'),sheet=$('dialog'),buttons=[...document.querySelectorAll('nav button')];
const end=413,motion=matchMedia('(prefers-reduced-motion: reduce)'),portrait=matchMedia('(max-aspect-ratio:11/10)');
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x)),ramp=(a,b,f)=>{let x=clamp((f-a)/(b-a));return x*x*(3-2*x)};
const scenes=[...document.querySelectorAll('.scene')];
// First and last frame of the vertical transition, chapter landing,
// glass centre and width, then the visible copy and text alternative.
const chapters=[
 [0,0,0,67.4,45,'Butterfly pea gin & tonic','PHASE','The anatomy of a colour-changing cocktail.','An empty crystal balloon glass on a lilac counter'],
 [4,22,60,32.7,44,'Three clear cubes','Ice','Chill the glass. Let the cubes settle against the curve of the bowl.','Three ice cubes settling into the glass'],
 [61,79,116,64.6,46,'45 ml  /  Butterfly pea gin','Gin','Pour over the ice. Butterfly pea flowers give the gin its deep blue.','Blue botanical gin pouring over the ice'],
 [125,151,201,36,47,'15 ml  /  Fresh lemon','Citrus','Add the lemon a drop at a time. Follow the pink trails as they curl around the ice.','Threads of pink curling through blue gin'],
 [262,287,313,64.8,46,'90 ml  /  Chilled tonic','Tonic','Pour slowly to keep the fizz. The ice lifts as the bubbles rise.','Tonic bubbling through the rose-coloured drink'],
 [319,343,371,36,43,'Lemon twist  /  Viola','Garnish','Twist the peel to release its oils. Rest it on the rim beside an edible viola.','A lemon twist and a violet flower settling on the rim'],
 [373,403,413,67.2,43,'Butterfly pea gin & tonic','PHASE','Serve it cold, while the tonic still sparkles.','The finished rose gin and tonic on a dark marble bar']
];
// Shadow and coloured light on the counter, rendered with the same glass. Each
// belongs to a moment of the film; neighbours in one setting melt into each other.
const pools=counter.map(([f,file])=>{const im=new Image();im.alt='';im.decoding='async';im.src='counter/'+file+'?v='+version;shadow.append(im);return{f,im,o:-1}});
function light(index,f,strength){
 const own=pools.filter(p=>chapters.findLastIndex(c=>p.f>=c[0])===index);
 for(const p of pools){
  let o=0;const i=own.indexOf(p);
  if(i>=0){
   const a=own[i-1],b=own[i+1];
   o=f<=p.f?(a?ramp(a.f,p.f,f):1):(b?1-ramp(p.f,b.f,f):1);
  }
  o=Math.round(o*strength*200)/200;
  if(o!==p.o){p.o=o;p.im.style.opacity=o;p.im.style.visibility=o?'visible':'hidden'}
 }
}
// One scroll position drives both the strip of sets and the exposure
// of the transparent film. No resetting or crossfading the glass.
let active=-1,previous=-1,screenBox;
function compose(f){
 const next=chapters.findLastIndex(c=>f>=c[0]);
 const row=chapters[next],prev=chapters[Math.max(0,next-1)];
 const progress=next?ramp(row[0],row[1],f):1;
 const slide=motion.matches?Math.round(progress):progress;
 const scene=next-1+slide,index=Math.round(scene),lift=Math.sin(slide*Math.PI);
 const direction=scene-index,chapter=chapters[index];
 const mobile=portrait.matches;
 for(let i=0;i<scenes.length;i++){
  const el=scenes[i],offset=i-scene,visible=Math.abs(offset)<1;
  el.hidden=!visible;
  if(!visible)continue;
  el.style.transform='translate3d(0,'+offset*100+'%,0)';
  el.firstElementChild.style.transform='translate3d(0,'+(-offset*16)+'%,0) scale('+(1+.06*lift)+')';
 }
 const bloom=index===3&&f>=235;
 if(index!==active){
  active=index;
  buttons.forEach((b,i)=>i===index?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
  text.className=(index>0&&index<6?'chapter ':'')+(index%2?'right ':'')+(index===5?'long ':'')+(index===6?'final':'');
  glass.classList.toggle('dressed',index>=5);
  $('#again').hidden=index!==6;cue.hidden=index!==0;
 }
 const [,,,,,label,title,copy,alt]=chapter;
 const message=bloom?'Lemon lowers the pH. The last blue streaks dissolve into rose pink.':copy;
 if($('#text p').textContent!==message||!poster.dataset.ready){
  $('.label').textContent=bloom?'Butterfly pea  /  Colour change':label;
  $('h1').textContent=bloom?'Bloom':title;
  $('#text p').textContent=message;
  poster.alt=bloom?'The whole drink has turned rose pink':alt;poster.dataset.ready='1';
 }
 const dark=i=>i===2||i===6;
 stage.classList.toggle('dark',dark(index));
 stage.classList.toggle('dark-top',dark(Math.floor(scene+.1)));
 const swap=motion.matches?1:1-ramp(.22,.47,Math.abs(direction));
 const change=motion.matches||index!==3?1:ramp(0,6,Math.abs(f-235));
 text.style.opacity=swap*change;
 text.style.translate='0 '+(-direction*(mobile?36:68))+'vh';
 const blend=(a,b)=>a+(b-a)*slide;
 let x=blend(prev[3],row[3]),w=blend(prev[4],row[4]);
 const h=screenBox.height;
 if(mobile){
  x=50+(x-50)*.22;
  w=30.3-3.5*ramp(319,350,f);
 }
 const closeUp=ramp(152,185,f)*(1-ramp(219,257,f));
 const factor=motion.matches?1:1+(next>=5?-.032:.028)*lift+.067*closeUp;
 const size=Math.min(h*w/100,screenBox.width*(mobile?.705:.349))*factor;
 const foot=mobile?.866:.881;
 const y=h*(foot-(motion.matches?0:(next>=5?.023:.045)*lift))-.806*size;
 glass.style.left=x+'%';glass.style.top=y+'px';glass.style.width=size+'px';
 glass.style.transform='translate(-50%,-61.71%)';
 shadow.style.left=x+'%';shadow.style.top=y+'px';shadow.style.width=size+'px';
 light(index,f,Math.max(0,1-lift*1.15));
 seek.value=Math.round(f);seek.style.setProperty('--progress',f/end*100+'%');
 seek.setAttribute('aria-valuetext',buttons[index].textContent+' · '+Math.round(f/end*100)+'%');
}
// The glass is drawn by film.js. Without WebGL the chapter pictures stand in.
const reel=openFilm(canvas,film,'film',version);
const still=f=>chapters.reduce((a,c)=>Math.abs(c[2]-f)<Math.abs(a-f)?c[2]:a,0);
let posterAt=0,live=false;
function paint(f,pace){
 const drawn=!!reel&&reel.show(f,pace);
 if(!drawn&&posterAt!==still(f)){posterAt=still(f);poster.src='stills/'+posterAt+'.webp?v='+version}
 if(drawn!==live){live=drawn;poster.style.opacity=drawn?0:1;canvas.style.opacity=drawn?1:0}
 const waiting=reel&&!drawn&&f>0&&f<end;
 clearTimeout(paint.late);
 if(waiting)paint.late=setTimeout(()=>{$('#notice').textContent='Loading the next frames…'},900);
 else if($('#notice').textContent)$('#notice').textContent='';
}
let stalled=0,cursor=0,target=0,playing=false,clock=0,raf=0,writing=-1,span=1,automatic=false;
// Reserve travel for every scene boundary. A short garnish movement
// should get as much room to enter as the longer colour change.
const pace=[[0,0],[.29,4],[1.03,22],[1.94,61],[2.67,79],[3.62,125],[4.39,151],[6.06,262],[6.86,287],[7.69,319],[8.53,343],[9.36,373],[10.35,403],[10.90,413]];
function convert(value,axis){
 const i=Math.max(1,pace.findIndex(p=>p[axis]>=value));
 const a=pace[i-1],b=pace[i];
 return a[1-axis]+(b[1-axis]-a[1-axis])*clamp((value-a[axis])/(b[axis]-a[axis]));
}
function writeScroll(n){
 const y=Math.round(convert(clamp(n,0,end),1)/10.90*span);
 if(Math.abs(window.scrollY-y)>.45){window.scrollTo(0,y);writing=window.scrollY}
}
function tick(){if(!raf)raf=requestAnimationFrame(update)}
reel?.onchange(tick);
// A damped spring follows the finger, so the drink never starts or stops with a knock.
let pull=0;
function follow(dt){
 const smooth=automatic?.26:.12,w=2/smooth,x=w*dt,k=1/(1+x+.48*x*x+.235*x*x*x);
 const reach=(automatic?260:150)*smooth,d=clamp(cursor-target,-reach,reach),goal=cursor-d;
 const t=(pull+w*d)*dt;let next=goal+(d+t)*k;pull=(pull-w*t)*k;
 if(target>cursor===next>target||Math.abs(target-next)<.012&&Math.abs(pull)<.4){next=target;pull=0}
 cursor=next;
}
function update(now){
 raf=0;let dt=clock?Math.min(64,now-clock):16;clock=now;
 let before=cursor;
 if(playing){
  const moving=chapters.some(([a,b])=>cursor>=a&&cursor<b);
  const speed=moving?18:cursor>=140&&cursor<=265?24:26;
  if(!reel||reel.can(cursor)||performance.now()-stalled>2500){cursor=Math.min(end,cursor+dt*speed/1000);if(!reel||reel.can(cursor))stalled=performance.now()}
  target=cursor;if(cursor===end)setPlaying(false);
 }else if(motion.matches)cursor=target;
 else if(cursor!==target)follow(dt/1000);
 if(automatic||playing||cursor===end&&before!==end)writeScroll(cursor);
 if(cursor===target)automatic=false;
 paint(cursor,playing?.022:(cursor-before)/dt);
 if(cursor!==previous){compose(cursor);previous=cursor}
 if(cursor!==target||playing||reel&&!reel.idle)tick();else clock=0;
}
function setPlaying(value){
 playing=value;automatic=false;pull=0;stalled=performance.now();
 const label=playing?'Pause':'Play';play.title=label;play.setAttribute('aria-label',label);
 $('#play path').setAttribute('d',playing?'M6 4H10V20H6Z M14 4H18V20H14Z':'M7 4 20 12 7 20Z');tick();
}
function toggle(){
 if(!playing&&cursor>end-1){cursor=target=0;writeScroll(0)}
 setPlaying(!playing);
}
function go(n,instant=false){
 setPlaying(false);target=clamp(n,0,end);automatic=true;
 if(instant||motion.matches)cursor=target;
 tick();
}
function takeOver(){if(playing||automatic){setPlaying(false);target=cursor;writing=-1}}
window.addEventListener('scroll',()=>{
 if(sheet.open||Math.abs(window.scrollY-writing)<.7)return;
 writing=-1;setPlaying(false);target=convert(clamp(window.scrollY/span)*10.90,0);tick();
},{passive:true});
for(const event of ['wheel','touchstart'])window.addEventListener(event,e=>{
 if(!sheet.open&&!e.target.closest('button,input,dialog'))takeOver();
},{passive:true});
buttons.forEach((b,i)=>b.addEventListener('click',()=>go(chapters[i][2])));
seek.addEventListener('input',()=>go(+seek.value,true));play.onclick=toggle;
$('#home').onclick=$('#again').onclick=()=>go(0);cue.onclick=()=>go(chapters[1][2]);
$('#recipe').onclick=()=>{takeOver();sheet.showModal()};
sheet.onclick=e=>{if(e.target===sheet){const b=sheet.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)sheet.close()}};
window.addEventListener('keydown',e=>{
 if(sheet.open||e.target.matches('input')||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();toggle();return}
 const n=({ArrowRight:active+1,ArrowLeft:active-1,Home:0,End:6})[e.key];
 if(n!=null){e.preventDefault();go(chapters[clamp(n,0,6)][2])}
});
function layout(){
 screenBox=stage.getBoundingClientRect();
 const dpr=Math.min(devicePixelRatio||1,3),big=Math.min(film.size[0]*1.2,screenBox.width*(portrait.matches?.705:.349)*1.1*dpr,screenBox.height*.47*1.1*dpr);
 reel?.resize(Math.round(big),Math.round(big*2.5));
 span=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
 previous=active=-1;writeScroll(cursor);tick();
}
window.addEventListener('resize',layout);
document.addEventListener('visibilitychange',()=>{if(document.hidden)takeOver()});
motion.addEventListener('change',()=>go(motion.matches?end:0,true));
if('scrollRestoration' in history)history.scrollRestoration='manual';
cursor=target=motion.matches?end:0;layout();
// once the page has settled, fetch the rest of the film quietly
if(reel&&!navigator.connection?.saveData)addEventListener('load',()=>setTimeout(()=>{reel.eager()},1200));

