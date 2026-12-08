// Sourced meme refrain; opt-in only. Never substitute synthetic speech.
let context=null,buffer=null,pending=null,enabled=false,source=null,segments=[];
const soundUrl=new URL('./assets/huss-original.mp3?v=d071d',import.meta.url).href;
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
export function createHussSound(scene){
 const button=scene.querySelector('.huss-sound');let previous=0,played=0;
 if(!button)return ()=>{};
 function sync(){button.setAttribute('aria-pressed',String(enabled));button.textContent=enabled?'Sound on · mute':'Sound off · enable'}
 function unavailable(){button.disabled=true;button.textContent='Original audio pending';button.setAttribute('aria-pressed','false');const a=document.createElement('a');a.className='huss-audio-link';a.href='https://www.myinstants.com/en/instant/huss-huss-huss-534/';a.target='_blank';a.rel='noopener';a.textContent='Audio source';button.after(a)}
 fetch(soundUrl,{method:'HEAD'}).then(r=>{if(!r.ok)unavailable()}).catch(unavailable);
 button.addEventListener('click',async()=>{
  if(enabled){enabled=false;try{source?.stop()}catch{}sync();return}
  try{
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('Audio unavailable');
   context??=new Audio();await context.resume();
   pending??=fetch(soundUrl).then(r=>{if(!r.ok)throw Error('Original sound unavailable');return r.arrayBuffer()}).then(b=>context.decodeAudioData(b));
   buffer=await pending;segments=findBreaths(buffer);enabled=true;sync();
  }catch(e){pending=null;enabled=false;if(!button.disabled)unavailable()}
 });
 return (cycle,visible,still)=>{
  const threshold=Math.min(3,Math.floor(cycle+.23));
  if(!still&&visible&&threshold>previous){
   played++;scene.dataset.hussSoundEvents=String(played);
   if(enabled&&buffer&&context?.state==='running'){
    try{source?.stop()}catch{}
    source=context.createBufferSource();source.buffer=buffer;
    const gain=context.createGain();gain.gain.value=.65;source.connect(gain);gain.connect(context.destination);
    // Owner verified segments 2 and 3 say HUSS; segment 1 catches 'me'.
    const cueIndex=Math.min(segments.length-1,Math.max(1,threshold-1));
    const [a,z]=segments[cueIndex];source.start(0,a,z-a);
    scene.dataset.hussCueIndex=String(cueIndex+1);
    scene.dataset.hussAudioPlayed=String(Number(scene.dataset.hussAudioPlayed||0)+1);
   }
  }
  previous=threshold;
 };
}
