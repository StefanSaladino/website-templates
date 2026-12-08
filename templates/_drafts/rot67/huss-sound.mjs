// D07.1g — default-on preference, browser gesture unlock, separate spoken intro.
let context=null,buffer=null,intro=null,pending=null,enabled=true,source=null,introSource=null,segments=[],ready=false;
try{enabled=sessionStorage.getItem('rot67-sound')!=='off'}catch{}
const soundUrl=new URL('./assets/huss-original.mp3?v=d071d',import.meta.url).href;
const introUrl=new URL('./assets/huss-intro.mp3?v=d071i',import.meta.url).href;
function findBreaths(b){
 const samples=b.getChannelData(0),rate=b.sampleRate,step=Math.max(1,Math.round(rate*.015)),env=[];
 let peak=0;for(let i=0;i<samples.length;i+=step){let v=0;for(let j=i;j<Math.min(i+step,samples.length);j++)v+=samples[j]*samples[j];v=Math.sqrt(v/step);env.push(v);peak=Math.max(peak,v)}
 const cutoff=peak*.13,groups=[];let start=-1,end=-1;
 for(let i=0;i<env.length;i++)if(env[i]>cutoff){if(start<0)start=i;else if(i-end>Math.ceil(.11*rate/step)){groups.push([start,end]);start=i}end=i}
 if(start>=0)groups.push([start,end]);
 const useful=groups.map(([a,z])=>[Math.max(0,a*step/rate-.025),Math.min(b.duration,(z+1)*step/rate+.065)]).filter(([a,z])=>z-a>.10&&z-a<1.4);
 // A clean three-breath clip is typically about 2.4s. Use its detected
 // syllables; if no reliable gaps exist, use the first third as a single cue.
 if(useful.length>=3)return useful.slice(0,3);
 const a=useful[0]||[0,Math.min(.8,b.duration/3)];return [a,a,a];
}

const controls=new Set();
function sync(){
 for(const button of controls){button.setAttribute('aria-pressed',String(enabled));button.textContent=!enabled?'Sound off · enable':ready?'Sound on · mute':'Sound on · tap to unlock'}
 document.documentElement.dataset.rotSound=!enabled?'muted':ready?'ready':'locked';
}
function stop(node){try{node?.stop()}catch{}}
function unlock(){
 if(!enabled)return Promise.resolve(false);
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return Promise.resolve(false);
  context??=new Audio();
  const resume=context.resume();
  pending??=Promise.all([fetch(soundUrl).then(r=>{if(!r.ok)throw Error('HUSS cue unavailable');return r.arrayBuffer()}).then(b=>context.decodeAudioData(b)),fetch(introUrl).then(r=>{if(!r.ok)throw Error('Intro unavailable');return r.arrayBuffer()}).then(b=>context.decodeAudioData(b)).catch(()=>null)]).then(([b,i])=>{buffer=b;intro=i;segments=findBreaths(b)});
  return Promise.all([resume,pending]).then(()=>{ready=context.state==='running'&&!!buffer;sync();return ready}).catch(()=>{pending=null;sync();return false});
 }catch{return Promise.resolve(false)}
}
function toggle(){
 if(enabled&&!ready){enabled=false;try{sessionStorage.setItem('rot67-sound','off')}catch{}sync();return}
 enabled=!enabled;try{sessionStorage.setItem('rot67-sound',enabled?'on':'off')}catch{}
 if(!enabled){stop(source);stop(introSource);introSource=null}else unlock();sync();
}
function register(button){if(!button)return;controls.add(button);button.addEventListener('click',toggle);sync()}
function play(b,a,z,gain=.65){
 const node=context.createBufferSource();node.buffer=b;const volume=context.createGain();volume.gain.value=gain;node.connect(volume);volume.connect(context.destination);node.start(0,a,z-a);return node
}
export function createHussSound(scene,onReady){
 const button=scene.querySelector('.huss-sound');register(button);
 // Keep a small sound control accessible before the interruption. Scrolling itself
 // does not unlock Safari; any ordinary click/tap/key gesture may unlock audio.
 if(scene.dataset.feedScope!=='now'){
  const global=document.createElement('button');global.type='button';global.className='rot-sound-global';global.setAttribute('aria-label','Site sound');document.body.append(global);register(global);
 }
 const gesture=e=>{if(!enabled||ready||e.target?.closest?.('.huss-sound,.rot-sound-global'))return;unlock().then(()=>onReady?.())};
 addEventListener('pointerup',gesture,{passive:true});addEventListener('keydown',gesture);addEventListener('click',gesture,{passive:true});
 unlock().then(()=>onReady?.()); // where autoplay policy permits, otherwise gesture
 let previous=0,played=0,introPlayed=false;
 function narration(q,still,progress){
  scene.dataset.hussIntroAvailable=String(!!intro);
  if(still||scene.dataset.feedScope==='now'||!Number.isFinite(q))return;
  if(q<.05){introPlayed=false;return}
  if(q>=.27&&(q<1||progress<.26)&&!introPlayed&&enabled&&ready&&intro&&context.state==='running'){
   introPlayed=true;
   // The source contains the spoken setup and may include the refrain.
   // Use the setup only; the already-approved separate MP3 supplies all reps.
   // The explicit intro asset is trimmed at packaging, before the HUSS refrain.
   stop(introSource);introSource=play(intro,0,intro.duration,.8);
   const n=introSource;n.onended=()=>{if(introSource===n)introSource=null};
   scene.dataset.hussIntroPlayed=String(Number(scene.dataset.hussIntroPlayed||0)+1);
  }
 }
 function rep(cycle,visible,still){
  const threshold=Math.min(3,Math.floor(cycle+.23));
  if(!still&&visible&&threshold>previous){
   played++;scene.dataset.hussSoundEvents=String(played);
   if(enabled&&ready&&buffer&&context?.state==='running'){
    // A fast scroll must not swallow the first HUSS cue.
    stop(introSource);introSource=null;
    stop(source);
    const cueIndex=Math.min(segments.length-1,Math.max(1,threshold-1));
    const [a,z]=segments[cueIndex];source=play(buffer,a,z);
    scene.dataset.hussCueIndex=String(cueIndex+1);
    scene.dataset.hussAudioPlayed=String(Number(scene.dataset.hussAudioPlayed||0)+1);
   }
  }
  previous=threshold;
 }
 return {rep,narration};
}
