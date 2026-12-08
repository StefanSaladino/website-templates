function inspectionState(time){
 const t=Math.max(2.52,Math.min(3.38,Number(time)||0));
 const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)};
 const inq=smooth((t-2.52)/.20),outq=smooth((t-2.92)/.20),q=inq*(1-outq);
 // The head/face is immutable artwork: inspection is expressed as a tiny whole-torso lean, not eye motion.
 // A small linked arm settle keeps grip and bat attached, then returns exactly to the prior recoil stance.
 return {t,angles:[8.1-1.35*q,26.1-4.35*q,45-7.5*q,1],root:5*q,bob:-2.5*q,lean:1.05*q,phase:t<2.72?"Lean in to inspect":t<2.92?"Inspect the impact":t<3.12?"Settle back":"Held stare",contact:false,ended:t>=3.38};
}
export {inspectionState};
