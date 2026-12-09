// R06d: source-clock retiming and planted lower-body compensation.
// Preserve the strike solver and all source timestamps. Only 7.15–9.85 is compressed.
export const CUT_START=7.15,CUT_END=9.85,SAVED=.50,END=14.28-SAVED;
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function sourceAt(t){
 t=Math.max(0,Math.min(END,t));
 if(t<=CUT_START)return t;
 if(t>=CUT_END-SAVED)return t+SAVED;
 // Smooth acceleration and deceleration, with exact endpoints and unit velocity at joins.
 return t+SAVED*smooth((t-CUT_START)/(CUT_END-SAVED-CUT_START));
}
export function playbackAt(s){
 let lo=0,hi=END;for(let i=0;i<48;i++){const m=(lo+hi)/2;if(sourceAt(m)<s)lo=m;else hi=m}return (lo+hi)/2;
}
export function stanceVertex(x,y,r){
 // Source-plane local coordinates. The body pivot and the shoulder/prop solver are untouched.
 const a=r[2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),px=x-.07,py=y+1.90;
 const wx=c*px-s*py+r[0],wy=s*px+c*py+r[1]-1.94;
 const sx=px,sy=py-1.94,sourceY=724-y*100;
 if(sourceY<=908)return [x,y,0];
 const bend=smooth((sourceY-908)/(1035-908))*(1-smooth((sourceY-1035)/(1262-1035)));
 const plant=smooth((sourceY-908)/(1262-908));
 const load=Math.min(1,Math.abs(r[0])/.27+Math.abs(r[2])/14),side=x<.47?-1:1;
 const targetX=wx+(sx-wx)*plant+side*.085*load*bend+r[0]*.20*bend;
 const targetY=wy+(sy-wy)*plant-.065*load*bend;
 const z=.16*load*bend;
 // Convert world compensation back into local mesh space before the original parent transform.
 const dx=targetX-r[0],dy=targetY-r[1]+1.94;
 return [c*dx+s*dy+.07,-s*dx+c*dy-1.90,z];
}
export function verifyStance(){
 let checks=0,previous=0;const assert=(v,m)=>{checks++;if(!v)throw Error(m)};
 for(let i=0;i<=13780;i++){const t=i/1000,s=sourceAt(t);assert(s>=previous,'clock reversed');assert(Math.abs(playbackAt(s)-t)<1e-8,'clock inverse');previous=s}
 for(const r of [[0,0,0],[-.27,-.135,-7.2],[.155,-.06,3.863],[-.16,-.09,-3]]){
  for(const x of [-2,-.1,1.2,2.2])for(const y of [-7.24,-6,-5.38,-3.11,-1.84,0,6]){
   const p=stanceVertex(x,y,r),a=r[2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a);assert(p.every(Number.isFinite),'finite mesh');
   if(y<=-5.38){const wx=c*(p[0]-.07)-s*(p[1]+1.90)+r[0],wy=s*(p[0]-.07)+c*(p[1]+1.90)+r[1]-1.94;assert(Math.abs(wx-(x-.07))<1e-9&&Math.abs(wy-(y-.04))<1e-9,'foot moved')}
   if(r.every(v=>v===0)||y>=-1.84)assert(Math.hypot(p[0]-x,p[1]-y,p[2])<1e-9,'neutral or upper plate changed')
  }
 }
 return {checks,saved:SAVED};
}
