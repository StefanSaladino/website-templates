import {pose} from './hand-refinement-model.mjs';
export const START=7.15,END=9.05,UPPER_FREE=1.34,LOWER_FREE=1.30;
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
 [.28,[.25,-.963,.065],[-.215,-.963,.16]],
 [.58,[.30,-.86,.41],[-.37,-.69,.62]],
 [.96,[.23,-.65,.72],[-.48,.12,.86]],
 [1.37,[.065,-.55,.83],[-.61,.39,.69]],
 [1.68,[.045,-.57,.82],[-.58,.42,.70]],
 [1.90,[.065,-.55,.83],[-.61,.39,.69]]
];
export function armAt(t){
 const age=Math.max(0,t-START),blend=smooth(age/.25),opening=smooth((age-.48)/.91);
 let i=0;while(i<keys.length-2&&age>keys[i+1][0])i++;
 const a=keys[i],b=keys[i+1],u=smooth((age-a[0])/(b[0]-a[0])),upper=unit(mix(a[1],b[1],u)),lower=unit(mix(a[2],b[2],u));
 // Source landmark: shoulder center (711, 535); original plate world mapping x=(x-543)*.01-.07, y=(724-y)*.01-.04.
 const S=[1.61,1.85,.075],E=add(S,mul(upper,UPPER_FREE)),W=add(E,mul(lower,LOWER_FREE));
 return {age,blend,opening,S,E,W,upper,lower,fingers:fingerPose(opening)};
}
export function verify(){
 let checks=0,maxError=0,maxDepth=0;const check=(v,m)=>{checks++;if(!v)throw Error(m)};
 let previous=armAt(START);
 for(let i=0;i<=1900;i++){
  const p=armAt(START+i*.001);for(const [a,b,L] of [[p.S,p.E,UPPER_FREE],[p.E,p.W,LOWER_FREE]]){const e=Math.abs(Math.hypot(...sub(a,b))-L);maxError=Math.max(maxError,e);check(e<1e-9,'arm length')}
  check(p.blend>=previous.blend&&p.opening>=previous.opening,'monotone transition');
  check(Math.hypot(...sub(p.W,previous.W))<.015,'wrist jump');
  for(const d of p.fingers)for(let k=0;k<3;k++)check(Math.abs(Math.hypot(...sub(d.points[k+1],d.points[k]))-d.lengths[k])<1e-9,'finger length');
  // Conservative bound covers every hand vertex even when rotated.
  maxDepth=Math.max(maxDepth,p.W[2]+1.35);check(p.W[2]+1.35<8.19185,'premature pane crossing');
  previous=p;
 }
 return {checks,maxError,maxDepth,end:armAt(END).W};
}
