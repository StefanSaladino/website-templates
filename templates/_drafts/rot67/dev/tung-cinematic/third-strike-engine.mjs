function makeThirdSpec(armSpec,target,poseFn,worldFn){
 const angles=[39,126,239,.41],lean=4.2,p=poseFn(armSpec,...angles),unshifted=worldFn(p.T,{root:0,bob:0,lean});
 return {begin:5.32,draw:5.52,loaded:5.91,launch:6.04,impact:6.18,release:6.22,rebound:6.41,settled:6.76,end:7.02,target,contact:{angles,lean,root:target[0]-unshifted[0],bob:target[1]-unshifted[1]}};
}

function thirdState(time,spec){
 const t=Math.max(spec.begin,Math.min(spec.end,Number(time)||0));
 const rest={angles:[8.1,26.1,45,1],root:0,bob:0,lean:0},draw={angles:[13,36,58,1],root:-15,bob:4,lean:-1.6},loaded={angles:[36,106,182,1],root:-48,bob:13,lean:-4.6},hit=spec.contact,rebound={angles:[31,105,185,.82],root:-14,bob:9,lean:-2.0},settle={angles:[5.4,17.4,30,1],root:3,bob:0,lean:.35};
 const clamp=u=>Math.max(0,Math.min(1,u)),smooth=u=>u*u*(3-2*u),mix=(a,b,u)=>a+(b-a)*u,blend=(a,b,u)=>({angles:a.angles.map((x,i)=>mix(x,b.angles[i],u)),root:mix(a.root,b.root,u),bob:mix(a.bob,b.bob,u),lean:mix(a.lean,b.lean,u)});
 let p,phase;
 if(t<spec.draw){p=blend(rest,draw,smooth(clamp((t-spec.begin)/(spec.draw-spec.begin))));phase="Final draw-back";}
 else if(t<spec.loaded){p=blend(draw,loaded,smooth(clamp((t-spec.draw)/(spec.loaded-spec.draw))));phase="Third wind-up";}
 else if(t<spec.launch){p=loaded;phase="Final anticipation";}
 else if(t<spec.impact){const u=clamp((t-spec.launch)/(spec.impact-spec.launch)),q=u*u*(1.14-.14*u);p=blend(loaded,hit,q);phase="Third strike";}
 else if(t<=spec.release){p=hit;phase="Third contact";}
 else if(t<spec.rebound){const u=clamp((t-spec.release)/(spec.rebound-spec.release));p=blend(hit,rebound,1-(1-u)*(1-u));phase="Final rebound";}
 else if(t<spec.settled){p=blend(rebound,settle,smooth(clamp((t-spec.rebound)/(spec.settled-spec.rebound))));phase="Lower bat";}
 else{p=settle;phase="Held aftermath";}
 return {...p,t,phase,contact:t>=spec.impact&&t<=spec.release,ended:t>=spec.end};
}
export {makeThirdSpec,thirdState};
