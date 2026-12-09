import * as T from '../../vendor/three.module.js';
// Implicit continuous surface, triangulated from a smooth union of tapered bones and palm pads.
// No disconnected finger meshes; pose geometry is generated on demand for the asset gate.
const sm=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
function ell(c,r){const [x,y,z]=c,[a,b,d]=r;return (X,Y,Z)=>{const u=(X-x)/a,v=(Y-y)/b,w=(Z-z)/d;return (Math.sqrt(u*u+v*v+w*w)-1)*Math.min(a,b,d)}}
function cap(a,b,r0,r1){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],q=dx*dx+dy*dy+dz*dz;return (X,Y,Z)=>{let x=X-a[0],y=Y-a[1],z=Z-a[2],t=Math.max(0,Math.min(1,(x*dx+y*dy+z*dz)/q));x-=dx*t;y-=dy*t;z-=dz*t;return Math.sqrt(x*x+y*y+z*z)-(r0+(r1-r0)*t)}}
export function buildHand(p,step=.021){
 const parts=[
 [cap([0,-.72,-.008],[0,-.05,0],.175,.121),.048],
 [ell([0,.005,0],[.137,.136,.109]),.052],
 [ell([-.012,.23,-.017],[.273,.28,.116]),.055],
 [ell([.01,.352,-.012],[.306,.155,.108]),.053],
 [ell([-.152,.125,.061],[.142,.173,.088]),.048],
 [ell([.172,.145,.042],[.115,.205,.084]),.043]
 ];
 for(const d of p.fingers){
  // thumb's metacarpal pad connects to the wrist/palm as a solid continuous volume
  for(let i=0;i<3;i++)parts.push([cap(d.points[i],d.points[i+1],d.radii[i],d.radii[i+1]),i===0?.037:.018]);
 }
 const field=(x,y,z)=>{let v=parts[0][0](x,y,z);for(let i=1;i<parts.length;i++)v=sm(v,parts[i][0](x,y,z),parts[i][1]);return v};
 // Conservative field bounds contain wrist, thumb and every possible fingertip.
 const lo=[-.77,-.92,-.26],hi=[.53,1.19,.80],dims=hi.map((v,i)=>Math.ceil((v-lo[i])/step)+1),[nx,ny,nz]=dims,plane=nx*ny;
 const total=nx*ny*nz,values=new Float32Array(total),idx=(x,y,z)=>z*plane+y*nx+x;
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)values[idx(x,y,z)]=field(lo[0]+x*step,lo[1]+y*step,lo[2]+z*step);
 const P=[],I=[],UV=[],edges=new Map();
 const pos=i=>{const z=Math.floor(i/plane),rem=i-z*plane,y=Math.floor(rem/nx),x=rem-y*nx;return [lo[0]+x*step,lo[1]+y*step,lo[2]+z*step]};
 function vert(i,j){let a=Math.min(i,j),b=Math.max(i,j),key=a*total+b;if(edges.has(key))return edges.get(key);
  const u=pos(i),v=pos(j),t=values[i]/(values[i]-values[j]),q=u.map((n,k)=>n+(v[k]-n)*t),id=P.length/3;P.push(...q);
  // Longitudinal grain follows the wood, mapped continuously across the volume.
  UV.push(.5+q[0]*.92+q[2]*.17,(q[1]+.94)*.53);edges.set(key,id);return id}
 function tri(a,b,c,inside,outside){if(a===b||b===c||a===c)return;
  const A=P.slice(a*3,a*3+3),B=P.slice(b*3,b*3+3),C=P.slice(c*3,c*3+3),u=B.map((v,i)=>v-A[i]),v=C.map((v,i)=>v-A[i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],p=pos(inside),q=pos(outside);
  if(n.reduce((s,x,i)=>s+x*(q[i]-p[i]),0)<0)I.push(a,c,b);else I.push(a,b,c)}
 const tets=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const a=idx(x,y,z),cube=[a,a+1,a+nx+1,a+nx,a+plane,a+plane+1,a+plane+nx+1,a+plane+nx];
  let inside=cube.filter(i=>values[i]<0).length;if(inside===0||inside===8)continue;
  for(const tet of tets){const q=tet.map(i=>cube[i]),inn=q.filter(i=>values[i]<0),out=q.filter(i=>values[i]>=0);
   if(inn.length===0||inn.length===4)continue;
   if(inn.length===1)tri(vert(inn[0],out[0]),vert(inn[0],out[1]),vert(inn[0],out[2]),inn[0],out[0]);
   else if(inn.length===3)tri(vert(out[0],inn[0]),vert(out[0],inn[1]),vert(out[0],inn[2]),inn[0],out[0]);
   else{const a=vert(inn[0],out[0]),b=vert(inn[0],out[1]),c=vert(inn[1],out[1]),d=vert(inn[1],out[0]);tri(a,b,c,inn[0],out[0]);tri(a,c,d,inn[0],out[0])}
  }
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(P,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(UV,2));geometry.setIndex(I);
 // Field gradient normals are continuous across tetrahedron diagonals.
 const normals=[];for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2],e=.002,n=[field(x+e,y,z)-field(x-e,y,z),field(x,y+e,z)-field(x,y-e,z),field(x,y,z+e)-field(x,y,z-e)],l=Math.hypot(...n)||1;normals.push(...n.map(v=>v/l))}
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geometry.computeBoundingBox();geometry.computeBoundingSphere();
 const parents=new Int32Array(P.length/3);for(let i=0;i<parents.length;i++)parents[i]=i;
 const find=x=>{while(parents[x]!==x){parents[x]=parents[parents[x]];x=parents[x]}return x};
 for(let i=0;i<I.length;i+=3){parents[find(I[i+1])]=find(I[i]);parents[find(I[i+2])]=find(I[i])}
 const components=new Set(Array.from(parents,(_,i)=>find(i))).size;
 const bound=geometry.boundingBox;
 const audit={vertices:P.length/3,triangles:I.length/3,components,finite:P.every(Number.isFinite)&&normals.every(Number.isFinite),bounds:[bound.min.toArray(),bound.max.toArray()]};
 return {geometry,audit};
}
