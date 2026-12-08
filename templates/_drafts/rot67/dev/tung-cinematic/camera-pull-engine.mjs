function applyPullSim(p,m){return [m.s*p[0]+m.x,m.s*p[1]+m.y]}

function pullState(t,spec,box,r,anchor,worldFn,posture){
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,q)=>a+(b-a)*q;
 t=Math.max(spec.begin,Math.min(spec.end,t));const load=smooth((t-spec.begin)/(spec.loaded-spec.begin)),q=smooth((t-spec.launch)/(spec.cover-spec.launch)),tug=load*(1-q),center=[box[0]+box[2]/2,box[1]+box[3]/2],ang=r.rotation*Math.PI/180,loc=spec.palmCenter,pc=worldFn([r.wrist[0]+r.scale*(loc[0]*Math.cos(ang)-loc[1]*Math.sin(ang)),r.wrist[1]+r.scale*(loc[0]*Math.sin(ang)+loc[1]*Math.cos(ang))],posture);
 const handZoom=1+.04*tug+(Math.max(1,Math.hypot(box[2],box[3])/(2*spec.palmRadius*r.scale)*spec.coverageMargin)-1)*q,palmCenter=pc.map((v,i)=>mix(v,center[i],q)+(i===0?-.008:.006)*Math.min(box[2],box[3])*tug),gs=1+.06*tug+(spec.glassZoom-1)*q,ws=1+.024*tug+(spec.worldZoom-1)*q;
 const sim=(s,a,b)=>({s,x:b[0]-a[0]*s,y:b[1]-a[1]*s}),hand=sim(handZoom,pc,palmCenter),base=worldFn(anchor,posture),shared=applyPullSim(base,hand),glass=sim(gs,base,shared),world=sim(ws,base,shared);
 const full=Math.hypot(Math.max(Math.abs(box[0]-palmCenter[0]),Math.abs(box[0]+box[2]-palmCenter[0])),Math.max(Math.abs(box[1]-palmCenter[1]),Math.abs(box[1]+box[3]-palmCenter[1])))<=spec.palmRadius*r.scale*handZoom;
 return {t,q,tug,hand,glass,world,covered:full,black:full?smooth((t-spec.cover)/(spec.black-spec.cover)):0,pc,palmCenter,shared,phase:t<spec.loaded?"Grip tension":t<spec.launch?"Brief held tug":t<spec.cover?"Camera pull":t<spec.black?"Palm occlusion":"Blackout"};
}

function pullWristPoint(src,dst,state,mesh,reach,anchor){
 const z=src.reduce((s,x,i)=>s+(x-mesh.W[i])*mesh.axis[i],0),u=Math.max(0,Math.min(1,z/reach.band)),s=1+(state.world.s/state.hand.s-1)*u*u*u;
 return dst.map((x,i)=>anchor[i]+(x-anchor[i])*s);
}

function pullWristTriangles(base,state,mesh,reach,anchor,affine){return base.map(tri=>{const dst=tri.dst.map((p,i)=>pullWristPoint(tri.src[i],p,state,mesh,reach,anchor));return {...tri,dst,m:affine(...tri.src,...dst)}})}
export {applyPullSim,pullState,pullWristPoint,pullWristTriangles};
