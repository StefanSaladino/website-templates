import {armAt as approvedArm,START,END as LOCKED_END,HAND_SCALE,UPPER_FREE,LOWER_FREE,verify as verifyApproved} from './free-arm-intent-motion.mjs';
import {CONTACT,state,support} from './three-strike-mechanics.mjs';
export {START,LOCKED_END,HAND_SCALE};
export const END=11.65;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*x*(10-15*x+6*x*x)},add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),unit=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,k)=>add(mul(a,1-k),mul(b,k));
const locked=approvedArm(LOCKED_END),initial=locked.S,aimU=unit([.10,-.12,.988]),aimL=unit([-.35,-.13,.928]),aimW=unit([-.18,-.035,.983]);
export function armAt(t){
 if(t<=LOCKED_END)return {...approvedArm(t),root:[0,0,0],reach:0};
 const age=t-LOCKED_END,aim=ease(age/.66),approach=ease((age-.16)/1.34),reach=ease((age-.60)/.94);
 // The torso and bat advance as a unit. The arm has no stretch or hidden depth cheat.
 const root=mul([-.60,-.10,5.20],approach),S=add(initial,root);
 const upper=unit(mix(locked.upper,aimU,aim)),lower=unit(mix(locked.lower,aimL,reach)),wrist=unit(mix(locked.wrist,aimW,reach));
 const E=add(S,mul(upper,UPPER_FREE)),W=add(E,mul(lower,LOWER_FREE));
 const elbowAngle=180-Math.acos(Math.max(-1,Math.min(1,upper.reduce((s,v,i)=>s+v*lower[i],0))))*180/Math.PI;
 return {...locked,age:t-START,S,E,W,upper,lower,wrist,root,reach,elbowAngle};
}
export function verify(){
 const previous=verifyApproved();let checks=0,maxBoneError=0,maxBat=0,maxDepth=0;
 const check=(v,m)=>{checks++;if(!v)throw Error(m)};
 const batDepth=support(state(7.15))[2];
 let last=armAt(LOCKED_END);
 for(let i=0;i<=1800;i++){
  const p=armAt(LOCKED_END+i/1000);
  for(const [a,b,L] of [[p.S,p.E,UPPER_FREE],[p.E,p.W,LOWER_FREE]]){const e=Math.abs(Math.hypot(...sub(a,b))-L);check(e<1e-9,'bone length');maxBoneError=Math.max(e,maxBoneError)}
  check(Math.hypot(...sub(p.W,last.W))<.018,'wrist discontinuity');
  check(p.root[2]+batDepth<CONTACT[2]-.20,'bat crossed pane');
  check(p.S[2]<CONTACT[2]&&p.E[2]<CONTACT[2],'upper limb crossed pane');
  check(p.wrist.every(Number.isFinite),'wrist finite');
  check(p.reach>=last.reach,'reach reversed');
  maxBat=Math.max(maxBat,p.root[2]+batDepth);maxDepth=Math.max(maxDepth,p.W[2]);last=p;
 }
 const end=armAt(END);check(end.W[2]<CONTACT[2]&&end.W[2]>.0+CONTACT[2]-.55,'wrist approaches opening');check(end.wrist[2]>.94,'fingers point through plane');
 return {checks,approvedChecks:previous.checks,maxBoneError,maxBat,maxWristDepth:maxDepth,endWrist:end.W,root:end.root,pane:CONTACT[2]};
}
