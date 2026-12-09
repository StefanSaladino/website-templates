// R06b: the approved grasp is frozen through 13.18s. The lens is carried by the wrist.
import {armAt as caughtArm,lensAt as caughtLens,verify as verifyCaught,END as CAUGHT_END,START,LOCKED_END,CHARGE_END,PREGRAB_END,CONTACT_TIME,HAND_SCALE,PIVOT,transform,worldPoint} from './grab-refinement-motion.mjs';
import {UPPER_FREE,LOWER_FREE} from './free-arm-intent-motion.mjs';
import {CONTACT,cameraFor} from './three-strike-mechanics.mjs';
import {contains} from './shatter-final-model.mjs';
export {CAUGHT_END,START,LOCKED_END,CHARGE_END,PREGRAB_END,CONTACT_TIME,HAND_SCALE,PIVOT,transform};
export const END=14.28;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*x*(10-15*x+6*x*x)},add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),mix=(a,b,k)=>add(mul(a,1-k),mul(b,k)),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),unit=a=>mul(a,1/(Math.hypot(...a)||1));
const caught=caughtArm(CAUGHT_END),S=caught.S,goal=[.65,1.35,6.74],axis0=unit(sub(caught.W,S)),pole0=unit(sub(sub(caught.E,S),mul(axis0,dot(sub(caught.E,S),axis0))));
function solve(W){
 const delta=sub(W,S),d=Math.hypot(...delta),axis=unit(delta),pole=unit(sub(pole0,mul(axis,dot(pole0,axis))));
 const along=(UPPER_FREE**2-LOWER_FREE**2+d*d)/(2*d),height=Math.sqrt(Math.max(0,UPPER_FREE**2-along**2));
 const E=add(S,add(mul(axis,along),mul(pole,height)));
 return {E,upper:unit(sub(E,S)),lower:unit(sub(W,E))};
}
export function armAt(t){
 if(t<=CAUGHT_END)return caughtArm(t);
 const a=t-CAUGHT_END,pull=.12*ease((a-.07)/.17)+.88*ease((a-.21)/.61);
 // Small asymmetric initial tug comes from the arm, not a separate camera shake.
 const twitch=Math.sin(Math.PI*ease((a-.07)/.20))*.065;
 const W=add(mix(caught.W,goal,pull),[twitch,-twitch*.65,0]),ik=solve(W);
 return {...caught,age:t-START,S,E:ik.E,W,upper:ik.upper,lower:ik.lower,pull,elbowAngle:180-Math.acos(Math.max(-1,Math.min(1,dot(ik.upper,ik.lower))))*180/Math.PI};
}
export function lensAt(t,c){
 if(t<=CAUGHT_END)return caughtLens(t,c);
 const p=caughtLens(CAUGHT_END,c),hand=armAt(t),a=t-CAUGHT_END,palm=worldPoint(hand,[0,.26,.02]),compression=ease((a-.60)/.47);
 const carried=add(p.position,sub(hand.W,caught.W));
 // Only tighten the lens-to-palm gap late in the pull. Until then the grip is rigid.
 const position=mix(carried,add(palm,[0,0,.20]),compression),gap=position[2]-CONTACT[2];
 const through=gap<.085,roll=-.075*ease((.085-gap)/.58);
 return {...p,position,pull:hand.pull,compression,through,roll,scale:c.k*(19-CONTACT[2])/(p.k*Math.max(.085,gap))};
}
export function verify(){
 const prior=verifyCaught();let checks=0,maxBoneError=0,maxWristStep=0,crossings=0,minGlassMargin=Infinity;
 const check=(v,msg)=>{checks++;if(!v)throw Error(msg)};
 for(const [w,h] of [[390,844],[430,932],[844,390],[1440,900]]){
  const c=cameraFor(w,h),worldUnit=2*c.k*(19-CONTACT[2])*Math.min(w,h)/h;
  let prev=armAt(CAUGHT_END),pc=lensAt(CAUGHT_END,c),cross=0;
  for(let i=0;i<=1100;i++){
   const t=CAUGHT_END+i/1000,a=armAt(t),cam=lensAt(t,c);
   for(const [u,v,L] of [[a.S,a.E,UPPER_FREE],[a.E,a.W,LOWER_FREE]]){const err=Math.abs(Math.hypot(...sub(u,v))-L);maxBoneError=Math.max(maxBoneError,err);check(err<1e-8,'fixed limb length')}
   const step=Math.hypot(...sub(a.W,prev.W));maxWristStep=Math.max(maxWristStep,step);check(step<.012,'wrist discontinuity');
   check(cam.position.every(Number.isFinite)&&Number.isFinite(cam.scale),'finite lens');
   check(cam.position[2]<=pc.position[2]+1e-6,'pull reversed');
   if(t>CAUGHT_END&&cam.compression===0){const wristDelta=sub(a.W,caught.W),lensDelta=sub(cam.position,lensAt(CAUGHT_END,c).position);check(Math.hypot(...sub(wristDelta,lensDelta))<1e-8,'lens detached from grip')}
   if(pc.position[2]>=CONTACT[2]&&cam.position[2]<CONTACT[2]){
    cross++;const q=[(cam.position[0]-CONTACT[0])/worldUnit,(CONTACT[1]-cam.position[1])/worldUnit];check(contains(q),'camera missed aperture '+q);
    minGlassMargin=Math.min(minGlassMargin,Math.hypot(...q));
   }
   prev=a;pc=cam;
  }
  check(cross===1,'single glass crossing');crossings+=cross;
  check(pc.position[2]<CONTACT[2]-.5,'viewer remains outside');
  check(pc.compression>.99,'grip not tightened');
 }
 return {checks,priorChecks:prior.checks,maxBoneError,maxWristStep,crossings,apertureCenterDistance:minGlassMargin};
}
