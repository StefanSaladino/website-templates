'use strict';
const version=14;
const $=s=>document.querySelector(s);
const stage=$('main'),glass=$('#glass'),shadow=$('#shadow'),poster=$('#poster'),canvas=$('main>canvas');
const seek=$('#seek'),play=$('#play'),text=$('#text'),sheet=$('dialog'),buttons=[...document.querySelectorAll('nav button')];
const end=413,motion=matchMedia('(prefers-reduced-motion: reduce)'),portrait=matchMedia('(max-aspect-ratio:11/10)');
// How much of the stage the glass takes, over the widths in `chapters`. On a phone it may grow until it nears the lines above it (see layout), on a wide screen until the falling peel nears the top edge.
// It stands low on the counter. Serve's counter ends early, so that photograph is a little larger and reaches under the foot.
const MOST=[1.2,1.08],STAND=.94,REACH=[1,1,1,1,1,1,1.07];let big=MOST[1];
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
// Every title stands ready in a block of its own, so that a change of scene only moves and fades: nothing is written, coloured or laid out while someone scrolls.
const bloom=['Butterfly pea  /  Colour change','Bloom','Lemon lowers the pH. The last blue streaks dissolve into rose pink.','The whole drink has turned rose pink'];
const dark=i=>i===2||i===6;
const words=[...chapters.map(c=>c.slice(5)),bloom].map(([label,title,copy],n)=>{
 const i=n===7?3:n,el=document.createElement('div');el.className='text'+(i>0&&i<6?' chapter':'')+(i%2?' right':'')+(i===5?' long':'')+(i===6?' final':'')+(dark(i)?' light':'');
 for(const[tag,line]of[['label',label],['title',title],['p',copy]]){const part=document.createElement(tag==='p'?'p':'div');part.textContent=line;part.setAttribute('aria-hidden','true');if(tag!=='p')part.className=tag;el.append(part)}
 if(n===0)el.append($('#cue'));if(n===6)el.append($('#again'));
 stage.insertBefore(el,$('#notice'));return{el,o:-1,y:null};
});
const cue=$('#cue'),again=$('#again');again.hidden=false;
text.className='read';
// The counter's shadow and coloured light, rendered with the same glass. Each
// belongs to a moment of the film; neighbours in one setting melt into each other.
const pools=counter.map(([f,file],i)=>({i,f,file:'counter/'+file+'?v='+version,scene:chapters.findLastIndex(c=>f>=c[0]),im:null}));
function light(index,f,strength){
 const own=pools.filter(p=>p.scene===index),out=[];
 own.forEach((p,i)=>{
  const a=own[i-1],b=own[i+1],o=strength*(f<=p.f?(a?ramp(a.f,p.f,f):1):(b?1-ramp(p.f,b.f,f):1));
  if(o>.004)out.push({i:p.i,o});
 });
 return out;
}
// How a set photograph fills its strip, and the soft wash over it. The numbers are those of phase.css, which shows the same sets while the film loads.
const tones=scenes.map(el=>el.style.getPropertyValue('--tone').match(/[0-9a-f]{2}/gi).map(h=>parseInt(h,16)/255));
const focus=scenes.map(el=>parseFloat(el.style.getPropertyValue('--focus'))/100);
const angle=(d,w,h)=>{const s=Math.sin(d*Math.PI/180),c=-Math.cos(d*Math.PI/180),l=Math.abs(w*s)+Math.abs(h*c);return[s*w/l,c*h/l]};
function place(x,iw,ih){
 const W=screenBox.width,H=x.h,z=1+.06*x.lift,t=-x.offset*.16*H,mobile=portrait.matches;
 const more=REACH[x.i],k=mobile?Math.max(W/iw,H/ih):0,dw=mobile?iw*k:W,dh=mobile?ih*k:H,ox=(W-dw)*(mobile?focus[x.i]:0),oy=(H-dh)*.8;
 const put=[((W/2-W/2/z/more)-ox)/dw,((.8*H-(t+.8*H)/z)-oy)/dh,W/z/more/dw,H/z/more/dh],d=dark(x.i);
 if(mobile)return{put,wash:tones[x.i],stops:d?[1,.3,.5,.6]:[1,.25,.82,.54],dir:[0,1]};
 if(d)return{put,wash:[4/255,3/255,21/255],stops:[1/3,.315,1/6,.63],dir:angle(155,W,H)};
 if(x.i===0)return{put,wash:[245/255,228/255,1],stops:[2/3,.27,1/3,.54],dir:angle(110,W,H)};
 return{put,wash:[1,1,1],stops:[.4,.15,.2,.3],dir:angle(135,W,H)};
}
// One scroll position drives both the strip of sets and the exposure
// of the transparent film. No resetting or crossfading the glass.
let active=-1,previous=-1,screenBox,spoken=-1,header=null,view=null,bar='';
function arrange(f){
 const next=chapters.findLastIndex(c=>f>=c[0]);
 const row=chapters[next],prev=chapters[Math.max(0,next-1)];
 const progress=next?ramp(row[0],row[1],f):1;
 const slide=motion.matches?Math.round(progress):progress;
 const scene=next-1+slide,index=Math.round(scene),lift=Math.sin(slide*Math.PI);
 const mobile=portrait.matches,direction=scene-index,width=screenBox.width,h=screenBox.height;
 const sets=scenes.map((_,i)=>({i,offset:i-scene,lift,y:(i-scene)*(h+1),h:h+1})).filter(x=>Math.abs(x.offset)<1);
 const blend=(a,b)=>a+(b-a)*slide;
 let x=blend(prev[3],row[3]),w=blend(prev[4],row[4]);
 if(mobile){
  x=50+(x-50)*.22;
  w=30.3-3.5*ramp(319,350,f);
 }
 const closeUp=ramp(152,185,f)*(1-ramp(219,257,f));
 const factor=motion.matches?1:1+(next>=5?-.032:.028)*lift+(mobile?.03:.067)*closeUp;
 const size=Math.min(h*w/100,width*(mobile?.705:.349))*factor*big;
 const foot=STAND;
 const y=h*(foot-(motion.matches?0:(next>=5?.023:.045)*lift))-.806*size;
 // the light corner behind the name fades where a dark set comes up to it
 const low=Math.floor(scene),glow=1-(dark(low)?1:0)-((dark(low+1)?1:0)-(dark(low)?1:0))*ramp(.5,.82,scene-low),dressed=clamp(scene-4);
 return{f,next,slide,scene,index,direction,mobile,lift,sets,place,x,y,size,dots:canvas.width/width,
  glass:{x:width*x/100-size/2,y:y-.6171*2.5*size,w:size,fade:mobile?[.18-.06*dressed,.25-.08*dressed]:[-2,-1]},
  shine:{w:glow,x:width*(mobile?.09-.27:.09-.27),y:h*.05-innerHeight*.15,wide:innerWidth*.54,high:innerHeight*.3},
  pools:light(index,f,Math.max(0,1-lift*1.15)),key:f};
}
// While the film loads, and without WebGL, the page's own pictures stand in.
function standIn(v){
 for(let i=0;i<scenes.length;i++){
  const el=scenes[i],offset=i-v.scene,visible=Math.abs(offset)<1;
  el.hidden=!visible;
  if(!visible)continue;
  el.style.transform='translate3d(0,'+offset*100+'%,0)';
  el.firstElementChild.style.transform='translate3d(0,'+(-offset*16+80*(REACH[i]-1))+'%,0) scale('+(1+.06*v.lift)*REACH[i]+')';
 }
 glass.classList.toggle('dressed',v.index>=5);
 for(const el of[glass,shadow]){el.style.left=v.x+'%';el.style.top=v.y+'px';el.style.width=v.size+'px'}
 glass.style.transform='translate(-50%,-61.71%)';
 for(const p of pools){
  const o=v.pools.find(q=>q.i===p.i)?.o||0;
  if(o&&!p.im){p.im=new Image();p.im.alt='';p.im.src=p.file;shadow.append(p.im)}
  if(p.im)p.im.style.opacity=o;
 }
 poster.alt=v.index===3&&v.f>=235?bloom[3]:chapters[v.index][8];
}
function compose(v){
 const{f,index,scene,slide,direction,mobile}=v,turned=index===3&&f>=235;
 // On a phone the title stands above the glass: the old one leaves before the new set reaches it, and the new one arrives once that set is behind it.
 // On a wide screen it stands beside the glass and travels with the set.
 const before=v.next-1,change=motion.matches||index!==3?1:ramp(0,6,Math.abs(f-235));
 words.forEach((t,n)=>{
  const i=n===7?3:n,own=n===7?turned:n===3?!turned:true;let o=0,y=0;
  if(own&&(i===before&&slide<1||i===v.next)){
   if(motion.matches)o=i===index?1:0;
   else if(mobile){o=i===before?1-ramp(.12,.42,slide):ramp(.86,.985,slide);y=i===before?-2.4*ramp(.12,.42,slide):2.4*(1-ramp(.86,1,slide))}
   else{const d=scene-i;o=1-ramp(.12,.36,Math.abs(d));y=-d*68}
  }
  o=Math.round(o*change*250)/250;
  if(o!==t.o){if((o>0)!==(t.o>0))t.el.style.pointerEvents=o>0?'':'none';t.o=o;t.el.style.opacity=o}
  y=o?y:0;if(o&&y!==t.y){t.y=y;t.el.style.translate='0 '+y+'vh'}
 });
 const top=dark(Math.floor(scene+.1));if(top!==header){header=top;stage.classList.toggle('dark-top',top)}
 if(index!==active){
  active=index;
  buttons.forEach((b,i)=>i===index?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
  cue.inert=index!==0;again.inert=index!==6;
 }
 const part=(Math.round(f/end*500)/5)+'%';if(part!==bar){bar=part;seek.value=Math.round(f);seek.style.setProperty('--progress',part)}
}
// What a screen reader hears follows once the scroll has come to rest.
function speak(){
 const index=active,turned=index===3&&cursor>=235,now=turned?7:index;
 seek.setAttribute('aria-valuetext',buttons[index].textContent+' · '+Math.round(cursor/end*100)+'%');
 if(now===spoken)return;spoken=now;
 const c=turned?bloom:chapters[index].slice(5);$('.read .label').textContent=c[0];$('h1').textContent=c[1];$('.read p').textContent=c[2];poster.alt=c[3];
}
// Everything is drawn by film.js. Without WebGL the chapter pictures stand in.
const reel=openFilm(canvas,film,'film',version,scenes.map((el,i)=>({file:navigator.connection?.saveData||i>5?el.firstElementChild.getAttribute('src'):`sets/large/${i}.webp?v=${version}`,tone:tones[i]})),pools);
const still=f=>chapters.reduce((a,c)=>Math.abs(c[2]-f)<Math.abs(a-f)?c[2]:a,0);
let posterAt=0,live=false;
function paint(f,pace,v){
 const drawn=!!reel&&reel.show(f,pace,v);
 if(!drawn){standIn(v);if(posterAt!==still(f)){posterAt=still(f);poster.src='stills/'+posterAt+'.webp?v='+version}}
 if(drawn!==live){live=drawn;stage.classList.toggle('live',drawn)}
 const waiting=reel&&!drawn&&f>0&&f<end;
 clearTimeout(paint.late);
 if(waiting)paint.late=setTimeout(()=>{$('#notice').textContent='Loading the next frames…'},900);
 else if($('#notice').textContent)$('#notice').textContent='';
}
let stalled=0,cursor=0,target=0,playing=false,clock=0,raf=0,writing=-1,span=1,automatic=false,lead=0,asked=0;
// Reserve travel for every scene boundary. A short garnish movement
// should get as much room to enter as the longer colour change.
const pace=[[0,0],[.29,4],[1.03,22],[1.94,61],[2.67,79],[3.62,125],[4.39,151],[6.06,262],[6.86,287],[7.69,319],[8.53,343],[9.36,373],[10.35,403],[10.90,413]];
function convert(value,axis){
 const i=Math.max(1,pace.findIndex(p=>p[axis]>=value));
 const a=pace[i-1],b=pace[i];
 return a[1-axis]+(b[1-axis]-a[1-axis])*clamp((value-a[axis])/(b[axis]-a[axis]));
}
function writeScroll(n){
 lead=0;asked=clamp(n,0,end);
 const y=Math.round(convert(clamp(n,0,end),1)/10.90*span);
 if(Math.abs(window.scrollY-y)>.45){window.scrollTo(0,y);writing=window.scrollY}
}
function tick(){if(!raf)raf=requestAnimationFrame(update)}
reel?.onchange(tick);
// Once the finger pauses, the film runs on to the next picture that has a sharp copy, at most two ahead, while the spring is still easing out.
// What it is ahead by is worked off during the next scroll, so nothing ever steps back.
function comeToRest(){
 if(!reel||!live||playing||motion.matches)return;
 const n=clamp(reel.rest(target),0,end);if(Math.abs(n-target)>.001){if(!automatic)lead+=n-target;target=n;tick()}
}
function soon(){clearTimeout(soon.t);soon.t=setTimeout(comeToRest,90)}
// A damped spring follows the finger, so the drink never starts or stops with a knock.
let pull=0;
function follow(dt){
 const smooth=automatic?.26:.12,w=2/smooth,x=w*dt,k=1/(1+x+.48*x*x+.235*x*x*x);
 const reach=(automatic?260:240)*smooth,d=clamp(cursor-target,-reach,reach),goal=cursor-d;
 const t=(pull+w*d)*dt;let next=goal+(d+t)*k;pull=(pull-w*t)*k;
 if(target>cursor===next>target||Math.abs(target-next)<.012&&Math.abs(pull)<.4){next=target;pull=0}
 cursor=next;
}
// Refreshes arrive a little early or late, but the screen shows them evenly: count them in whole beats of the screen.
// After a hold-up the picture picks up over the next few refreshes instead of leaping.
const beats=[];let beat=16.7;
function measure(gap){
 if(gap>4&&gap<40){beats.push(gap);if(beats.length>21)beats.shift();beat=[...beats].sort((a,b)=>a-b)[beats.length>>1]}
 return Math.min(Math.max(1,Math.round(gap/beat))*beat,Math.max(34,beat));
}
function update(now){
 raf=0;const dt=clock?measure(now-clock):beat;clock=now;
 let before=cursor,run=0;if(reel)reel.held=false;
 if(playing){
  const moving=chapters.some(([a,b])=>cursor>=a&&cursor<b);
  const speed=moving?18:cursor>=140&&cursor<=265?24:26;
  // where the film waits for a picture it asks for that one, and goes on the moment it is there
  const then=Math.min(end,cursor+dt*speed/1000);run=speed/1000;
  if(!reel||reel.can(then)){cursor=then;stalled=performance.now()}
  else if(performance.now()-stalled>2500)cursor=then;
  else reel.held=true;
  target=cursor;if(cursor===end)setPlaying(false);
 }else if(motion.matches)cursor=target;
 else if(cursor!==target)follow(dt/1000);
 if(automatic||playing||cursor===end&&before!==end)writeScroll(cursor);
 if(cursor===target)automatic=false;
 if(cursor!==previous){view=arrange(cursor);compose(view);previous=cursor}
 paint(cursor,playing?run:(cursor-before)/dt,view);
 if(cursor!==target||playing||reel&&!reel.idle)tick();else clock=0;
 clearTimeout(update.rest);update.rest=setTimeout(speak,350);
}
function setPlaying(value){
 playing=value;automatic=false;pull=0;lead=0;if(!value)soon();else clearTimeout(soon.t);stalled=performance.now();
 const label=playing?'Pause':'Play';play.title=label;play.setAttribute('aria-label',label);
 $('#play path').setAttribute('d',playing?'M6 4H10V20H6Z M14 4H18V20H14Z':'M7 4 20 12 7 20Z');tick();
}
function toggle(){
 if(!playing&&cursor>end-1){cursor=target=0;writeScroll(0)}
 setPlaying(!playing);
}
function go(n,instant=false){
 setPlaying(false);target=clamp(n,0,end);automatic=true;asked=target;
 if(instant||motion.matches)cursor=target;
 tick();
}
function takeOver(){if(playing||automatic){setPlaying(false);target=cursor;writing=-1}}
window.addEventListener('scroll',()=>{
 if(sheet.open||Math.abs(window.scrollY-writing)<.7)return;
 writing=-1;automatic=false;if(playing)setPlaying(false);
 const now=convert(clamp(window.scrollY/span)*10.90,0);lead-=Math.sign(lead)*Math.min(Math.abs(lead),Math.abs(now-asked)*.5);asked=now;target=clamp(now+lead,0,end);soon();tick();
},{passive:true});
for(const event of ['wheel','touchstart'])window.addEventListener(event,e=>{
 if(!sheet.open&&!e.target.closest('button,input,dialog'))takeOver();
},{passive:true});
buttons.forEach((b,i)=>b.addEventListener('click',()=>go(chapters[i][2])));
seek.addEventListener('input',()=>go(+seek.value,true));play.onclick=toggle;
$('#home').onclick=again.onclick=()=>go(0);cue.onclick=()=>go(chapters[1][2]);
$('#recipe').onclick=()=>{takeOver();sheet.showModal()};
sheet.onclick=e=>{if(e.target===sheet){const b=sheet.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)sheet.close()}};
window.addEventListener('keydown',e=>{
 if(sheet.open||e.target.matches('input')||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();toggle();return}
 const n=({ArrowRight:active+1,ArrowLeft:active-1,Home:0,End:6})[e.key];
 if(n!=null){e.preventDefault();go(chapters[clamp(n,0,6)][2])}
});
// The room between each scene's lines and the foot, over the height of its glass: 1.67 widths to the rim, 1.9 to the top of the flower.
function room(){
 if(!portrait.matches)return MOST[1];
 const h=screenBox.height,width=screenBox.width,foot=h*STAND;
 return words.reduce((most,{el},n)=>{
  const i=n===7?3:n,bottom=el.offsetTop+Math.max(...[...el.children].filter(x=>x.offsetParent===el&&x.id!=='cue').map(x=>x.offsetTop+x.offsetHeight));
  return Math.min(most,(foot-bottom-11)/(i>4?1.9:i===3?1.72:1.67)/Math.min(h*(i>4?.268:.303),width*.705));
 },MOST[0]);
}
function layout(){
 screenBox=stage.getBoundingClientRect();big=Math.max(1,room());
 // sharp enough for the pictures, without asking a phone for dots nobody sees
 const dpr=Math.min(devicePixelRatio||1,film.fine?3:2.5,Math.sqrt(4.2e6/(screenBox.width*screenBox.height)));
 reel?.resize(Math.round(screenBox.width*dpr),Math.round(screenBox.height*dpr));
 if(reel)reel.finer=!navigator.connection?.saveData&&(portrait.matches?Math.min(screenBox.height*.303,screenBox.width*.705):Math.min(screenBox.height*.46,screenBox.width*.349))*dpr*big>400;
 span=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
 previous=active=-1;writeScroll(cursor);tick();
}
window.addEventListener('resize',layout);document.fonts?.ready.then(layout);
document.addEventListener('visibilitychange',()=>{if(document.hidden)takeOver()});
motion.addEventListener('change',()=>go(motion.matches?end:0,true));
if('scrollRestoration' in history)history.scrollRestoration='manual';
cursor=target=motion.matches?end:0;layout();
// once the page has settled, fetch the rest of the film quietly
if(reel&&!navigator.connection?.saveData)addEventListener('load',()=>setTimeout(()=>{reel.eager()},1200));

