
function returnPose(w,h,t){
 const base=Math.min(h/930,w/420),face={x:640,y:245},shoulder={x:550,y:493};
 // Each beat is camera framing, projected arm reach and bat direction.
 // At the contact beat the actual tip is locked to viewport centre, not clamped.
 const beats=[
 [0,1.53,.29,.82,0,.20,-.21,.24,.86],
 [.23,.77,.29,.90,-.01,.22,-.29,.26,1],
 [.46,.75,.27,.93,-.08,.055,-.34,-.13,1],
 [.65,.77,.26,.95,-.03,-.17,-.26,-.23,1],
 [.73,.77,.26,.95,-.03,-.17,-.26,-.23,1],
 [.91,.77,.225,1.13,-.12,.035,0,0,1.65],
 [1.03,.77,.225,1.13,-.12,.035,0,0,1.65],
 [1.20,.79,.25,1.07,-.02,.12,-.22,.06,1.05],
 [1.44,.79,.25,1.07,-.02,.12,-.22,.06,1.05]
 ];
 let i=0;while(i<beats.length-2&&t>beats[i+1][0])i++;
 const a=beats[i],b=beats[i+1],u=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));
 const smooth=u*u*(3-2*u),q=i===4?u*u:smooth;
 function key(k){
  const s=base*k[3],x=w*k[1]-face.x*s,y=h*k[2]-face.y*s;
  const sh={x:x+shoulder.x*s,y:y+shoulder.y*s};
  const grip={x:sh.x+w*k[4],y:sh.y+h*k[5]};
  const hit=k[0]===.91||k[0]===1.03;
  return {s,x,y,sh,grip,tip:hit?{x:w*.51,y:h*.54}:{x:grip.x+w*k[6],y:grip.y+h*k[7]},width:s*k[8]};
 }
 const A=key(a),B=key(b),mix=(x,y)=>x+(y-x)*q,point=(x,y)=>({x:mix(x.x,y.x),y:mix(x.y,y.y)});
 return {s:mix(A.s,B.s),x:mix(A.x,B.x),y:mix(A.y,B.y),sh:point(A.sh,B.sh),grip:point(A.grip,B.grip),tip:point(A.tip,B.tip),width:mix(A.width,B.width)};
}
function segmentMatrix(a,b,p,q,cross){
 const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l;
 const vx=q.x-p.x,vy=q.y-p.y,len=Math.hypot(vx,vy),tx=len>1e-5?vx/len:ux,ty=len>1e-5?vy/len:uy;
 const along=Math.max(.0001,len/l),A=tx*along*ux+ty*cross*uy,B=ty*along*ux-tx*cross*uy,C=tx*along*uy-ty*cross*ux,D=ty*along*uy+tx*cross*ux;
 return [A,B,C,D,p.x-A*a.x-C*a.y,p.y-B*a.x-D*a.y];
}

