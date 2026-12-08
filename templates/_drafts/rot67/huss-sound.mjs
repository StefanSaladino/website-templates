import {sceneAudio,confirmSceneAudio} from './scene-audio.mjs?v=audio2';
// D07.1g — default-on preference, browser gesture unlock, separate spoken intro.
let context=null,buffer=null,intro=null,pending=null,introPending=null,enabled=true,source=null,introSource=null,segments=[],ready=false;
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
 ready=context?.state==='running';
 for(const button of controls){button.setAttribute('aria-pressed',String(enabled&&ready));button.textContent=!enabled?'Sound off · enable':ready?'Sound on · mute':'Enable sound · tap'}
 const state=!enabled?'muted':ready?'ready':'locked';if(document.documentElement.dataset.rotSound!==state)document.documentElement.dataset.rotSound=state;
}
function stop(node){try{node?.stop()}catch{}}
function notify(){sync();window.dispatchEvent(new Event('rot67-audio-ready'))}
function unlock(){
 if(!enabled)return Promise.resolve(false);
 try{
  context=sceneAudio();if(!context)return Promise.resolve(false);const c=context;
  // Load each original asset independently; a delayed intro cannot block HUSS or the site sound state.
  if(!buffer&&!pending)pending=fetch(soundUrl).then(r=>{if(!r.ok)throw Error('HUSS cue unavailable');return r.arrayBuffer()}).then(b=>c.decodeAudioData(b)).then(b=>{buffer=b;segments=findBreaths(b);document.documentElement.dataset.hussAsset='ready';notify()}).catch(()=>{pending=null;document.documentElement.dataset.hussAsset='error';notify()});
  if(!intro&&!introPending)introPending=fetch(introUrl).then(r=>{if(!r.ok)throw Error('Intro unavailable');return r.arrayBuffer()}).then(b=>c.decodeAudioData(b)).then(b=>{intro=b;document.documentElement.dataset.hussIntroAsset='ready';notify()}).catch(()=>{introPending=null;document.documentElement.dataset.hussIntroAsset='error'});
  sync();
  return c.resume().then(()=>{notify();return ready}).catch(()=>{sync();return false});
 }catch(e){document.documentElement.dataset.rotAudioError=String(e?.name||'unlock');sync();return Promise.resolve(false)}
}
function toggle(){
 // The actual click is the unlock gesture. Do not turn off a locked context.
 if(!enabled||context?.state!=='running'){
  enabled=true;try{sessionStorage.setItem('rot67-sound','on')}catch{}
  confirmSceneAudio();unlock().then(notify);sync();return;
 }
 enabled=false;try{sessionStorage.setItem('rot67-sound','off')}catch{}
 stop(source);stop(introSource);source=introSource=null;sync();
}
window.addEventListener('rot67-audio-state',notify);
window.addEventListener('pageshow',()=>{if(enabled)unlock()});
function register(button){if(!button)return;controls.add(button);button.addEventListener('click',toggle);sync()}
function play(b,a,z,gain=.65){
 const node=context.createBufferSource();node.buffer=b;const volume=context.createGain();volume.gain.value=gain;node.connect(volume);volume.connect(context.destination);node.onended=()=>{node.disconnect();volume.disconnect()};node.start(0,a,z-a);return node
}
export function createHussSound(scene,onReady){
 const button=scene.querySelector('.huss-sound');register(button);
 // Keep a small sound control accessible before the interruption. Scrolling itself
 // does not unlock Safari; any ordinary click/tap/key gesture may unlock audio.
 {
  const global=document.createElement('button');global.type='button';global.className='rot-sound-global';global.setAttribute('aria-label','Site sound');document.body.append(global);register(global);
 }
 const gesture=e=>{if(!enabled||e.target?.closest?.('.huss-sound,.rot-sound-global'))return;if(context?.state!=='running'||!buffer)unlock().then(()=>onReady?.())};
 addEventListener('touchend',gesture,{passive:true});addEventListener('pointerup',gesture,{passive:true});addEventListener('keydown',gesture);addEventListener('click',gesture,{passive:true});addEventListener('rot67-audio-ready',()=>onReady?.());
 unlock().then(()=>onReady?.()); // where autoplay policy permits, otherwise gesture
 let previous=0,played=0,introPlayed=false,pendingCue=0;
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
  if(still||!visible||threshold<previous||!enabled){pendingCue=0;previous=threshold;return}
  if(threshold>previous){pendingCue=threshold;played++;scene.dataset.hussSoundEvents=String(played)}
  previous=threshold;
  // An unlock or a decoded asset can complete after scroll has stopped.
  if(!pendingCue||!enabled||!ready||!buffer||context?.state!=='running')return;
  const index=Math.min(2,pendingCue-1),cue=segments[index];if(!cue)return;
  pendingCue=0;stop(introSource);introSource=null;stop(source);
  const [from,to]=cue;source=play(buffer,from,to);scene.dataset.hussCueIndex=String(index===2?3:2);
  scene.dataset.hussCueStatus='later-cue';scene.dataset.hussAudioPlayed=String(Number(scene.dataset.hussAudioPlayed||0)+1);
 }
 return {rep,narration};
}
