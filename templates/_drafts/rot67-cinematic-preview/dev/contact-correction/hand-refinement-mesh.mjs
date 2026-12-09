import * as T from '../../vendor/three.module.js';
// Implicit continuous surface, triangulated from a smooth union of tapered bones and palm pads.
// No disconnected finger meshes; pose geometry is generated on demand for the asset gate.
const sm=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
function ell(c,r){const [x,y,z]=c,[a,b,d]=r;return (X,Y,Z)=>{const u=(X-x)/a,v=(Y-y)/b,w=(Z-z)/d;return (Math.sqrt(u*u+v*v+w*w)-1)*Math.min(a,b,d)}}
function cap(a,b,r0,r1){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],q=dx*dx+dy*dy+dz*dz;return (X,Y,Z)=>{let x=X-a[0],y=Y-a[1],z=Z-a[2],t=Math.max(0,Math.min(1,(x*dx+y*dy+z*dz)/q));x-=dx*t;y-=dy*t;z-=dz*t;return Math.sqrt(x*x+y*y+z*z)-(r0+(r1-r0)*t)}}
export function buildHand(p,step=.019){
 const parts=[
 [cap([-.035,-.72,-.012],[-.022,-.48,-.004],.174,.169),.035],
 [cap([-.022,-.48,-.004],[.005,-.22,.002],.169,.135),.035],
 [cap([.005,-.22,.002],[0,-.035,0],.135,.113),.040],
 [ell([-.066,-.40,-.005],[.112,.27,.125]),.027],
 [ell([.067,-.30,-.012],[.093,.21,.108]),.027],
 [ell([0,.005,0],[.133,.137,.092]),.044],
 [ell([-.018,.228,-.018],[.258,.267,.094]),.043],
 [ell([.010,.346,-.015],[.294,.145,.101]),.040],
 [ell([-.161,.132,.054],[.133,.177,.094]),.036],
 [ell([.166,.161,.048],[.109,.190,.076]),.032],
 [ell([-.025,.342,.063],[.201,.077,.049]),.026]
 ];
 for(const d of p.fingers){
  // thumb's metacarpal pad connects to the wrist/palm as a solid continuous volume
  for(let i=0;i<3;i++){
   const a=d.points[i],b=d.points[i+1],mid=a.map((v,j)=>v+(b[j]-v)*.54);
   parts.push([cap(a,mid,d.radii[i],d.radii[i]*.86),i===0?.025:.013]);
   parts.push([cap(mid,b,d.radii[i]*.86,d.radii[i+1]*1.035),.013]);
   if(i<2){const q=b,rr=d.radii[i+1];parts.push([ell(q,[rr*1.10,rr*.90,rr*1.12]),.015])}
  }
  if(d.id!=='thumb'){
   const x=d.base[0],end=[x*.88,.106,-.076],base=[x,d.base[1]-.018,-.081];
   parts.push([cap(end,base,.022,.031),.018]);
   parts.push([ell([x,d.base[1]-.025,-.075],[d.radii[0]*.91,.061,.060]),.025]);
  }
 }
 const field=(x,y,z)=>{let v=parts[0][0](x,y,z);for(let i=1;i<parts.length;i++)v=sm(v,parts[i][0](x,y,z),parts[i][1]);
  // Palmar recess and shallow carved creases; confined to the palm face.
  if(z>.045&&y>.045&&y<.44){
   const face=Math.min(1,(z-.045)/.045),envelope=Math.exp(-Math.pow((x+.025)/.184,4));
   const hollow=.020*Math.exp(-((x+.017)**2/.015+(y-.218)**2/.018));
   const crease1=.010*Math.exp(-Math.pow((y-(.298-.34*x-.22*x*x))/.016,2))*envelope;
   const crease2=.007*Math.exp(-Math.pow((y-(.173+.24*x+.8*x*x))/.018,2))*envelope;
   const yFade=Math.min(1,(y-.045)/.045,(.44-y)/.045);
   v+=face*yFade*(hollow+crease1+crease2);
  }
  return v};
 // Conservative field bounds contain wrist, thumb and every possible fingertip.
 const lo=[-.87,-.96,-.29],hi=[.57,1.19,.86],dims=hi.map((v,i)=>Math.ceil((v-lo[i])/step)+1),[nx,ny,nz]=dims,plane=nx*ny;
 const total=nx*ny*nz,values=new Float32Array(total),idx=(x,y,z)=>z*plane+y*nx+x;
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)values[idx(x,y,z)]=field(lo[0]+x*step,lo[1]+y*step,lo[2]+z*step);
 const P=[],I=[],UV=[],edges=new Map();
 const pos=i=>{const z=Math.floor(i/plane),rem=i-z*plane,y=Math.floor(rem/nx),x=rem-y*nx;return [lo[0]+x*step,lo[1]+y*step,lo[2]+z*step]};
 function vert(i,j){let a=Math.min(i,j),b=Math.max(i,j),key=a*total+b;if(edges.has(key))return edges.get(key);
  const u=pos(i),v=pos(j),t=values[i]/(values[i]-values[j]),q=u.map((n,k)=>n+(v[k]-n)*t),id=P.length/3;P.push(...q);
  // Longitudinal grain follows the wood, mapped continuously across the volume.
  // Local longitudinal grain follows the digit axes.
  let best=null,bd=Infinity;
  for(const d of p.fingers)for(let k=0;k<3;k++){
   const a=d.points[k],b=d.points[k+1],length=d.lengths[k],u=b.map((v,i)=>(v-a[i])/length),delta=q.map((v,i)=>v-a[i]),s=Math.max(0,Math.min(length,delta.reduce((sum,v,i)=>sum+v*u[i],0))),r=delta.map((v,i)=>v-u[i]*s),dist=Math.hypot(...r);
   if(dist<bd){bd=dist;best={d,k,s,r}}
  }
  const baseU=.5+q[0]*1.23+q[2]*.43,baseV=(q[1]+.96)*.53;
  let U=baseU,V=baseV;
  if(best&&bd<.16){const {d,k,s,r}=best,along=d.lengths.slice(0,k).reduce((a,b)=>a+b,0)+s,weight=Math.min(1,Math.max(0,along/.11))*(1-Math.min(1,Math.max(0,(bd-.075)/.085)));
   const localU=.5+d.base[0]*1.23+r[0]*1.7+r[2]*.80,localV=(d.base[1]+.96+along)*.53;
   U=baseU+(localU-baseU)*weight;V=baseV+(localV-baseV)*weight;
  }
  UV.push(U,V);edges.set(key,id);return id}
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
