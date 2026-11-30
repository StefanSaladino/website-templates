// C01: pure geometry and autonomous, reversible elapsed-time state.
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const ease=t=>{const p=clamp(t);return p*p*(3-2*p)};
export const lerp=(a,b,t)=>a+(b-a)*t;
export function coverRadius(x,y,w,h){return Math.max(Math.hypot(x,y),Math.hypot(w-x,y),Math.hypot(x,h-y),Math.hypot(w-x,h-y))}
export function iris(wheel,viewport,p){
 const t=ease(p),x=lerp(wheel.x,viewport.w*.5,t),y=lerp(wheel.y,viewport.h*.5,t);
 const required=coverRadius(x,y,viewport.w,viewport.h);
 return {x,y,r:lerp(wheel.r,required+2,t)};
}
export const DOWN=.62,UP=.43,DURATION=2800;
export function createSpeedClock(duration=DURATION){
 let elapsed=0,last=null,target=0,latched=false,visible=true;
 const state=()=>({p:elapsed/duration,target,active:elapsed!==target*duration,phase:elapsed===0&&target===0?'ready':elapsed===duration&&target===1?'settled':target?'accelerating':'returning'});
 function tick(now){if(!Number.isFinite(now))throw Error('Invalid clock');if(last!==null){now=Math.max(last,now);if(visible)elapsed=clamp(elapsed+(target?1:-1)*(now-last),0,duration)}last=now;return state()}
 function observe(position,now){tick(now);if(!latched&&position>=DOWN){target=1;latched=true}else if(latched&&position<=UP){target=0;latched=false}return state()}
 function visibility(v,now){tick(now);visible=v;return state()}
 return {tick,observe,visibility,state}
}
// Correlated deterministic photographic displacement; full-photo endpoints.
// Overscan is explicit so a shader can sample only inside the original source.
export function strip(y,p){
 const t=clamp(p),row=clamp(y);
 const envelope=Math.sin(Math.PI*t)**2;
 const wave=.62+.38*Math.sin(row*12-t*7);
 const offset=envelope*(.08+.24*row)*wave;
 const zoom=1+2*Math.abs(offset);
 return {offset,zoom,weight:envelope};
}
export function sampleX(x,y,p){const {offset,zoom}=strip(y,p);return .5+(clamp(x)-.5)/zoom+offset/zoom}

// Map measured source pixels through object-fit:contain and the current uniform image transform.
export const FRONT_WHEEL={x:1260/1600,y:738/1067,r:268/1600};
export function wheelFromRect(rect,natural,calibration=FRONT_WHEEL){
 const scale=Math.min(rect.width/natural.width,rect.height/natural.height),w=natural.width*scale,h=natural.height*scale;
 return {x:rect.left+(rect.width-w)/2+calibration.x*w,y:rect.top+(rect.height-h)/2+calibration.y*h,r:calibration.r*w};
}

// C06a: the real photographed tire and the iris share one uniform camera transform.
export function wheelJourney(rect,natural,viewport,p){
 const t=clamp(p),w=viewport.w,h=viewport.h;
 const fit=Math.min(rect.width/natural.width,rect.height/natural.height);
 const bw=natural.width*fit,bh=natural.height*fit;
 const left=rect.left+(rect.width-bw)/2,top=rect.top+(rect.height-bh)/2;
 const original=wheelFromRect(rect,natural);
 const x=lerp(original.x,w*.5,ease(t/.44)),y=lerp(original.y,h*.5,ease(t/.44));
 const approach=Math.max(1,Math.min(w,h)*.34/original.r);
 const finish=Math.max(approach,(coverRadius(w*.5,h*.5,w,h)+4)/original.r);
 const scale=t<=.44?lerp(1,approach,ease(t/.44)):lerp(approach,finish,ease((t-.44)/.56));
 return {x,y,r:original.r*scale,scale,width:bw,height:bh,left:x-(original.x-left)*scale,top:y-(original.y-top)*scale,opacity:ease((t-.37)/.19),copy:1-ease(t/.24)};
}
