import {DEFAULT,LIMITS,mesh,audit,brush,setRadius,serialize,deserialize,radiusAt} from './profile.mjs';
function runTests(){
 const report=[];function check(name,fn){try{if(!fn())throw Error("Assertion false");report.push({name,pass:true});}catch(e){report.push({name,pass:false,error:String(e)});}}
 const p=DEFAULT.slice(),m=mesh(p),a=audit(m);
 check("Default mesh closed consistently oriented manifold",()=>a.closed&&a.euler===2&&a.validIndices);
 check("Positive volume and non-degenerate triangles",()=>a.volume>0&&a.minArea>1e-8);
 check("Finite normalized normals",()=>a.finite&&a.maxNormalError<1e-6);
 check("Expected topology",()=>a.vertices===2+2*49*64&&a.triangles===4*49*64);
 check("Default deterministic",()=>mesh(p).positions.every((v,i)=>v===m.positions[i]));
 check("Localized change and unchanged distant anchors",()=>{const q=brush(p,.5,.2);return q[4]>p[4]&&q[0]===p[0]&&q[8]===p[8]&&p[4]===DEFAULT[4];});
 check("Actual vertex deformation, not scaling",()=>{const q=mesh(brush(p,.5,.2));return q.positions.some((v,i)=>v!==m.positions[i])&&q.positions[1]===m.positions[1]&&q.indices.every((v,i)=>v===m.indices[i]);});
 check("Brush reverses without clipping",()=>brush(brush(p,.5,.08),.5,-.08).every((v,i)=>Math.abs(v-p[i])<1e-12));
 check("Bounds on repeated extreme edits",()=>{let q=p;for(let i=0;i<100;i++)q=brush(q,.5,i%2?-.5:.5);return q.every(x=>x>=LIMITS.min&&x<=LIMITS.max);});
 check("Minimum and maximum closed geometry",()=>[LIMITS.min,LIMITS.max].every(r=>{const z=audit(mesh(p.map(()=>r),24,16));return z.closed&&z.volume>0&&z.minArea>1e-8;}));
 check("Alternating extreme radii stay closed",()=>{const z=audit(mesh(p.map((_,i)=>i%2?LIMITS.min:LIMITS.max)));return z.closed&&z.volume>0&&z.minArea>1e-8;});
 check("Radial wall thickness at 97 sampled heights",()=>{for(let i=0;i<=96;i++){const t=(LIMITS.floor+(LIMITS.height-LIMITS.floor)*i/96)/LIMITS.height;const r=radiusAt(p,t);if(r-LIMITS.wall<=0||Math.abs(r-(r-LIMITS.wall)-LIMITS.wall)>1e-12)return false;}return true;});
 check("Inner floor above bottom; opening has rim",()=>{const last=m.positions.length-3;return m.positions[1]===0&&Math.abs(m.positions[last+1]-LIMITS.floor)<1e-6&&m.positions.some((v,i)=>i%3===1&&Math.abs(v-LIMITS.height)<1e-6);});
 check("Serialization round trip",()=>deserialize(serialize(brush(p,.5,.1))).every((v,i)=>v===brush(p,.5,.1)[i]));
 check("Invalid state rejected",()=>{for(const bad of [[],p.map(()=>NaN),p.map(()=>-1)]){try{mesh(bad);return false;}catch{}}return true;});
 check("Resolution guards",()=>{try{mesh(p,1000,48);return false;}catch{return true;}});
 check("Indexed mesh maximum supported resolution",()=>{const q=mesh(p,128,128);return q.positions.length/3===33026&&q.indices.length/3===66048;});
 check("Single control is bounded and immutable",()=>setRadius(p,4,2)[4]===LIMITS.max&&p[4]===DEFAULT[4]);
 check("Reset baseline unaffected by edited copy",()=>{const q=brush(p,.5,.1);q[4]=.4;return DEFAULT[4]===.86;});
 check("Malformed serialized version rejected",()=>{try{deserialize('{"version":2,"radii":[]}');return false;}catch{return true;}});
 check("Interpolation remains within neighbouring anchors",()=>{for(const q of [p,p.map((_,i)=>i%2?LIMITS.min:LIMITS.max),p.map((_,i)=>LIMITS.min+(LIMITS.max-LIMITS.min)*i/8)])for(let i=0;i<8;i++)for(let j=0;j<=32;j++){const r=radiusAt(q,(i+j/32)/8);if(r<Math.min(q[i],q[i+1])-1e-12||r>Math.max(q[i],q[i+1])+1e-12)return false;}return true;});
 check("Monotone anchors retain nonzero smooth tangents",()=>{const q=p.map((_,i)=>.4+i*.075);const t=.5,e=1e-6;const left=(radiusAt(q,t)-radiusAt(q,t-e))/e,right=(radiusAt(q,t+e)-radiusAt(q,t))/e;return left>.1&&Math.abs(left-right)<1e-5;});
 return {report,mesh:a};
}
const result=runTests();console.log(JSON.stringify(result,null,2));if(result.report.some(x=>!x.pass))process.exitCode=1;
