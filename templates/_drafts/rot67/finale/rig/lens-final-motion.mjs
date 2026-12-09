import {armAt as chargeArm,START,END as CHARGE_END,LOCKED_END,HAND_SCALE,PIVOT,transform,verify as verifyCharge} from './charge-motion.mjs';
import {UPPER_FREE,LOWER_FREE} from './free-arm-intent-motion.mjs';
import {CONTACT,state,batPoint,BAT_PROFILE} from './three-strike-mechanics.mjs';
import {pose} from './hand-refinement-model.mjs';
export {START,LOCKED_END,CHARGE_END,HAND_SCALE,PIVOT,transform};
export const END=12.25, LENS_Z=10.36;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return clamp(x*x*x*(10-15*x+6*x*x))},add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),unit=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,k)=>add(mul(a,1-k),mul(b,k));
const base=chargeArm(CHARGE_END),open=pose('open'),source=chargeArm(0);
export function lensAt(t,c){
 // The camera waits for the reaching shoulder, then a wide-angle perspective push-in.
 const q=ease((t-CHARGE_END-.10)/.63),z=19+(LENS_Z-19)*q;
 const finalK=Math.max(.83,.50/c.aspect),k=c.k+(finalK-c.k)*q;
 const target=[-.34,2.08,z];
 return {q,k,fov:Math.atan(k)*360/Math.PI,position:[c.position[0]+(target[0]-c.position[0])*q,c.position[1]+(target[1]-c.position[1])*q,z],scale:c.k*(19-CONTACT[2])/(k*(z-CONTACT[2]))};
}
export function armAt(t){
 if(t<=CHARGE_END)return {...chargeArm(t),lens:0,fan:0};
 const q=ease((t-CHARGE_END)/.56),fan=ease((t-CHARGE_END-.06)/.60);
 const lean=base.lean+.098*q,S=transform([1.53,1.85,.105],base.root,lean),upper=unit(mix(base.upper,unit([-.18,-.075,.981]),q)),lower=unit(mix(base.lower,unit([-.49,.025,.872]),q)),wrist=unit(mix(base.wrist,unit([-.48,.39,.785]),q));
 const E=add(S,mul(upper,UPPER_FREE)),W=add(E,mul(lower,LOWER_FREE));
 const fingers=base.fingers.map((d,i)=>{const points=[d.points[0]],other=open.fingers[i],f=fan*[.94,.96,.87,.77,.90][i];for(let k=0;k<3;k++){const a=unit(sub(d.points[k+1],d.points[k])),b=unit(sub(other.points[k+1],other.points[k]));points.push(add(points[k],mul(unit(mix(a,b,f)),d.lengths[k])))}return {...d,points}});
 return {...base,age:t-START,S,E,W,upper,lower,wrist,lean,lens:q,fan,skin:ease((t-CHARGE_END)/.45),fingers,elbowAngle:180-Math.acos(Math.max(-1,Math.min(1,upper.reduce((s,v,i)=>s+v*lower[i],0))))*180/Math.PI};
}
export function verify(){
 const old=verifyCharge(),bat=state(7.15),samples=BAT_PROFILE.flatMap(([r,y])=>Array.from({length:48},(_,i)=>batPoint(bat,r*Math.sin(i*Math.PI/24),y,r*Math.cos(i*Math.PI/24))));
 let checks=0,maxBat=-Infinity,maxZ=-Infinity,minLensGap=Infinity;const check=(v,m)=>{checks++;if(!v)throw Error(m)};
 let last=armAt(CHARGE_END);
 for(let i=0;i<=770;i++){
  const t=CHARGE_END+i*.001,p=armAt(t),cam=lensAt(t,{position:[0,1.15,19],k:.5,aspect:.5});
  for(const [a,b,L] of [[p.S,p.E,UPPER_FREE],[p.E,p.W,LOWER_FREE]])check(Math.abs(Math.hypot(...sub(a,b))-L)<1e-9,'bone length');
  for(const d of p.fingers)for(let k=0;k<3;k++)check(Math.abs(Math.hypot(...sub(d.points[k+1],d.points[k]))-d.lengths[k])<1e-9,'digit length');
  const depth=Math.max(...samples.map(q=>transform(q,p.root,p.lean)[2]));maxBat=Math.max(maxBat,depth);check(depth<CONTACT[2]-.12,'bat clearance');
  check(p.E[2]<CONTACT[2],'elbow behind pane');check(Math.hypot(...sub(p.W,last.W))<.006,'wrist continuity');
  const bound=p.W[2]+1.35*HAND_SCALE;maxZ=Math.max(maxZ,bound);minLensGap=Math.min(minLensGap,cam.position[2]-bound);check(cam.position[2]>bound+.1,'lens near clipping');check(cam.position[2]>CONTACT[2]+1.5,'no camera crossing');
  last=p;
 }
 const end=armAt(END);check(end.fan>.99,'pregrab fan');check(end.wrist[1]>.33&&end.wrist[0]<-.40,'upward inward hand axis');check(end.W[0]<.15,'centered wrist');check(end.W[2]>CONTACT[2],'wrist beyond glass');
 return {checks,prior:old.checks,priorApproved:old.approvedChecks,maxBat,maxZ,minLensGap,endWrist:end.W,lensZ:LENS_Z};
}
