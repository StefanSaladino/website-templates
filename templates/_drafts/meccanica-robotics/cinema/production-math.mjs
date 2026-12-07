import {samplePose} from './camera.mjs';
export const ORIGIN=Object.freeze([0,.9,-15.3]),L1=2.05,L2=1.9,BLANK=Object.freeze([-2.55,2.4,-15.3]),INSPECT=Object.freeze([0,2.4,-12.4]),PARK=Object.freeze([1.45,2.0,-14.0]);
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);},mix=(a,b,t)=>a+(b-a)*t,mix3=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t)),span=(p,a,b)=>smooth((p-a)/(b-a));
export function solveIK(target){
 const [x,y,z]=target.map((v,i)=>v-ORIGIN[i]),r=Math.hypot(x,z),d=Math.hypot(r,y);
 if(d>L1+L2-1e-5||d<Math.abs(L1-L2)+1e-5)throw Error('Unreachable illustrative pose');
 const elbow=-Math.acos(clamp((d*d-L1*L1-L2*L2)/(2*L1*L2),-1,1));
 const shoulder=Math.atan2(y,r)-Math.atan2(L2*Math.sin(elbow),L1+L2*Math.cos(elbow));
 return {yaw:-Math.atan2(z,x),shoulder,elbow};
}
export function forwardIK({yaw,shoulder:a,elbow:b}){const r=L1*Math.cos(a)+L2*Math.cos(a+b);return [ORIGIN[0]+r*Math.cos(yaw),ORIGIN[1]+L1*Math.sin(a)+L2*Math.sin(a+b),ORIGIN[2]-r*Math.sin(yaw)];}
export function sampleProduction(p){p=clamp(p);
 const shape=span(p,.20,.53),cut=span(p,.18,.24)*(1-span(p,.49,.56)),transfer=span(p,.68,.86);
 const work=mix3(BLANK,INSPECT,transfer);work[1]+=.38*Math.sin(Math.PI*transfer);
 const approach=span(p,.55,.68),release=span(p,.86,.98);let target;
 if(p<.68)target=mix3(PARK,BLANK,approach);else if(p<=.86)target=work.slice();else target=mix3(INSPECT,PARK,release);
 return {p,shape,cut,transfer,work,target,joints:solveIK(target),gripped:p>=.68&&p<=.86,spin:Math.PI*10*span(p,.14,.55),tool:span(p,.08,.19)*(1-span(p,.53,.61)),stage:p<.16?'blank':p<.56?'machining':p<.68?'grasp':p<.86?'transfer':'inspection'};
}
// Deliberate shot holds at macro/inspection; C1 interpolation with monotone segment tangents.
const knots=[0,.15,.37,.55,.72,.86,.94,1];
function curve(values,t){let i=knots.findIndex((k,j)=>j<knots.length-1&&t>=k&&t<=knots[j+1]);if(i<0)i=knots.length-2;const h=knots[i+1]-knots[i],x=clamp((t-knots[i])/h),s=j=>(values[j+1]-values[j])/(knots[j+1]-knots[j]),m=j=>{if(j===0||j===knots.length-1)return 0;const a=s(j-1),b=s(j);return a*b<=0?0:2*a*b/(a+b);};return (2*x*x*x-3*x*x+1)*values[i]+(x*x*x-2*x*x+x)*h*m(i)+(-2*x*x*x+3*x*x)*values[i+1]+(x*x*x-x*x)*h*m(i+1);}
export function productionPose(t,mobile=false){const end=samplePose(1,mobile);
 const s=[end,
 {p:[0,2.85,-12.0],v:[-2.55,2.4,-15.3],fov:mobile?58:51},
 {p:mobile?[-1.5,2.83,-13.35]:[-1.1,2.76,-13.65],v:[-2.55,2.4,-15.3],fov:mobile?51:42},
 {p:[-1.2,3.0,-12.85],v:[-1.8,2.55,-15.1],fov:mobile?62:52},
 {p:mobile?[.75,3.25,-12.5]:[2.1,3.6,-12.6],v:[-.4,2.5,-14.3],fov:mobile?65:53},
 {p:[.38,2.95,-10.85],v:[0,2.4,-12.4],fov:mobile?59:51},
 {p:[.14,2.76,-10.5],v:[0,2.4,-12.4],fov:mobile?55:49},end];
 t=clamp(t);return {p:[0,1,2].map(i=>curve(s.map(q=>q.p[i]),t)),v:[0,1,2].map(i=>curve(s.map(q=>q.v[i]),t)),fov:curve(s.map(q=>q.fov),t)};
}
export function scrollProgress(r){r=clamp(r);return r<=.28?mix(.24,1,r/.28):1+(r-.28)/.72;}
