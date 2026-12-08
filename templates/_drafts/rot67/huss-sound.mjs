import {sceneAudio} from './scene-audio.mjs?v=reg1';
// D07.1g — default-on preference, browser gesture unlock, separate spoken intro.
let context=null,buffer=null,intro=null,pending=null,enabled=true,source=null,introSource=null,segments=[],ready=false;
try{enabled=sessionStorage.getItem('rot67-sound')!=='off'}catch{}
const soundUrl=new URL('./assets/huss-original.mp3?v=d071d',import.meta.url).href;
const introUrl=new URL('./assets/huss-intro.mp3?v=d071i',import.meta.url).href;
function findBreaths(b){
 const samples=b.getChannelData(0),rate=b.sampleRate,step=Math.max(1,Math.round(rate*.015)),env=[];
 let peak=0;for(let i=0;i<samples.length;i+=step){let v=0;for(let j=i;j<Math.min(i+step,samples.length);j++)v+=samples[j]*samples[j];v=Math.sqrt(v/step);env.push(v);peak=Math.max(peak,v)}
 // The opening syllable is "me"; never substitute it for a repetition.
 const detect=(fraction,gap)=>{
  const cutoff=peak*fraction,groups=[];let start=-1,end=-1;
  if(peak<=0)return [];
  for(let i=0;i<env.length;i++)if(env[i]>cutoff){if(start<0)start=i;else if(i-end>Math.ceil(gap*rate/step)){groups.push([start,end]);start=i}end=i}
  if(start>=0)groups.push([start,end]);
  return groups.map(([a,z])=>[Math.max(0,a*step/rate-.025),Math.min(b.duration,(z+1)*step/rate+.065)]).filter(([a,z])=>z-a>.10&&z-a<1.4);
 };
 const primary=detect(.13,.11);
 // Maintain the owner-approved 2,2,3 mapping whenever normal detection succeeds.
 if(primary.length>=3)return [primary[1],primary[1],primary[2]];
 // Retry with narrower gaps and alternative thresholds on decoders that merge breaths.
 for(const [fraction,gap] of [[.13,.085],[.17,.11],[.17,.085],[.20,.07]]){
  const alternate=detect(fraction,gap);
  if(alternate.length===3&&alternate[1][0]>.30&&alternate[2][0]>alternate[1][1]-.04)return [alternate[1],alternate[1],alternate[2]];
 }
 // If only two groups remain, replay the isolated later cue, never the first.
 if(primary.length===2&&primary[1][0]>.45&&primary[1][1]-primary[1][0]<.85)return [primary[1],primary[1],primary[1]];
 // If no later cue is reliable, suppress audio rather than repeat "me".
 // The approved source lasts 2.351 seconds; use a later window rather than the opening word.
 const a=Math.min(.92,b.duration*.4),z=Math.min(b.duration,a+.59),c=Math.min(1.66,b.duration*.72),d=Math.min(b.duration,c+.65);
 return [[a,z],[a,z],[c,d]];

}

const controls=new Set();
function sync(){
 ready=!!buffer&&context?.state==='running';
 for(const button of controls){button.setAttribute('aria-pressed',String(enabled));button.textContent=!enabled?'Sound off · enable':ready?'Sound on · mute':'Sound on · tap to unlock'}
 const state=!enabled?'muted':ready?'ready':'locked';if(document.documentElement.dataset.rotSound!==state)document.documentElement.dataset.rotSound=state;
}
function stop(node){try{node?.stop()}catch{}}
function unlock(){
 if(!enabled)return Promise.resolve(false);
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return Promise.resolve(false);
  context=sceneAudio();if(!context)return Promise.resolve(false);context.onstatechange=()=>{ready=context.state==='running'&&!!buffer;sync()};
  const resume=context.resume();
  pending??=Promise.all([fetch(soundUrl).then(r=>{if(!r.ok)throw Error('HUSS cue unavailable');return r.arrayBuffer()}).then(b=>context.decodeAudioData(b)),fetch(introUrl).then(r=>{if(!r.ok)throw Error('Intro unavailable');return r.arrayBuffer()}).then(b=>context.decodeAudioData(b)).catch(()=>null)]).then(([b,i])=>{buffer=b;intro=i;segments=findBreaths(b)});
  return Promise.all([resume,pending]).then(()=>{ready=context.state==='running'&&!!buffer;sync();return ready}).catch(()=>{pending=null;sync();return false});
 }catch{return Promise.resolve(false)}
}
function toggle(){
 if(enabled&&(!ready||context?.state!=='running')){unlock().then(sync);return}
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
 const gesture=e=>{if(!enabled||context?.state==='running'&&ready||e.target?.closest?.('.huss-sound,.rot-sound-global'))return;unlock().then(()=>onReady?.())};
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
    const cueIndex=Math.min(2,threshold-1),cue=segments[cueIndex];
    if(cue){const [a,z]=cue;source=play(buffer,a,z);scene.dataset.hussCueIndex=String(cueIndex===2?3:2);scene.dataset.hussAudioPlayed=String(Number(scene.dataset.hussAudioPlayed||0)+1)}
    scene.dataset.hussCueStatus=cue?'later-cue':'unresolved';
   }
  }
  previous=threshold;
 }
 return {rep,narration};
}
