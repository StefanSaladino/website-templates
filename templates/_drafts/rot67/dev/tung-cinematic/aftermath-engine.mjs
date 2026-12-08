function makeAftermathSpec(prior,end){
 const start={angles:prior.angles.slice(),root:prior.root,bob:prior.bob,lean:prior.lean};
 return {begin:end,lower:end+.19,inspect:end+.49,settle:end+.65,end:end+.99,start,lowerPose:{angles:[2.7,8.7,15,1],root:4,bob:1.5,lean:.48},inspectPose:{angles:[1.35,4.35,7.5,1],root:12,bob:11,lean:1.9},finalPose:{angles:[1.35,4.35,7.5,1],root:11,bob:9,lean:1.7}};
}

function aftermathState(time,spec){
 const t=Math.max(spec.begin,Math.min(spec.end,Number(time)||0)),clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>{const u=clamp(x);return u*u*(3-2*u)},mix=(a,b,u)=>a+(b-a)*u,blend=(a,b,u)=>({angles:a.angles.map((x,i)=>mix(x,b.angles[i],u)),root:mix(a.root,b.root,u),bob:mix(a.bob,b.bob,u),lean:mix(a.lean,b.lean,u)});
 let p,phase;
 if(t<spec.lower){p=blend(spec.start,spec.lowerPose,smooth((t-spec.begin)/(spec.lower-spec.begin)));phase="Bat lowers";}
 else if(t<spec.inspect){p=blend(spec.lowerPose,spec.inspectPose,smooth((t-spec.lower)/(spec.inspect-spec.lower)));phase="Peer into breach";}
 else if(t<spec.settle){p=blend(spec.inspectPose,spec.finalPose,smooth((t-spec.inspect)/(spec.settle-spec.inspect)));phase="Settle into stare";}
 else{p=spec.finalPose;phase="Held stare";}
 return {...p,t,phase,contact:false,ended:t>=spec.end};
}
export {makeAftermathSpec,aftermathState};