const poseKeys=[[0,900,16,0.91,105,220,125,435,1,0],[0.16,440,12,0.94,104,220,125,435,1,0],[0.31,0,0,1,103,220,125,435,1,0],[0.4,-7,0,1,108,225,130,420,1,0],[0.55,-14,4,1,172,220,194,405,1,0],[0.71,-23,8,1,235,218,239,380,1,0],[0.77,-23,8,1,235,218,239,380,1,0],[0.9,12,-6,1.035,315,205,0,0,1.2,1],[0.94,12,-6,1.035,315,205,0,0,1.2,1],[1.12,1,0,1,118,220,156,410,1,0],[1.23,0,0,1,103,220,125,435,1,0],[1.67,0,0,1,103,220,125,435,1,0],[1.8,-14,7,1,188,220,206,405,1,0],[1.96,-29,9,1,246,225,250,390,1,0],[2.1,17,-10,1.055,317,215,0,0,1.34,1],[2.14,17,-10,1.055,317,215,0,0,1.34,1],[2.33,0,1,1,126,219,159,410,1,0],[2.45,0,0,1,103,220,125,435,1,0],[2.91,0,0,1,103,220,125,435,1,0],[3.06,-18,9,1,190,225,208,420,1,0],[3.23,-38,14,1,250,235,256,405,1,0],[3.4,24,-15,1.08,320,225,0,0,1.48,1],[3.45,24,-15,1.08,320,225,0,0,1.48,1],[3.66,4,0,1.015,132,221,166,410,1,0],[3.88,0,0,1,103,220,125,435,1,0],[4.5,0,0,1,103,220,125,435,1,0]];
function threePose(w,h,t){
 const keys=poseKeys,base=Math.min(w/650,h/1140),cx=w*.51,cy=h*.54,rad=Math.PI/180;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const mix=(a,b,u)=>a+(b-a)*u;
 const angMix=(a,b,u)=>a+((((b-a)%360+540)%360)-180)*u;
 const polar=(p,a,l)=>({x:p.x+Math.cos(a*rad)*l,y:p.y+Math.sin(a*rad)*l});
 function key(k){
  const s=base*k[3],faceX=cx+(155+k[1])*base,faceY=cy+(-310+k[2])*base;
  const x=faceX-640*s,y=faceY-245*s,sh={x:x+550*s,y:y+493*s};
  const armAngle=k[4],armLength=k[5]*s,grip=polar(sh,armAngle,armLength);
  let batAngle=k[6],batLength=k[7]*s;
  if(k[9]){batAngle=Math.atan2(cy-grip.y,cx-grip.x)/rad;batLength=Math.hypot(cx-grip.x,cy-grip.y)}
  else if(k[0]>=.31){
   // Preserve visibility of the bat in anticipation/rest, without moving the contact point.
   const dx=Math.cos(batAngle*rad),dy=Math.sin(batAngle*rad),margin=Math.min(w,h)*.035;
   const limits=[batLength];
   if(dx>.0001)limits.push((w-margin-grip.x)/dx);if(dx<-.0001)limits.push((margin-grip.x)/dx);
   if(dy>.0001)limits.push((h-margin-grip.y)/dy);if(dy<-.0001)limits.push((margin-grip.y)/dy);
   batLength=Math.max(100*s,Math.min(...limits));
  }
  return {s,x,y,armAngle,armLength,batAngle,batLength,width:s*k[8]};
 }
 t=clamp(Number(t)||0,0,4.5);
 let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
 const a=keys[i],b=keys[i+1],A=key(a),B=key(b),u=clamp((t-a[0])/(b[0]-a[0]),0,1);
 // Accelerate into actual contact, then decelerate through recoil; holds are explicit identical keys.
 const q=b[9]&&!a[9]?u*u*u:a[9]&&!b[9]?1-Math.pow(1-u,3):u*u*(3-2*u);
 const s=mix(A.s,B.s,q),x=mix(A.x,B.x,q),y=mix(A.y,B.y,q);
 const sh={x:x+550*s,y:y+493*s};
 const grip=polar(sh,angMix(A.armAngle,B.armAngle,q),mix(A.armLength,B.armLength,q));
 const tip=polar(grip,angMix(A.batAngle,B.batAngle,q),mix(A.batLength,B.batLength,q));
 return {s,x,y,sh,grip,tip,width:mix(A.width,B.width,q)};
}
function threeFrame(t){
 const time=Math.max(0,Math.min(4.5,Number(t)||0)),contacts=[.9,2.1,3.4],hits=contacts.filter(x=>time>=x).length;
 const near=contacts.some(x=>time>=x&&time<x+.055);
 const phase=time<.31?"Entrance":time<.77?"Wind-up 1":time<.9?"Strike 1":time<.94?"Contact 1":time<1.23?"Recoil 1":time<1.67?"Pause 1":time<1.96?"Wind-up 2":time<2.1?"Strike 2":time<2.14?"Contact 2":time<2.45?"Recoil 2":time<2.91?"Pause 2":time<3.23?"Wind-up 3":time<3.4?"Strike 3":time<3.45?"Contact 3":time<3.88?"Recoil 3":"Hold / ready for breach pass";
 return {time,poseTime:time,phase:near?"contact":"motion",label:phase,damage:hits,ended:time>=4.5};
}
function sampleFrame(t){const time=Math.max(0,Math.min(1.66,Number(t)||0));return {time,poseTime:Math.min(1.44,time),phase:time<.065?"quiet":time<.91?"lunge":time<1.44?"impact":"black",damage:time>=.91?1:0,ended:time>=1.66}}
function nextFrame(t,delta,speed){return sampleFrame(t+Math.max(0,Math.min(.1,delta))*speed)}
function planFrame(t){const time=Math.max(0,Math.min(6.5,Number(t)||0));const hits=[.9,2.1,3.4];return {time,damage:hits.filter(x=>time>=x).length,phase:time<.9?"Entrance / wind-up":time<2.1?"First hit / recoil":time<3.4?"Second hit / recoil":time<4.5?"Third hit / breach":time<5.65?"Reach":time<6.25?"Grip / pull":"Dark / return",hole:time>=3.4,ended:time>=6.5}}
 function drawGlass(canvas,w,h){
  const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  const c=canvas.getContext('2d');if(!c)return;c.scale(d,d);
  const cx=w*.51,cy=h*.54,reach=Math.hypot(w,h)*1.15;
  let seed=1729;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const spokes=[],count=15;
  for(let i=0;i<count;i++){
   const angle=(i+random()*.55)*Math.PI*2/count,pts=[[cx,cy]];
   for(let j=1;j<=9;j++){const r=reach*Math.pow(j/9,1.65),a=angle+(random()-.5)*.19;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}
   spokes.push(pts);
  }
  function trace(pts,color,width){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.lineJoin='bevel';c.stroke()}
  for(let i=0;i<count;i++){
   const points=spokes[i],next=spokes[(i+1)%count];
   for(let j=1;j<6;j++){if(random()<.25)continue;const a=points[j],b=next[j+(random()<.35?1:0)],mid=[(a[0]+b[0])*.5+(random()-.5)*22,(a[1]+b[1])*.5+(random()-.5)*22];trace([a,mid,b],'rgba(202,219,216,.48)',.75);
    if(j<4&&random()<.65){c.beginPath();c.moveTo(cx,cy);c.lineTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.closePath();c.fillStyle='rgba(185,208,208,'+(random()*.065)+')';c.fill()}}
   trace(points,'rgba(0,0,0,.8)',2.5);trace(points,'rgba(226,240,235,.88)',.95);
  }
  for(let i=0;i<23;i++){const a=random()*Math.PI*2,r=6+random()*39;trace([[cx,cy],[cx+Math.cos(a)*r,cy+Math.sin(a)*r],[cx+Math.cos(a+.4)*r*1.3,cy+Math.sin(a+.4)*r*1.3]],'rgba(240,245,238,.83)',.8)}
 }

