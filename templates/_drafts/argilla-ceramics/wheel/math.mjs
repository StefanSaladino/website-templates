import {LIMITS,brush,validate,clamp} from '../geometry/profile.mjs';
export const CAMERA=Object.freeze({pitch:.29,center:1.03,halfHeight:1.64});
export function framing(width,height){const aspect=Math.max(.1,width/Math.max(1,height));const hy=Math.max(CAMERA.halfHeight,1.36/aspect);return {hx:hy*aspect,hy};}
export function screenPoint(x,y,z,width,height){const {hx,hy}=framing(width,height),c=Math.cos(CAMERA.pitch),s=Math.sin(CAMERA.pitch);return {x:(x/hx+1)*width/2,y:(1-((y-CAMERA.center)*c-z*s)/hy)*height/2};}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
export function pick(model,x,y,width,height){
 const {hx,hy}=framing(width,height),c=Math.cos(CAMERA.pitch),s=Math.sin(CAMERA.pitch);
 const vx=(2*x/width-1)*hx,vy=(1-2*y/height)*hy;
 const origin=[vx,CAMERA.center+vy*c+5*s,-vy*s+5*c],direction=[0,-s,-c];
 const p=model.positions,ix=model.indices;let best=Infinity,hit=null;
 for(let k=0;k<ix.length;k+=3){
  const v=[ix[k],ix[k+1],ix[k+2]].map(i=>[p[i*3],p[i*3+1],p[i*3+2]]);
  const e1=sub(v[1],v[0]),e2=sub(v[2],v[0]),h=cross(direction,e2),det=dot(e1,h);
  if(Math.abs(det)<1e-9)continue;
  const inv=1/det,q=sub(origin,v[0]),u=dot(q,h)*inv;if(u<0||u>1)continue;
  const r=cross(q,e1),w=dot(direction,r)*inv;if(w<0||u+w>1)continue;
  const t=dot(e2,r)*inv;if(t<0||t>=best)continue;
  best=t;hit=origin.map((a,i)=>a+t*direction[i]);
 }
 return hit?{height:clamp(hit[1]/LIMITS.height,0,1),side:vx<0?-1:1,point:hit}:null;
}
export function dragProfile(start,hit,deltaX,width,height){const {hx}=framing(width,height);return brush(validate(start),hit.height,hit.side*deltaX*2*hx/width,.24);}
export function wheelMesh(n=64){const p=[],norm=[],ix=[];function v(x,y,z,nx,ny,nz){const i=p.length/3;p.push(x,y,z);norm.push(nx,ny,nz);return i;}const r=1.23,h=.12;for(let i=0;i<n;i++){const a=i*2*Math.PI/n,c=Math.cos(a),s=Math.sin(a);v(r*c,-h,r*s,c,0,s);v(r*c,0,r*s,c,0,s);}for(let i=0;i<n;i++){let a=2*i,b=2*((i+1)%n);ix.push(a,a+1,b,b,a+1,b+1);}for(const top of [false,true]){let y=top?0:-h,ny=top?1:-1,center=v(0,y,0,0,ny,0),start=p.length/3;for(let i=0;i<n;i++){let a=i*2*Math.PI/n;v(r*Math.cos(a),y,r*Math.sin(a),0,ny,0);}for(let i=0;i<n;i++){let a=start+i,b=start+(i+1)%n;ix.push(...(top?[center,b,a]:[center,a,b]));}}return {positions:new Float32Array(p),normals:new Float32Array(norm),indices:new Uint32Array(ix)};}
