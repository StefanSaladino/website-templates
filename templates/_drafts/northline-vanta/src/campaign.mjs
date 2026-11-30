import {clamp,smooth,createSlideClock} from './motion.mjs';
const mix=(a,b,t)=>a+(b-a)*t,range=(p,a,b)=>smooth((p-a)/(b-a));
const beats=[[0,0.5,7,-7,0,0,0.035],[0.08,0.5,7,-7,0,0,0.035],[0.13,0.38,15,-24,0.01,0.055,0.055],[0.19,0.77,24,-9,0.085,0.012,0.085],[0.25,0.76,7,-7,0,0,0.035],[0.3,0.7,12,-12,0,0.03,0.035],[0.35,0.6,24,-9,0.035,0,0.055],[0.4,0.41,7,-22,0,0.055,0.06],[0.46,0.24,7,-7,0,0,0.035],[0.53,0.24,7,-7,0,0,0.035],[1,0.5,7,-7,0,0,0.035]];
export const chapters=[["VANTA / GOALTENDING","OWN THE\nCREASE.","Set your edges. Hold your angle."],["LATERAL CONTROL / T-PUSH","TAKE THE\nANGLE.","Open the lead edge. Drive across. Arrive square."],["EDGEWORK / C-CUT","FIND YOUR\nPOSITION.","Short, curved adjustments. Stay connected to the ice."],["SAVE SEQUENCE / BUTTERFLY","DROP.\nDRIVE.","Seal the ice. Push laterally without losing the butterfly."],["NORTHLINE / VANTA","THE ICE\nIS YOURS.","Recover. Reset. Make every save your own."]];
export function campaignFrame(p,elapsed,w,h,ratios){
 p=clamp(p);elapsed=clamp(elapsed);
 if(!(w>0&&h>0&&ratios.length===2&&ratios.every(x=>Number.isFinite(x)&&x>0)))throw Error('Invalid stage geometry');
 let i=0;while(i<beats.length-2&&p>beats[i+1][0])i++;
 const a=beats[i],b=beats[i+1],u=range(p,a[0],b[0]),v=a.slice(1).map((x,j)=>mix(x,b[j+1],u));
 let [x,l,r,ll,rl,gap]=v;
 const save=range(p,.46,.53),recoverL=range(p,.82,.92),recoverR=range(p,.88,.98);
 // One elapsed clock: 0–22% drop, 22–36% load, 36–86% drive, 86–100% settle.
 const drop=range(elapsed,0,.22)*save,load=range(elapsed,.22,.36)*(1-range(elapsed,.36,.50))*save,drive=range(elapsed,.36,.86)*save;
 if(p>=.46){
   x=mix(x,.24,save);
   x=mix(x,.80,drive);
   x=mix(x,.50,range(p,.83,.99));
   l=mix(l,mix(66,56,load),drop*(1-recoverL));
   r=mix(r,mix(-66,-72,load),drop*(1-recoverR));
   ll+=.055*Math.sin(Math.PI*recoverL);
   rl+=.055*Math.sin(Math.PI*recoverR);
   gap=mix(gap,.004,drop*(1-range(p,.82,.98)));
 }
 // Uniform photographic scale, camera widens before save; no deformation.
 const framing=range(p,.36,.52)*(1-range(p,.87,1));
 const margin=Math.min(9,w*.025,h*.025),availableW=w-2*margin,availableH=h-2*margin;
 const angles=[l,r], lifts=[ll,rl];
 const ext=angles.map((deg,j)=>{const rad=deg*Math.PI/180,c=Math.abs(Math.cos(rad)),s=Math.abs(Math.sin(rad));return {x:(ratios[j]*c+s)/2,y:(c+ratios[j]*s)/2}});
 const gapPx=Math.min(w*gap,availableW*.10);
 const length=Math.max(.01,Math.min(h*mix(.84,.76,framing),w*mix(.64,.37,framing),(availableW-gapPx)/(2*(ext[0].x+ext[1].x)),availableH*.86/(2*Math.max(ext[0].y,ext[1].y))));
 const half=[ext[0].x*length,ext[1].x*length],halfY=ext.map(e=>e.y*length);
 const span=2*(half[0]+half[1])+gapPx, free=Math.max(0,availableW-span);
 const start=margin+free*clamp(x);
 const ground=h-margin-h*.045;
 const centers=[start+half[0],start+2*half[0]+gapPx+half[1]];
 const pads=angles.map((angle,j)=>({x:centers[j],y:clamp(ground-halfY[j]-lifts[j]*h,margin+halfY[j],h-margin-halfY[j]),w:ratios[j]*length,h:length,a:angle}));
 const contact=pads.map((pad,j)=>({x:pad.x,y:pad.y+halfY[j]}));
 return {pads,contact,detail:0,chapter:p<.10?0:p<.27?1:p<.49?2:p<.84?3:4,light:range(p,.26,.46)*.58*(1-range(p,.84,1)),ice:range(p,.35,.50)*(1-range(p,.90,1)),phase:p<.10?'stance':p<.27?'t-push':p<.49?'c-cut':p>=.84?'recovery':elapsed<.22?'drop':elapsed<.36?'load':elapsed<.86?'slide':'seal'};
}
export function campaignClock(){const clock=createSlideClock(2000);return {observe:(p,now)=>clock.observe(p>=.53?1:p<=.48?0:.5,now),visibility:(v,now)=>clock.visibility(v,now)}}