function fractureMesh(){
 let seed=41507;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const n=13,center={x:0,y:0},angles=Array.from({length:n},(_,i)=>2*Math.PI*(i+.11+.30*rand())/n);
 const radii=[.075,.245,.43,.76,1.40,2.65];
 const rings=radii.map((radius,j)=>angles.map((angle,i)=>{
  const a=angle+(rand()-.5)*.075,r=radius*(.83+.34*rand());
  return {x:Math.cos(a)*r,y:Math.sin(a)*r};
 }));
 const edges=[];const edge=(id,a,b,stage,weight=1)=>edges.push({id,a,b,stage,weight});
 const cells=[],pieces=[];
 for(let i=0;i<n;i++){
  const k=(i+1)%n;
  const inner=[center,rings[0][i],rings[0][k]],outer=[rings[0][i],rings[1][i],rings[1][k],rings[0][k]];
  // The hole is exactly the union of these central cells, not a separate drawn shape.
  for(const [j,poly] of [inner,outer].entries()){
   const id="cell-"+j+"-"+i;cells.push({id,poly,removed:3});
   const centroid={x:poly.reduce((a,p)=>a+p.x,0)/poly.length,y:poly.reduce((a,p)=>a+p.y,0)/poly.length};
   pieces.push({id,poly,centroid,vx:(centroid.x*1.5+(rand()-.5)*.12),vy:centroid.y*.8-.12-rand()*.14,spin:(rand()-.5)*220,delay:rand()*.055,depth:.4+rand()*.8});
  }
  for(let j=0;j<rings.length;j++){
   const a=j===0?center:rings[j-1][i],b=rings[j][i];
   const first=j===0?1:j===1?(i%3===0?1:2):j===2?2:j===3?(i%2===0?2:3):3;
   edge("r-"+i+"-"+j,a,b,first,j<2?1.2:.8);
   if(j<4||i%3===0)edge("c-"+i+"-"+j,rings[j][i],rings[j][k],j===0?1:j===1?2:j===2?(i%2===0?2:3):3,j<2?.8:.6);
  }
 }
 // A few small chips are surface splinters only; no perforation on hit two.
 const chips=Array.from({length:7},(_,i)=>{
  const a=angles[i*2%n],r=.065+.025*rand(),x=Math.cos(a)*r,y=Math.sin(a)*r;
  return {id:"chip-"+i,poly:[{x:x-.009,y:y+.004},{x:x+.015,y:y-.013},{x:x+.013,y:y+.018}],centroid:{x,y},vx:Math.cos(a)*.23,vy:-.16+Math.sin(a)*.1,spin:(rand()-.5)*190,delay:rand()*.06,depth:.2+rand()*.4};
 });
 return {center,rings,edges,cells,pieces,chips,hole:rings[1]};
}
function breachState(t){const time=Math.max(0,Math.min(4.5,Number(t)||0)),hits=[.9,2.1,3.4],damage=hits.filter(x=>time>=x).length;return {time,damage,open:damage===3,age2:time-2.1,age3:time-3.4}}
function glassPoint(p,w,h){const s=Math.min(w,h);return {x:w*.51+p.x*s,y:h*.54+p.y*s}}
function shardPose(piece,age,w,h){
 const t=age-piece.delay;if(t<0||t>.86)return null;
 const s=Math.min(w,h),p=glassPoint(piece.centroid,w,h);
 const z=1+piece.depth*t*.9;
 return {x:p.x+piece.vx*s*t,y:p.y+s*(piece.vy*t+1.65*t*t),scale:z,angle:piece.spin*t,opacity:Math.min(1,(.86-t)/.22)};
}
function drawBreachGlass(canvas,w,h,damage,mesh){
 const d=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
 const c=canvas.getContext("2d");if(!c)return;c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
 const pt=p=>glassPoint(p,w,h);
 function path(poly,close=false){c.beginPath();poly.forEach((p,i)=>{const q=pt(p);i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y)});if(close)c.closePath()}
 if(damage===0)return;
 // Thin transparent glass tint and grazing reflection; the aperture removes these too.
 c.fillStyle=damage===3?"rgba(140,174,178,.08)":"rgba(140,174,178,.035)";c.fillRect(0,0,w,h);
 const gradient=c.createLinearGradient(0,0,w,h);gradient.addColorStop(0,"rgba(220,242,242,.085)");gradient.addColorStop(.28,"rgba(220,242,242,0)");gradient.addColorStop(.72,"rgba(220,242,242,0)");gradient.addColorStop(1,"rgba(220,242,242,.055)");c.fillStyle=gradient;c.fillRect(0,0,w,h);
 c.lineJoin="bevel";c.lineCap="round";
 for(const e of mesh.edges){
  if(e.stage>damage)continue;
  path([e.a,e.b]);c.strokeStyle="rgba(0,0,0,.62)";c.lineWidth=2.1*e.weight;c.stroke();
  path([e.a,e.b]);c.strokeStyle=damage===1?"rgba(218,233,232,.77)":"rgba(225,239,239,.86)";c.lineWidth=.85*e.weight;c.stroke();
 }
 // Frosted chips along the common impact point on hits one and two.
 if(damage<3){for(const cell of mesh.cells.filter((_,i)=>i%4===0)){path(cell.poly,true);c.fillStyle="rgba(205,225,225,.06)";c.fill()}}
 if(damage===3){
  // True transparent aperture. The cut also removes every crack inside it.
  path(mesh.hole,true);c.lineJoin="miter";c.strokeStyle="rgba(4,9,10,.8)";c.lineWidth=5;c.stroke();
  path(mesh.hole,true);c.strokeStyle="rgba(210,234,236,.88)";c.lineWidth=2.6;c.stroke();
  c.globalCompositeOperation="destination-out";path(mesh.hole,true);c.fillStyle="#000";c.fill();c.globalCompositeOperation="source-over";
 }
}
const fracture=fractureMesh();

