import {EVENTS,CONTACT} from './three-strike-mechanics.mjs';
export const center=Object.freeze([...CONTACT]);
const paths=[],facets=[],origin=[0,0],clamp01=x=>Math.max(0,Math.min(1,x));
let seed=192867;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function rough(a,b,n,amp){const d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d)||1,normal=[-d[1]/l,d[0]/l],out=[a];for(let i=1;i<n;i++){const t=(i+(rng()-.5)*.5)/n,p=mix(a,b,t),k=(rng()-.5)*amp*Math.sin(Math.PI*t);out.push(p.map((v,j)=>v+normal[j]*k))}out.push(b);return out}
function jagged(points,amp){return points.flatMap((p,i)=>i?rough(points[i-1],p,Math.max(2,Math.ceil(Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])/.025)),amp).slice(1):[p])}
function add(id,p,stage,delay,duration,width,kind='main'){const q={id,p,stage,delay,duration,width,kind};paths.push(q);return q}
function facet(id,p,stage,delay,strength=1){const a=rng()*Math.PI*2,m=(.45+rng()*.55)*strength;facets.push({id,p,stage,delay,shift:[Math.cos(a)*m,Math.sin(a)*m],shade:rng()*2-1})}
const routes=[
 [[.006,-.035],[.019,-.083],[.002,-.16],[.045,-.255],[.014,-.39],[.077,-.63]],
 [[.025,-.019],[.072,-.037],[.149,-.060],[.205,-.117],[.38,-.19],[.64,-.235]],
 [[.026,.006],[.075,.020],[.19,.061],[.28,.035],[.47,.10],[.70,.135]],
 [[.016,.028],[.039,.067],[.077,.123],[.14,.215],[.12,.38],[.19,.62]],
 [[-.009,.032],[-.017,.076],[-.055,.174],[-.084,.295],[-.14,.43],[-.19,.66]],
 [[-.033,.013],[-.091,.020],[-.18,.071],[-.285,.067],[-.47,.144],[-.66,.11]],
 [[-.021,-.018],[-.045,-.057],[-.124,-.119],[-.17,-.215],[-.27,-.36],[-.43,-.57]]
];
const trunks=[],extensions=[];
for(let i=0;i<routes.length;i++){
 const r=routes[i];trunks.push(add('trunk-'+i,jagged([origin,...r.slice(0,3)],.017),0,0,.058+i*.006,[2.35,1.7,1.25,1.85,2.1,1.7,1.35][i]));
 extensions.push(add('extend-'+i,jagged(r.slice(2,5),.043),1,.005+i*.004,.105+i*.009,[1.65,1.25,.9,1.35,1.4,1.15,1.0][i]));
 if(i!==2&&i!==5)add('late-'+i,jagged(r.slice(4),.055),2,.015+i*.005,.14,.72+i%3*.13,'fine');
}
function branch(id,parent,idx,stage,len,sign,delay,width){
 const p=parent.p[idx],prev=parent.p[idx-1]||origin,angle=Math.atan2(p[1]-prev[1],p[0]-prev[0])+sign*(.50+rng()*.67);
 const end=[p[0]+Math.cos(angle)*len,p[1]+Math.sin(angle)*len],mid=mix(p,end,.36);mid[0]+=(rng()-.5)*len*.25;mid[1]+=(rng()-.5)*len*.25;
 return add(id,jagged([p,mid,end],len*.16),stage,delay,.045+len*.26,width,'fine');
}
for(let i=0;i<trunks.length;i++){const q=trunks[i];branch('twig-a-'+i,q,Math.max(2,Math.floor(q.p.length*.45)),0,.045+rng()*.055,i%2?1:-1,.10+i*.007,.62+rng()*.45);if(i%3===0)branch('twig-b-'+i,q,q.p.length-2,0,.042,-1,.12,.58)}
for(let i=0;i<extensions.length;i++){
 const q=extensions[i];const p=branch('outer-a-'+i,q,Math.floor(q.p.length*.37),1,.095+rng()*.105,i%2?1:-1,.16+i*.007,.72+rng()*.32);
 if(i!==4)branch('outer-b-'+i,q,Math.floor(q.p.length*.70),1,.075+rng()*.13,i%2?-1:1,.18+i*.006,.55+rng()*.33);
 if(i%2===0)branch('hair-'+i,p,Math.max(2,p.p.length-2),2,.075,-1,.10,.43);
 for(const [j,k] of [[2,5],[6,9]])if(k<q.p.length){const u=q.p[j],v=q.p[k],d=[v[0]-u[0],v[1]-u[1]],m=mix(u,v,.56),w=.015+rng()*.027;facet('splinter-'+i+'-'+j,[...q.p.slice(j,k+1),[m[0]-d[1]*w/(Math.hypot(...d)||1),m[1]+d[0]*w/(Math.hypot(...d)||1)]],1,.25,.75)}
}
// Dense irregular clipped local Voronoi cells, not concentric rings.
function clip(poly,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,f=p=>(p[0]-mx)*dx+(p[1]-my)*dy,out=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],fp=f(p),fq=f(q);if(fp<=0)out.push(p);if((fp<=0)!==(fq<=0))out.push(mix(p,q,fp/(fp-fq)))}return out}
const perimeter=Array.from({length:18},(_,i)=>{const a=i*Math.PI*2/18,r=.046*(.71+rng()*.44);return [Math.cos(a)*r,Math.sin(a)*r]});
const seeds=Array.from({length:46},()=>{const a=rng()*Math.PI*2,r=.041*Math.sqrt(rng());return [Math.cos(a)*r,Math.sin(a)*r]});
for(let i=0;i<seeds.length;i++){let p=perimeter;for(let j=0;j<seeds.length&&p.length;j++)if(j!==i)p=clip(p,seeds[i],seeds[j]);if(p.length>=3)facet('crush-'+i,p,0,.020+rng()*.055,1)}
for(let i=0;i<5;i++){const q=trunks[i],p=q.p[2+i%3],s=.006+rng()*.010;facet('chip-'+i,[[p[0]-s,p[1]],[p[0]+s*.8,p[1]-s*.5],[p[0]+s*.42,p[1]+s],[p[0]-s*.35,p[1]+s*.4]],1,.07+i*.012,.85)}
for(let i=0;i<3;i++){const q=extensions[i],p=q.p[4],s=.008;facet('stress-'+i,[[p[0]-s,p[1]],[p[0]+s,p[1]],[p[0],p[1]+s]],2,.14+i*.02,.9)}
export {paths,facets};
export function reveal(p,f){let n=p.slice(1).map((q,i)=>Math.hypot(q[0]-p[i][0],q[1]-p[i][1])),left=n.reduce((a,b)=>a+b,0)*clamp01(f),out=[p[0]];for(let i=0;i<n.length&&left>0;i++){if(left>=n[i]){out.push(p[i+1]);left-=n[i]}else{out.push(mix(p[i],p[i+1],left/n[i]));break}}return out}
export function fractureAt(t){const stage=EVENTS.filter(e=>t>=e.time).length,visible=paths.flatMap(p=>{const age=t-EVENTS[p.stage].time-p.delay;if(age<=0)return [];const points=reveal(p.p,age/p.duration);return points.length>1?[{...p,points}]:[]}),faces=facets.filter(f=>t>=EVENTS[f.stage].time+f.delay),age=stage?t-EVENTS[stage-1].time:1,pulse=stage&&age<.10?Math.exp(-age*31)*Math.sin(Math.PI*Math.min(1,age/.062))**2:0;return {stage,visible,faces,center,core:stage?Math.min(1,.23+(t-EVENTS[0].time)/.035):0,pulse,hole:false}}
