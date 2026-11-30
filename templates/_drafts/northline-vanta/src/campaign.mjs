import {clamp,smooth} from './motion.mjs';
import {support,sealInset} from './silhouette.mjs';
const mix=(a,b,t)=>a+(b-a)*t,ramp=(p,a,b)=>smooth((p-a)/(b-a));
export const phases=Object.freeze([
 {id:'shuffle-1',start:.18,end:.28,ms:680,from:.50,to:.35,push:'right'},
 {id:'shuffle-2',start:.28,end:.38,ms:480,from:.35,to:.65,push:'left'},
 {id:'shuffle-3',start:.38,end:.48,ms:480,from:.65,to:.48,push:'right'},
 {id:'drop',start:.48,end:.58,ms:360,from:.48,to:.48,push:null},
 {id:'slide-left',start:.58,end:.74,ms:760,from:.48,to:.12,push:'right'},
 {id:'slide-right',start:.74,end:.90,ms:850,from:.12,to:.88,push:'left'}
]);
export const chapters=[['VANTA / GOALTENDING','OWN THE\nCREASE.','Set your edges. Hold your angle.'],['LATERAL CONTROL / SHUFFLES','HOLD THE\nANGLE.','Three quick adjustments. Stay square to the play.'],['SAVE SEQUENCE / BUTTERFLY','DROP.\nDRIVE.','Seal the ice. Drive left, then right.'],['NORTHLINE / VANTA','THE ICE\nIS YOURS.','Stay sealed. Make every save your own.']];
export function campaignFrame(p,unused,w,h,ratios,geometry=null){
 p=clamp(p);if(!(w>0&&h>0&&ratios.length===2&&ratios.every(x=>Number.isFinite(x)&&x>0)))throw Error('Invalid stage geometry');
 const beat=phases.find(v=>p>=v.start&&p<v.end),phase=beat?.id||(p<.18?'stance':'settle'),local=beat?clamp((p-beat.start)/(beat.end-beat.start)):0;
 const shuffle=phase.startsWith('shuffle'),slide=phase.startsWith('slide-');
 const reframe=phase==='stance'?0:phase==='shuffle-1'?ramp(local,0,.24):1;
 const drive=phase==='shuffle-1'?ramp(local,.17,.86):ramp(local,0,.86);
 const pos=beat?mix(beat.from,beat.to,drive):phase==='stance'?.50:.88;
 const drop=phase==='drop'?ramp(local,0,.86):slide||phase==='settle'?1:0;
 const push=beat?.push||null,envelope=push?ramp(local,phase==='shuffle-1'?.27:.05,phase==='shuffle-1'?.42:.23)*(1-ramp(local,.54,.77)):0,pulse=shuffle?envelope:0;
 const angles=[mix(7+(push==='left'?4:-1)*pulse,90,drop),mix(-7+(push==='right'?-4:1)*pulse,-90,drop)];
 const margin=Math.min(9,w*.025,h*.025),availableW=w-2*margin,availableH=h-2*margin;
 const rect=angles.map((deg,j)=>{const rad=deg*Math.PI/180,c=Math.abs(Math.cos(rad)),s=Math.abs(Math.sin(rad));return {x:(ratios[j]*c+s)/2,y:(c+ratios[j]*s)/2}});
 const ext=angles.map((angle,j)=>support(geometry?.[j],angle,ratios[j]));
 const gapPx=Math.min(w*(.035+.028*pulse)*(1-drop),availableW*.10);
 // Fixed lens for the entire sequence. Reserve lateral clearance at the largest possible rotated width.
 const worst=ratios.map(v=>Math.hypot(1,v));
 const length=Math.max(.01,Math.min(w*.385,h*.66,(availableW-w*.064)/(worst[0]+worst[1]),availableH*.68/Math.max(...worst)));
 const separation=Math.max(.06*length,(ext[0].hiX-ext[1].loX)*length+gapPx-drop*sealInset(geometry)*length);
 const spanLeft=Math.max(rect[0].x*length,rect[1].x*length-separation),spanRight=Math.max(rect[0].x*length,separation+rect[1].x*length);
 const center=w*(.5+(pos-.5)*.40),start=clamp(center+(spanLeft-spanRight)/2,margin+spanLeft,Math.max(margin+spanLeft,w-margin-spanRight));
 const ground=h-margin-h*.18;
 const pads=angles.map((angle,j)=>({x:start+(j?separation:0),y:clamp(ground-ext[j].hiY*length,margin+rect[j].y*length,h-margin-rect[j].y*length),w:ratios[j]*length,h:length,a:angle}));
 const contact=pads.map((pad,j)=>({x:pad.x+ext[j].footX*length,y:pad.y+ext[j].hiY*length}));
 const sealGap=separation-(ext[0].hiX-ext[1].loX)*length,side=push==='left'?0:1,sign=push==='left'?-1:1;
 // Inferred skate contact at the outside boot, not the centre seam.
 const anchor=push?{x:clamp(pads[side].x+sign*length*(slide?.43:.10),margin,w-margin),y:ground}:null;
 return {pads,contact,ground,sealGap,detail:0,chapter:phase==='stance'?0:shuffle?1:phase==='settle'?3:2,light:0,ice:phase==='stance'?0:reframe,phase,local,push,spray:envelope*(shuffle?.78:1),sprayScale:shuffle?.62:1,anchor,sign};
}
const timeline=phases.map((v,i)=>({...v,time:phases.slice(0,i).reduce((n,p)=>n+p.ms,0)})),total=timeline.reduce((n,v)=>n+v.ms,0);
function atTime(t){if(t>=total)return .90;const v=timeline.find(v=>t<v.time+v.ms)||timeline[0];return mix(v.start,v.end,clamp((t-v.time)/v.ms));}
function targetTime(p){if(p<.18)return 0;const v=timeline.find(v=>p<v.end);return v?v.time+v.ms:total;}
export function campaignClock(){
 let time=0,target=0,last=null,visible=true,entered=false;
 function tick(now){if(!Number.isFinite(now))throw Error('Invalid time');const delta=last===null?0:Math.max(0,now-last);last=last===null?now:Math.max(now,last);if(visible)time+=clamp(target-time,-delta,delta);}
 function state(){const direction=Math.sign(target-time);return {progress:entered?atTime(time):0,target:entered?atTime(target):0,active:direction!==0,direction,phase:direction>0?'playing':direction<0?'returning':'settled'};}
 function observe(p,now){tick(now);if(p<.18){entered=false;time=0;target=0;}else{entered=true;target=targetTime(p);}return state();}
 function visibility(v,now){tick(now);visible=v;return state();}
 return {observe,visibility};
}
