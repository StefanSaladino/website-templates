'use strict';
const $=s=>document.querySelector(s);
const stage=$('main'),glass=$('#glass'),shadow=$('#shadow'),poster=$('#poster'),canvas=$('#glass canvas'),ctx=canvas.getContext('2d');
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
function caustic(){
 const surface=document.createElement('canvas'),w=616,h=138;
 surface.width=w;surface.height=h;
 const c=surface.getContext('2d'),pixels=c.createImageData(w,h);
 const energy=new Float32Array(w*h);
 for(let j=0;j<260;j++){
  const d=j/260;
  for(let i=0;i<920;i++){
   const u=i/460-1,a=Math.asin(u);
   const bend=Math.sin(a*24+.6)*.14+Math.cos(a*13)*.024;
   const s=u*(1.03-2.3*d)+bend*Math.sin(d*3.9)+.028*Math.sin(a*12+3*d);
   const x=Math.round(357+139*s-273*d+3*Math.random());
   const y=Math.round(71+59*d+12*d*u+23*Math.sqrt(1-u*u)*(1-d)+Math.random()*3);
   if(x>=0&&x<w&&y<h)energy[x+y*w]+=(1-d*d)*(.66+.34*Math.cos(a*18));
  }
 }
 for(let i=0;i<w*h;i++){
  const strength=energy[i]*.45+(energy[i+1]+energy[i-1]+energy[i+w]+energy[i-w])*.1375;
  pixels.data.set([255,251,237,Math.min(240,11*strength)],i*4)
 }
 c.putImageData(pixels,0,0);
 shadow.style.setProperty('--caustic','url('+surface.toDataURL()+')');
}
caustic();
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
  shadow.style.setProperty('--spill',['#522877','#537597','#132253','#903957','#c43775','#c83d42','#f59774'][index]);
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
 shadow.style.left=x+'%';shadow.style.top=foot*h+'px';shadow.style.width=size*.86+'px';
 shadow.style.opacity=(1-lift)*.76;
 seek.value=Math.round(f);seek.style.setProperty('--progress',f/end*100+'%');
 seek.setAttribute('aria-valuetext',buttons[index].textContent+' · '+Math.round(f/end*100)+'%');
}
// Each bank holds every third frame. Prioritize the nearest view after a jump,
// then fill neighbouring frames without keeping the whole movie in GPU memory.
const bytes=new Map(),decoded=new Map(),pending=new Set(),busy=new Set(),failed=new Map();
const group=f=>Math.floor(f/18)*3+f%3;
const small=navigator.deviceMemory<=2||navigator.connection?.saveData;
const budget=small?14:26;
let desired=[],requests=[],lastPlan='',presented=-1,aim=0,dir=1;
const canTry=k=>!failed.has(k)||Date.now()-failed.get(k)>3500;
async function decode(blob){
 if(window.createImageBitmap){try{return await createImageBitmap(blob)}catch{}}
 let im=new Image(),url=URL.createObjectURL(blob);
 try{im.src=url;await im.decode();return im}finally{URL.revokeObjectURL(url)}
}
function pump(){
 for(const g of requests){
  if(pending.size>=4)break;
  if(bytes.has(g)||pending.has(g)||!canTry(g))continue;
  pending.add(g);
  fetch('film/'+g+'.bin?v=4').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(buf=>{
   if(buf.byteLength!==offsets[g].at(-1))throw Error();
   bytes.set(g,buf);failed.delete(g);
  }).catch(()=>{failed.set(g,Date.now());setTimeout(()=>{if(requests.includes(g))pump()},3700)})
  .finally(()=>{pending.delete(g);pump();tick()});
 }
 for(const f of desired){
  if(busy.size>=(small?2:3))break;
  let g=group(f),data=bytes.get(g);
  if(!data||decoded.has(f)||busy.has(f)||!canTry('f'+f))continue;
  busy.add(f);let i=Math.floor(f%18/3);
  const blob=new Blob([data.slice(offsets[g][i],offsets[g][i+1])],{type:'image/webp'});
  decode(blob).then(bitmap=>{
   decoded.set(f,bitmap);
   if(decoded.size>budget){
    let old=-1,worst=-1;
    for(const n of decoded.keys()){
     let cost=Math.abs(aim-n)+(dir*(n-aim)<0?5:0);
     if(cost>worst){old=n;worst=cost}
    }
    decoded.get(old).close?.();decoded.delete(old);
   }
   tick();
  }).catch(()=>failed.set('f'+f,Date.now())).finally(()=>{busy.delete(f);pump()});
 }
}
function plan(f,velocity){
 aim=Math.round(f);if(velocity!==0)dir=Math.sign(velocity);
 const planId=aim+':'+dir+':'+playing;
 if(planId===lastPlan)return;lastPlan=planId;
 desired=[aim];
 for(let i=1;i<(small?7:16);i++){desired.push(aim+dir*i);if(i<=4)desired.push(aim-dir*i)}
 desired=desired.filter(x=>x>=0&&x<=end);
 const priority=[aim,Math.round(aim/3)*3,...desired];
 if(aim>0||playing)for(let i=1;i<=(small?1:3);i++)priority.push(aim+18*i*dir);
 requests=[...new Set(priority.filter(x=>x>=0&&x<=end).map(group))];pump();
}
function paint(f){
 let closest=-1,gap=Infinity;
 for(const n of decoded.keys())if(Math.abs(n-f)<gap){gap=Math.abs(n-f);closest=n}
 if(f===0||f===end){
  if(presented!==f||poster.style.opacity!=="1"){poster.src=f===0?'open.webp?v=4':'serve.webp?v=4';poster.style.opacity=1;canvas.style.opacity=0;presented=f}
 }else if(closest>=0&&gap<16&&presented!==closest){
  ctx.clearRect(0,0,448,1120);ctx.drawImage(decoded.get(closest),0,0);
  presented=closest;poster.style.opacity=0;canvas.style.opacity=1;
 }
 const notice=$('#notice');
 if(gap>15&&f>0&&f<end&&failed.has(group(aim)))notice.textContent='Loading the next frames…';
 else if(notice.textContent)notice.textContent='';
}
let cursor=0,target=0,playing=false,clock=0,raf=0,writing=-1,span=1,automatic=false;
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
function update(now){
 raf=0;let dt=clock?Math.min(250,now-clock):16;clock=now;
 let before=cursor;
 if(playing){
  const moving=chapters.some(([a,b])=>cursor>=a&&cursor<b);
  const speed=moving?18:cursor>=140&&cursor<=265?24:26;
  const enough=[0,1,2].some(i=>decoded.has(Math.round(cursor)+i));
  if(enough||failed.has(group(Math.round(cursor)))||failed.has('f'+Math.round(cursor)))cursor=Math.min(end,cursor+dt*speed/1000);
  target=cursor;if(cursor===end)setPlaying(false);
 }else{
  let d=target-cursor;cursor=motion.matches||Math.abs(d)<.07?target:cursor+d*(1-Math.exp(-dt/(automatic?115:79)));
 }
 if(automatic||playing||cursor===end&&before!==end)writeScroll(cursor);
 if(cursor===target)automatic=false;
 plan(cursor,cursor-before);paint(cursor);
 if(cursor!==previous){compose(cursor);previous=cursor}
 if(cursor!==target||playing)tick();else clock=0;
}
function setPlaying(value){
 playing=value;automatic=false;
 const label=playing?'Pause':'Play';play.title=label;play.setAttribute('aria-label',label);
 $('#play path').setAttribute('d',playing?'M6 4H10V20H6Z M14 4H18V20H14Z':'M7 4 20 12 7 20Z');tick();
}
function toggle(){
 if(!playing&&cursor>end-1){cursor=target=0;writeScroll(0)}
 if(!playing)dir=1;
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
 span=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
 previous=active=-1;writeScroll(cursor);tick();
}
window.addEventListener('resize',layout);
document.addEventListener('visibilitychange',()=>{if(document.hidden)takeOver()});
motion.addEventListener('change',()=>go(motion.matches?end:0,true));
if('scrollRestoration' in history)history.scrollRestoration='manual';
cursor=target=motion.matches?end:0;layout();