function reachPose(w,h,t){
 const s=Math.min(w,h),scale=Math.min(w/650,h/1140),cx=w*.51,cy=h*.54;
 const body={x:cx+155*scale-640*scale,y:cy-310*scale-245*scale};
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const mix=(a,b,u)=>a+(b-a)*u,point=(a,b,u)=>({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u),z:mix(a.z,b.z,u)});
 const project=(p)=>{const k=1/(1-p.z/1.25);return {x:cx+p.x*s*k,y:cy+p.y*s*k,k}};
 const unproject=(x,y,z)=>({x:(x-cx)/s*(1-z/1.25),y:(y-cy)/s*(1-z/1.25),z});
 const source=(x,y)=>unproject(body.x+x*scale,body.y+y*scale,-.45);
 const shoulder=source(742,485),restElbow=source(757,575),restWrist=source(730,669);
 const u=smooth((t-4.5)/.38),v=smooth((t-4.88)/.37),q=smooth((t-5.25)/.40);
 const elbow=point(restElbow,{x:.115,y:.075,z:-.28},u);
 const approach={x:.015,y:.075,z:-.21},cross={x:.012,y:.035,z:.025},extended={x:.015,y:.055,z:.56};
 let wrist=point(restWrist,approach,u);wrist=point(wrist,cross,v);wrist=point(wrist,extended,q);
 // Palm rotates from downward resting orientation into an open, forward-facing reach.
 const theta=mix(112, -92,u)*Math.PI/180;
 const tilt=mix(0,.22,u);
 const axis={x:Math.cos(theta)*Math.sqrt(1-tilt*tilt),y:Math.sin(theta)*Math.sqrt(1-tilt*tilt),z:tilt};
 const side={x:-Math.sin(theta),y:Math.cos(theta),z:0};
 const restScale=scale/s*1.36,handScale=mix(restScale,.91*restScale+.09,u); 
 const vec=(a,x,y,z=0)=>({x:a.x+side.x*x*handScale+axis.x*y*handScale,y:a.y+side.y*x*handScale+axis.y*y*handScale,z:a.z+axis.z*y*handScale+z*handScale});
 const palm=[[-24,-3],[24,-3],[36,23],[32,63],[14,78],[-25,75],[-39,48],[-35,16]].map(([x,y])=>vec(wrist,x/500,y/500));
 const digits=[];
 const fingerData=[[-27,54,-12,49,34],[-10,72,-5,65,41],[10,73,4,68,41],[28,60,13,53,33]];
 for(let i=0;i<4;i++){
  const [x,y,spread,l1,l2]=fingerData[i],open=.55+.45*u;
  const a=vec(wrist,x/500,y/500),b=vec(wrist,(x+spread*open)/500,(y+l1*open)/500,.012*u),c=vec(wrist,(x+spread*1.65*open)/500,(y+(l1+l2)*open)/500,.025*u);
  digits.push({id:"finger"+i,points:[a,b,c],radii:[.021,.017,.012].map(r=>r*handScale)});
 }
 const thumb=[vec(wrist,-30/500,18/500),vec(wrist,-(43+13*u)/500,(30+14*u)/500,.01*u),vec(wrist,-(54+18*u)/500,(45+16*u)/500,.018*u)];
 digits.push({id:"thumb",points:thumb,radii:[.026,.020,.015].map(r=>r*handScale)});
 return {shoulder,elbow,wrist,palm,digits,project,upperR:scale/s*.030*1.36*500/1.36,lowerR:scale/s*.025*1.36*500/1.36,handScale,active:t>=4.5};
}
function reachParts(p){
 const result=[];
 const segment=(id,a,b,ra,rb)=>result.push({id,a,b,ra,rb});
 const k=p.upperR;
 segment("upper",p.shoulder,p.elbow,k,k*.72);
 segment("lower",p.elbow,p.wrist,p.lowerR,p.handScale*.044);
 for(const d of p.digits)for(let i=0;i<2;i++)segment(d.id+"-"+i,d.points[i],d.points[i+1],d.radii[i],d.radii[i+1]);
 return result;
}
function splitReachSegment(seg){
 const {a,b,ra,rb}=seg;
 if(a.z<=0&&b.z<=0)return [{...seg,front:false}];
 if(a.z>=0&&b.z>=0)return [{...seg,front:true}];
 const u=-a.z/(b.z-a.z),p={x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:0},r=ra+(rb-ra)*u;
 return [{...seg,b:p,rb:r,front:a.z>0},{...seg,a:p,ra:r,front:b.z>0}];
}
function clipReachPolygon(poly,front){
 const inside=p=>front?p.z>=0:p.z<=0,output=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],ia=inside(a),ib=inside(b);
  if(ia)output.push(a);
  if(ia!==ib){const u=-a.z/(b.z-a.z);output.push({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:0})}
 }
 return output;
}
function reachFrame(t){
 const time=Math.max(0,Math.min(5.65,Number(t)||0));
 const hits=[.9,2.1,3.4].filter(x=>time>=x).length;
 return {time,damage:hits,poseTime:Math.min(time,4.5),phase:time<4.5?"motion":"reach",label:time<4.5?"Three-hit breach":time<4.88?"Raise free hand":time<5.25?"Pass through opening":"Reach toward viewer",ended:time>=5.65};
}
function finaleFrame(t){
 const time=Math.max(0,Math.min(6.5,Number(t)||0));
 const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
 const curl=smooth((time-5.65)/.24),pull=smooth((time-5.89)/.36),cover=smooth((time-6.05)/.20);
 const damage=[.9,2.1,3.4].filter(x=>time>=x).length;
 const phase=time<4.5?"motion":time<5.65?"reach":time<5.89?"grip":time<6.25?"pull":time<6.5?"black":"returned";
 const label=time<4.5?"Three-hit breach":time<4.88?"Raise free hand":time<5.25?"Pass through opening":time<5.65?"Reach toward viewer":time<5.89?"Fingers close":time<6.25?"Camera pulled into opening":time<6.5?"Blackout":"Return complete (lab simulation)";
 return {time,damage,poseTime:Math.min(time,4.5),phase,label,curl,pull,cover,ended:time>=6.5};
}
const cueSheet=[{"id":"hit1","at":0.9,"kind":"impact","strength":0.68},{"id":"hit2","at":2.1,"kind":"impact","strength":0.83},{"id":"hit3","at":3.4,"kind":"shatter","strength":1},{"id":"grab","at":5.89,"kind":"pull","strength":0.66}];
function crossedCues(previous,next){return next>previous?cueSheet.filter(c=>c.at>previous&&c.at<=next):[]}
function gripPose(p,t){
 // G3 is unchanged before 5.65; all grip motion lives entirely in front of the glass.
 const state=finaleFrame(t);if(!state.curl&&!state.pull)return p;
 const c=state.curl,u=state.pull;
 const lerp=(a,b,k)=>a+(b-a)*k;
 // Pull palm closer to the optical plane while retaining the anchored shoulder/elbow.
 const target={x:lerp(p.wrist.x,0,u),y:lerp(p.wrist.y,.035,u),z:p.wrist.z+.22*c+.30*u};
 const off={x:target.x-p.wrist.x,y:target.y-p.wrist.y,z:target.z-p.wrist.z};
 const shift=v=>({x:v.x+off.x,y:v.y+off.y,z:v.z+off.z});
 const palm=p.palm.map(shift),digits=p.digits.map((d,i)=>{
  const a=shift(d.points[0]),b=shift(d.points[1]),tip=shift(d.points[2]);
  // Fold each phalanx toward the palm, retaining the knuckle and progressively advancing its depth.
  const bend=(from,to,k,lift)=>({x:lerp(from.x,to.x,k),y:lerp(from.y,to.y,k),z:to.z+lift});
  const b2=bend(a,b,1-.42*c,.030*c);
  const tip2={x:lerp(tip.x,target.x,.66*c),y:lerp(tip.y,target.y,.74*c),z:tip.z+.057*c};
  if(i===4){tip2.x=lerp(tip.x,target.x+.01,.82*c);tip2.y=lerp(tip.y,target.y-.035,.82*c)}
  return {...d,points:[a,b2,tip2]};
 });
 return {...p,wrist:target,palm,digits};
}

