import {strikePose,strikeWorld} from "./strike-engine.mjs";
function makeSecondSpec(armSpec,target){
 const angles=[39,126,239,.48],lean=2.7,p=strikePose(armSpec,...angles),unshifted=strikeWorld(p.T,{root:0,bob:0,lean});
 return {begin:3.38,loaded:3.86,launch:3.96,impact:4.12,release:4.16,rebound:4.34,settled:4.68,end:5.32,target,contact:{angles,lean,root:target[0]-unshifted[0],bob:target[1]-unshifted[1]}};
}
function secondState(time,spec){
 const t=Math.max(spec.begin,Math.min(spec.end,Number(time)||0));
 const rest={angles:[8.1,26.1,45,1],root:0,bob:0,lean:0},loaded={angles:[31,94,162,1],root:-34,bob:9,lean:-3.1},hit=spec.contact,rebound={angles:[30,102,183,.81],root:-10,bob:8,lean:-1.8},settle={angles:[8.1,26.1,45,1],root:0,bob:0,lean:0};
 const clamp=u=>Math.max(0,Math.min(1,u)),smooth=u=>u*u*(3-2*u),mix=(a,b,u)=>a+(b-a)*u,blend=(a,b,u)=>({angles:a.angles.map((x,i)=>mix(x,b.angles[i],u)),root:mix(a.root,b.root,u),bob:mix(a.bob,b.bob,u),lean:mix(a.lean,b.lean,u)});
 let p,phase;
 if(t<spec.loaded){const q=smooth(clamp((t-spec.begin)/(spec.loaded-spec.begin)));p=blend(rest,loaded,q);phase="Second wind-up";}
 else if(t<spec.launch){p=loaded;phase="Loaded hold";}
 else if(t<spec.impact){const u=clamp((t-spec.launch)/(spec.impact-spec.launch)),q=u*u*(1.2-.2*u);p=blend(loaded,hit,q);phase="Second strike";}
 else if(t<=spec.release){p=hit;phase="Second contact";}
 else if(t<spec.rebound){const u=clamp((t-spec.release)/(spec.rebound-spec.release)),q=1-(1-u)*(1-u);p=blend(hit,rebound,q);phase="Second rebound";}
 else if(t<spec.settled){p=blend(rebound,settle,smooth(clamp((t-spec.rebound)/(spec.settled-spec.rebound))));phase="Regain stance";}
 else{p=settle;phase="Second pause";}
 return {...p,t,phase,contact:t>=spec.impact&&t<=spec.release,ended:t>=spec.end};
}
export {makeSecondSpec,secondState};
