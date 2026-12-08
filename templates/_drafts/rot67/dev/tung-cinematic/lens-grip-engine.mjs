function gripGeometry(freeSpec,gripSpec,samplePath){
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
 return freeSpec.localHand.fingers.map(f=>{
  const cfg=gripSpec.digits.find(d=>d.id===f.id),base=f.joints[0],end=f.joints[2],d=end.map((x,i)=>x-base[i]),len=Math.hypot(...d),axis=d.map(x=>x/len),side=[-axis[1],axis[0]],poly=samplePath(f.path);
  const local=p=>{const d=p.map((x,i)=>x-base[i]);return [dot(d,axis),dot(d,side)]};
  const points=poly.map(local),lo=Math.min(...points.map(p=>p[0]))-.5,hi=Math.max(...points.map(p=>p[0]))+.01,mid=local(f.joints[1])[0],distal=local(f.joints[2])[0];
  const cuts=[lo,0,mid,distal,hi];
  return {id:f.id,cfg,base,axis,side,poly,points,cuts,joints:f.joints};
 });
}

function gripProgress(time,spec,cfg){
 const u=Math.max(0,Math.min(1,(time-spec.begin-cfg.delay)/cfg.duration));return u*u*(3-2*u);
}

function gripPose(time,spec,geo){
 const q=gripProgress(time,spec,geo.cfg),rad=Math.PI/180,theta=geo.cfg.splay*rad*q,co=Math.cos(theta),si=Math.sin(theta),rot=p=>[p[0]*co-p[1]*si,p[0]*si+p[1]*co],a=rot(geo.axis),n=rot(geo.side);
 const nodes=[{u:geo.cuts[0],p:[geo.base[0]+a[0]*geo.cuts[0],geo.base[1]+a[1]*geo.cuts[0],0]},{u:0,p:[...geo.base,0]}];let pitch=0;
 for(let i=0;i<3;i++){pitch+=geo.cfg.pitch[i]*rad*q;const len=geo.cuts[i+2]-geo.cuts[i+1],prev=nodes.at(-1).p;
  nodes.push({u:geo.cuts[i+2],p:[prev[0]+a[0]*Math.cos(pitch)*len,prev[1]+a[1]*Math.cos(pitch)*len,prev[2]+Math.sin(pitch)*len]});
 }
 const project=p=>{const k=1/(1-p[2]/spec.focal);return [spec.lens[0]+(p[0]-spec.lens[0])*k,spec.lens[1]+(p[1]-spec.lens[1])*k]};
 const sections=nodes.map(v=>({u:v.u,p:v.p,c:project(v.p),width:[n[0]/(1-v.p[2]/spec.focal),n[1]/(1-v.p[2]/spec.focal)]}));
 return {q,sections,depth:nodes.at(-1).p[2],nodes};
}

function gripPoint(geo,pose,u,v,segment){
 const a=pose.sections[segment],b=pose.sections[segment+1],t=(u-a.u)/(b.u-a.u);
 return a.c.map((x,i)=>x+(b.c[i]-x)*t+v*(a.width[i]+(b.width[i]-a.width[i])*t));
}

function gripClip(poly,limit,keepLow){
 const out=[],sign=keepLow?1:-1;
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=(a[0]-limit)*sign,db=(b[0]-limit)*sign;if(da<=0)out.push(a);if((da<=0)!==(db<=0)){const t=da/(da-db);out.push(a.map((x,j)=>x+(b[j]-x)*t))}}return out;
}

function gripTriangleMap(a,b,c,A,B,C){
 const x=b[0]-a[0],y=b[1]-a[1],u=c[0]-a[0],v=c[1]-a[1],d=x*v-u*y;if(Math.abs(d)<1e-9)throw Error("degenerate source grip triangle");
 const X=B[0]-A[0],Y=B[1]-A[1],U=C[0]-A[0],V=C[1]-A[1],p=(X*v-U*y)/d,q=(Y*v-V*y)/d,r=(U*x-X*u)/d,s=(V*x-Y*u)/d;return [p,q,r,s,A[0]-p*a[0]-r*a[1],A[1]-q*a[0]-s*a[1]];
}

function gripMesh(geo){
 const triangles=[],area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const vMin=Math.min(...geo.points.map(p=>p[1]))-1,vMax=Math.max(...geo.points.map(p=>p[1]))+1;
 const toSource=p=>geo.base.map((x,i)=>x+geo.axis[i]*p[0]+geo.side[i]*p[1]);
 // Full rectangular strip meshes; original curved silhouette clips them in the source coordinate system.
 for(let seg=0;seg<4;seg++){const lo=geo.cuts[seg],hi=geo.cuts[seg+1];for(let sub=0;sub<3;sub++){const a=lo+(hi-lo)*sub/3,b=lo+(hi-lo)*(sub+1)/3,quad=[[a,vMin],[b,vMin],[b,vMax],[a,vMax]];for(const inds of [[0,1,2],[0,2,3]]){const local=inds.map(i=>quad[i]),src=local.map(toSource);if(Math.abs(area(...src))>1e-8)triangles.push({seg,local,src})}}}
 return triangles;
}

function gripMapped(geo,pose,mesh){return mesh.map(t=>{const dst=t.local.map(p=>gripPoint(geo,pose,p[0],p[1],t.seg));return {...t,dst,m:gripTriangleMap(...t.src,...dst),depth:(pose.nodes[t.seg].p[2]+pose.nodes[t.seg+1].p[2])*.5}})}
export {gripGeometry,gripProgress,gripPose,gripPoint,gripClip,gripTriangleMap,gripMesh,gripMapped};
