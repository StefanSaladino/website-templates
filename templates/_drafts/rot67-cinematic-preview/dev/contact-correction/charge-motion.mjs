import {armAt as approvedArm,START,END as LOCKED_END,HAND_SCALE,UPPER_FREE,LOWER_FREE,verify as verifyApproved} from './free-arm-intent-motion.mjs';
import {pose} from './hand-refinement-model.mjs';
import {CONTACT,state,batPoint,BAT_PROFILE} from './three-strike-mechanics.mjs';
export {START,LOCKED_END,HAND_SCALE};
export const END=11.48, PIVOT=[0,-1.90,0];
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return clamp(x*x*x*(10-15*x+6*x*x))},smooth=x=>{x=clamp(x);return x*x*(3-2*x)},add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),unit=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,k)=>add(mul(a,1-k),mul(b,k));
const locked=approvedArm(LOCKED_END),gripPose=pose('grip'),aimU=unit([.10,-.12,.988]),aimL=unit([-.35,-.13,.928]),aimW=unit([-.18,-.035,.983]);
export function transform(p,root,lean){const q=sub(p,PIVOT),c=Math.cos(lean),s=Math.sin(lean);return add(add(PIVOT,[q[0],q[1]*c-q[2]*s,q[1]*s+q[2]*c]),root)}
function runProgress(a){
 const q=clamp((a-.13)/1.08);
 return q<.24? (q*q/(2*.24))/.76 : q<.76 ? (q-.12)/.76 : 1-((1-q)**2/(2*.24))/.76;
}
const footSteps=[[[.12,.41,2.45],[.68,1.03,5.33]],[[.38,.72,3.78],[1.01,1.32,5.33]]];
export function gait(a,root){
 return footSteps.map((steps,i)=>{
  let z=0,lift=0,active=false;
  for(const [begin,end,to] of steps){if(a<begin)break;if(a>=end){z=to;continue}const q=clamp((a-begin)/(end-begin));z=z+(to-z)*smooth(q);lift=.46*Math.sin(Math.PI*q)**1.4;active=true;break}
  return {z,lift,active,offset:z-root[2]};
 });
}
function curled(amount){return locked.fingers.map((d,i)=>{const points=[d.points[0]],g=gripPose.fingers[i];for(let k=0;k<3;k++){const a=unit(sub(d.points[k+1],d.points[k])),b=unit(sub(g.points[k+1],g.points[k]));points.push(add(points[k],mul(unit(mix(a,b,amount*[.21,.28,.35,.42,.26][i])),d.lengths[k])))}return {...d,points}})}
export function armAt(t){
 if(t<=LOCKED_END)return {...approvedArm(t),root:[0,0,0],lean:0,reach:0,curl:0,gaitMix:0,feet:gait(0,[0,0,0])};
 const age=t-LOCKED_END,approach=runProgress(age),aim=ease((age-.06)/.54),reach=ease((age-.43)/.68),curl=ease((age-.52)/.65);
 const gaitMix=ease(age/.11),drive=ease((age-.08)/.23)*(1-ease((age-1.12)/.38));
 let bob=0;for(const hit of [.41,.72,1.03,1.32]){const d=age-hit;bob-=.105*Math.exp(-d*d/.0032)}
 const lean=.135*drive+.052*ease((age-.12)/.55);
 const root=[-.60*approach,-.10*approach-.16*drive+bob*gaitMix,5.33*approach],S=transform(locked.S,root,lean);
 const upper=unit(mix(locked.upper,aimU,aim)),lower=unit(mix(locked.lower,aimL,reach)),wrist=unit(mix(locked.wrist,aimW,reach));
 const E=add(S,mul(upper,UPPER_FREE)),W=add(E,mul(lower,LOWER_FREE));
 const elbowAngle=180-Math.acos(Math.max(-1,Math.min(1,upper.reduce((s,v,i)=>s+v*lower[i],0))))*180/Math.PI;
 return {...locked,age:t-START,S,E,W,upper,lower,wrist,root,lean,reach,curl,gaitMix,feet:gait(age,root),elbowAngle,fingers:curled(curl)};
}
export function verify(){
 const previous=verifyApproved();let checks=0,maxBoneError=0,maxBat=-Infinity,maxDepth=0,maxLean=0,maxStep=0,firstFoot=0,secondFoot=0;
 const check=(v,m)=>{checks++;if(!v)throw Error(m)},bat=state(7.15),samples=BAT_PROFILE.flatMap(([r,y])=>Array.from({length:48},(_,i)=>batPoint(bat,r*Math.sin(i*Math.PI/24),y,r*Math.cos(i*Math.PI/24))));
 let last=armAt(LOCKED_END);
 for(let i=0;i<=1630;i++){
  const p=armAt(LOCKED_END+i/1000);
  for(const [a,b,L] of [[p.S,p.E,UPPER_FREE],[p.E,p.W,LOWER_FREE]]){const e=Math.abs(Math.hypot(...sub(a,b))-L);check(e<1e-9,'bone length');maxBoneError=Math.max(e,maxBoneError)}
  const bz=Math.max(...samples.map(q=>transform(q,p.root,p.lean)[2]));maxBat=Math.max(bz,maxBat);check(bz<CONTACT[2]-.12,'bat crossed pane '+bz);
  check(Math.hypot(...sub(p.W,last.W))<.034,'wrist discontinuity');check(p.S[2]<CONTACT[2]&&p.E[2]<CONTACT[2],'upper limb crossed pane');check(p.reach>=last.reach-1e-10,'reach reversed');check(p.root[2]>=last.root[2]-1e-8,'root reverse');
  for(const d of p.fingers)for(let k=0;k<3;k++)check(Math.abs(Math.hypot(...sub(d.points[k+1],d.points[k]))-d.lengths[k])<1e-9,'digit bone');
  check(p.feet.every(f=>f.lift>=0&&Number.isFinite(f.z)),'feet finite');
  maxStep=Math.max(maxStep,Math.abs(p.feet[0].z-p.feet[1].z));firstFoot=Math.max(firstFoot,p.feet[0].lift);secondFoot=Math.max(secondFoot,p.feet[1].lift);
  maxDepth=Math.max(maxDepth,p.W[2]);maxLean=Math.max(maxLean,p.lean);last=p;
 }
 const end=armAt(END);check(end.W[2]>CONTACT[2]-.25&&end.W[2]<CONTACT[2]+.55,'wrist crosses/approaches opening');check(end.wrist[2]>.94,'finger direction');check(firstFoot>.35&&secondFoot>.35&&maxStep>1,'alternating steps');check(end.feet.every(f=>!f.active&&Math.abs(f.offset)<1e-6),'settled feet');
 return {checks,approvedChecks:previous.checks,maxBoneError,maxBat,maxWristDepth:maxDepth,maxLean,maxStep,firstFoot,secondFoot,endWrist:end.W,root:end.root,pane:CONTACT[2]};
}
