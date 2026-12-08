function reachMesh(pose,planes,clipFn,spec){
 const tris=[],area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 for(const tri of pose.triangles.slice(-2))for(const [lo,hi] of [[-1,0],[0,2],[2,4],[4,6],[6,spec.band]]){
  const poly=clipFn(clipFn(tri.dst,pose.W,planes.armAxis,hi),pose.W,planes.armAxis,lo,false);
  for(let i=1;i<poly.length-1;i++){const q=[poly[0],poly[i],poly[i+1]];if(Math.abs(area(...q))>1e-7)tris.push(q)}
 }
 return {triangles:tris,W:pose.W.slice(),axis:planes.armAxis.slice(),tangent:[planes.armAxis[1],-planes.armAxis[0]]};
}

function reachState(time,spec,mesh,k,originalRotation){
 const t=Math.max(spec.begin,Math.min(spec.end,time)),u=Math.max(0,Math.min(1,(t-spec.begin)/(spec.arrive-spec.begin))),q=u*u*(3-2*u),scale=spec.originalScale+(k*spec.handWidth/spec.handReferenceWidth-spec.originalScale)*q;
 const wrist=mesh.W.map((x,i)=>x+spec.forward[i]*k*spec.travel*q),rotation=originalRotation+(spec.rotation-originalRotation)*q;
 return {t,q,scale,wrist,rotation,phase:t<spec.arrive?"Reach toward lens":"Palm poised near lens",ended:t>=spec.end};
}

function reachPoint(p,state,mesh,spec){
 const d=p.map((x,i)=>x-mesh.W[i]),z=d[0]*mesh.axis[0]+d[1]*mesh.axis[1],side=d[0]*mesh.tangent[0]+d[1]*mesh.tangent[1],f=(spec.band-z)/spec.band,blend=Math.max(0,Math.min(1,f)),angle=spec.rotation*Math.PI/180,target=[Math.cos(angle),Math.sin(angle)],tw=blend*state.q,width=1+(state.scale/spec.originalScale*spec.rootWidthFactor-1)*blend*state.q;
 const v=mesh.tangent.map((x,i)=>x+(target[i]-x)*tw);
 return p.map((x,i)=>x+(state.wrist[i]-mesh.W[i])*f+side*(v[i]*width-mesh.tangent[i]));
}

function reachAffine(a,b,c,A,B,C){const x=b[0]-a[0],y=b[1]-a[1],u=c[0]-a[0],v=c[1]-a[1],d=x*v-u*y;if(Math.abs(d)<1e-8)throw Error("degenerate reach triangle");const X=B[0]-A[0],Y=B[1]-A[1],U=C[0]-A[0],V=C[1]-A[1],p=(X*v-U*y)/d,q=(Y*v-V*y)/d,r=(U*x-X*u)/d,s=(V*x-X*v+X*v-V*x)/d;const m=(V*x-Y*u)/d;return [p,q,r,m,A[0]-p*a[0]-r*a[1],A[1]-q*a[0]-m*a[1]]}

function reachTriangles(state,mesh,spec){return mesh.triangles.map(src=>{const dst=src.map(p=>reachPoint(p,state,mesh,spec));return {src,dst,m:reachAffine(...src,...dst)}})}
export {reachMesh,reachState,reachPoint,reachAffine,reachTriangles};
