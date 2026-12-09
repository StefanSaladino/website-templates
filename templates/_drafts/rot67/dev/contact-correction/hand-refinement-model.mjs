// R04a: dimensions are source-world units (100 original artwork pixels per unit).
// Right-side free hand of the original character, local +Y from wrist to fingertips, +Z palm.
const rad=x=>x*Math.PI/180, add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s);
const norm=a=>Math.hypot(...a);
export const POSES=Object.freeze({
 rest:{splay:.34,curl:[18,28,36,43],thumb:24,thumbYaw:[-43,-21,6],thumbBend:[15,27,39]},
 open:{splay:1,curl:[5,8,11,16],thumb:8,thumbYaw:[-64,-53,-39],thumbBend:[9,14,18]},
 grip:{splay:.17,curl:[69,79,86,91],thumb:56,thumbYaw:[-8,45,82],thumbBend:[36,53,45]}
});
export const DIGITS=Object.freeze([
 {id:'index',base:[-.225,.425,.005],lengths:[.234,.163,.126],radii:[.079,.069,.055,.041],spread:-12},
 {id:'middle',base:[-.075,.452,.006],lengths:[.263,.184,.137],radii:[.084,.073,.059,.044],spread:-3},
 {id:'ring',base:[.083,.429,.002],lengths:[.239,.164,.127],radii:[.077,.067,.052,.041],spread:6},
 {id:'little',base:[.224,.377,.012],lengths:[.180,.123,.101],radii:[.064,.055,.043,.032],spread:17}
]);
function direction(yaw,bend){return [Math.sin(yaw)*Math.cos(bend),Math.cos(yaw)*Math.cos(bend),Math.sin(bend)]}
export function pose(name){
 const p=POSES[name];if(!p)throw Error('Unknown pose '+name);
 const fingers=DIGITS.map((d,i)=>{
  const yaw=rad(d.spread*p.splay),curl=p.curl[i],angles=[curl*.49,curl*1.22,curl*1.74],points=[d.base];
  for(let j=0;j<3;j++)points.push(add(points[j],mul(direction(yaw,rad(angles[j])),d.lengths[j])));
  return {...d,points,angles};
 });
 const tb=[-.23,.135,.045],l=[.204,.165,.124],angles=p.thumbBend,points=[tb];
 for(let j=0;j<3;j++)points.push(add(points[j],mul(direction(rad(p.thumbYaw[j]),rad(angles[j])),l[j])));
 const thumb={id:'thumb',base:tb,points,lengths:l,radii:[.112,.092,.073,.047],angles};
 return {name,fingers:[...fingers,thumb],wrist:[0,0,0],palmWidth:.62};
}
export function validate(){
 let count=0,min=Infinity,max=0;
 const check=(v,msg)=>{count++;if(!v)throw Error(msg)};
 for(const name of Object.keys(POSES)){
  const p=pose(name);check(p.fingers.length===5,'five digits');
  for(const d of p.fingers){check(d.points.length===4,'three phalanges');for(let i=0;i<3;i++){const actual=norm(d.points[i+1].map((v,j)=>v-d.points[i][j]));min=Math.min(min,actual);max=Math.max(max,Math.abs(actual-d.lengths[i]));check(Math.abs(actual-d.lengths[i])<1e-9,'rigid bone');check(d.radii[i]>d.radii[i+1],'taper');check(d.points[i].every(Number.isFinite),'finite')}}
  const tip=p.fingers[0].points[3],thumb=p.fingers[4].points[3];check(name!=='grip'||tip[2]>.28,'curl toward palm');check(name!=='grip'||thumb[0]>-.12&&thumb[2]>.25,'thumb opposes across palm');check(name!=='open'||thumb[0]<-.5,'thumb opens');
 }
 return {checks:count,maxBoneError:max,minBoneLength:min};
}
