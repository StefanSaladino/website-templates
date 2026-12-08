function strikePose(spec,upper,lower,angle,depth){
 const {shoulder:S,elbow:E,wrist:W,grip:G,tip:T}=spec.source;
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],rot=(v,a)=>{const r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return [v[0]*c-v[1]*s,v[0]*s+v[1]*c]};
 const ep=add(S,rot(sub(E,S),upper)),wp=add(ep,rot(sub(W,E),lower)),axis=sub(T,W),len=Math.hypot(...axis),u=axis.map(x=>x/len);
 function project(v){const dot=v[0]*u[0]+v[1]*u[1];return rot(v.map((x,i)=>x+(depth-1)*dot*u[i]),angle)}
 const rigid=p=>add(wp,project(sub(p,W)));
 const x=project([1,0]),y=project([0,1]),hand=[x[0],x[1],y[0],y[1],wp[0]-x[0]*W[0]-y[0]*W[1],wp[1]-x[1]*W[0]-y[1]*W[1]];
 const rows=spec.rows.map((r,i)=>{const center=r.part===0?r.c:r.part===1?add(S,rot(sub(r.c,S),upper)):r.part===2?add(ep,rot(sub(r.c,E),lower)):rigid(r.c);const a=[0,0,upper*12/27,upper,(upper+lower)/2,lower,angle,angle][i];const vector=v=>i>=6?project(v):rot(v,a);return {...r,L:add(center,vector(sub(r.l,r.c))),R:add(center,vector(sub(r.r,r.c)))}});
 return {S,E:ep,W:wp,G:rigid(G),T:rigid(T),hand,rows};
}
function strikeState(time){
 const t=Math.max(1.82,Math.min(2.52,Number(time)||0));
 const start=[27,87,150,1],hit=[40,125,240,.45],rebound=[33,104,191,.76],rest=[8.1,26.1,45,1];
 const smooth=u=>u*u*(3-2*u),clamp=u=>Math.max(0,Math.min(1,u)),mix=(a,b,u)=>a+(b-a)*u,blend=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u));
 const impact=2.03,release=2.07,reboundEnd=2.20,end=2.52;
 let angles,root,bob,lean,phase;
 if(t<=impact){const u=clamp((t-1.82)/.21),q=u*u*(1.35-.35*u);angles=blend(start,hit,q);root=mix(-9,14,q);bob=mix(4,-3,q);lean=mix(-1.4,1.6,q);phase=t<impact?"First strike":"Contact";}
 else if(t<=release){angles=hit;root=14;bob=-3;lean=1.6;phase="Contact";}
 else if(t<=reboundEnd){const q=1-Math.pow(1-clamp((t-release)/(reboundEnd-release)),2);angles=blend(hit,rebound,q);root=mix(14,-5,q);bob=mix(-3,5,q);lean=mix(1.6,-.7,q);phase="Rebound";}
 else{const q=smooth(clamp((t-reboundEnd)/(end-reboundEnd)));angles=blend(rebound,rest,q);root=mix(-5,0,q);bob=mix(5,0,q);lean=mix(-.7,0,q);phase="Controlled recoil";}
 return {t,angles,root,bob,lean,phase,contact:t>=impact&&t<=release,ended:t>=end};
}
function strikeWorld(p,s){const a=s.lean*Math.PI/180,c=Math.cos(a),n=Math.sin(a),x=p[0]-590,y=p[1]-918;return [590+s.root+x*c-y*n,918+s.bob+x*n+y*c]}
function strikeContact(spec){const s=strikeState(2.03);return strikeWorld(strikePose(spec,...s.angles).T,s)}
function strikeCamera(w,h,s,spec,initial,diagnostic=false){
 const a=w/h,contact=strikeContact(spec),hit=strikeState(2.03),p=strikePose(spec,...hit.angles),g=strikeWorld(p.G,hit);
 if(diagnostic)return initial;
 const width=Math.max((a<.8?1125:1120)*a,(contact[0]-g[0]+75)/.53),height=width/a;
 const goal=[contact[0]-.53*width,contact[1]-.52*height,width,height];
 const u=Math.max(0,Math.min(1,(s.t-1.82)/.21)),q=u*u*(3-2*u);
 return initial.map((x,i)=>x+(goal[i]-x)*q);
}
export {strikePose,strikeState,strikeWorld,strikeContact,strikeCamera};