const $=id=>document.getElementById(id);
const stage=$('stage'),rig=$('rig'),glass=$('glass'),debug=$('debug'),shards=$('shards'),slider=$('scrub'),play=$('play'),status=$('status'),readout=$('readout'),mode=$('mode'),speed=$('speed'),art=$('source-art');
const ns='http://www.w3.org/2000/svg';
  const arm='M530 453 L578 466 L580 550 L579 648 L577 715 L570 748 L543 756 L523 738 L520 660 L529 590 L527 509 Z';
  const bat='M540 709 L575 717 L574 755 L548 790 L515 853 L464 944 L409 1040 L366 1114 L348 1147 L293 1145 L280 1107 L291 1060 L342 986 L399 899 L462 806 L502 742 L521 711 Z';
  rig.innerHTML='<defs><clipPath id="return-arm-clip"><path d="'+arm+'"/></clipPath><clipPath id="return-bat-clip"><path d="'+bat+'"/></clipPath><mask id="return-body-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1170" height="1180"><rect width="1170" height="1180" fill="white"/><path d="'+arm+'" fill="black"/><path d="'+bat+'" fill="black"/></mask></defs><g class="return-body-pose"><g mask="url(#return-body-mask)"><image width="1170" height="1180"/></g></g><g class="return-arm-pose"><g clip-path="url(#return-arm-clip)"><image width="1170" height="1180"/></g></g><g class="return-bat-pose"><g clip-path="url(#return-bat-clip)"><image width="1170" height="1180"/></g></g>';

