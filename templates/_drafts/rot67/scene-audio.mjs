let context=null;
export function sceneAudio(){
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
 if(!context||context.state==='closed')context=new A();
 if(context.state!=='running')context.resume().catch(()=>{});
 return context;
}
export function sceneMuted(){try{return sessionStorage.getItem('rot67-sound')==='off'}catch{return document.documentElement.dataset.rotSound==='muted'}}
