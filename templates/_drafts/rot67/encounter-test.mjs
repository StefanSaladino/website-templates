import assert from 'node:assert/strict';
// Sample real rendered geometry from the start, not the stationary landing hold.
export async function watchEntrances(page){
 await page.addInitScript(()=>{
  window.__rot67Motion={};
  let last=0;
  function sample(now){
   if(now-last>=45){
    last=now;
    for(const e of document.querySelectorAll('.encounter[data-state="entering"]')){
     const actor=e.querySelector('.encounter-character'),rig=e.querySelector('.tralalero-rig,.patapim-rig'),leg=e.querySelector('.rig-near'),art=actor.querySelector('.encounter-rest-art');
     const key=e.dataset.scope+':'+e.dataset.encounter+':'+e.dataset.playCount,cs=getComputedStyle(actor),b=actor.getBoundingClientRect(),scene=e.closest('.coast-scene'),opacity=Number(cs.opacity);
     const sceneOpacity=scene?Number(getComputedStyle(scene).opacity):0;
     const rigVisible=rig&&getComputedStyle(rig).display!=='none';
     const animation=actor.getAnimations().find(a=>a.animationName===e.dataset.encounter+'-arrival');
     (window.__rot67Motion[key]??=[]).push({time:now,clock:animation?.currentTime??null,x:b.x+b.width/2,y:b.bottom,w:b.width,opacity,visible:cs.visibility==='visible'&&sceneOpacity>.9&&opacity>.6&&b.right>0&&b.left<innerWidth&&b.bottom>0&&b.top<innerHeight&&art.naturalWidth>0,transform:cs.transform,leg:rigVisible?getComputedStyle(leg).transform:null});
    }
   }
   requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
 });
}
export async function verifyEntrance(page,scope,play=1,character='tralalero'){
 const samples=await page.evaluate(({scope,play,character})=>window.__rot67Motion[scope+':'+character+':'+play]||[],{scope,play,character});
 const visible=samples.filter(s=>s.visible);
 const span=key=>Math.max(...visible.map(s=>s[key]))-Math.min(...visible.map(s=>s[key]));
 assert(visible.length>=2,scope+' did not have enough visible animation frames: '+JSON.stringify(samples.slice(0,4)));
 assert(span('x')>2&&span('w')>3,scope+' failed visible shoreline travel/scale: '+JSON.stringify({frames:visible.length,x:span('x'),width:span('w'),first:visible[0],last:visible.at(-1)}));
 assert(new Set(visible.map(s=>s.transform)).size>=2,scope+' actor did not move');
 assert(new Set(visible.map(s=>s.leg).filter(Boolean)).size>=2,scope+' independent leg animation missing');
 assert(visible.some(s=>typeof s.clock==='number'&&s.clock>0&&s.clock<3000),scope+' no active wall-clock animation sampled');
 console.log('PASS',scope,'visible frames:',visible.length,'horizontal travel:',span('x').toFixed(1),'width change:',span('w').toFixed(1),'leg poses:',new Set(visible.map(s=>s.leg)).size);
}
