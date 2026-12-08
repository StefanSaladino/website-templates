import {sceneAudio,sceneMuted} from './scene-audio.mjs?v=audio2';
import {synthTung,soundSpec} from './finale-cinematic-sound.mjs?v=r10';
const exit=document.querySelector('[data-final-exit]');
if(exit){
 const button=exit.querySelector('[data-final-return]'),root=document.documentElement,home=new URL(button.dataset.home,document.baseURI);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const rendererURL=new URL('./finale-cinematic-frame.html?v=r10',import.meta.url);
 const art=new Image();art.src=new URL('./assets/tung-studio.webp',import.meta.url).href;art.decode?.().catch(()=>{});
 const duration=soundSpec.duration,now=()=>performance.now()/1000;
 let active=false,generation=0,layer=null,iframe=null,raf=0,ctx=null,source=null,gain=null,clock=null,observer=null,renderer=null,mutedForRun=false,resetting=false,inerted=[],pcm=null,loadStart=0,lastT=0;
 const quiet=()=>sceneMuted()||root.dataset.rotSound==='muted';
 function stopAudio(){if(source){try{source.stop()}catch{}try{source.disconnect()}catch{}source=null}if(gain){try{gain.disconnect()}catch{}gain=null}ctx=null}
 function current(){if(!clock)return lastT;return Math.max(lastT,Math.min(duration,clock.offset+Math.max(0,(clock.audio?ctx.currentTime:now())-clock.start)))}
 function silence(){const t=current();stopAudio();clock={audio:false,offset:t,start:now()};mutedForRun=true}
 function cleanup(restore=false){generation++;active=false;cancelAnimationFrame(raf);raf=0;observer?.disconnect();observer=null;stopAudio();clock=null;renderer=null;iframe=null;layer?.remove();layer=null;for(const n of inerted)n.inert=false;inerted=[];button.disabled=false;if(restore)button.focus({preventScroll:true})}
 function reset(){if(resetting)return;resetting=true;cleanup();try{sessionStorage.setItem('rot67-final-return','1');sessionStorage.removeItem('rot67-arrival')}catch{}try{history.scrollRestoration='manual'}catch{}window.scrollTo({top:0,behavior:'instant'});if(location.pathname===home.pathname&&!location.search&&!location.hash)location.reload();else location.assign(home.href)}
 function prepare(){if(quiet())return;try{ctx=sceneAudio();if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})}catch{ctx=null}}
 function startClock(){const t=now();if(!mutedForRun&&!quiet()&&ctx?.state==='running'){try{pcm??=synthTung(soundSpec);const b=ctx.createBuffer(1,pcm.length,soundSpec.sampleRate);b.getChannelData(0).set(pcm);gain=ctx.createGain();gain.gain.value=.65;gain.connect(ctx.destination);source=ctx.createBufferSource();source.buffer=b;source.connect(gain);const start=ctx.currentTime+.06;source.start(start);clock={audio:true,start,offset:0};return}catch{stopAudio()}}stopAudio();clock={audio:false,start:t,offset:0}}
 function fail(){// Never leave a blank or broken overlay trapping the user.
  if(active)reset();
 }
 function tick(token){raf=0;if(!active||token!==generation)return;
  if(!renderer){try{const api=iframe.contentWindow?.rot67FinaleRenderer;if(api?.failed){fail();return}if(api?.ready){if(api.duration!==duration||!api.draw(0)){fail();return}renderer=api;startClock()}else if(now()-loadStart>6){fail();return}}catch{if(now()-loadStart>6){fail();return}}}
  if(renderer){if(clock.audio&&(quiet()||ctx.state!=='running'))silence();const t=current();try{if(!renderer.draw(t)){fail();return}}catch{fail();return}lastT=t;if(t>=duration){reset();return}}
  raf=requestAnimationFrame(()=>tick(token));
 }
 function begin(){if(active||resetting)return;active=true;const token=++generation;button.disabled=true;lastT=0;mutedForRun=quiet();window.dispatchEvent(new Event('rot67-final-return-start'));
  if(reduced.matches){reset();return}prepare();
  layer=document.createElement('div');layer.className='rot67-cinematic-overlay';layer.tabIndex=-1;layer.setAttribute('role','region');layer.setAttribute('aria-label','Cinematic finale');
  iframe=document.createElement('iframe');iframe.title='Cinematic finale';iframe.tabIndex=-1;iframe.setAttribute('aria-hidden','true');iframe.src=rendererURL.href;iframe.addEventListener('error',()=>{if(active&&token===generation)fail()});
  layer.append(iframe);document.body.append(layer);for(const n of document.body.children){if(n!==layer&&!['SCRIPT','STYLE','LINK'].includes(n.tagName)&&!n.inert){n.inert=true;inerted.push(n)}}layer.focus({preventScroll:true});
  observer=new MutationObserver(()=>{if(active&&quiet()){mutedForRun=true;if(clock?.audio)silence()}});observer.observe(root,{attributes:true,attributeFilter:['data-rot-sound']});
  loadStart=now();raf=requestAnimationFrame(()=>tick(token));
 }
 button.hidden=false;button.addEventListener('click',begin);
 addEventListener('keydown',e=>{if(active&&e.key==='Escape'){e.preventDefault();cleanup(true)}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)cleanup()});
 addEventListener('pagehide',()=>cleanup());addEventListener('pageshow',()=>{if(active)cleanup();resetting=false});
 reduced.addEventListener('change',()=>{if(active&&reduced.matches)reset()});
}