for(const im of rig.querySelectorAll('image')){im.setAttribute('href',art.getAttribute('src'));im.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',art.getAttribute('src'))}
const rearReach=$('rear-reach'),frontReach=$('front-reach');
const body=rig.querySelector('.return-body-pose'),armNode=rig.querySelector('.return-arm-pose'),batNode=rig.querySelector('.return-bat-pose'),shoulder={x:550,y:493},grip={x:549,y:729},tip={x:320,y:1110};
// Remove only the resting free arm while its replacement is active.
const mask=rig.querySelector('#return-body-mask'),freeMask=document.createElementNS(ns,'path');
freeMask.setAttribute('d','M739 465 Q760 461 765 493 L774 570 Q771 590 765 610 L749 664 Q744 692 731 708 L712 739 L691 735 L694 716 L702 700 L718 660 L739 575 L727 496 Q726 472 739 465Z');
freeMask.setAttribute('fill','black');freeMask.setAttribute('visibility','hidden');mask.append(freeMask);
const originalImage=new Image();originalImage.onload=()=>{stage.dataset.art='ready';$('asset-status').textContent='Source artwork loaded';render()};originalImage.onerror=()=>{$('asset-status').textContent='Artwork failed to load';stage.dataset.art='error'};originalImage.src=art.getAttribute('src');
let time=0,playing=false,raf=0,last=0,glassKey='',currentMode='finale';
const length=()=>currentMode==='baseline'?1.66:currentMode==='reach'?5.65:currentMode==='three'||currentMode==='breach'?4.5:6.5;
const isThree=()=>['three','breach','reach','finale'].includes(currentMode);
const hasGlass=()=>['breach','reach','finale'].includes(currentMode);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const svgEl=(name,attrs)=>{const el=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el};
function joints(p,w,h){
 debug.replaceChildren();if(!$('joint-toggle').checked)return;
 debug.append(svgEl('path',{d:'M'+p.sh.x+' '+p.sh.y+' L'+p.grip.x+' '+p.grip.y+' L'+p.tip.x+' '+p.tip.y,stroke:'#59e0c5','stroke-width':2,fill:'none'}));
 for(const [label,v] of [['S',p.sh],['G',p.grip],['TIP',p.tip],['CONTACT',{x:w*.51,y:h*.54}]]){debug.append(svgEl('circle',{cx:v.x,cy:v.y,r:5,fill:'none',stroke:'#ffbc78','stroke-width':1.6}));const text=svgEl('text',{x:v.x+8,y:v.y-7,fill:'#fff','font-size':11});text.textContent=label;debug.append(text)}
}
function fragments(w,h,t){
 shards.replaceChildren();if(t<.91||t>=1.44||!$('glass-toggle').checked)return;
 const x=w*.51,y=h*.54,age=clamp((t-.91)/.5,0,1),u=1-Math.pow(1-age,3);
 for(let i=0;i<13;i++){const a=i*Math.PI*2/13,r=(65+(i%4)*28)*Math.min(w,h)/1000,dx=Math.cos(a),dy=Math.sin(a),pts=[[x+dx*r*.35,y+dy*r*.35],[x+Math.cos(a-.14)*r,y+Math.sin(a-.14)*r],[x+Math.cos(a+.2)*r*1.25,y+Math.sin(a+.2)*r*1.25]];shards.append(svgEl('polygon',{points:pts.map(p=>p.join(',')).join(' '),fill:'#b6d1ce30',stroke:'#e2f1e499','stroke-width':1,opacity:.9*(1-age),transform:'translate('+(dx*95*u)+' '+((dy*65+100)*u)+') rotate('+((i%2?-1:1)*(9+i%6*8)*u)+' '+x+' '+y+')'}))}
}
function breachFragments(w,h,t){
 shards.replaceChildren();if(!$('glass-toggle').checked)return;
 const state=breachState(t),pieces=state.damage===3?fracture.pieces:state.damage===2?fracture.chips:[],age=state.damage===3?state.age3:state.age2;
 for(const piece of pieces){const p=shardPose(piece,age,w,h);if(!p)continue;const origin=glassPoint(piece.centroid,w,h);
 const vertices=piece.poly.map(v=>{const q=glassPoint(v,w,h);return [q.x-origin.x,q.y-origin.y].join(',')}).join(' ');
 shards.append(svgEl('polygon',{points:vertices,fill:'rgba(169,198,202,.22)',stroke:'rgba(220,240,241,.78)','stroke-width':.9,opacity:p.opacity,transform:'translate('+p.x+' '+p.y+') rotate('+p.angle+') scale('+p.scale+' '+Math.max(.2,p.scale*(.65+.35*Math.cos(age*12)))+')'}))
 }
}
function drawReach(w,h,t,enabled){
 rearReach.replaceChildren();frontReach.replaceChildren();freeMask.setAttribute('visibility',enabled?'visible':'hidden');
 if(!enabled)return;
 // The original body contains painted pixels under the free arm; rebuild the revealed torso
 // with a small adjacent source-texture patch clipped to the removed arm region.
 const raw=reachPose(w,h,Math.min(t,5.65)),p=currentMode==='finale'?gripPose(raw,t):raw,s=Math.min(w,h),pose=threePose(w,h,4.5);
 const defs=svgEl('defs',{}),clip=svgEl('clipPath',{id:'reach-torso-patch'});
 clip.append(svgEl('path',{d:'M739 465 Q760 461 765 493 L759 570 L755 610 L742 664 L730 700 L713 730 L695 730 L699 716 L702 700 L718 660 L739 575 L727 496 Q726 472 739 465Z',transform:'matrix('+[pose.s,0,0,pose.s,pose.x,pose.y].join(' ')+')'}));defs.append(clip);rearReach.append(defs);
 const patch=svgEl('g',{'clip-path':'url(#reach-torso-patch)'}),tex=svgEl('image',{href:art.getAttribute('src'),width:1170,height:1180,transform:'matrix('+[pose.s,0,0,pose.s,pose.x+95*pose.s,pose.y].join(' ')+')'});
 patch.append(tex);rearReach.append(patch);
 const layers=[rearReach,frontReach];
 for(const layer of layers)layer.setAttribute('viewBox','0 0 '+w+' '+h);
 function shade(layer,id,a,b){
  const d=layer.querySelector('defs')||layer.insertBefore(svgEl('defs',{}),layer.firstChild);
  const vx=b.x-a.x,vy=b.y-a.y,n=Math.hypot(vx,vy)||1,nx=-vy/n,ny=vx/n;
  const g=svgEl('linearGradient',{id,gradientUnits:'userSpaceOnUse',x1:a.x+nx*a.r,y1:a.y+ny*a.r,x2:a.x-nx*a.r,y2:a.y-ny*a.r});
  for(const [offset,color] of [[0,'#482410'],[.19,'#8b491e'],[.48,'#d39b57'],[.68,'#efbc79'],[1,'#815024']])g.append(svgEl('stop',{offset,'stop-color':color}));d.append(g);return 'url(#'+id+')';
 }
 function limb(part,index){
  const layer=part.front?frontReach:rearReach,A=p.project(part.a),B=p.project(part.b);
  A.r=Math.max(.65,part.ra*s*A.k);B.r=Math.max(.65,part.rb*s*B.k);
  const dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
  const color=shade(layer,'reach-grad-'+index,A,B);
  const poly=[{x:A.x+nx*A.r,y:A.y+ny*A.r},{x:B.x+nx*B.r,y:B.y+ny*B.r},{x:B.x-nx*B.r,y:B.y-ny*B.r},{x:A.x-nx*A.r,y:A.y-ny*A.r}];
  layer.append(svgEl('polygon',{points:poly.map(v=>v.x+','+v.y).join(' '),fill:color}));
  if(Math.abs(part.a.z)>.000001)layer.append(svgEl('circle',{cx:A.x,cy:A.y,r:A.r,fill:color}));
  if(Math.abs(part.b.z)>.000001)layer.append(svgEl('circle',{cx:B.x,cy:B.y,r:B.r,fill:color}));
  if(len>5)layer.append(svgEl('path',{d:'M'+(A.x-nx*A.r*.28)+' '+(A.y-ny*A.r*.28)+' L'+(B.x-nx*B.r*.28)+' '+(B.y-ny*B.r*.28),stroke:'#f1c18a','stroke-opacity':.23,'stroke-width':Math.max(.45,A.r*.17),fill:'none','stroke-linecap':'round'}));
 }
 let index=0;
 const segments=reachParts(p);
 for(const seg of segments.slice(0,2))for(const part of splitReachSegment(seg))limb(part,index++);
 // Palm is a depth-clipped polygon, not an enlarged flat cutout.
 for(const front of [false,true]){
  const poly=clipReachPolygon(p.palm,front);if(poly.length<3)continue;
  const layer=front?frontReach:rearReach,pts=poly.map(p.project),a=pts[0],b=pts[Math.floor(pts.length/2)];a.r=b.r=Math.max(3,s*p.handScale*.075);
  const color=shade(layer,'reach-palm-'+front,a,b);
  layer.append(svgEl('polygon',{points:pts.map(v=>v.x+','+v.y).join(' '),fill:color,stroke:'#ad743b','stroke-width':.6,'stroke-linejoin':'round'}));
 }
 for(const seg of segments.slice(2))for(const part of splitReachSegment(seg))limb(part,index++);
 if($('joint-toggle').checked){for(const [label,v] of [['FREE S',p.shoulder],['ELBOW',p.elbow],['WRIST',p.wrist]]){const q=p.project(v);debug.append(svgEl('circle',{cx:q.x,cy:q.y,r:4,fill:'none',stroke:'#e3b65b'}));const text=svgEl('text',{x:q.x+5,y:q.y-5,fill:'#fff','font-size':10});text.textContent=label+' z='+v.z.toFixed(2);debug.append(text)}}
}
const cover=$('hand-cover'),returned=$('return-card');
function renderPull(w,h,t){
 const active=currentMode==='finale',s=finaleFrame(active?t:0);
 const k=s.pull,anchorX=w*.51,anchorY=h*.54;
 const zoom=1+.62*k,dx=-w*.065*k,dy=h*.035*k;
 for(const el of [rig,rearReach,glass,shards]){el.style.transformOrigin=anchorX+'px '+anchorY+'px';el.style.transform=k?'translate('+dx+'px,'+dy+'px) scale('+zoom+')':''}
 // Foreground hand stays in camera space. Its silhouette and shadow swallow the image at grip.
 cover.style.opacity=String(s.cover);
 cover.style.transform='scale('+(1+.35*k)+')';
 returned.hidden=!(active&&s.ended);
}
function render(){
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 const s=currentMode==='finale'?(time<4.5?threeFrame(time):finaleFrame(time)):currentMode==='reach'?(time<4.5?threeFrame(time):reachFrame(time)):currentMode==='baseline'?sampleFrame(time):currentMode==='three'||currentMode==='breach'?threeFrame(time):planFrame(time);
 renderPull(w,h,time);
 slider.value=String(time);readout.textContent=time.toFixed(3)+' / '+length().toFixed(2)+' s';
 stage.dataset.mode=currentMode;stage.dataset.phase=s.phase;status.textContent=currentMode==='baseline'?'Baseline · '+s.phase:isThree()?s.label+' · hits '+s.damage+'/3':'Planned beat · '+s.phase+' · damage '+s.damage+'/3';
 $('hit-count').textContent=isThree()?s.damage+' / 3 contacts':currentMode==='baseline'?'Baseline comparison':'Timing reference';
 $('glass-toggle').disabled=currentMode==='three'||currentMode==='plan';
 $('damage-state').textContent=hasGlass()?['Intact glass','Local fracture','Expanded fracture','OPEN — glass removed'][s.damage]:currentMode==='three'?'Motion only':'Comparison / planning';
 $('plan-card').hidden=currentMode!=='plan';
 if(currentMode==='plan'){drawReach(w,h,time,false);debug.replaceChildren();shards.replaceChildren();glass.style.visibility='hidden';$('plan-damage').textContent=['Intact','Local cracks','Expanded cracks','Breach planned'][s.damage];$('plan-note').textContent=s.hole?'A hole is planned from this point. No actual breach rendering yet.':'Timing reference only. No new character animation yet.';return}
 rig.setAttribute('viewBox','0 0 '+w+' '+h);debug.setAttribute('viewBox','0 0 '+w+' '+h);shards.setAttribute('viewBox','0 0 '+w+' '+h);
 const p=isThree()?threePose(w,h,s.poseTime):returnPose(w,h,s.poseTime);
 body.setAttribute('transform','matrix('+[p.s,0,0,p.s,p.x,p.y].join(' ')+')');
 armNode.setAttribute('transform','matrix('+segmentMatrix(shoulder,grip,p.sh,p.grip,p.s).join(' ')+')');
 batNode.setAttribute('transform','matrix('+segmentMatrix(grip,tip,p.grip,p.tip,p.width).join(' ')+')');
 const broken=$('glass-toggle').checked&&(currentMode==='baseline'&&s.phase==='impact'||hasGlass()&&s.damage>0);
 glass.style.visibility=broken?'visible':'hidden';
 if(broken){const key=currentMode+':'+w+'x'+h+':'+s.damage;if(key!==glassKey){if(hasGlass())drawBreachGlass(glass,w,h,s.damage,fracture);else drawGlass(glass,w,h);glassKey=key}}
 if(currentMode==='baseline')fragments(w,h,time);else if(hasGlass())breachFragments(w,h,time);else shards.replaceChildren();joints(p,w,h);
 if(hasGlass()&&s.damage===3&&$('joint-toggle').checked){debug.append(svgEl('polygon',{points:fracture.hole.map(p=>{const q=glassPoint(p,w,h);return q.x+','+q.y}).join(' '),stroke:'#59e0c5','stroke-width':1.3,'stroke-dasharray':'4 4',fill:'none'}))}
 drawReach(w,h,time,(currentMode==='reach'||currentMode==='finale')&&time>=4.5&&s.phase!=='black'&&s.phase!=='returned');
 $('audio-toggle').disabled=currentMode!=='finale';
}

// Finale-local synthesis. In production the same cue design can use the already
// unlocked shared context via an injected reference; lab never imports or edits it.
let labContext=null,labBus=null,labNodes=new Set(),completedRuns=0,completionSent=false,playedCues=new Set();
function haltAudio(){
 for(const n of labNodes){try{n.stop()}catch{}try{n.disconnect()}catch{}}
 labNodes.clear();if(labBus){try{labBus.disconnect()}catch{}labBus=null}
}
function unlockLabAudio(){
 if(currentMode!=='finale'||!$('audio-toggle').checked)return;
 try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  if(!labContext||labContext.state==='closed')labContext=new A();
  if(!labBus){labBus=labContext.createGain();labBus.gain.value=.60;labBus.connect(labContext.destination)}
  labContext.resume().then(()=>{$('audio-status').textContent=labContext.state==='running'?'Preview audio ready':'Preview audio locked'}).catch(()=>{$('audio-status').textContent='Preview audio unavailable'});
 }catch{$('audio-status').textContent='Preview audio unavailable'}
}
function cueSound(cue){
 if(!$('audio-toggle').checked||!labBus||labContext?.state!=='running')return;
 const c=labContext,t=c.currentTime,k=cue.strength,shatter=cue.kind==='shatter',pull=cue.kind==='pull';
 function track(n,chain){labNodes.add(n);n.onended=()=>{labNodes.delete(n);for(const a of [n,...chain])try{a.disconnect()}catch{}}}
 try{
  const dur=pull?.36:shatter?.46:.23;
  const buffer=c.createBuffer(1,Math.ceil(c.sampleRate*dur),c.sampleRate),a=buffer.getChannelData(0);
  let low=0,seed=3571+Math.round(cue.at*100);const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<a.length;i++){const q=i/a.length,white=rand()*2-1;low=.86*low+.14*white;a[i]=pull?low*Math.sin(q*Math.PI)*.65:(white*(shatter?.62:.36)+low*.55)*Math.exp(-q*(shatter?6:10))*(shatter?(1+.22*Math.sin(q*117)):1)}
  const n=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain();n.buffer=buffer;filter.type=pull?'bandpass':'highpass';filter.frequency.value=pull?430:shatter?1700:930;g.gain.value=k*(pull?.20:shatter?.34:.24);
  n.connect(filter);filter.connect(g);g.connect(labBus);track(n,[filter,g]);n.start(t);
  if(!pull){const o=c.createOscillator(),gain=c.createGain();o.type='sine';o.frequency.setValueAtTime(shatter?128:110,t);o.frequency.exponentialRampToValueAtTime(40,t+.15);gain.gain.setValueAtTime(.40*k,t);gain.gain.exponentialRampToValueAtTime(.001,t+.19);o.connect(gain);gain.connect(labBus);track(o,[gain]);o.start(t);o.stop(t+.2)}
 }catch{$('audio-status').textContent='Cue playback failed'}
}
function dispatchCues(a,b){
 if(currentMode!=='finale')return;
 for(const cue of crossedCues(a,b)){if(playedCues.has(cue.id))continue;playedCues.add(cue.id);cueSound(cue)}
 $('cue-status').textContent=playedCues.size+' / 4 cues crossed';
}
function resetPreviewRun(){
 playedCues.clear();completionSent=false;$('cue-status').textContent='0 / 4 cues crossed';$('return-count').textContent='Lab returns: '+completedRuns;
}
function completePreview(){
 if(currentMode!=='finale'||completionSent)return;completionSent=true;completedRuns++;$('return-count').textContent='Lab returns: '+completedRuns;
 // Lab displays an explicit return state. No session writes or real navigation.
 stage.dispatchEvent(new CustomEvent('rot67-lab-return',{detail:{time:6.5}}));
}
$('audio-toggle').onchange=()=>{if($('audio-toggle').checked)unlockLabAudio();else{haltAudio();$('audio-status').textContent='Preview muted'}};
addEventListener('pagehide',()=>{haltAudio();if(labContext)labContext.close().catch(()=>{});labContext=null});

