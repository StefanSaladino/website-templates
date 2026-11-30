import {clamp} from './motion.mjs';
export const COMMANDS=['full','shuffle-left','shuffle-right','tpush-left','tpush-right','drop','slide-left','slide-right','recovery','reset'];
const DURATIONS={drop:360,recovery:480,'shuffle-left':480,'shuffle-right':480,'tpush-left':1100,'tpush-right':1100,'slide-left':1180,'slide-right':1280};
export function createSimulator(){
 let stance='standing',pos=.50,active=null,queue=[],last=null,elapsed=0,visible=true;
 const move=(id,to=pos)=>({id,from:pos,to,ms:DURATIONS[id]||500,push:id.endsWith('left')?'right':id.endsWith('right')?'left':null});
 function next(){
  while(!active&&queue.length){
   const id=queue.shift();
   if(id==='full'){queue.unshift('reset','shuffle-left','shuffle-right','shuffle-left','drop','slide-left','slide-right');continue;}
   if(id==='reset'){if(stance==='butterfly'){queue.unshift('recovery','reset');continue;}if(Math.abs(pos-.5)>.001)active=move('recenter',.5);continue;}
   if(id==='drop'){if(stance==='standing')active=move(id);continue;}
   if(id==='recovery'){if(stance==='butterfly')active=move(id);continue;}
   const slide=id.startsWith('slide-');
   if(slide&&stance==='standing'){queue.unshift('drop',id);continue;}
   if(!slide&&stance==='butterfly'){queue.unshift('recovery',id);continue;}
   const step=slide?.74:id.startsWith('tpush')?.82:.25,to=clamp(pos+(id.endsWith('left')?-step:step),.06,.94);
   if(Math.abs(to-pos)>.012)active=move(id,to);
  }
  elapsed=0;
 }
 function finish(){pos=active.to;if(active.id==='drop')stance='butterfly';if(active.id==='recovery')stance='standing';active=null;next();}
 function state(){return {stance,pos,active:!!active,queued:queue.length,command:active?.id||'ready',frame:active?{beat:active,phase:active.id,local:clamp(elapsed/active.ms),pos}:{beat:null,phase:stance==='butterfly'?'settle':'stance',local:0,pos}};}
 return {
  enqueue(id){if(!COMMANDS.includes(id))throw Error('Unknown movement');if(queue.length>=12)return false;queue.push(id);if(!active){next();last=null;}return true;},
  tick(now){if(!Number.isFinite(now))throw Error('Invalid time');let dt=last===null?0:Math.max(0,Math.min(80,now-last));last=now;if(visible&&active){elapsed+=dt;if(elapsed>=active.ms)finish();}return state();},
  visibility(on){visible=on;last=null;},
  clear(){queue=[];active=null;stance='standing';pos=.5;elapsed=0;last=null;},
  state
 };
}
