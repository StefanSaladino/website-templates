// Rigid, responsive pair choreography. Source pixels will be provided only after rights clearance.
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const smooth=v=>{const t=clamp(v);return t*t*t*(10-15*t+6*t*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const keyframes=[
 {at:0,x:.50,y:.51,h:.65,gap:.045,angle:4},
 {at:.22,x:.50,y:.55,h:.73,gap:.075,angle:1},
 {at:.44,x:.68,y:.52,h:.62,gap:.05,angle:3},
 {at:.65,x:.50,y:.57,h:.55,gap:.095,angle:0},
 {at:.83,x:.50,y:.62,h:.48,gap:.035,angle:2},
 {at:1,x:.50,y:.65,h:.58,gap:.035,angle:0}
];
export function pairPose(p,viewport,ratios=[.31,.31]){
 const t=clamp(p),w=viewport.w,h=viewport.h;
 if(!(w>0&&h>0&&ratios.length===2&&ratios.every(x=>x>0)))throw Error('invalid source geometry');
 const j=Math.min(keyframes.length-2,Math.max(0,keyframes.findIndex(k=>k.at>=t)-1)),a=keyframes[j],b=keyframes[j+1],u=smooth((t-a.at)/(b.at-a.at));
 const k=Object.fromEntries(['x','y','h','gap','angle'].map(n=>[n,mix(a[n],b[n],u)]));
 const mobile=w<760,short=h<480;
 const gap=Math.min(w*k.gap,52),available=w*(mobile?.82:.74);
 const padHeight=Math.min(h*k.h,(available-gap)/(ratios[0]+ratios[1]));
 const widths=ratios.map(r=>r*padHeight),half=(widths[0]+widths[1]+gap)/2;
 const angle=Math.min(k.angle,short?1.5:4);
 const margin=padHeight*Math.sin(angle*Math.PI/180)/2+4;
 const centerX=clamp(w*(mobile?.5:k.x),half+margin,w-half-margin);
 const centerY=clamp(h*k.y,padHeight/2+12,h-padHeight/2-12);
 return {left:{x:centerX-half+widths[0]/2,y:centerY,w:widths[0],h:padHeight,angle:-angle},right:{x:centerX+half-widths[1]/2,y:centerY,w:widths[1],h:padHeight,angle},gap,centerX,centerY};
}
export const DURATION=1800,DOWN=.64,UP=.40;
export function createSlideClock(duration=DURATION){
 let elapsed=0,last=null,target=0,latched=false,visible=true;
 function state(){return {progress:elapsed/duration,target,active:elapsed!==target*duration,phase:elapsed===0&&!target?'ready':elapsed===duration&&target?'settled':target?'sliding':'returning'}}
 function tick(now){if(!Number.isFinite(now))throw Error('invalid time');if(last!==null){now=Math.max(now,last);if(visible)elapsed=clamp(elapsed+(target?1:-1)*(now-last),0,duration)}last=now;return state()}
 function observe(position,now){tick(now);if(!latched&&position>=DOWN){latched=true;target=1}else if(latched&&position<=UP){latched=false;target=0}return state()}
 function visibility(v,now){tick(now);visible=v;return state()}
 return {state,tick,observe,visibility}
}
export function glide(p,maxDistance){const t=clamp(p);return {x:maxDistance*smooth(t),spray:16*t*t*(1-t)*(1-t)}}
