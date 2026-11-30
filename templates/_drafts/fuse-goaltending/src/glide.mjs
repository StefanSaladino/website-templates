import {clamp,pairPose,glide,createSlideClock} from './motion.mjs';
// The autonomous glide begins only after the rigid descent is complete.
// All x translation is bounded by the actual rotated pad extents.
export const DESCENT_END=.56;
export function glidePose(position,elapsed,viewport,ratios){
 const q=pairPose(clamp(position/DESCENT_END),viewport,ratios);
 const rightEdge=Math.max(...['left','right'].map(side=>{const z=q[side],a=z.angle*Math.PI/180;return z.x+(Math.abs(Math.cos(a))*z.w+Math.abs(Math.sin(a))*z.h)/2}));
 const distance=Math.max(0,Math.min(viewport.w*.29,viewport.w-rightEdge-6));
 const g=glide(elapsed,distance);
 return {...q,left:{...q.left,x:q.left.x+g.x},right:{...q.right,x:q.right.x+g.x},offset:g.x};
}
export function createGlideJourney(){
 const clock=createSlideClock();
 return {observe:(p,now)=>clock.observe(p,now),visibility:(visible,now)=>clock.visibility(visible,now),state:()=>clock.state()};
}
