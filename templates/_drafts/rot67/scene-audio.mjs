const root=document.documentElement;
let context=null,gestureSeen=false;
// One-time migration: the previous unlock button accidentally wrote 'off'.
try{if(sessionStorage.getItem('rot67-audio-recovery')!=='2'){sessionStorage.removeItem('rot67-sound');sessionStorage.setItem('rot67-audio-recovery','2')}}catch{}
export function sceneMuted(){try{return sessionStorage.getItem('rot67-sound')==='off'}catch{return root.dataset.rotSound==='muted'}}
function report(){root.dataset.rotAudioState=context?.state||'unavailable';window.dispatchEvent(new Event('rot67-audio-state'))}
export function sceneAudio(){
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
 if(!context||context.state==='closed'){context=new A();context.addEventListener('statechange',report);report()}
 if(context.state!=='running')context.resume().catch(()=>{});
 return context;
}
function prime(audible=false){
 if(sceneMuted())return null;
 try{
  const c=sceneAudio();if(!c)return null;
  const t=c.currentTime;
  if(audible){const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=660;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.055,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.14);o.connect(g);g.connect(c.destination);o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+.15);root.dataset.rotAudioTest='scheduled'}
  else if(!gestureSeen||c.state!=='running'){const n=c.createBufferSource();n.buffer=c.createBuffer(1,1,c.sampleRate);n.connect(c.destination);n.onended=()=>n.disconnect();n.start(0)}
  gestureSeen=true;root.dataset.rotAudioGesture='true';return c;
 }catch(e){root.dataset.rotAudioError=String(e?.name||'unlock');return null}
}
export function confirmSceneAudio(){return prime(true)}
for(const name of ['touchend','pointerup','click','keydown'])window.addEventListener(name,e=>{if(e.target?.closest?.('.huss-sound,.rot-sound-global'))return;if(e.isTrusted)prime(false)},{capture:true,passive:true});
