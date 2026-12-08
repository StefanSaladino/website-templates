
export const DURATION=7.15, IMPACT=1.2, RELEASE=1.27, TARGET=[.55,.48], UPPER=1.34, LOWER=1.16, HAND=.37;
export const EVENTS=[{"id":"TUNG-1","name":"Testing","time":1.2,"release":1.27},{"id":"TUNG-2","name":"Escalation","time":3.59,"release":3.645},{"id":"TUNG-3","name":"Full commitment","time":5.985,"release":6.025}];
export const BAT_PROFILE=[[0,-.46],[.12,-.45],[.17,-.38],[.16,-.29],[.105,-.23],[.105,.4],[.12,1.1],[.17,2.1],[.24,3.2],[.34,4.3],[.46,5.4],[.48,5.79],[.46,5.96],[.38,6.08],[.24,6.16],[.10,6.20],[0,6.21]];
export const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),length=a=>Math.hypot(...a),unit=a=>mul(a,1/Math.max(1e-9,length(a))),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,t)=>add(mul(a,1-t),mul(b,t)),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=t=>t*t*(3-2*t);
const pivot=[0,-1.94,0],shoulder=[-.86,1.67,.12];
function slerp(a,b,t){a=unit(a);b=unit(b);const angle=Math.acos(clamp(dot(a,b),-1,1));if(angle<.001)return unit(mix(a,b,t));return add(mul(a,Math.sin((1-t)*angle)/Math.sin(angle)),mul(b,Math.sin(t*angle)/Math.sin(angle)))}
const keys=[
  {
    "t": 0,
    "u": [
      -0.23,
      -0.97,
      0.09
    ],
    "l": [
      -0.26,
      -0.84,
      0.47
    ],
    "d": [
      -0.36,
      -0.925,
      0.11
    ],
    "r": [
      0,
      0,
      0
    ],
    "attack": false,
    "strike": 1
  },
  {
    "t": 0.35,
    "u": [
      -0.5,
      -0.8,
      0.3
    ],
    "l": [
      -0.25,
      -0.3,
      0.92
    ],
    "d": [
      -0.1,
      -0.12,
      -0.988
    ],
    "r": [
      -0.06,
      0,
      -2
    ],
    "attack": false,
    "strike": 1
  },
  {
    "t": 0.77,
    "u": [
      -0.85,
      -0.4,
      0.34
    ],
    "l": [
      0.32,
      0.65,
      0.69
    ],
    "d": [
      -0.12,
      0.85,
      -0.51
    ],
    "r": [
      -0.16,
      -0.045,
      -5
    ],
    "attack": false,
    "strike": 1
  },
  {
    "t": 0.98,
    "u": [
      -0.85,
      -0.4,
      0.34
    ],
    "l": [
      0.32,
      0.65,
      0.69
    ],
    "d": [
      -0.12,
      0.85,
      -0.51
    ],
    "r": [
      -0.16,
      -0.045,
      -5
    ],
    "attack": true,
    "strike": 1
  },
  {
    "t": 1.2,
    "u": [
      -0.1640889667702097,
      -0.15588662839720216,
      0.9740503940101033
    ],
    "l": [
      0.7752546310337239,
      -0.28739790239426316,
      0.5624790687306881
    ],
    "d": [
      0.08723855919427972,
      0.10091599674224208,
      0.9910627605713104
    ],
    "r": [
      0.15513815808,
      -0.05977210116,
      3.863260696
    ],
    "attack": false,
    "strike": 1
  },
  {
    "t": 1.27,
    "u": [
      -0.1640889667702097,
      -0.15588662839720216,
      0.9740503940101033
    ],
    "l": [
      0.7752546310337239,
      -0.28739790239426316,
      0.5624790687306881
    ],
    "d": [
      0.08723855919427972,
      0.10091599674224208,
      0.9910627605713104
    ],
    "r": [
      0.15513815808,
      -0.05977210116,
      3.863260696
    ],
    "attack": false,
    "strike": 1
  },
  {
    "t": 1.54,
    "u": [
      -0.7,
      -0.64,
      0.3
    ],
    "l": [
      0.68,
      -0.27,
      0.68
    ],
    "d": [
      0.05,
      0.64,
      0.76
    ],
    "r": [
      0.04,
      -0.02,
      1
    ],
    "attack": false,
    "strike": 1
  },
  {
    "t": 2.08,
    "u": [
      -0.23,
      -0.97,
      0.09
    ],
    "l": [
      -0.26,
      -0.84,
      0.47
    ],
    "d": [
      -0.36,
      -0.925,
      0.11
    ],
    "r": [
      0,
      0,
      0
    ],
    "attack": false,
    "strike": 1
  },
  {
    "t": 2.58,
    "u": [
      -0.23,
      -0.97,
      0.09
    ],
    "l": [
      -0.26,
      -0.84,
      0.47
    ],
    "d": [
      -0.36,
      -0.925,
      0.11
    ],
    "r": [
      0,
      0,
      0
    ],
    "attack": false,
    "strike": 2
  },
  {
    "t": 2.84,
    "u": [
      -0.5,
      -0.76,
      0.3
    ],
    "l": [
      -0.33,
      -0.3,
      0.92
    ],
    "d": [
      -0.14,
      -0.12,
      -0.988
    ],
    "r": [
      -0.11499999999999999,
      -0.045,
      -3.1
    ],
    "attack": false,
    "strike": 2
  },
  {
    "t": 3.22,
    "u": [
      -0.885,
      -0.36000000000000004,
      0.34
    ],
    "l": [
      0.24,
      0.65,
      0.725
    ],
    "d": [
      -0.16,
      0.85,
      -0.51
    ],
    "r": [
      -0.215,
      -0.09,
      -6.1
    ],
    "attack": false,
    "strike": 2
  },
  {
    "t": 3.41,
    "u": [
      -0.885,
      -0.4,
      0.34
    ],
    "l": [
      0.32,
      0.65,
      0.725
    ],
    "d": [
      -0.12,
      0.85,
      -0.51
    ],
    "r": [
      -0.215,
      -0.09,
      -6.1
    ],
    "attack": true,
    "strike": 2
  },
  {
    "t": 3.59,
    "u": [
      -0.1640889667702097,
      -0.15588662839720216,
      0.9740503940101033
    ],
    "l": [
      0.7752546310337239,
      -0.28739790239426316,
      0.5624790687306881
    ],
    "d": [
      0.08723855919427972,
      0.10091599674224208,
      0.9910627605713104
    ],
    "r": [
      0.15513815808,
      -0.05977210116,
      3.863260696
    ],
    "attack": false,
    "strike": 2
  },
  {
    "t": 3.645,
    "u": [
      -0.1640889667702097,
      -0.15588662839720216,
      0.9740503940101033
    ],
    "l": [
      0.7752546310337239,
      -0.28739790239426316,
      0.5624790687306881
    ],
    "d": [
      0.08723855919427972,
      0.10091599674224208,
      0.9910627605713104
    ],
    "r": [
      0.15513815808,
      -0.05977210116,
      3.863260696
    ],
    "attack": false,
    "strike": 2
  },
  {
    "t": 3.91,
    "u": [
      -0.745,
      -0.64,
      0.3
    ],
    "l": [
      0.68,
      -0.27,
      0.68
    ],
    "d": [
      0.05,
      0.675,
      0.76
    ],
    "r": [
      -0.060000000000000005,
      -0.05500000000000001,
      -1
    ],
    "attack": false,
    "strike": 2
  },
  {
    "t": 4.46,
    "u": [
      -0.23,
      -0.97,
      0.09
    ],
    "l": [
      -0.26,
      -0.84,
      0.47
    ],
    "d": [
      -0.36,
      -0.925,
      0.11
    ],
    "r": [
      0,
      0,
      0
    ],
    "attack": false,
    "strike": 2
  },
  {
    "t": 4.96,
    "u": [
      -0.23,
      -0.97,
      0.09
    ],
    "l": [
      -0.26,
      -0.84,
      0.47
    ],
    "d": [
      -0.36,
      -0.925,
      0.11
    ],
    "r": [
      0,
      0,
      0
    ],
    "attack": false,
    "strike": 3
  },
  {
    "t": 5.2,
    "u": [
      -0.5,
      -0.7200000000000001,
      0.3
    ],
    "l": [
      -0.41000000000000003,
      -0.3,
      0.92
    ],
    "d": [
      -0.18,
      -0.12,
      -0.988
    ],
    "r": [
      -0.16999999999999998,
      -0.09,
      -4.2
    ],
    "attack": false,
    "strike": 3
  },
  {
    "t": 5.61,
    "u": [
      -0.9199999999999999,
      -0.32,
      0.34
    ],
    "l": [
      0.16,
      0.65,
      0.76
    ],
    "d": [
      -0.2,
      0.85,
      -0.51
    ],
    "r": [
      -0.27,
      -0.135,
      -7.2
    ],
    "attack": false,
    "strike": 3
  },
  {
    "t": 5.85,
    "u": [
      -0.9199999999999999,
      -0.4,
      0.34
    ],
    "l": [
      0.32,
      0.65,
      0.76
    ],
    "d": [
      -0.12,
      0.85,
      -0.51
    ],
    "r": [
      -0.27,
      -0.135,
      -7.2
    ],
    "attack": true,
    "strike": 3
  },
  {
    "t": 5.985,
    "u": [
      -0.1640889667702097,
      -0.15588662839720216,
      0.9740503940101033
    ],
    "l": [
      0.7752546310337239,
      -0.28739790239426316,
      0.5624790687306881
    ],
    "d": [
      0.08723855919427972,
      0.10091599674224208,
      0.9910627605713104
    ],
    "r": [
      0.15513815808,
      -0.05977210116,
      3.863260696
    ],
    "attack": false,
    "strike": 3
  },
  {
    "t": 6.025,
    "u": [
      -0.1640889667702097,
      -0.15588662839720216,
      0.9740503940101033
    ],
    "l": [
      0.7752546310337239,
      -0.28739790239426316,
      0.5624790687306881
    ],
    "d": [
      0.08723855919427972,
      0.10091599674224208,
      0.9910627605713104
    ],
    "r": [
      0.15513815808,
      -0.05977210116,
      3.863260696
    ],
    "attack": false,
    "strike": 3
  },
  {
    "t": 6.35,
    "u": [
      -0.7899999999999999,
      -0.64,
      0.3
    ],
    "l": [
      0.68,
      -0.27,
      0.68
    ],
    "d": [
      0.05,
      0.71,
      0.76
    ],
    "r": [
      -0.16,
      -0.09000000000000001,
      -3
    ],
    "attack": false,
    "strike": 3
  },
  {
    "t": 6.92,
    "u": [
      -0.23,
      -0.97,
      0.09
    ],
    "l": [
      -0.26,
      -0.84,
      0.47
    ],
    "d": [
      -0.36,
      -0.925,
      0.11
    ],
    "r": [
      0,
      0,
      0
    ],
    "attack": false,
    "strike": 3
  },
  {
    "t": 7.15,
    "u": [
      -0.23,
      -0.97,
      0.09
    ],
    "l": [
      -0.26,
      -0.84,
      0.47
    ],
    "d": [
      -0.36,
      -0.925,
      0.11
    ],
    "r": [
      0,
      0,
      0
    ],
    "strike": 3,
    "attack": false
  }
];
function rootPoint(p,r){const v=sub(p,pivot),a=r[2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return add(pivot,[c*v[0]-s*v[1]+r[0],s*v[0]+c*v[1]+r[1],v[2]])}
export function state(t){
 t=clamp(t,0,DURATION);let i=0;while(i<keys.length-2&&t>keys[i+1].t)i++;
 const a=keys[i],b=keys[i+1],u=clamp((t-a.t)/(b.t-a.t)),q=a.attack?u*u*(2-u):smooth(u),r=mix(a.r,b.r,q),S=rootPoint(shoulder,r),Y=slerp(a.d,b.d,q);
 const upperDirection=slerp(a.u,b.u,q),rawLower=slerp(a.l,b.l,q);
 const parallel=clamp(dot(rawLower,Y),-.57,.57),perp=unit(sub(rawLower,mul(Y,dot(rawLower,Y))));
 const lowerDirection=add(mul(perp,Math.sqrt(1-parallel*parallel)),mul(Y,parallel));
 const Z=perp,X=unit(cross(Y,Z)),E=add(S,mul(upperDirection,UPPER)),W=add(E,mul(lowerDirection,LOWER)),G=add(W,mul(Z,HAND));
 return {t,S,E,W,G,X,Y,Z,r,upper:length(sub(E,S)),lower:length(sub(W,E)),clamped:false,wristAngle:Math.asin(Math.abs(parallel))*180/Math.PI};
}
export function batPoint(p,x,y,z){return add(p.G,add(mul(p.X,x),add(mul(p.Y,y),mul(p.Z,z))))}
export function support(p){let max=null;for(const [radius,y] of BAT_PROFILE)for(let i=0;i<48;i++){const a=2*Math.PI*i/48,v=batPoint(p,radius*Math.sin(a),y,radius*Math.cos(a));if(!max||v[2]>max[2])max=v}return max}
export const CONTACT=support(state(IMPACT));
export function cameraFor(w,h){
 const aspect=w/h,cz=19,fx=2*TARGET[0]-1,fy=1-2*TARGET[1],dz=cz-CONTACT[2],samples=[];
 for(let i=0;i<=416;i++){const p=state(DURATION*i/416);samples.push(p.S,p.E,p.W,p.G);for(const [radius,y] of BAT_PROFILE)for(let k=0;k<8;k++){const a=k*Math.PI/4;samples.push(batPoint(p,radius*Math.sin(a),y,radius*Math.cos(a)))}}
 // Face/head and body center are kept inside the composition. The feet may crop on wide views.
 for(const q of [[-1.6,7.2,0],[2.2,7.2,0],[-1.6,2.1,0],[2.2,2.1,0],[-1.7,-2.1,0],[2.2,-2.1,0]])samples.push(q);
 let k=.35;const m=.91;for(const p of samples){const z=cz-p[2];k=Math.max(k,(p[0]-CONTACT[0])/(aspect*(m*z-fx*dz)),(CONTACT[0]-p[0])/(aspect*(m*z+fx*dz)),(p[1]-CONTACT[1])/(m*z-fy*dz),(CONTACT[1]-p[1])/(m*z+fy*dz))}
 return {position:[CONTACT[0]-fx*k*dz*aspect,CONTACT[1]-fy*k*dz,cz],fov:2*Math.atan(k)*180/Math.PI,k,aspect};
}
