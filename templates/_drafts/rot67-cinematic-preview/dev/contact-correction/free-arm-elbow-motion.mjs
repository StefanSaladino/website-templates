import {pose} from './hand-refinement-model.mjs';
export const START=7.15,END=9.85,UPPER_FREE=1.34,LOWER_FREE=1.30,HAND_SCALE=1.16;
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),unit=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,k)=>add(mul(a,1-k),mul(b,k));
const rest=pose('rest'),open=pose('open');
export function fingerPose(amount){
 const s=clamp(amount);
 return rest.fingers.map((d,i)=>{
  const other=open.fingers[i],points=[d.points[0]];
  for(let k=0;k<3;k++){const a=unit(sub(d.points[k+1],d.points[k])),b=unit(sub(other.points[k+1],other.points[k]));points.push(add(points[k],mul(unit(mix(a,b,s)),d.lengths[k])))}
  return {...d,points};
 });
}
const keys=[
 [0,[.25,-.963,.065],[-.215,-.963,.16]],
 [.53,[.25,-.963,.065],[-.215,-.963,.16]],
 [.90,[.83,-.53,.16],[-.08,-.92,.38]],
 [1.20,[.96,-.20,.19],[.22,-.50,.838]],
 [1.52,[.94,-.22,.26],[.10,.72,.69]],
 [1.92,[.89,-.25,.38],[-.12,.77,.63]],
 [2.35,[.875,-.26,.40],[-.14,.79,.60]],
 [2.70,[.89,-.25,.38],[-.12,.77,.63]]
];
export function armAt(t){
 const age=Math.max(0,t-START),blend=smooth((age-.12)/.29),opening=smooth((age-1.16)/.76);
 let i=0;while(i<keys.length-2&&age>keys[i+1][0])i++;
 const a=keys[i],b=keys[i+1],u=smooth((age-a[0])/(b[0]-a[0])),upper=unit(mix(a[1],b[1],u)),lower=unit(mix(a[2],b[2],u));
 // Source landmark: shoulder center (711, 535); original plate world mapping x=(x-543)*.01-.07, y=(724-y)*.01-.04.
 const S=[1.55,1.85,.12],E=add(S,mul(upper,UPPER_FREE)),W=add(E,mul(lower,LOWER_FREE));
 const wrist=unit(mix(lower,unit([-.19,.90,.39]),smooth((age-1.45)/.47)*.80));
 return {age,blend,opening,S,E,W,upper,lower,wrist,fingers:fingerPose(opening)};
}
export function verify(){
 let checks=0,maxError=0,maxDepth=0;const check=(v,m)=>{checks++;if(!v)throw Error(m)};
 let previous=armAt(START);
 for(let i=0;i<=2700;i++){
  const p=armAt(START+i*.001);for(const [a,b,L] of [[p.S,p.E,UPPER_FREE],[p.E,p.W,LOWER_FREE]]){const e=Math.abs(Math.hypot(...sub(a,b))-L);maxError=Math.max(maxError,e);check(e<1e-9,'arm length')}
  check(p.blend>=previous.blend&&p.opening>=previous.opening,'monotone transition');
  check(Math.hypot(...sub(p.W,previous.W))<.015,'wrist jump');
  check(p.wrist.reduce((s,v,k)=>s+v*p.lower[k],0)>.90,'excessive wrist bend');
  for(const d of p.fingers)for(let k=0;k<3;k++)check(Math.abs(Math.hypot(...sub(d.points[k+1],d.points[k]))-d.lengths[k])<1e-9,'finger length');
  // Conservative bound covers every hand vertex even when rotated.
  maxDepth=Math.max(maxDepth,p.W[2]+1.35*HAND_SCALE);check(p.W[2]+1.35*HAND_SCALE<8.19185,'premature pane crossing');
  previous=p;
 }
 const end=armAt(END);check(end.wrist[2]>.35&&end.wrist[1]>.74,'readable raised wrist');check(end.E[0]-end.S[0]>1.10&&end.W[0]>2.40,'elbow and wrist silhouette');check(armAt(START+.90).E[0]-end.S[0]>1.05&&armAt(START+.90).opening===0,'elbow leads fingers');check(armAt(START+.53).opening===0,'inspection hold');return {checks,maxError,maxDepth,end:end.W,wrist:end.wrist};
}