function pause(){playing=false;cancelAnimationFrame(raf);raf=0;last=0;play.textContent='Play';haltAudio()}
function seek(t){pause();time=clamp(t,0,length());resetPreviewRun();if(currentMode==='finale')for(const c of cueSheet)if(c.at<=time)playedCues.add(c.id);$('cue-status').textContent=playedCues.size+' / 4 cues crossed (seek)';completionSent=time>=6.5;render()}
function tick(now){raf=0;if(!playing)return;const prev=time;if(last)time=Math.min(length(),time+Math.min(.1,(now-last)/1000)*Number(speed.value));last=now;dispatchCues(prev,time);render();if(time>=length()){completePreview();pause();return}raf=requestAnimationFrame(tick)}
function start(){if(playing)return;if(time>=length()){time=0;resetPreviewRun()}unlockLabAudio();playing=true;last=0;play.textContent='Pause';raf=requestAnimationFrame(tick)}
function marks(){
 const entries=currentMode==='finale'?[[0,'Start'],[.9,'Hit 1'],[2.1,'Hit 2'],[3.4,'Hit 3'],[4.5,'Raise hand'],[5.13,'Crossing'],[5.65,'Grip begins'],[5.89,'Pull'],[6.15,'Occlusion'],[6.25,'Black'],[6.5,'Return']]:currentMode==='reach'?[[0,'Start'],[.9,'Hit 1'],[2.1,'Hit 2'],[3.4,'Hit 3'],[4.5,'Raise hand'],[4.88,'Approach'],[5.13,'Crossing'],[5.25,'Wrist through'],[5.65,'Reach']]:currentMode==='baseline'?[[0,'Start'],[.23,'Arrival'],[.65,'Raised'],[.91,'Contact'],[1.20,'Recoil'],[1.44,'Blackout']]:currentMode==='three'||currentMode==='breach'?[[0,'Start'],[.31,'Arrival'],[.77,'Raise 1'],[.9,'Hit 1'],[1.45,'Pause 1'],[1.96,'Raise 2'],[2.1,'Hit 2'],[2.68,'Pause 2'],[3.23,'Raise 3'],[3.4,'Hit 3'],[3.65,'Falling glass'],[3.88,'Recovery'],[4.5,'Final hold']]:[[0,'Start'],[.9,'Hit 1'],[2.1,'Hit 2'],[3.4,'Hit 3'],[4.5,'Reach'],[5.65,'Grip'],[6.25,'Dark']];
 $('marks').replaceChildren();for(const [t,label] of entries){const b=document.createElement('button');b.type='button';b.textContent=label+' · '+t.toFixed(2);b.onclick=()=>seek(t);$('marks').append(b)}
}
mode.onchange=()=>{pause();currentMode=mode.value;slider.max=length();time=0;resetPreviewRun();marks();render()};
play.onclick=()=>playing?pause():start();$('replay').onclick=()=>{seek(0);start()};$('prev').onclick=()=>seek(time-1/60);$('next').onclick=()=>seek(time+1/60);
slider.oninput=()=>seek(Number(slider.value));$('joint-toggle').onchange=render;$('glass-toggle').onchange=render;
$('viewport').onchange=e=>{stage.dataset.viewport=e.target.value;render()};
addEventListener('keydown',e=>{if(e.key==='Escape')pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('pagehide',pause);
if('ResizeObserver'in window)new ResizeObserver(()=>{glassKey='';render()}).observe(stage);else addEventListener('resize',()=>{glassKey='';render()});
slider.max=length();mode.value=currentMode;marks();render();
