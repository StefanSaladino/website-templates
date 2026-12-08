import {EVENTS,CONTACT} from './three-strike-mechanics.mjs';
export const center=Object.freeze([...CONTACT]);
const clamp01=x=>Math.max(0,Math.min(1,x)),tau=Math.PI*2;
const N=9,angles=[-1.57,-.91,-.31,.36,1.04,1.69,2.38,2.95,3.76];
const radii=[[.016,.023,.019,.024,.021,.017,.025,.020,.018],[.045,.065,.048,.076,.061,.053,.069,.043,.058],[.126,.173,.147,.184,.155,.138,.170,.119,.149],[.263,.306,.289,.345,.286,.325,.298,.268,.312],[.48,.42,.48,.51,.47,.49,.45,.42,.51],[.64,.56,.60,.64,.62,.60,.59,.55,.63]];
const jitter=[0,.09,-.065,.052,-.077,.035,-.048,.072,-.06];
export const rings=radii.map((r,k)=>r.map((v,i)=>[Math.cos(angles[i]+jitter[(i+k)%N]*(k?1:.4))*v,Math.sin(angles[i]+jitter[(i+k)%N]*(k?1:.4))*v]));
const origin=[0,0],paths=[],facets=[];
function path(id,p,stage,delay,duration,width){paths.push({id,p,stage,delay,duration,width});}
function facet(id,p,stage,delay,i){facets.push({id,p,stage,delay,shift:[Math.sin(i*2.39996)*(.28+((i*7)%5)*.12),Math.cos(i*1.93)*(.26+((i*3)%5)*.13)],shade:((i*11)%7-3)/3});}
for(let i=0;i<N;i++){
 const j=(i+1)%N, widths=[2.75,1.85,2.4,1.65,2.65,1.45,2.25,1.8,2.10];
 path('r0-'+i,[origin,rings[0][i],rings[1][i],rings[2][i]],0,0,.065+i*.004,widths[i]);
 path('c0-'+i,[rings[0][i],rings[0][j]],0,.021+i*.003,.045,.98+(i%3)*.18);
 if(i%3!==1)path('c1-'+i,[rings[1][i],rings[1][j]],0,.047+i*.003,.058,.76+(i%4)*.12);
 path('r1-'+i,[rings[2][i],rings[3][i],rings[4][i]],1,.003+i*.004,.12+i*.006,widths[i]*.83);
 path('c2-'+i,[rings[2][i],rings[2][j]],1,.065+i*.005,.065,1.25+(i%3)*.2);
 if(i%3!==0)path('c3-'+i,[rings[3][i],rings[3][j]],1,.13+i*.004,.065,.95+(i%3)*.13);
 const p=rings[3][i],q=rings[4][j],middle=[p[0]*.58+q[0]*.42,p[1]*.58+q[1]*.42];
 path('branch-'+i,[p,middle,q],1,.085+i*.006,.095,1.03+(i%3)*.18);
 path('r2-'+i,[rings[4][i],rings[5][i]],2,.01+i*.006,.12,.90+(i%4)*.12);
 if(i%2===0)path('c4-'+i,[rings[4][i],rings[4][j]],2,.08+i*.005,.09,.85);
 facet('core-'+i,[origin,rings[0][i],rings[0][j]],0,.09,i);
 if(i%3!==1)facet('chip-'+i,[rings[0][i],rings[1][i],rings[1][j],rings[0][j]],0,.13,i+9);
 facet('inner-'+i,[rings[1][i],rings[2][i],rings[2][j],rings[1][j]],1,.15,i+18);
 if(i%3!==0)facet('outer-'+i,[rings[2][i],rings[3][i],rings[3][j],rings[2][j]],1,.23,i+27);
 facet('split-'+i,[rings[3][i],rings[4][j],rings[3][j]],2,.23,i+36);
}
export {paths,facets};
export function reveal(p,f){let n=p.slice(1).map((q,i)=>Math.hypot(q[0]-p[i][0],q[1]-p[i][1])),left=n.reduce((a,b)=>a+b,0)*clamp01(f),out=[p[0]];for(let i=0;i<n.length&&left>0;i++){if(left>=n[i]){out.push(p[i+1]);left-=n[i]}else{const t=left/n[i];out.push(p[i].map((v,k)=>v+(p[i+1][k]-v)*t));break}}return out;}
export function fractureAt(t){
 const stage=EVENTS.filter(e=>t>=e.time).length;
 const visible=paths.flatMap(p=>{const age=t-EVENTS[p.stage].time-p.delay;if(age<=0)return [];const points=reveal(p.p,age/p.duration);return points.length>1?[{...p,points}]:[]});
 const faces=facets.filter(f=>t>=EVENTS[f.stage].time+f.delay);
 const age=stage?t-EVENTS[stage-1].time:1;
 const pulse=stage&&age<.12?Math.exp(-age*38)*Math.sin(Math.PI*Math.min(1,age/.065))**2:0;
 return {stage,visible,faces,center,core:stage?Math.min(1,(t-EVENTS[0].time)/.022+.28):0,pulse,hole:false};
}
