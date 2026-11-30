// Time-driven particle timeline. Scroll supplies direction events, never a frame position.
export const DURATION=2600;
export const DOWN=.60, UP=.47;
export const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
export const smooth=(a,b,v)=>{const x=clamp((v-a)/(b-a));return x*x*(3-2*x)};
export function createClock(duration=DURATION){
 let elapsed=0,target=0,last=null,latch=false,visible=true;
 function tick(now){
  if(!Number.isFinite(now))throw new TypeError('finite time required');
  if(last!==null)now=Math.max(last,now);
  if(last!==null&&visible){const dt=Math.max(0,now-last);elapsed=target===1?Math.min(duration,elapsed+dt):Math.max(0,elapsed-dt);}
  last=now;return state();
 }
 function state(){return {progress:elapsed/duration,target,phase:elapsed===0&&target===0?'assembled':elapsed===duration&&target===1?'absent':target===1?'dissolving':'reconstructing',active:elapsed!==target*duration}}
 function observe(position,now){tick(now);if(position>=DOWN&&!latch){latch=true;target=1;}else if(position<=UP&&latch){latch=false;target=0;}return state()}
 function visibility(value,now){tick(now);visible=value;return state()}
 return {tick,observe,visibility,state};
}
export function seed(i){let x=(i+1)>>>0;x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967296}
export function particle({x,y,id},p){
 // Local normalized origin and endpoint offsets; GPU shader mirrors this.
 const r=seed(id),s=seed(id+9271),v=seed(id+3821);
 const rank=.06+.20*x+.10*r;
 const release=smooth(rank,rank+.20,p),wind=smooth(.63+.07*s,.96,p);
 const float=smooth(.24,.68,p),curl=Math.sin(release*Math.PI)*(.04+.055*v);
 const driftX=(r-.35)*(.22*release+.13*float)+curl,driftY=(s-.5)*(.33*release+.12*float)+curl*Math.sin(v*23);
 return {x:x+driftX+wind*(2.4+v*.9),y:y+driftY+wind*(s-.5)*.55,alpha:1-smooth(.88,.99,p),size:1-.48*release,release,wind};
}
export function representation(progress){return progress<=0?'photo':progress>=1?'none':'particles'}
