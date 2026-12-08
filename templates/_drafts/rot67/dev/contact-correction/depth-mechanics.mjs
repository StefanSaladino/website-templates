
export const DURATION=2.08, IMPACT=1.20, RELEASE=1.27, TARGET=[.55,.48], UPPER=1.34, LOWER=1.16, HAND=.37;
export const BAT_PROFILE=[[0,-.46],[.12,-.45],[.17,-.38],[.16,-.29],[.105,-.23],[.105,.4],[.12,1.1],[.17,2.1],[.24,3.2],[.34,4.3],[.46,5.4],[.48,5.79],[.46,5.96],[.38,6.08],[.24,6.16],[.10,6.20],[0,6.21]];
export const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),length=a=>Math.hypot(...a),unit=a=>mul(a,1/Math.max(1e-9,length(a))),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,t)=>add(mul(a,1-t),mul(b,t)),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=t=>t*t*(3-2*t);
const pivot=[0,-1.94,0],shoulder=[-.86,1.67,.12];
function slerp(a,b,t){a=unit(a);b=unit(b);const angle=Math.acos(clamp(dot(a,b),-1,1));if(angle<.001)return unit(mix(a,b,t));return add(mul(a,Math.sin((1-t)*angle)/Math.sin(angle)),mul(b,Math.sin(t*angle)/Math.sin(angle)))}
const keys=[
 {t:0,g:[-1.23,-.90,.42],d:[-.32,-.94,.11],r:[0,0,0]},
 {t:.35,g:[-1.65,.12,.35],d:[-.93,-.18,-.32],r:[-.06,0,-2]},
 {t:.77,g:[-1.40,2.20,.53],d:[-.18,.85,-.49],r:[-.16,-.045,-5]},
 {t:.98,g:[-1.40,2.20,.53],d:[-.18,.85,-.49],r:[-.16,-.045,-5]},
 {t:1.20,g:[-.35,.61,2.05],d:[.23,.19,.954],r:[.16,-.06,4]},
 {t:1.27,g:[-.35,.61,2.05],d:[.23,.19,.954],r:[.16,-.06,4]},
 {t:1.54,g:[-1.02,.98,1.16],d:[.05,.64,.76],r:[.04,-.02,1]},
 {t:2.08,g:[-1.23,-.83,.48],d:[-.26,-.94,.20],r:[0,0,0]}
];
function rootPoint(p,r){const v=sub(p,pivot),a=r[2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return add(pivot,[c*v[0]-s*v[1]+r[0],s*v[0]+c*v[1]+r[1],v[2]])}
export function state(t){
 t=clamp(t,0,DURATION);let i=0;while(i<keys.length-2&&t>keys[i+1].t)i++;
 const a=keys[i],b=keys[i+1],u=clamp((t-a.t)/(b.t-a.t)),q=i===3?u*u*(2-u):smooth(u),r=mix(a.r,b.r,q),S=rootPoint(shoulder,r),Y=slerp(a.d,b.d,q),G=mix(a.g,b.g,q);
 // Palm points from wrist toward the grip, perpendicular to the bat's rigid axis.
 let Z=sub(sub(G,S),mul(Y,dot(sub(G,S),Y)));
 if(length(Z)<.2)Z=sub([0,-1,0],mul(Y,dot([0,-1,0],Y)));
 Z=unit(Z);const X=unit(cross(Y,Z));Z=unit(cross(X,Y));
 let W=sub(G,mul(Z,HAND)),v=sub(W,S),d=length(v);
 // Reject unreachable animation keys; do not stretch either bone.
 const dist=clamp(d,.35,UPPER+LOWER-.025);
 if(Math.abs(dist-d)>1e-8){W=add(S,mul(unit(v),dist));G.splice(0,3,...add(W,mul(Z,HAND)));v=sub(W,S);d=length(v)}
 const n=unit(v),along=(UPPER*UPPER-LOWER*LOWER+d*d)/(2*d),height=Math.sqrt(Math.max(0,UPPER*UPPER-along*along));
 const pole=[-1,-.58,.37],bend=unit(sub(pole,mul(n,dot(pole,n)))),E=add(add(S,mul(n,along)),mul(bend,height));
 return {t,S,E,W,G,X,Y,Z,r,upper:length(sub(E,S)),lower:length(sub(W,E)),clamped:Math.abs(dist-length(sub(sub(mix(a.g,b.g,q),mul(Z,HAND)),S)))>1e-7};
}
export function batPoint(p,x,y,z){return add(p.G,add(mul(p.X,x),add(mul(p.Y,y),mul(p.Z,z))))}
export function support(p){let max=null;for(const [radius,y] of BAT_PROFILE)for(let i=0;i<48;i++){const a=2*Math.PI*i/48,v=batPoint(p,radius*Math.sin(a),y,radius*Math.cos(a));if(!max||v[2]>max[2])max=v}return max}
export const CONTACT=support(state(IMPACT));
export function cameraFor(w,h){
 const aspect=w/h,cz=19,fx=2*TARGET[0]-1,fy=1-2*TARGET[1],dz=cz-CONTACT[2],samples=[];
 for(let i=0;i<=104;i++){const p=state(DURATION*i/104);samples.push(p.S,p.E,p.W,p.G);for(const [radius,y] of BAT_PROFILE)for(let k=0;k<8;k++){const a=k*Math.PI/4;samples.push(batPoint(p,radius*Math.sin(a),y,radius*Math.cos(a)))}}
 // Face/head and body center are kept inside the composition. The feet may crop on wide views.
 for(const q of [[-1.6,7.2,0],[2.2,7.2,0],[-1.6,2.1,0],[2.2,2.1,0],[-1.7,-2.1,0],[2.2,-2.1,0]])samples.push(q);
 let k=.35;const m=.91;for(const p of samples){const z=cz-p[2];k=Math.max(k,(p[0]-CONTACT[0])/(aspect*(m*z-fx*dz)),(CONTACT[0]-p[0])/(aspect*(m*z+fx*dz)),(p[1]-CONTACT[1])/(m*z-fy*dz),(CONTACT[1]-p[1])/(m*z+fy*dz))}
 return {position:[CONTACT[0]-fx*k*dz*aspect,CONTACT[1]-fy*k*dz,cz],fov:2*Math.atan(k)*180/Math.PI,k,aspect};
}
