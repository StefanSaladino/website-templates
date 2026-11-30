import {clamp,smooth} from './motion.mjs';
import {support,sealInset,groundedSection} from './silhouette.mjs';
import {tpushViewMix} from './side-photo.mjs?v=f07j';
const mix=(a,b,t)=>a+(b-a)*t,ramp=(p,a,b)=>smooth((p-a)/(b-a));
export const phases=Object.freeze([
 {id:'shuffle-1',start:.18,end:.28,ms:680,from:.50,to:.30,push:'right'},
 {id:'shuffle-2',start:.28,end:.38,ms:480,from:.30,to:.70,push:'left'},
 {id:'shuffle-3',start:.38,end:.48,ms:480,from:.70,to:.48,push:'right'},
 {id:'drop',start:.48,end:.58,ms:360,from:.48,to:.48,push:null},
 {id:'slide-left',start:.58,end:.74,ms:1180,from:.48,to:.12,push:'right'},
 {id:'slide-right',start:.74,end:.90,ms:1280,from:.12,to:.88,push:'left'}
]);
export const chapters=[['VANTA / GOALTENDING','OWN THE\nCREASE.','Set your edges. Hold your angle.'],['LATERAL CONTROL / SHUFFLES','HOLD THE\nANGLE.','Three quick adjustments. Stay square to the play.'],['SAVE SEQUENCE / BUTTERFLY','DROP.\nDRIVE.','Seal the ice. Drive left, then right.'],['NORTHLINE / VANTA','THE ICE\nIS YOURS.','Stay sealed. Make every save your own.']];
export function campaignFrame(p,unused,w,h,ratios,geometry=null,custom=null){
 p=clamp(p);if(!(w>0&&h>0&&ratios.length===2&&ratios.every(x=>Number.isFinite(x)&&x>0)))throw Error('Invalid stage geometry');
 const beat=custom?custom.beat:phases.find(v=>p>=v.start&&p<v.end),phase=custom?custom.phase:beat?.id||(p<.18?'stance':'settle'),local=custom?clamp(custom.local):beat?clamp((p-beat.start)/(beat.end-beat.start)):0;
 const tpush=phase.startsWith('tpush-'),shuffle=phase.startsWith('shuffle'),slide=phase.startsWith('slide-');
 const reframe=phase==='stance'?0:phase==='shuffle-1'?ramp(local,0,.24):1;
 const push=beat?.push||null,side=push==='left'?0:1,sign=push==='left'?-1:1;
 // Shuffle: lead slides first, trailing skate drives then closes. No airborne feet.
 const lead=shuffle?ramp(local,phase==='shuffle-1'?.17:.04,.57):0;
 const trail=shuffle?ramp(local,phase==='shuffle-1'?.30:.18,.88):0;
 // Power slide: load the opposite knee, plant the inside edge, extend,
 // return to butterfly and coast. Lead pad never leaves the ice.
 const load=slide?ramp(local,0,.20)*(1-ramp(local,.44,.69)):0;
 const u=clamp((local-.40)/.56),peak=.27;
 const powerTravel=u<peak?u*u/peak:1-(1-u)*(1-u)/(1-peak);
 // T-push: open, transfer weight, accelerate, pull trailing leg in,
 // glide, brake on the lead side, then square up. No image stretching.
 const tLead=.85*ramp(local,.20,.64)+.15*ramp(local,.64,.83);
 const tTrail=.12*ramp(local,.21,.36)+.88*ramp(local,.36,.94);
 const drive=slide?powerTravel:tpush?(tLead+tTrail)/2:shuffle?(lead+trail)/2:ramp(local,0,.86);
 const pos=beat?mix(beat.from,beat.to,drive):custom?custom.pos:phase==='stance'?.50:.88;
 const drop=phase==='recovery'?1-ramp(local,0,.86):phase==='drop'?ramp(local,0,.86):slide||phase==='settle'?1:0;
 const tDrive=tpush?ramp(local,.19,.27)*(1-ramp(local,.37,.48)):0;
 const tBrake=tpush?ramp(local,.69,.76)*(1-ramp(local,.83,.91)):0;
 const envelope=push?(tpush?Math.max(tDrive,.72*tBrake):slide?ramp(local,.40,.44)*(1-ramp(local,.55,.68)):ramp(local,phase==='shuffle-1'?.27:.10,phase==='shuffle-1'?.42:.26)*(1-ramp(local,.54,.77))):0;
 const pulse=shuffle?envelope:0;
 const readyAngle=custom?20:7;
 const angles=[mix(readyAngle+(push==='left'?2:0)*pulse,90,drop),mix(-readyAngle-(push==='right'?2:0)*pulse,-90,drop)];
 if(slide)angles[side]=sign<0?90-45*load:-90+45*load;
 if(tpush){
  // Leading hip opens in yaw using a separate actual side photograph.
  // The trailing leg still extends in the front plane to drive the stroke.
  const extend=ramp(local,.13,.34)*(1-ramp(local,.43,.75));
  angles[side]-=sign*27*extend;
 }
 const margin=Math.min(9,w*.025,h*.025),availableW=w-2*margin,availableH=h-2*margin;
 const rect=angles.map((deg,j)=>{const rad=deg*Math.PI/180,c=Math.abs(Math.cos(rad)),s=Math.abs(Math.sin(rad));return {x:(ratios[j]*c+s)/2,y:(c+ratios[j]*s)/2}});
 const ext=angles.map((angle,j)=>support(geometry?.[j],angle,ratios[j]));
 const gapPx=Math.min(w*(.035+(tpush?.22*Math.abs(beat.to-beat.from)*Math.max(0,tLead-tTrail):shuffle?Math.abs(beat.to-beat.from)*.40*Math.max(0,lead-trail):0))*(1-drop),availableW*.13);
 // Fixed lens for the entire sequence. Reserve lateral clearance at the largest possible rotated width.
 const worst=ratios.map(v=>Math.hypot(1,v));
 const length=Math.max(.01,Math.min(w*(custom?.30:.385),h*.66,(availableW-w*.064)/(worst[0]+worst[1]),availableH*.68/Math.max(...worst)));
 // In the interactive ready stance, converge at the upper knee section,
 // not the outermost corners. The outward bottom flare creates the wider base.
 const kneeHeight=.72,readySections=[0,1].map(j=>groundedSection(geometry?.[j],j===0?readyAngle:-readyAngle,ratios[j],kneeHeight));
 const readySeparation=readySections.every(Boolean)?readySections[0].hi-readySections[1].lo-.025:ratios[0]/2+ratios[1]/2;
 const movementGap=Math.max(0,gapPx-w*.035*(1-drop));
 const ordinary=(ext[0].hiX-ext[1].loX)*length+gapPx-drop*sealInset(geometry)*length;
 const upright=readySeparation*length+movementGap;
 const separation=Math.max(.06*length,custom?mix(upright,ordinary,drop):ordinary);
 // For the power stroke, base both centres on the sealed pose. Rotate only
 // the push pad while drawing its inferred boot inward. Extend independently
 // during the power stroke, then recover the sealed spacing.
 const flat=[support(geometry?.[0],90,ratios[0]),support(geometry?.[1],-90,ratios[1])];
 const flatSep=(flat[0].hiX-flat[1].loX-sealInset(geometry))*length;
 const relative=[0,slide?flatSep:separation];
 if(slide){const extension=ramp(local,.40,.55)*(1-ramp(local,.55,.69));relative[side]+=sign*length*(.46*(1-Math.sin(Math.abs(angles[side])*Math.PI/180))-.24*load+.10*extension);}
 const actualLo=Math.min(...relative.map((x,j)=>x-rect[j].x*length)),actualHi=Math.max(...relative.map((x,j)=>x+rect[j].x*length));
 // Reserve the worst outward push silhouette at every butterfly frame.
 // Map the choreography directly to that fixed corridor; edge clamps
 // otherwise swallow the first part of the power stroke.
 const reserve=.58*length,travelMin=margin+reserve,travelMax=Math.max(travelMin,w-margin-flatSep-reserve);
 const butterflyStart=mix(travelMin,travelMax,pos);
 const nominalCenter=custom?butterflyStart+flatSep/2:w*(.5+(pos-.5)*.46);
 const uprightStart=clamp(nominalCenter-separation/2,margin-actualLo,Math.max(margin-actualLo,w-margin-actualHi));
 const start=slide||phase==='settle'?butterflyStart:(phase==='drop'||phase==='recovery')?clamp(mix(uprightStart,butterflyStart,drop),margin-actualLo,Math.max(margin-actualLo,w-margin-actualHi)):uprightStart;
 const ground=h-margin-h*.18;
 const pads=angles.map((angle,j)=>({x:start+relative[j],y:clamp(ground-ext[j].hiY*length,margin+rect[j].y*length,h-margin-rect[j].y*length),w:ratios[j]*length,h:length,a:angle,viewMix:tpush&&j===1-side?tpushViewMix(phase,local):0}));
 const contact=pads.map((pad,j)=>({x:pad.x+ext[j].footX*length,y:pad.y+ext[j].hiY*length}));
 const sealGap=pads[1].x-pads[0].x-(ext[0].hiX-ext[1].loX)*length;
 const brakeSpray=tpush&&tBrake>tDrive,emitter=brakeSpray?1-side:side,spraySign=brakeSpray?-sign:sign;
 const anchor=push?{x:clamp(tpush?contact[emitter].x:pads[side].x+sign*length*(slide?.46*Math.sin(Math.abs(angles[side])*Math.PI/180):.10),margin,w-margin),y:ground}:null;
 const action=tpush?(local<.20?'open':local<.40?'drive':local<.66?'pull / glide':local<.87?'brake':'set'):slide?(local<.40?'load':local<.69?'push':'glide'):shuffle?(local<.20?'lead':local<.65?'push':'set'):phase;
 const knee=angles.map((angle,j)=>groundedSection(geometry?.[j],angle,ratios[j],kneeHeight));
 const foot=angles.map((angle,j)=>groundedSection(geometry?.[j],angle,ratios[j],.14));
 const stanceMetrics=knee.every(Boolean)&&foot.every(Boolean)?{kneeGap:(pads[1].x-pads[0].x)/length+knee[1].lo-knee[0].hi,baseWidth:(pads[1].x-pads[0].x)/length+foot[1].hi-foot[0].lo,angle:readyAngle}:null;
 return {pads,contact,ground,sealGap,stanceMetrics,detail:0,chapter:phase==='stance'?0:shuffle?1:phase==='settle'?3:2,light:0,ice:custom?1:phase==='stance'?0:reframe,phase,local,push:brakeSpray?(push==='left'?'right':'left'):push,load,action,spray:envelope*(shuffle?.78:1),sprayScale:tpush?(brakeSpray?.60:.85):shuffle?.62:1,anchor,sign:spraySign};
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
