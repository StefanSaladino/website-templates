import {pose} from './hand-refinement-model.mjs';
export const START=7.15,END=9.85,UPPER_FREE=1.34,LOWER_FREE=1.30,HAND_SCALE=1.16;
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),unit=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,k)=>add(mul(a,1-k),mul(b,k));
const rest=pose('rest'),open=pose('open'),grip=pose('grip');
// A relaxed pre-grab: less splay than open, graduated curl toward the approved grip.
export function fingerPose(amount){
 const s=clamp(amount);
 return rest.fingers.map((d,i)=>{
  const other=open.fingers[i],closed=grip.fingers[i],points=[d.points[0]],spread=[.60,.50,.42,.32,.48][i],curl=[.27,.32,.38,.46,.30][i];
  for(let k=0;k<3;k++){const a=unit(sub(d.points[k+1],d.points[k])),b=unit(sub(other.points[k+1],other.points[k])),c=unit(sub(closed.points[k+1],closed.points[k]));const relaxed=unit(mix(unit(mix(a,b,spread)),c,curl*(.55+.225*k)));points.push(add(points[k],mul(unit(mix(a,relaxed,s)),d.lengths[k])))}
  return {...d,points};
 });
}
const keys=[
 [0,[.25,-.963,.065],[-.215,-.963,.16]],
 [.53,[.25,-.963,.065],[-.215,-.963,.16]],
 [.90,[.83,-.53,.16],[-.08,-.92,.38]],
 [1.20,[.96,-.20,.19],[.22,-.50,.838]],
 [1.52,[.94,-.22,.26],[.04,.74,.67]],
 [1.92,[.88,-.29,.38],[-.20,.80,.565]],
 [2.35,[.87,-.30,.39],[-.27,.79,.55]],
 [2.70,[.86,-.29,.43],[-.28,.74,.61]]
];
export function armAt(t){
 const age=Math.max(0,t-START),handoff=clamp((age-.07)/.44),blend=handoff**3*(10-15*handoff+6*handoff**2),opening=smooth((age-1.16)/.87);
 let i=0;while(i<keys.length-2&&age>keys[i+1][0])i++;
 const a=keys[i],b=keys[i+1],u=smooth((age-a[0])/(b[0]-a[0])),upper=unit(mix(a[1],b[1],u)),lower=unit(mix(a[2],b[2],u));
 // Source landmark: shoulder center (711, 535); original plate world mapping x=(x-543)*.01-.07, y=(724-y)*.01-.04.
 const S=[1.53,1.85,.105],E=add(S,mul(upper,UPPER_FREE)),W=add(E,mul(lower,LOWER_FREE));
 const wrist=unit(mix(lower,unit([-.40,.77,.49+.11*smooth((age-2.20)/.50)]),smooth((age-1.45)/.59)*.80));
 const elbowAngle=180-Math.acos(Math.max(-1,Math.min(1,upper.reduce((s,v,k)=>s+v*lower[k],0))))*180/Math.PI;
 return {age,blend,opening,S,E,W,upper,lower,wrist,elbowAngle,fingers:fingerPose(opening)};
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
 const end=armAt(END);check(end.wrist[2]>.45&&end.wrist[1]>.65&&end.wrist[0]<-.30,'diagonal inward wrist');check(end.elbowAngle>72&&end.elbowAngle<100,'natural inward elbow');check(end.E[1]<end.S[1]-.30,'lower elbow');check(end.wrist[2]>armAt(START+2.15).wrist[2],'subtle forward wrist finish');const tipSpread=p=>Math.abs(p[0].points[3][0]-p[3].points[3][0]);check(tipSpread(end.fingers)<tipSpread(open.fingers),'reduced splay');check(end.fingers.slice(0,4).every((d,i)=>d.points[3][2]>open.fingers[i].points[3][2]),'anticipatory curl');check(end.E[0]-end.S[0]>1.10&&end.W[0]>2.20&&end.W[0]<end.E[0]-.30,'elbow and diagonal forearm silhouette');check(armAt(START+.90).E[0]-end.S[0]>1.05&&armAt(START+.90).opening===0,'elbow leads fingers');check(armAt(START+.53).opening===0,'inspection hold');return {checks,maxError,maxDepth,end:end.W,wrist:end.wrist,elbowAngle:end.elbowAngle,tipSpread:tipSpread(end.fingers),openSpread:tipSpread(open.fingers)};
}
