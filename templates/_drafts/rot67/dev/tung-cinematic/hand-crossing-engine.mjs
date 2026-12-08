function crossingState(time,spec,freeSpec){
 const t=Math.max(spec.begin,Math.min(spec.end,time)),clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>{const u=clamp(x);return u*u*(3-2*u)},mix=(a,b,q)=>a+(b-a)*q,q=smooth((t-spec.begin)/(spec.aligned-spec.begin));
 let boundary=spec.planeStart;
 if(t>=spec.through)boundary=spec.planeEnd;
 else if(t>=spec.wrist)boundary=mix(0,spec.planeEnd,smooth((t-spec.wrist)/(spec.through-spec.wrist)));
 else if(t>=spec.palm)boundary=mix(spec.palmBase,0,smooth((t-spec.palm)/(spec.wrist-spec.palm)));
 else if(t>=spec.tip)boundary=mix(spec.planeStart,spec.palmBase,smooth((t-spec.tip)/(spec.palm-spec.tip)));
 return {t,q,upper:mix(freeSpec.upper,spec.upper,q),lower:mix(freeSpec.lower,spec.lower,q),rotation:mix(freeSpec.finalRotation,spec.rotation,q),scale:mix(1,spec.handScale,q),turn:1,open:1,boundary,wristCut:Math.max(0,boundary),frontHand:boundary>spec.planeStart,frontWrist:boundary>0,phase:t<spec.aligned?"Align hand with breach":t<spec.tip?"Hand poised":t<spec.palm?"Fingertips cross":t<spec.wrist?"Palm crosses":t<spec.through?"Wrist crosses":"Hand through glass"};
}

function clipHalf(poly,origin,axis,limit,front=true){
 const out=[],d=p=>((p[0]-origin[0])*axis[0]+(p[1]-origin[1])*axis[1]-limit)*(front?1:-1);
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=d(a),db=d(b);if(da<=0)out.push(a);if((da<=0)!==(db<=0)){const q=da/(da-db);out.push(a.map((x,j)=>x+(b[j]-x)*q))}}return out;
}

function crossingPlanes(state,pose){
 const a=state.rotation*Math.PI/180,handAxis=[-Math.sin(a),Math.cos(a)],d=pose.E.map((x,i)=>x-pose.W[i]),len=Math.hypot(...d),armAxis=d.map(x=>x/len);
 const domain=[[-4000,-4000],[4000,-4000],[4000,4000],[-4000,4000]],cut=state.boundary*state.scale;
 return {handFront:clipHalf(domain,pose.W,handAxis,cut),handRear:clipHalf(domain,pose.W,handAxis,cut,false),armFront:clipHalf(domain,pose.W,armAxis,state.wristCut),armRear:clipHalf(domain,pose.W,armAxis,state.wristCut,false),handAxis,armAxis};
}

function pointClearance(p,poly){let inside=false,min=Infinity;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j],x=b[0]-a[0],y=b[1]-a[1],u=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y)));min=Math.min(min,Math.hypot(p[0]-a[0]-u*x,p[1]-a[1]-u*y));if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<x*(p[1]-a[1])/y+a[0])inside=!inside}return inside?min:-min}

function sampleHandPath(d){const t=d.match(/[MLQZ]|-?\d+(?:\.\d+)?/g);let p=[0,0],start,poly=[];for(let i=0;i<t.length;){const cmd=t[i++];if(cmd==="M"||cmd==="L"){p=[+t[i++],+t[i++]];if(cmd==="M")start=p;poly.push(p)}else if(cmd==="Q"){const a=[+t[i++],+t[i++]],b=[+t[i++],+t[i++]];for(let k=1;k<=16;k++){const u=k/16,v=1-u;poly.push([v*v*p[0]+2*u*v*a[0]+u*u*b[0],v*v*p[1]+2*u*v*a[1]+u*u*b[1]])}p=b}else if(cmd==="Z")p=start;else throw Error(cmd)}return poly}
export {crossingState,clipHalf,crossingPlanes,pointClearance,sampleHandPath};
