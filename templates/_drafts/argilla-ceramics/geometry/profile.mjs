// ARGILLA A02 — deterministic illustrative vessel geometry. No dependencies.
export const DEFAULT=Object.freeze([0.58,0.64,0.82,0.91,0.86,0.68,0.49,0.51,0.56]);
export const LIMITS=Object.freeze({"min":0.36,"max":1.1,"height":2.2,"wall":0.085,"floor":0.14});
export function clamp(v,a,b){return Math.max(a,Math.min(b,v));}

export function validate(p){if(!Array.isArray(p)||p.length!==DEFAULT.length||p.some(v=>!Number.isFinite(v)||v<LIMITS.min||v>LIMITS.max))throw new RangeError("Invalid vessel profile");return p.slice();}

// Shape-preserving cubic Hermite interpolation. Adjacent slopes share a tangent;
// unlike per-segment smoothstep, ordinary monotone anchors do not force a ridge.
export function radiusAt(p,t){
 const u=clamp(t,0,1)*(p.length-1),i=Math.min(p.length-2,Math.floor(u)),x=u-i;
 const d=p[i+1]-p[i];
 const tangent=(j)=>{if(j===0)return p[1]-p[0];if(j===p.length-1)return p[j]-p[j-1];const a=p[j]-p[j-1],b=p[j+1]-p[j];return a*b<=0?0:2*a*b/(a+b);};
 const m0=tangent(i),m1=tangent(i+1),x2=x*x,x3=x2*x;
 const r=(2*x3-3*x2+1)*p[i]+(x3-2*x2+x)*m0+(-2*x3+3*x2)*p[i+1]+(x3-x2)*m1;
 return clamp(r,Math.min(p[i],p[i+1]),Math.max(p[i],p[i+1]));
}

export function brush(p,t,delta,width=.23){const v=validate(p);if(![t,delta,width].every(Number.isFinite)||width<=0||width>1)throw new RangeError("Invalid brush");t=clamp(t,0,1);delta=clamp(delta,-.5,.5);return v.map((r,i)=>{const d=Math.abs(i/(v.length-1)-t)/width;const w=d>=1?0:(1-d*d)**2;return clamp(r+delta*w,LIMITS.min,LIMITS.max);});}

export function setRadius(p,i,r){const v=validate(p);if(!Number.isInteger(i)||i<0||i>=v.length||!Number.isFinite(r))throw new RangeError("Invalid control");v[i]=clamp(r,LIMITS.min,LIMITS.max);return v;}

export function serialize(p){return JSON.stringify({version:1,radii:validate(p)});}

export function deserialize(s){const x=JSON.parse(s);if(x?.version!==1)throw new RangeError("Unsupported profile");return validate(x.radii);}

export function mesh(p,segments=64,steps=48){
 p=validate(p);if(!Number.isInteger(segments)||segments<12||segments>128||!Number.isInteger(steps)||steps<8||steps>128)throw new RangeError("Mesh resolution out of bounds");
 const {height:H,wall:W,floor:F}=LIMITS;
 const positions=[],indices=[],rings=[];
 const vertex=(x,y,z)=>{const i=positions.length/3;positions.push(x,y,z);return i;};
 const ring=(r,y)=>{const start=positions.length/3;for(let j=0;j<segments;j++){const a=j*2*Math.PI/segments;vertex(r*Math.cos(a),y,r*Math.sin(a));}rings.push(start);};
 const bottom=vertex(0,0,0);
 for(let i=0;i<=steps;i++){const t=i/steps;ring(radiusAt(p,t),t*H);}
 for(let i=steps;i>=0;i--){const y=F+(H-F)*i/steps;ring(radiusAt(p,y/H)-W,y);}
 const innerCenter=vertex(0,F,0);
 for(let j=0;j<segments;j++){const n=(j+1)%segments;indices.push(bottom,rings[0]+j,rings[0]+n);}
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){const n=(j+1)%segments,a=rings[i]+j,b=rings[i]+n,c=rings[i+1]+j,d=rings[i+1]+n;indices.push(a,c,b,b,c,d);}
 const end=rings.at(-1);for(let j=0;j<segments;j++)indices.push(end+j,innerCenter,end+(j+1)%segments);
 const normals=new Float64Array(positions.length);
 for(let i=0;i<indices.length;i+=3){const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;const ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2],vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2];const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const k of [a,b,c]){normals[k]+=nx;normals[k+1]+=ny;normals[k+2]+=nz;}}
 for(let i=0;i<normals.length;i+=3){const l=Math.hypot(normals[i],normals[i+1],normals[i+2]);if(l<=1e-12)throw Error("Degenerate normal");for(let j=0;j<3;j++)normals[i+j]/=l;}
 return {positions:new Float32Array(positions),normals:new Float32Array(normals),indices:new Uint32Array(indices),segments,steps};
}

export function audit(m){
 const {positions:p,indices:i,normals:n}=m;const edges=new Map();let volume=0,minArea=Infinity;
 for(let f=0;f<i.length;f+=3){const ids=[i[f],i[f+1],i[f+2]];const [a,b,c]=ids.map(k=>[p[k*3],p[k*3+1],p[k*3+2]]);const u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]);const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];minArea=Math.min(minArea,Math.hypot(...cross)/2);volume+=(a[0]*cross[0]+a[1]*cross[1]+a[2]*cross[2])/6;
 for(let j=0;j<3;j++){const x=ids[j],y=ids[(j+1)%3],key=Math.min(x,y)+":"+Math.max(x,y);const e=edges.get(key)||[0,0];e[0]++;e[1]+=x<y?1:-1;edges.set(key,e);}
 }
 let maxNormalError=0;for(let j=0;j<n.length;j+=3)maxNormalError=Math.max(maxNormalError,Math.abs(Math.hypot(n[j],n[j+1],n[j+2])-1));
 return {vertices:p.length/3,triangles:i.length/3,edges:edges.size,euler:p.length/3-edges.size+i.length/3,closed:[...edges.values()].every(e=>e[0]===2&&e[1]===0),volume,minArea,maxNormalError,finite:[...p,...n].every(Number.isFinite),validIndices:[...i].every(x=>x<p.length/3)};
}
