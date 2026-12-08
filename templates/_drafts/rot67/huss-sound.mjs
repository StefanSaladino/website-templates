// Original synthesized vocal "HUSS", not the original meme soundtrack.
// A user gesture unlocks Web Audio on iOS; reps are silent until enabled.
let context=null,buffer=null,pending=null,enabled=false,source=null;
const soundUrl=new URL('./assets/huss-voice.mp3',import.meta.url).href;
export function createHussSound(scene){
 const button=scene.querySelector('.huss-sound');let previous=0,played=0;
 if(!button)return ()=>{};
 function sync(){button.setAttribute('aria-pressed',String(enabled));button.textContent=enabled?'Sound on · mute':'Sound off · enable'}
 button.addEventListener('click',async()=>{
  if(enabled){enabled=false;try{source?.stop()}catch{}sync();return}
  try{
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('Audio unavailable');
   context??=new Audio();await context.resume();
   pending??=fetch(soundUrl).then(r=>{if(!r.ok)throw Error('Audio fetch failed');return r.arrayBuffer()}).then(b=>context.decodeAudioData(b));
   buffer=await pending;enabled=true;sync();
  }catch(e){pending=null;enabled=false;button.textContent='Sound unavailable · retry';button.setAttribute('aria-pressed','false')}
 });
 return (cycle,visible,still)=>{
  // The exertion sound lands on the upward push, after the lowest point.
  const threshold=Math.min(3,Math.floor(cycle+.23));
  if(!still&&visible&&threshold>previous){
   played++;scene.dataset.hussSoundEvents=String(played);
   if(enabled&&buffer&&context?.state==='running'){
    try{source?.stop()}catch{}
    source=context.createBufferSource();source.buffer=buffer;
    const gain=context.createGain();gain.gain.value=.65;source.connect(gain);gain.connect(context.destination);source.start();
    scene.dataset.hussAudioPlayed=String(Number(scene.dataset.hussAudioPlayed||0)+1);
   }
  }
  previous=threshold;
 };
}
