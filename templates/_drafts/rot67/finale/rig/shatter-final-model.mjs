import {EVENTS,CONTACT} from './three-strike-mechanics.mjs';
import {fractureAt} from './organic-fracture-model.mjs';
export const BREAK_TIME=EVENTS[2].time;
// Deliberately asymmetric window-glass failure: long upper-right shoulder, narrow left shelf,
// downward break-out and several irregular retained inward points. Clockwise pane coordinates.
export const boundary=Object.freeze([
 [.004,-.224],[.041,-.262],[.084,-.247],[.111,-.319],[.159,-.285],
 [.184,-.217],[.243,-.222],[.262,-.152],[.218,-.111],[.309,-.099],
 [.347,-.048],[.331,.012],[.381,.075],[.298,.104],[.280,.162],
 [.212,.157],[.225,.219],[.157,.254],[.118,.315],[.066,.306],
 [.035,.253],[-.025,.336],[-.081,.302],[-.102,.239],[-.169,.244],
 [-.159,.173],[-.231,.149],[-.213,.093],[-.273,.055],[-.248,-.015],
 [-.283,-.075],[-.205,-.095],[-.214,-.143],[-.147,-.151],
 [-.113,-.206],[-.063,-.174],[-.039,-.223]
].map(p=>Object.freeze(p)));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const signed=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0)/2;
const area=p=>Math.abs(signed(p));
export const apertureArea=area(boundary);
let seed=431669;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const n=boundary.length,origin=[0,0],rings=[boundary.map(p=>blend(origin,p,.24+rand()*.045)),boundary.map(p=>blend(origin,p,.47+rand()*.09)),boundary.map(p=>blend(origin,p,.73+rand()*.10)),boundary];
const pieces=[];
function piece(points,delay,band){
 if(signed(points)<0)points=[...points].reverse();
 const c=[points.reduce((s,p)=>s+p[0],0)/points.length,points.reduce((s,p)=>s+p[1],0)/points.length];
 const a=area(points),radius=Math.hypot(...c),ang=Math.atan2(c[1],c[0])+(rand()-.5)*.58;
 const small=a<.0008,vel=(.22+rand()*.42)*(small?1.13:.88);
 const rush=band>0&&pieces.length%17===4; // deterministic minority of near-camera fragments
 pieces.push({id:'piece-'+pieces.length,rush,points,center:c,delay,band,area:a,v:[Math.cos(ang)*vel,Math.sin(ang)*vel-.045-rand()*.08,.13+rand()*.24],spin:[(rand()-.5)*(small?18:11),(rand()-.5)*(small?20:13),(rand()-.5)*9],gravity:1.85+rand()*.65,life:.53+rand()*.34,glint:rand(),thickness:.0012+rand()*.0016});
}
for(let i=0;i<n;i++){
 const j=(i+1)%n,angle=Math.atan2(boundary[i][1],boundary[i][0]);
 // Center starts releasing exactly at contact. Outer cells lag, fastest down/right.
 piece([origin,rings[0][i],rings[0][j]],0,0);
 for(let k=1;k<rings.length;k++){
  const u=rings[k-1][i],v=rings[k-1][j],a=rings[k][i],b=rings[k][j];
  const directional=(1-Math.sin(angle+.5))*.008;
  const d=[0,.019,.055,.095][k]+directional+rand()*.013;
  // Shared diagonal, independently released triangles but adjacent rings preserve connectivity.
  if(i%2){piece([u,a,v],d,k);piece([v,a,b],d+.003+rand()*.008,k)}
  else{piece([u,a,b],d,k);piece([u,b,v],d+.003+rand()*.008,k)}
 }
}
export {pieces};
export const removedArea=pieces.reduce((s,p)=>s+p.area,0);
export const releaseEnd=Math.max(...pieces.map(p=>p.delay));
const edgeKey=(a,b)=>{const x=a.join(','),y=b.join(',');return x<y?x+'|'+y:y+'|'+x};
function exposedEdges(removed){
 const edges=new Map();for(const p of removed){for(let i=0;i<p.points.length;i++){const a=p.points[i],b=p.points[(i+1)%p.points.length],key=edgeKey(a,b);if(edges.has(key))edges.delete(key);else edges.set(key,{a,b,band:p.band,id:key});}}
 return [...edges.values()];
}
function rot(x,y,z,rx,ry,rz){let c=Math.cos(rx),s=Math.sin(rx);[y,z]=[y*c-z*s,y*s+z*c];c=Math.cos(ry);s=Math.sin(ry);[x,z]=[x*c+z*s,-x*s+z*c];c=Math.cos(rz);s=Math.sin(rz);[x,y]=[x*c-y*s,x*s+y*c];return [x,y,z]}
function containsPoly(p,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside}
export function contains(p){return containsPoly(p,boundary)}
export function breachAt(t){
 const approved=fractureAt(t),age=t-BREAK_TIME;
 if(age<0)return {...approved,hole:false,boundary:[],removed:[],edges:[],shards:[],age,area:0,complete:false};
 const released=pieces.filter(p=>age+1e-10>=p.delay),complete=age>=releaseEnd;
 const shards=released.flatMap(p=>{
  const dt=Math.max(0,age-p.delay);if(dt>=p.life)return [];
  const [cx,cy]=p.center,[vx,vy,vz]=p.v,accel=.043;
  // Smooth acceleration from rest, then ballistic flight with drag and gravity.
  const travel=dt-accel*(1-Math.exp(-dt/accel)),drag=(1-Math.exp(-1.25*travel))/1.25;
  const depth=p.rush?(.95+4.0*p.glint)*travel:vz*drag*1.65;
  const pos=[cx+vx*drag*(p.rush?.56:1),cy+vy*drag+.5*p.gravity*dt*dt,depth];
  const angles=p.spin.map(s=>s*travel*(p.rush?1.25:1));
  const vertices=p.points.map(q=>{const v=rot(q[0]-cx,q[1]-cy,0,...angles);return v.map((x,i)=>x+pos[i])});
  const normal=rot(0,0,1,...angles),fade=clamp((p.life-dt)/.12,0,1),appearance=clamp(dt/.013,0,1);
  return [{...p,vertices,normal,position:pos,opacity:fade*appearance,age:dt}];
 });
 return {...approved,hole:released.length>0,boundary:complete?boundary:[],removed:released,edges:exposedEdges(released),shards,age,area:released.reduce((s,p)=>s+p.area,0),complete};
}
