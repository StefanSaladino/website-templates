const armSpec={"source":{"shoulder":[469,553],"elbow":[446,685],"wrist":[418,798],"grip":[440,841],"tip":[183,1390]},"rows":[{"c":[469,510],"l":[432,510],"r":[494,510],"part":0,"angle":0},{"c":[469,538],"l":[439,538],"r":[489,538],"part":0,"angle":0},{"c":[469,553],"l":[437,548],"r":[491,558],"part":0,"angle":12},{"c":[457.5,619],"l":[423,613],"r":[486,625],"part":1,"angle":27},{"c":[446,685],"l":[407,675],"r":[479,695],"part":1,"angle":57},{"c":[432,741.5],"l":[389,729],"r":[465,752],"part":2,"angle":87},{"c":[418,798],"l":[379,790],"r":[448,806],"part":2,"angle":150},{"c":[418,806],"l":[379,798],"r":[448,814],"part":3,"angle":150}],"armPath":"M459 518 L470 528 L470 569 L474 622 L477 670 L475 695 L456 733 L439 775 L438 794 L390 794 L389 767 L404 708 L426 663 L438 623 L443 560 L448 535 Z","handPath":"M0 790 H474 L477 817 L479 854 L474 890 L458 917 L425 982 L389 1054 L345 1141 L299 1235 L267 1310 L263 1448 H0 Z","duration":1.82,"begin":1.02,"raiseStart":1.12,"raiseEnd":1.65};
function windState(time){
 const t=Math.max(0,Math.min(1.82,Number(time)||0));
 const smooth=(a,b)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)};
 const charge=smooth(1.02,1.18),raise=smooth(1.12,1.65);
 const root=-12*charge+3*smooth(1.47,1.65),bob=6*charge-2*smooth(1.47,1.65),lean=-1.8*charge+.4*smooth(1.47,1.65);
 return {t,raise,root,bob,lean,phase:t<1.02?"Entrance":t<1.12?"Anticipation":t<1.65?"Raise bat":"Raised hold",ended:t>=1.82};
}
function armPose(spec,u){
 const {shoulder:S,elbow:E,wrist:W,grip:G,tip:T}=spec.source;
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
 const rot=(v,a)=>{const r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return [v[0]*c-v[1]*s,v[0]*s+v[1]*c]};
 const ep=add(S,rot(sub(E,S),27*u)),wp=add(ep,rot(sub(W,E),87*u)),handAngle=150*u;
 const rigid=p=>add(wp,rot(sub(p,W),handAngle)),gp=rigid(G),tp=rigid(T);
 const c=Math.cos(handAngle*Math.PI/180),s=Math.sin(handAngle*Math.PI/180),hand=[c,s,-s,c,wp[0]-c*W[0]+s*W[1],wp[1]-s*W[0]-c*W[1]];
 const rows=spec.rows.map(r=>{const center=r.part===0?r.c:r.part===1?add(S,rot(sub(r.c,S),27*u)):r.part===2?add(ep,rot(sub(r.c,E),87*u)):rigid(r.c);return {...r,L:add(center,rot(sub(r.l,r.c),r.angle*u)),R:add(center,rot(sub(r.r,r.c),r.angle*u))}});
 return {S,E:ep,W:wp,G:gp,T:tp,hand,rows};
}
function armAffine(a,b,c,A,B,C){const x=b[0]-a[0],y=b[1]-a[1],u=c[0]-a[0],v=c[1]-a[1],d=x*v-u*y;if(Math.abs(d)<1e-8)throw Error("degenerate");const X=B[0]-A[0],Y=B[1]-A[1],U=C[0]-A[0],V=C[1]-A[1],p=(X*v-U*y)/d,q=(Y*v-V*y)/d,r=(U*x-X*u)/d,s=(V*x-Y*u)/d;return [p,q,r,s,A[0]-p*a[0]-r*a[1],A[1]-q*a[0]-s*a[1]]}
function armMesh(p){const rows=p.rows,out=[];for(let i=0;i<rows.length-1;i++){const a=rows[i],b=rows[i+1];for(const [src,dst] of [[[a.l,a.r,b.l],[a.L,a.R,b.L]],[[a.r,b.r,b.l],[a.R,b.R,b.L]]])out.push({src,dst,m:armAffine(...src,...dst)})}return out}
function windWorld(p,s){const a=s.lean*Math.PI/180,c=Math.cos(a),n=Math.sin(a),x=p[0]-590,y=p[1]-918;return [590+s.root+x*c-y*n,918+s.bob+x*n+y*c]}
function windCamera(w,h,s,p,diagnostic=false){
 const aspect=w/h,portrait=aspect<.8;
 // Preserve the R02 end crop at the boundary; widen only as the raised bat approaches the edge.
 const baseH=portrait?1125:1120,top=portrait?-25:-50;
 const points=[windWorld([454,230],s),windWorld([627,218],s),windWorld(p.G,s),windWorld(p.T,s)];
 // Bat is below the frame initially. As it rises, reveal its top/side without destroying the close-up.
 const q=Math.min(1,s.raise*2.5),margin=75;
 const minX=Math.min(points[0][0],points[1][0],points[2][0],points[2][0]+q*(points[3][0]-points[2][0]))-margin;
 const maxX=Math.max(points[0][0],points[1][0],points[2][0],points[2][0]+q*(points[3][0]-points[2][0]))+margin;
 const startCenter=565,startW=baseH*aspect;
 const height=diagnostic?1645:Math.max(baseH,(maxX-minX)/aspect);
 const width=height*aspect;
 const center=diagnostic?520:Math.max(maxX-width/2,Math.min(minX+width/2,startCenter));
 return [center-width/2,diagnostic?-90:Math.min(top,points[3][1]-margin*q),width,height];
}

export {windState,armPose,armMesh,windCamera,armSpec};
