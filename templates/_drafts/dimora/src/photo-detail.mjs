import {fitBounds,clampPan} from './photo-detail-geometry.mjs';
export function createPhotoDetail(getView){
 const $=id=>document.getElementById(id),dialog=$('photo-detail'),stage=$('detail-stage'),image=$('detail-image'),trigger=$('inspect-photo'),plus=$('detail-in'),minus=$('detail-out'),reset=$('detail-reset'),level=$('detail-level');
 let scale=1,x=0,y=0,drag=null,revision=0,ready=false;
 const limits=()=>fitBounds(stage.clientWidth,stage.clientHeight,image.naturalWidth,image.naturalHeight,scale);
 function render(){
  const b=limits();if(!b)return;
  ({x,y}=clampPan(x,y,b));
  image.style.width=b.width+'px';image.style.height=b.height+'px';
  image.style.transform='translate(-50%, -50%) translate('+x+'px, '+y+'px)';
  stage.dataset.zoom=String(scale);stage.dataset.panX=String(x);stage.dataset.panY=String(y);
  stage.classList.toggle('can-pan',scale>1&&(b.maxX>0||b.maxY>0));
  level.value=Math.round(scale*100)+'%';minus.disabled=!ready||scale<=1;plus.disabled=!ready||scale>=2.5;reset.disabled=!ready||(scale===1&&x===0&&y===0);
 }
 function zoom(value){scale=Math.max(1,Math.min(2.5,value));if(scale===1)x=y=0;render();}
 async function open(){
  if(trigger.disabled||dialog.open)return;
  const v=getView(),token=++revision;ready=false;scale=1;x=y=0;drag=null;
  image.hidden=true;image.src=v.src;image.alt='Edith Farnsworth House — '+v.title+' — Victor Grigas';
  $('detail-title').textContent=v.title;$('detail-source').href=v.source;$('detail-error').hidden=true;
  stage.dataset.ready='loading';plus.disabled=minus.disabled=reset.disabled=true;level.value='100%';
  dialog.showModal();document.documentElement.classList.add('detail-open');
  try{await image.decode();if(!dialog.open||token!==revision)return;ready=true;image.hidden=false;render();stage.dataset.ready='true';}
  catch{if(dialog.open&&token===revision){stage.dataset.ready='error';$('detail-error').hidden=false;}}
 }
 function close(){if(dialog.open)dialog.close();}
 trigger.addEventListener('click',open);$('detail-close').addEventListener('click',close);
 dialog.addEventListener('close',()=>{revision++;ready=false;drag=null;stage.classList.remove('dragging');document.documentElement.classList.remove('detail-open');if(!trigger.disabled)trigger.focus({preventScroll:true});});
 plus.addEventListener('click',()=>zoom(scale+.25));minus.addEventListener('click',()=>zoom(scale-.25));reset.addEventListener('click',()=>{x=y=0;zoom(1);plus.focus();});
 stage.addEventListener('keydown',e=>{if(!ready)return;const delta={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]}[e.key];if(delta){e.preventDefault();x+=delta[0];y+=delta[1];render();}});
 stage.addEventListener('pointerdown',e=>{if(!ready||!stage.classList.contains('can-pan')||e.button!==0||drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,panX:x,panY:y};stage.setPointerCapture(e.pointerId);stage.classList.add('dragging');});
 stage.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;x=drag.panX+e.clientX-drag.x;y=drag.panY+e.clientY-drag.y;render();});
 const end=e=>{if(drag?.id===e.pointerId){drag=null;stage.classList.remove('dragging');}};
 for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,end);
 new ResizeObserver(()=>{if(dialog.open&&ready)render();}).observe(stage);
 return {setAvailable(value){trigger.disabled=!value;},close};
}
