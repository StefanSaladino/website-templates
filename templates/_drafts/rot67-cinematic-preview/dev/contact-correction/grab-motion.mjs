import {armAt as approvedArm,lensAt as approvedLens,END as PREGRAB_END,START,LOCKED_END,CHARGE_END,HAND_SCALE,PIVOT,transform,verify as verifyApproved} from './lens-final-motion.mjs';
import {UPPER_FREE,LOWER_FREE} from './free-arm-intent-motion.mjs';
import {CONTACT,state,batPoint,BAT_PROFILE,cameraFor} from './three-strike-mechanics.mjs';
import {pose} from './hand-refinement-model.mjs';
export {START,LOCKED_END,CHARGE_END,PREGRAB_END,HAND_SCALE,PIVOT,transform};
export const END=13.05, CONTACT_TIME=12.84;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return clamp(x*x*x*(10-15*x+6*x*x))},add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),unit=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,k)=>add(mul(a,1-k),mul(b,k)),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const base=approvedArm(PREGRAB_END),target=pose('grip'),delays=[.10,.12,.18,.21,.34],durations=[.30,.31,.30,.29,.25],amounts=[.78,.82,.86,.88,.83];
export function basisFor(p){const Y=p.wrist,aim=unit(mix([0,.35,1],[0,.20,1],p.grabDrive||0)),Z=unit(sub(aim,mul(Y,dot(aim,Y)))),X=unit(cross(Y,Z));return {X,Y,Z}}
export function worldPoint(p,q){const {X,Y,Z}=basisFor(p);return add(p.W,mul(add(add(mul(X,q[0]),mul(Y,q[1])),mul(Z,q[2])),HAND_SCALE))}
export function armAt(t){
 if(t<=PREGRAB_END)return {...approvedArm(t),grab:0,grabDrive:0,closure:[0,0,0,0,0],contact:0};
 const age=t-PREGRAB_END,drive=ease((age-.07)/.43),closure=delays.map((d,i)=>ease((age-d)/durations[i])),contact=ease((t-CONTACT_TIME)/.06);
 const lean=base.lean+.015*drive,S=transform([1.53,1.85,.105],base.root,lean),upper=base.upper,lower=base.lower,wrist=unit(mix(base.wrist,unit([-.32,.66,.68]),drive)),E=add(S,mul(upper,UPPER_FREE)),W=add(E,mul(lower,LOWER_FREE));
 const fingers=base.fingers.map((d,i)=>{const points=[d.points[0]],other=target.fingers[i];for(let k=0;k<3;k++){const a=unit(sub(d.points[k+1],d.points[k])),b=unit(sub(other.points[k+1],other.points[k]));points.push(add(points[k],mul(unit(mix(a,b,closure[i]*amounts[i])),d.lengths[k])))}return {...d,points}});
 return {...base,age:t-START,S,E,W,upper,lower,wrist,lean,fingers,grab:closure.reduce((s,v)=>s+v,0)/5,grabDrive:drive,closure,contact};
}
export function lensAt(t,c){
 if(t<=PREGRAB_END)return approvedLens(t,c);
 const p=approvedLens(PREGRAB_END,c),age=t-PREGRAB_END,advance=ease((age-.16)/.43),end=armAt(END),center=worldPoint(end,[-.025,.34,.32]),position=mix(p.position,[center[0]-.05,center[1]+.12,p.position[2]-.55],advance);
 // Brief damped contact kick; no yank, camera stays on the viewer side of glass.
 const d=t-CONTACT_TIME;if(d>0&&d<.20){const env=Math.sin(Math.PI*d/.20)**2*Math.exp(-10*d);position[0]+=.027*env*Math.sin(d*48);position[1]+=.020*env*Math.sin(d*58);position[2]+=.018*env*Math.sin(d*43)}
 return {...p,position,scale:c.k*(19-CONTACT[2])/(p.k*(position[2]-CONTACT[2]))};
}
export function verify(){
 const old=verifyApproved();let checks=0,minGap=Infinity,maxBat=-Infinity,maxJointError=0,maxWristStep=0;
 const check=(v,m)=>{checks++;if(!v)throw Error(m)},bat=state(7.15),samples=BAT_PROFILE.flatMap(([r,y])=>Array.from({length:48},(_,i)=>batPoint(bat,r*Math.sin(i*Math.PI/24),y,r*Math.cos(i*Math.PI/24)))),c=cameraFor(390,844);
 let last=armAt(PREGRAB_END);
 for(let i=0;i<=800;i++){
  const t=PREGRAB_END+i*.001,p=armAt(t),cam=lensAt(t,c);
  for(const [a,b,L] of [[p.S,p.E,UPPER_FREE],[p.E,p.W,LOWER_FREE]]){const err=Math.abs(Math.hypot(...sub(a,b))-L);maxJointError=Math.max(maxJointError,err);check(err<1e-9,'limb length')}
  for(const d of p.fingers)for(let k=0;k<3;k++){const err=Math.abs(Math.hypot(...sub(d.points[k+1],d.points[k]))-d.lengths[k]);maxJointError=Math.max(maxJointError,err);check(err<1e-9,'digit length')}
  const depth=Math.max(...samples.map(q=>transform(q,p.root,p.lean)[2]));maxBat=Math.max(maxBat,depth);check(depth<CONTACT[2]-.12,'bat clearance');check(p.E[2]<CONTACT[2],'rear elbow');
  const step=Math.hypot(...sub(p.W,last.W));maxWristStep=Math.max(step,maxWristStep);check(step<.004,'wrist continuity');
  check(p.closure.every((v,k)=>v>=last.closure[k]-1e-10),'closure reversed');check(p.closure[4]<=p.closure[3]+1e-9,'thumb leads');
  const capDepth=Math.max(...p.fingers.flatMap(d=>d.points.map((q,k)=>worldPoint(p,q)[2]+d.radii[k]*HAND_SCALE+.045)));
  minGap=Math.min(minGap,cam.position[2]-capDepth);check(cam.position[2]>capDepth+.12,'near plane safety '+t+' '+(cam.position[2]-capDepth));check(cam.position[2]>CONTACT[2]+1.2,'viewer stays outside pane');
  last=p;
 }
 const start=armAt(PREGRAB_END),end=armAt(END),mid=armAt(PREGRAB_END+.25);
 check(mid.closure[0]>mid.closure[2]&&mid.closure[2]>mid.closure[4],'staged closure');check(end.closure.every(x=>x>.999),'closed');check(end.contact===1,'contact settled');
 const opposition=(p)=>Math.hypot(...sub(p.fingers[4].points[3],p.fingers[0].points[3]));
 check(opposition(end)<opposition(start)*.70,'thumb opposition');
 return {checks,approvedChecks:old.checks,maxJointError,maxWristStep,maxBat,minGap,oppositionStart:opposition(start),oppositionEnd:opposition(end),finalCamera:lensAt(END,c).position,finalWrist:end.W};
}
