import {DEFAULT,LIMITS,mesh,radiusAt,setRadius,serialize,deserialize} from '../geometry/profile.mjs';
import {pick,dragProfile} from './math.mjs';
import {createRenderer} from './renderer.mjs';
import {GLAZES,validGlaze,makeBrief,briefText} from '../materials.mjs';
const $=id=>document.getElementById(id),canvas=$('wheel'),fallback=$('fallback'),tools=$('tools'),status=$('status'),spin=$('spin'),edit=$('edit'),motion=matchMedia('(prefers-reduced-motion: reduce)'),key='argilla-vessel-v1';
let profile=DEFAULT.slice();try{const saved=sessionStorage.getItem(key);if(saved)profile=deserialize(saved);}catch{}
let glaze='clay';try{glaze=validGlaze(sessionStorage.getItem('argilla-glaze-v1'));}catch{}
const glazeInputs=[...document.querySelectorAll('input[name="glaze"]')],briefPanel=$('brief-panel'),purpose=$('brief-purpose'),notes=$('brief-notes');
let renderer=null,model=mesh(profile),dirty=true,frame=0,angle=0,spinning=false,visible=true,last=0,gesture=null,editing=false;
const names=['Foot','Lower','Lower body','Belly','Midpoint','Shoulder','Upper','Neck','Rim'];
const inputs=names.map((name,i)=>{const label=document.createElement('label'),span=document.createElement('span'),input=document.createElement('input'),output=document.createElement('output');span.textContent=name;input.type='range';input.min=LIMITS.min;input.max=LIMITS.max;input.step='.01';input.id='radius-'+i;input.value=profile[i];output.htmlFor=input.id;label.append(span,input,output);$('controls').append(label);input.addEventListener('input',()=>{finishGesture();change(setRadius(profile,i,Number(input.value)));});input.addEventListener('change',()=>announce('Vessel shape updated.'));return {input,output};});
function announce(message){status.textContent=message;}
function persist(){try{sessionStorage.setItem(key,serialize(profile));}catch{}}
function section(){const R=[],L=[],IR=[],IL=[],H=LIMITS.height,F=LIMITS.floor;for(let i=0;i<=80;i++){const t=i/80,y=t*H,r=radiusAt(profile,t),yi=F+(H-F)*t,ri=radiusAt(profile,yi/H)-LIMITS.wall;R.push([170+r*126,322-y*126]);L.push([170-r*126,322-y*126]);IR.push([170+ri*126,322-yi*126]);IL.push([170-ri*126,322-yi*126]);}$('shell').setAttribute('d','M '+[...R,...IR.reverse(),...IL,...L.reverse()].map(p=>p.map(x=>x.toFixed(2)).join(' ')).join(' L ')+' Z');}
function updateBrief(){if(!briefPanel)return;const b=makeBrief(profile,glaze,purpose.value,notes.value);$('brief-finish').textContent=b.finish.name+' / '+b.finish.surface;$('brief-profile').textContent=profile.map(x=>x.toFixed(3)).join(' · ');$('brief-text').textContent=briefText(b);}
function syncFinish(){glazeInputs.forEach(el=>{el.checked=el.value===glaze;});$('shell').setAttribute('fill',GLAZES[glaze].hex);canvas.dataset.glaze=glaze;updateBrief();}
function setGlaze(id){finishGesture();glaze=validGlaze(id);try{sessionStorage.setItem('argilla-glaze-v1',glaze);}catch{}syncFinish();request();announce(GLAZES[glaze].name+' finish selected.');}
function sync(){inputs.forEach(({input,output},i)=>{input.value=profile[i];output.value=profile[i].toFixed(2);});section();canvas.dataset.profile=serialize(profile);syncFinish();}
function change(p){profile=p;dirty=true;persist();sync();request();}
function request(){if(renderer&&visible&&!document.hidden&&!frame)frame=requestAnimationFrame(draw);}
function draw(now){frame=0;if(!renderer||!visible||document.hidden){last=0;return;}if(dirty){model=mesh(profile);renderer.upload(model);canvas.dataset.meshUploads=String(Number(canvas.dataset.meshUploads||0)+1);dirty=false;}if(spinning&&!gesture){if(last)angle=(angle+Math.min(.05,(now-last)/1000)*.75)%(2*Math.PI);last=now;}else last=0;renderer.draw(angle,glaze);canvas.dataset.frames=String(Number(canvas.dataset.frames||0)+1);if(spinning&&!gesture)request();}
function setSpin(value){spinning=Boolean(value)&&Boolean(renderer)&&!motion.matches;spin.setAttribute('aria-pressed',String(spinning));spin.textContent=spinning?'Stop wheel':'Turn wheel';last=0;request();}
function setEdit(value){editing=Boolean(value)&&Boolean(renderer);canvas.dataset.edit=String(editing);edit.setAttribute('aria-pressed',String(editing));edit.textContent=editing?'Finish touch shaping':'Enable touch shaping';}
function finishGesture(){if(!gesture)return;const id=gesture.id;gesture=null;if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);last=0;announce('Vessel shape updated.');request();}
function fallbackMode(message){finishGesture();if(frame)cancelAnimationFrame(frame);frame=0;renderer=null;canvas.hidden=true;fallback.removeAttribute('hidden');spin.disabled=true;edit.disabled=true;setSpin(false);setEdit(false);$('alternatives').open=true;announce(message);canvas.dataset.ready='fallback';}
function init(){try{renderer=createRenderer(canvas);canvas.hidden=false;fallback.setAttribute('hidden','');dirty=true;canvas.dataset.ready='webgl';spin.disabled=motion.matches;edit.disabled=false;announce('Wheel ready.');request();}catch(e){fallbackMode('3D is unavailable. Shape the sectional model with the precise controls.');}}
canvas.addEventListener('pointerdown',e=>{if(!renderer||gesture||!e.isPrimary||e.button!==0||(e.pointerType==='touch'&&!editing))return;const rect=canvas.getBoundingClientRect();if(dirty)model=mesh(profile);const hit=pick(model,e.clientX-rect.left,e.clientY-rect.top,rect.width,rect.height);if(!hit)return;e.preventDefault();gesture={id:e.pointerId,x:e.clientX,profile:profile.slice(),hit,width:rect.width,height:rect.height};canvas.setPointerCapture(e.pointerId);last=0;request();});
canvas.addEventListener('pointermove',e=>{if(gesture?.id!==e.pointerId)return;change(dragProfile(gesture.profile,gesture.hit,e.clientX-gesture.x,gesture.width,gesture.height));});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(gesture?.id===e.pointerId)finishGesture();});
edit.addEventListener('click',()=>{finishGesture();setEdit(!editing);});spin.addEventListener('click',()=>setSpin(!spinning));$('reset').addEventListener('click',()=>{finishGesture();change(DEFAULT.slice());angle=0;announce('Original vessel restored.');});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallbackMode('3D context lost. Your vessel is preserved in the sectional controls.');});
canvas.addEventListener('webglcontextrestored',()=>init());
motion.addEventListener('change',()=>{if(motion.matches)setSpin(false);spin.disabled=motion.matches||!renderer;});
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){finishGesture();if(frame)cancelAnimationFrame(frame);frame=0;}else request();});
new ResizeObserver(()=>{finishGesture();request();}).observe(canvas);
if('IntersectionObserver'in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;if(!visible){finishGesture();if(frame)cancelAnimationFrame(frame);frame=0;}else request();}).observe(canvas);
window.addEventListener('pagehide',e=>{if(frame)cancelAnimationFrame(frame);frame=0;last=0;if(!e.persisted&&renderer){renderer.dispose();renderer=null;}});window.addEventListener('pageshow',()=>request());
glazeInputs.forEach(el=>el.addEventListener('change',()=>{if(el.checked)setGlaze(el.value);}));
if(briefPanel){briefPanel.hidden=false;purpose.addEventListener('input',updateBrief);notes.addEventListener('input',updateBrief);
 $('download-brief').addEventListener('click',()=>{const b=makeBrief(profile,glaze,purpose.value,notes.value),url=URL.createObjectURL(new Blob([JSON.stringify(b,null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='argilla-design-brief.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
}
sync();tools.hidden=false;init();
