import {EVENTS,CONTACT} from './three-strike-mechanics.mjs';
import {fractureAt} from './organic-fracture-model.mjs';
export const BREAK_TIME=EVENTS[2].time;
// The breach boundary follows the uneven directions of the existing seven main cracks.
// Local pane coordinates are fractions of the shorter visible pane dimension, +y down.
export const boundary=Object.freeze([
 [ .004,-.278],[ .067,-.234],[ .095,-.262],[ .148,-.160],
 [ .224,-.134],[ .209,-.073],[ .294,-.014],[ .244,.060],
 [ .268,.126],[ .185,.157],[ .153,.240],[ .067,.211],
 [ .015,.307],[-.077,.264],[-.107,.204],[-.193,.231],
 [-.184,.139],[-.258,.100],[-.230,.034],[-.280,-.039],
 [-.216,-.091],[-.179,-.162],[-.133,-.139],[-.096,-.242],
 [-.036,-.219]
].map(p=>Object.freeze(p)));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0))/2;
export const apertureArea=area(boundary);
let seed=6703981;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pieces=[];
function piece(points,i){
 const c=[points.reduce((s,p)=>s+p[0],0)/points.length,points.reduce((s,p)=>s+p[1],0)/points.length];
 const ang=Math.atan2(c[1],c[0])+(rand()-.5)*.85,vel=.24+rand()*.66;
 pieces.push({id:'shard-'+i,points,center:c,v:[Math.cos(ang)*vel,Math.sin(ang)*vel-.12,.20+rand()*.51],spin:[(rand()-.5)*17,(rand()-.5)*17,(rand()-.5)*12],gravity:1.65+rand()*1.05,life:.56+rand()*.38,glint:rand(),area:area(points)});
}
// Fan partition: every piece comes from the material that was actually removed.
// Uneven interior divisions create narrow slivers and a mix of larger plates, not confetti.
const inner=boundary.map(p=>blend([0,0],p,.28+rand()*.37));
for(let i=0;i<boundary.length;i++){
 const j=(i+1)%boundary.length,a=boundary[i],b=boundary[j],u=inner[i],v=inner[j];
 piece([[0,0],u,v],pieces.length);
 if(i%3===1){const k=blend(a,b,.30+rand()*.40);piece([u,a,k],pieces.length);piece([u,k,v],pieces.length);piece([v,k,b],pieces.length)}
 else{piece([u,a,b],pieces.length);piece([u,b,v],pieces.length)}
}
export {pieces};
export const removedArea=pieces.reduce((s,p)=>s+p.area,0);
export function contains(point){
 let inside=false;for(let i=0,j=boundary.length-1;i<boundary.length;j=i++){const a=boundary[i],b=boundary[j];if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside;
}
function rot(x,y,z,rx,ry,rz){
 let c=Math.cos(rx),s=Math.sin(rx);[y,z]=[y*c-z*s,y*s+z*c];
 c=Math.cos(ry);s=Math.sin(ry);[x,z]=[x*c+z*s,-x*s+z*c];
 c=Math.cos(rz);s=Math.sin(rz);[x,y]=[x*c-y*s,x*s+y*c];
 return [x,y,z]
}
export function breachAt(t){
 const approved=fractureAt(t),age=t-BREAK_TIME,open=age>=0;
 if(!open)return {...approved,hole:false,boundary:[],shards:[],age,area:0};
 const shards=pieces.flatMap(p=>{
  if(age>=p.life)return [];
  const [cx,cy]=p.center,[vx,vy,vz]=p.v;
  const pos=[cx+vx*age,cy+vy*age+.5*p.gravity*age*age,vz*age];
  const vertices=p.points.map(q=>{const v=rot(q[0]-cx,q[1]-cy,0,...p.spin.map(s=>s*age));return v.map((x,i)=>x+pos[i])});
  const fade=clamp((p.life-age)/.16,0,1),appearance=clamp(age/.018,0,1);
  return [{...p,vertices,position:pos,opacity:fade*appearance,age}];
 });
 return {...approved,hole:true,boundary,shards,age,area:apertureArea};
}
