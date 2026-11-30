import {clamp,smooth,createSlideClock} from './motion.mjs';
import {support,sealInset} from './silhouette.mjs';
const mix=(a,b,t)=>a+(b-a)*t,range=(p,a,b)=>smooth((p-a)/(b-a));
const beats=[[0,0.5,7,-7,0,0,0.035],[0.08,0.5,7,-7,0,0,0.035],[0.13,0.38,15,-24,0.01,0.055,0.055],[0.19,0.77,24,-9,0.085,0.012,0.085],[0.25,0.76,7,-7,0,0,0.035],[0.3,0.7,12,-12,0,0.03,0.035],[0.35,0.6,24,-9,0.035,0,0.055],[0.4,0.41,7,-22,0,0.055,0.06],[0.46,0.24,7,-7,0,0,0.035],[0.53,0.24,7,-7,0,0,0.035],[1,0.5,7,-7,0,0,0.035]];
export const chapters=[["VANTA / GOALTENDING","OWN THE\nCREASE.","Set your edges. Hold your angle."],["LATERAL CONTROL / T-PUSH","TAKE THE\nANGLE.","Open the lead edge. Drive across. Arrive square."],["EDGEWORK / C-CUT","FIND YOUR\nPOSITION.","Short, curved adjustments. Stay connected to the ice."],["SAVE SEQUENCE / BUTTERFLY","DROP.\nDRIVE.","Seal the ice. Push laterally without losing the butterfly."],["NORTHLINE / VANTA","THE ICE\nIS YOURS.","Recover. Reset. Make every save your own."]];
export function campaignFrame(p,elapsed,w,h,ratios,geometry=null){
 p=clamp(p);elapsed=clamp(elapsed);
 if(!(w>0&&h>0&&ratios.length===2&&ratios.every(x=>Number.isFinite(x)&&x>0)))throw Error('Invalid stage geometry');
 let i=0;while(i<beats.length-2&&p>beats[i+1][0])i++;
 const a=beats[i],b=beats[i+1],u=range(p,a[0],b[0]),v=a.slice(1).map((x,j)=>mix(x,b[j+1],u));
 let [x,l,r,ll,rl,gap]=v;
 const save=range(p,.46,.53),recoverL=range(p,.82,.92),recoverR=range(p,.88,.98);
 // 360 ms drop, brief push-leg load, then re-seal and drive.
 const drop=range(elapsed,0,.18)*save,load=range(elapsed,.18,.31)*(1-range(elapsed,.31,.47))*save,drive=range(elapsed,.30,.84)*save;
 if(p>=.46){
   x=mix(x,.08,save);
   x=mix(x,.94,drive);
   x=mix(x,.50,range(p,.83,.99));
   l=mix(l,90-12*load,drop*(1-recoverL));
   r=mix(r,-90,drop*(1-recoverR));
   ll+=.028*load*(1-recoverL);
   ll+=.055*Math.sin(Math.PI*recoverL);
   rl+=.055*Math.sin(Math.PI*recoverR);
   gap=mix(gap,0,drop*(1-range(p,.82,.98)));
 }
 // Uniform scale; reserve the width of the horizontal butterfly before drop.
 const framing=range(p,.36,.52)*(1-range(p,.87,1));
 const margin=Math.min(9,w*.025,h*.025),availableW=w-2*margin,availableH=h-2*margin;
 const angles=[l,r],lifts=[ll,rl];
 const rect=angles.map((deg,j)=>{const rad=deg*Math.PI/180,c=Math.abs(Math.cos(rad)),s=Math.abs(Math.sin(rad));return {x:(ratios[j]*c+s)/2,y:(c+ratios[j]*s)/2}});
 const ext=angles.map((angle,j)=>support(geometry?.[j],angle,ratios[j]));
 const seal=drop*(1-range(p,.82,.98))*(1-load);
 const gapPx=Math.min(w*gap,availableW*.10);
 const length=Math.max(.01,Math.min(h*mix(.94,.83,framing),w*mix(.80,.385,framing),(availableW-gapPx)/(2*(rect[0].x+rect[1].x)),availableH*.86/(2*Math.max(rect[0].y,rect[1].y))));
 // Rectangle bounds keep the entire canvas in the stage. Alpha contours
 // determine the seam and contact. Use one common translation for both pads.
 const separation=Math.max(.06*length,(ext[0].hiX-ext[1].loX)*length+gapPx-seal*sealInset(geometry)*length);
 const spanLeft=Math.max(rect[0].x*length,rect[1].x*length-separation);
 const spanRight=Math.max(rect[0].x*length,separation+rect[1].x*length);
 const free=Math.max(0,availableW-spanLeft-spanRight),start=margin+spanLeft+free*clamp(x);
 const ground=h-margin-h*.12;
 const centers=[start,start+separation];
 const pads=angles.map((angle,j)=>({x:centers[j],y:clamp(ground-ext[j].hiY*length-lifts[j]*h,margin+rect[j].y*length,h-margin-rect[j].y*length),w:ratios[j]*length,h:length,a:angle}));
 const contact=pads.map((pad,j)=>({x:pad.x+ext[j].footX*length,y:pad.y+ext[j].hiY*length}));
 const sealGap=separation-(ext[0].hiX-ext[1].loX)*length;
 return {pads,contact,ground,sealGap,detail:0,chapter:p<.10?0:p<.27?1:p<.49?2:p<.84?3:4,light:range(p,.26,.46)*.58*(1-range(p,.84,1)),ice:range(p,.35,.50)*(1-range(p,.90,1)),phase:p<.10?'stance':p<.27?'t-push':p<.49?'c-cut':p>=.84?'recovery':elapsed<.18?'drop':elapsed<.31?'load':elapsed<.84?'slide':'seal'};
}
export function campaignClock(){const clock=createSlideClock(2000);return {observe:(p,now)=>clock.observe(p>=.53?1:p<=.48?0:.5,now),visibility:(v,now)=>clock.visibility(v,now)}}
