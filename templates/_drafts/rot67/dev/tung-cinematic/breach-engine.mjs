function buildBreach(first,second){
 let seed=0x67b060b;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},range=(a,b)=>a+(b-a)*rnd();
 const targets=[.23,.19,.23,.16,.22,.25,.15,.25,.20,.14],primary=first.lines.filter(f=>f.kind==="primary");
 const area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0)/2;
 const centroid=p=>{const k=6*area(p);return p.reduce((v,a,i)=>{const b=p[(i+1)%p.length],d=a[0]*b[1]-a[1]*b[0];return [v[0]+(a[0]+b[0])*d/k,v[1]+(a[1]+b[1])*d/k]},[0,0])};
 const radial=primary.map((p,i)=>{const e=second.lines.find(f=>f.id==="second-tip-"+i),all=p.pts.concat(e.pts.slice(1)),k=all.reduce((best,q,j)=>Math.abs(Math.hypot(...q)-targets[i])<Math.abs(Math.hypot(...all[best])-targets[i])?j:best,0);return all.slice(0,k+1)});
 const outer=radial.map((r,i)=>{const p=r.at(-1),q=radial[(i+1)%radial.length].at(-1),dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy),n=[dy/l,-dx/l],pts=[p];for(const t of [.20,.43,.68,.84]){const jitter=range(-.014,.014);pts.push([p[0]+dx*t+n[0]*jitter,p[1]+dy*t+n[1]*jitter])}return [...pts,q]});
 const fragments=[],crosses=[],edges=[];
 function add(i,kind,poly,start){const c=centroid(poly),m=Math.hypot(...c),u=m>0?c.map(v=>v/m):[0,0],size=Math.sqrt(area(poly)),speed=range(.14,.38);const id="sector-"+i+"-"+kind;fragments.push({id,sector:i,kind,poly,c,area:area(poly),start,v:[u[0]*speed+range(-.08,.08),u[1]*speed*.5+range(-.09,.08)],z:range(.23,.52),spin:range(2.4,5.1)*(i%2?1:-1),tilt:range(3.1,5.6)*(i%3?1:-1),axis:range(0,Math.PI),light:range(.28,.72),size});return id}
 for(let i=0;i<radial.length;i++){const j=(i+1)%radial.length,A=radial[i],B=radial[j],rim=outer[i],cross=first.lines.find(f=>f.id==="cross-"+i),delay=[.026,.043,.070,.090,.060,.038,.067,.100,.080,.045][i];
 let outerId,innerId=null;
 if(cross){const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1],ai=A.findIndex(p=>eq(p,cross.pts[0])),bi=B.findIndex(p=>eq(p,cross.pts.at(-1)));if(ai<1||bi<1)throw Error("cross anchor");const inner=A.slice(0,ai+1).concat(cross.pts.slice(1),B.slice(1,bi).reverse());const shell=A.slice(ai).concat(rim.slice(1),B.slice(bi,-1).reverse(),cross.pts.slice(0,-1).reverse().slice(0,-1));innerId=add(i,"inner",inner,delay);outerId=add(i,"outer",shell,delay+.038+range(0,.024));crosses.push({i,pts:cross.pts,innerId,outerId,ai,bi});edges.push({kind:"cross",pts:cross.pts,a:innerId,b:outerId})}
 else outerId=add(i,"whole",A.concat(rim.slice(1),B.slice(1,-1).reverse()),delay+.022);
 edges.push({kind:"rim",pts:rim,a:outerId,b:null});
 }
 const owner=(sector,k)=>{const cr=crosses.find(x=>x.i===sector);if(!cr)return "sector-"+sector+"-whole";const cut=k.side==="a"?cr.ai:cr.bi;return k.index<cut?cr.innerId:cr.outerId};
 for(let i=0;i<radial.length;i++){const prev=(i+radial.length-1)%radial.length,R=radial[i];for(let k=0;k<R.length-1;k++)edges.push({kind:"radial",pts:R.slice(k,k+2),a:owner(i,{side:"a",index:k}),b:owner(prev,{side:"b",index:k})})}
 const outline=outer.flatMap(p=>p.slice(0,-1));return {radial,outer,outline,fragments,edges,crosses,area:area(outline),seed:0x67b060b,impact:6.18,end:7.24,gravity:5.6};
}

function breachState(time,spec){
 const age=time-spec.impact,detached=spec.fragments.filter(f=>age>=f.start),ids=new Set(detached.map(f=>f.id)),all=detached.length===spec.fragments.length,byId=new Map(spec.fragments.map(f=>[f.id,f]));
 const exposed=spec.edges.filter(e=>ids.has(e.a)!==ids.has(e.b));
 const forming=age<=0?[]:spec.edges.filter(e=>e.kind==="rim"&&!ids.has(e.a)).map(e=>({...e,fraction:Math.max(0,Math.min(1,age/byId.get(e.a).start))}));
 const pieces=detached.map(f=>{const t=age-f.start,z=Math.min(.42,f.z*t),scale=1/(1-z),tilt=Math.cos(f.tilt*t),a=f.axis,co=Math.cos(a),si=Math.sin(a),r=f.spin*t,rc=Math.cos(r),rs=Math.sin(r),m00=co*co+tilt*si*si,m01=(1-tilt)*co*si,m11=si*si+tilt*co*co;
 const m=[scale*(rc*m00-rs*m01),scale*(rs*m00+rc*m01),scale*(rc*m01-rs*m11),scale*(rs*m01+rc*m11)];
 return {...f,t,p:[f.c[0]+f.v[0]*t*scale,f.c[1]+f.v[1]*t+.5*spec.gravity*t*t],m,glint:.18+.72*Math.pow(Math.abs(Math.sin(f.tilt*t+f.axis)),5)}});
 return {age,detached,all,exposed,forming,pieces};
}
export {buildBreach,breachState};
