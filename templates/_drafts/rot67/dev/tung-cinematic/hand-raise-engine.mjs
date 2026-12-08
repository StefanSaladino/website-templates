function freeRaiseState(time,spec){
 const t=Math.max(spec.begin,Math.min(spec.end,time)),clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>{const u=clamp(x);return u*u*(3-2*u)},q=smooth((t-spec.begin)/(spec.raised-spec.begin)),turn=smooth((t-spec.begin-.10)/.43),open=smooth((t-spec.turn)/ (spec.raised-spec.turn));
 return {t,q,upper:spec.upper*q,lower:spec.lower*q,rotation:206+(spec.finalRotation-206)*q,turn,open,phase:t<spec.turn?"Free arm lifts":t<spec.raised?"Palm opens":"Open palm held behind glass",ended:t>=spec.end};
}

function freeRaisePose(spec,state){
 const {shoulder:S,elbow:E,wrist:W}=spec.source,upper=state.upper,lower=state.lower,add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),rot=(p,a)=>{const t=a*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return [p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
 const ep=add(S,rot(sub(E,S),upper)),wp=add(ep,rot(sub(W,E),lower)),pts=new Map();
 for(let i=0;i<spec.rows.length;i++){const [l,r]=spec.rows[i],c=[(l[0]+r[0])/2,(l[1]+r[1])/2];let d,angle;if(i===0){d=c;angle=0}else if(i===1){d=add(S,rot(sub(c,S),upper*.1));angle=upper*.3}else if(i===2){d=add(S,rot(sub(c,S),upper));angle=upper}else if(i===3){d=add(ep,rot(sub(c,E),upper));angle=(upper+lower)/2}else{d=add(ep,rot(sub(c,E),lower));angle=lower}for(const p of [l,r])pts.set(p.join(","),add(d,rot(sub(p,c),angle)))}
 const affine=(a,b,c,A,B,C)=>{const x=b[0]-a[0],y=b[1]-a[1],u=c[0]-a[0],v=c[1]-a[1],d=x*v-u*y;if(Math.abs(d)<1e-8)throw Error("degenerate");const X=B[0]-A[0],Y=B[1]-A[1],U=C[0]-A[0],V=C[1]-A[1],p=(X*v-U*y)/d,q=(Y*v-V*y)/d,r=(U*x-X*u)/d,s=(V*x-Y*u)/d;return [p,q,r,s,A[0]-p*a[0]-r*a[1],A[1]-q*a[0]-s*a[1]]};
 const triangles=spec.triangles.map(src=>{const dst=src.map(p=>pts.get(p.join(",")));return {src,dst,m:affine(...src,...dst)}});
 const c=Math.cos(lower*Math.PI/180),s=Math.sin(lower*Math.PI/180),oldHand=[c,s,-s,c,wp[0]-c*W[0]+s*W[1],wp[1]-s*W[0]-c*W[1]];
 const fingerStates=spec.localHand.fingers.map((f,i)=>{const delay=[.02,0,.04,.09,.12][i],open=Math.max(0,Math.min(1,(state.open-delay)/(1-delay))),b=f.joints[0],isThumb=f.id==="thumb",scale=isThumb?1:.43+.57*open,angle=(isThumb?36:([9,3,-4,-12][i]))*(1-open);return {id:f.id,b,scale,angle,open}});
 return {S,E:ep,W:wp,triangles,oldHand,rotation:state.rotation,fingerStates};
}
export {freeRaiseState,freeRaisePose};
