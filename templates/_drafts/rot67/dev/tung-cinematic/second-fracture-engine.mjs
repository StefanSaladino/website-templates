function makePropagation(mesh){
 let seed=0x67d705b;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const range=(a,b)=>a+(b-a)*rnd(), length=p=>p.slice(1).reduce((s,q,i)=>s+Math.hypot(q[0]-p[i][0],q[1]-p[i][1]),0),lines=[],facets=[],chips=[];
 function add(id,kind,pts,start,width,light,parent,index){const l=length(pts),duration=.023+l*.57;const obj={id,kind,pts,start,duration,width,light,parent,index};lines.push(obj);return obj}
 function grow(anchor,angle,total,n,jitter){const pts=[anchor.slice()];let a=angle;const steps=Array.from({length:n},()=>range(.6,1.4)),sum=steps.reduce((s,v)=>s+v,0);for(let j=0;j<n;j++){a+=range(-jitter,jitter);const q=pts.at(-1),d=total*steps[j]/sum;pts.push([q[0]+Math.cos(a)*d,q[1]+Math.sin(a)*d])}return pts}
 const prim=mesh.lines.filter(f=>f.kind==="primary");
 for(let i=0;i<prim.length;i++){const f=prim[i],idx=f.pts.length-1,p=f.pts[idx],q=f.pts[idx-1],a=Math.atan2(p[1]-q[1],p[0]-q[0]),total=[.093,.048,.117,.062,.088,.106,.039,.109,.069,.052][i],start=.009+Math.hypot(...p)*.12+range(0,.009),ext=add("second-tip-"+i,"branch",grow(p,a,total,4+i%3,.22),start,f.width*.70,f.light*.90,f.id,idx);
 const k=2+i%2,at=ext.pts[k],arr=ext.start+ext.duration*length(ext.pts.slice(0,k+1))/length(ext.pts);
 add("second-fork-"+i,"branch",grow(at,a+(i%2?1:-1)*range(.62,1.13),range(.018,.049),3,.29),arr+.006,range(.37,.61),range(.42,.79),ext.id,k);
 const j=Math.max(2,idx-3),v=f.pts[j],u=f.pts[j-1],b=Math.atan2(v[1]-u[1],v[0]-u[0]);
 add("second-junction-"+i,"branch",grow(v,b+(i%2?-1:1)*range(.64,1.08),range(.020,.066),4,.30),.020+Math.hypot(...v)*.12+range(0,.012),range(.39,.72),range(.40,.86),f.id,j);
 }
 const existingBranches=mesh.lines.filter(f=>f.kind==="branch");
 for(let i=0;i<existingBranches.length;i+=3){const f=existingBranches[i],j=f.pts.length-1,p=f.pts[j],q=f.pts[j-1],a=Math.atan2(p[1]-q[1],p[0]-q[0]);add("second-branch-"+i,"branch",grow(p,a+range(-.38,.38),range(.012,.038),3,.33),.033+Math.hypot(...p)*.13,range(.30,.54),range(.42,.72),f.id,j)}
 const micros=mesh.lines.filter(f=>f.kind==="micro");
 for(let i=0;i<micros.length;i+=2){const f=micros[i],j=f.pts.length-1,p=f.pts[j],q=f.pts[j-1],a=Math.atan2(p[1]-q[1],p[0]-q[0]);add("second-micro-"+i,"micro",grow(p,a+range(-.8,.8),range(.004,.013),2,.45),.004+range(0,.034),range(.32,.57),range(.35,.77),f.id,j)}
 for(let i=0;i<12;i++){const a=range(0,2*Math.PI),r=range(.006,.023);facets.push({p:[Math.cos(a)*r,Math.sin(a)*r],s:range(.0008,.0026),a:range(0,Math.PI),light:range(.17,.49),start:range(.008,.063),duration:.025})}
 for(let i=0;i<9;i++){const a=range(0,2*Math.PI),r=range(.003,.012);chips.push({p:[Math.cos(a)*r,Math.sin(a)*r],v:[Math.cos(a)*range(.06,.17),Math.sin(a)*range(.045,.13)-.055],s:range(.0015,.0038),a:range(0,Math.PI),spin:range(-13,13),start:range(.012,.075),life:range(.23,.40),light:range(.42,.84)})}
 return {lines,facets,chips,end:Math.max(...lines.map(f=>f.start+f.duration),...facets.map(f=>f.start+f.duration)),seed:0x67d705b};
}

function propagatedPath(pts,fraction){if(fraction<=0)return [];if(fraction>=1)return pts;const lens=pts.slice(1).map((q,i)=>Math.hypot(q[0]-pts[i][0],q[1]-pts[i][1])),target=lens.reduce((a,b)=>a+b,0)*fraction;let used=0;const out=[pts[0]];for(let i=0;i<lens.length;i++){const l=lens[i];if(used+l<=target){out.push(pts[i+1]);used+=l;continue}const a=pts[i],b=pts[i+1],u=(target-used)/l;if(u>0)out.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);break}return out.length>1?out:[]}

function secondFractureState(time,impact,mesh){const age=time-impact,clamp=x=>Math.max(0,Math.min(1,x));if(age<=0)return {age,lines:[],core:[],dust:[],chips:[],flex:0};const lines=mesh.lines.map(f=>({...f,pts:propagatedPath(f.pts,clamp((age-f.start)/f.duration)),segments:f.pts.length-1})).filter(f=>f.pts.length>1),core=mesh.facets.map(f=>({...f,alpha:clamp((age-f.start)/f.duration)})).filter(f=>f.alpha>0),chips=mesh.chips.flatMap(f=>{const t=age-f.start;if(t<=0||t>=f.life)return [];const u=t/f.life;return [{...f,p:[f.p[0]+f.v[0]*t,f.p[1]+f.v[1]*t+.48*t*t],a:f.a+f.spin*t,alpha:f.light*Math.min(1,t/.018)*(1-u*u)}]});return {age,lines,core,dust:[],chips,flex:age<.19?Math.sin(Math.PI*clamp(age/.19))*Math.exp(-age*9):0}}
export {makePropagation,propagatedPath,secondFractureState};
