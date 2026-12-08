function scheduleFracture(mesh){
 const length=p=>p.slice(1).reduce((s,q,i)=>s+Math.hypot(q[0]-p[i][0],q[1]-p[i][1]),0);
 const primary=mesh.lines.filter(f=>f.kind==="primary").map((f,i)=>({...f,start:.002+(i%4)*.0015,duration:.028+length(f.pts)*.43}));
 function arrival(p){
  let earliest=Infinity;
  for(const f of primary){let l=0,total=length(f.pts);for(let i=0;i<f.pts.length;i++){if(i)l+=Math.hypot(f.pts[i][0]-f.pts[i-1][0],f.pts[i][1]-f.pts[i-1][1]);if(Math.hypot(p[0]-f.pts[i][0],p[1]-f.pts[i][1])<1e-8)earliest=Math.min(earliest,f.start+f.duration*l/total)}}
  return Number.isFinite(earliest)?earliest:.02+Math.hypot(...p)*.45;
 }
 const lines=mesh.lines.map(f=>{
  if(f.kind==="primary")return primary.find(p=>p.id===f.id);
  const l=length(f.pts);
  const start=f.kind==="branch"?arrival(f.pts[0])+.005:f.kind==="cross"?Math.max(arrival(f.pts[0]),arrival(f.pts.at(-1)))+.009:.001+Math.hypot(...f.pts[0])*.8;
  return {...f,start,duration:f.kind==="micro"?.013+l*.6:.019+l*.55};
 });
 const core=mesh.core.map((c,i)=>({...c,start:Math.hypot(...c.p)*1.15+(i%3)*.002,duration:.017}));
 const dust=mesh.dust.map((d,i)=>({...d,start:.023+Math.hypot(...d.p)*.67+(i%5)*.003,duration:.029}));
 return {lines,core,dust,end:Math.max(...lines.map(f=>f.start+f.duration),...core.map(f=>f.start+f.duration),...dust.map(f=>f.start+f.duration))};
}
function visiblePath(pts,fraction){
 if(fraction<=0)return [];
 if(fraction>=1)return pts;
 const lens=pts.slice(1).map((q,i)=>Math.hypot(q[0]-pts[i][0],q[1]-pts[i][1])),target=lens.reduce((a,b)=>a+b,0)*fraction;
 let used=0;const out=[pts[0]];
 for(let i=0;i<lens.length;i++){const l=lens[i];if(used+l<=target){out.push(pts[i+1]);used+=l;continue}const a=pts[i],b=pts[i+1],u=(target-used)/l;if(u>0)out.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);break}
 return out.length>1?out:[];
}
function firstFractureState(time,impact,schedule){
 const age=Number(time)-impact,clamp=u=>Math.max(0,Math.min(1,u));
 if(age<0)return {age,lines:[],core:[],dust:[],haze:0,flex:0,damage:0};
 const lines=schedule.lines.map(f=>({...f,pts:visiblePath(f.pts,clamp((age-f.start)/f.duration)),segments:f.pts.length-1})).filter(f=>f.pts.length>1);
 const core=schedule.core.map(c=>({...c,alpha:clamp((age-c.start)/c.duration)})).filter(c=>c.alpha>0);
 const dust=schedule.dust.map(c=>({...c,alpha:clamp((age-c.start)/c.duration)})).filter(c=>c.alpha>0);
 // Local transient reflection, no camera displacement, no moving crack network.
 const flex=age<.18?Math.sin(Math.PI*clamp(age/.18))*Math.exp(-age*15):0;
 return {age,lines,core,dust,haze:.11+.89*clamp(age/.046),flex,damage:1};
}
function fractureCenter(box,world,w,h){return [(world[0]-box[0])*w/box[2],(world[1]-box[1])*h/box[3]]}
function opticalGeometry(state,w,h,center){
 const size=Math.min(w,h),pixel=Math.max(.65,Math.min(1.6,size/520)),pt=p=>[center[0]+p[0]*size,center[1]+p[1]*size],fmt=x=>Number(x.toFixed(3)),xy=p=>p.map(fmt).join(" "),segment=(p,q)=>"M"+xy(p)+"L"+xy(q);
 const strokes=new Map(),ribbons=Array.from({length:4},()=>""),dirs=[[1,0],[0,1],[-1,0],[0,-1]];
 const addStroke=(d,color,width,alpha)=>{const k=[color,Math.max(.25,Math.round(width*8)/8),Math.round(alpha*24)/24].join("|");strokes.set(k,(strokes.get(k)||"")+d)};
 for(const f of state.lines)for(let j=0;j<f.pts.length-1;j++){
  const p=pt(f.pts[j]),q=pt(f.pts[j+1]),dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy);if(l<.05)continue;
  const nx=-dy/l,ny=dx/l,fade=1-.68*j/Math.max(1,f.segments),thick=pixel*f.width*fade,glint=Math.max(0,-nx*.65-ny*.76)*.72+.15;
  if(f.kind!=="micro"&&l>2*pixel){
   const z=Math.max(.7,thick*1.8),bucket=dirs.reduce((b,d,i)=>d[0]*nx+d[1]*ny>dirs[b][0]*nx+dirs[b][1]*ny?i:b,0);
   ribbons[bucket]+="M"+xy(p)+"L"+xy(q)+"L"+xy([q[0]+nx*z,q[1]+ny*z])+"L"+xy([p[0]+nx*z,p[1]+ny*z])+"Z";
  }
  addStroke(segment(p,q),"#081015",thick*1.5,.29+.18*f.light);
  const off=Math.max(.25,thick*.53);
  addStroke(segment([p[0]-nx*off,p[1]-ny*off],[q[0]-nx*off,q[1]-ny*off]),"#d9ecef",thick*.69,(.16+f.light*glint*.65)*fade);
  if(f.kind==="primary"&&f.light>.65&&j%3===0)addStroke(segment([p[0]+dx*.18,p[1]+dy*.18],[p[0]+dx*.49,p[1]+dy*.49]),"#f7f8f1",thick*.55,.34);
 }
 const paths=[...strokes].map(([k,d])=>{const [color,width,opacity]=k.split("|");return {d,color,width:Number(width),opacity:Number(opacity)}});
 const facets=state.core.map(c=>({x:pt(c.p)[0],y:pt(c.p)[1],s:c.s*size,a:c.a*180/Math.PI,opacity:c.alpha*c.light}));
 const dust=state.dust.map(c=>({x:pt(c.p)[0],y:pt(c.p)[1],r:Math.max(.3,c.r*size),opacity:c.alpha*c.light}));
 return {paths,ribbons,dirs,facets,dust,pixel};
}
export {scheduleFracture,visiblePath,firstFractureState,fractureCenter,opticalGeometry};
