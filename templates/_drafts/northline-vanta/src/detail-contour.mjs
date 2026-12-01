// Trace the alpha boundary of each actual photograph, including internal
// holes and individual strap components. No guessed silhouette or RGB redraw.
function distance(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return (p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dy)**2;}
function simplify(points,tolerance){const keep=new Uint8Array(points.length),stack=[[0,points.length-1]];keep[0]=keep[points.length-1]=1;while(stack.length){const [a,b]=stack.pop();let best=tolerance*tolerance,k=-1;for(let i=a+1;i<b;i++){const v=distance(points[i],points[a],points[b]);if(v>best){best=v;k=i;}}if(k>=0){keep[k]=1;stack.push([a,k],[k,b]);}}return points.filter((p,i)=>keep[i]);}
function reduceLoop(points,tolerance){let far=1,best=0;for(let i=1;i<points.length;i++){const v=(points[i][0]-points[0][0])**2+(points[i][1]-points[0][1])**2;if(v>best){far=i;best=v;}}const p=simplify(points.slice(0,far+1),tolerance).slice(0,-1).concat(simplify(points.slice(far).concat([points[0]]),tolerance).slice(0,-1));return p.length>=3?p:points;}
export function traceAlpha(data,w,h,tolerance=1.6){
 if(data.length!==w*h*4)throw Error('Invalid photograph');
 const stride=w+1,starts=new Map(),edges=[];
 const add=(x,y,dir)=>{const v=y*stride+x,i=edges.length;edges.push({v,dir,used:false});if(!starts.has(v))starts.set(v,[]);starts.get(v).push(i);};
 const solid=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&data[(y*w+x)*4+3]>=128;
 let opaque=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!solid(x,y))continue;opaque++;if(!solid(x,y-1))add(x,y,0);if(!solid(x+1,y))add(x+1,y,1);if(!solid(x,y+1))add(x+1,y+1,2);if(!solid(x-1,y))add(x,y+1,3);}
 const delta=[1,stride,-1,-stride],loops=[];
 for(let first=0;first<edges.length;first++){if(edges[first].used)continue;let i=first,closed=false;const points=[];for(let n=0;n<=edges.length;n++){const e=edges[i];e.used=true;points.push([e.v%stride,Math.floor(e.v/stride)]);const end=e.v+delta[e.dir];if(end===edges[first].v){closed=true;break;}const options=starts.get(end)||[];let next=-1;for(const dir of [(e.dir+1)%4,e.dir,(e.dir+3)%4,(e.dir+2)%4]){next=options.find(k=>!edges[k].used&&edges[k].dir===dir)??-1;if(next>=0)break;}if(next<0)break;i=next;}if(!closed)throw Error('Open photograph contour');if(points.length>=4)loops.push(reduceLoop(points,points.length<30?0:tolerance));}
 return {loops,opaque,edgeCount:edges.length};
}
function toward(a,b,d){const len=Math.hypot(b[0]-a[0],b[1]-a[1]),t=Math.min(.36,d/(len||1));return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
export function refineDetailPhoto(data,w,h){
 const trace=traceAlpha(data,w,h),out=new Uint8ClampedArray(data);
 if(!trace.opaque||trace.opaque===w*h)return {data:out,metrics:{method:'unchanged-opaque-or-empty',loops:trace.loops.length,changed:0,areaDrift:0,interiorChanged:0,unmatched:0}};
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.beginPath();
 for(const pts of trace.loops){for(let i=0;i<pts.length;i++){const p=pts[i],radius=pts.length<12?0:4,a=toward(p,pts[(i+pts.length-1)%pts.length],radius),b=toward(p,pts[(i+1)%pts.length],radius);if(i===0)ctx.moveTo(...a);else ctx.lineTo(...a);ctx.quadraticCurveTo(...p,...b);}ctx.closePath();}
 ctx.fillStyle='#fff';ctx.fill('evenodd');const mask=ctx.getImageData(0,0,w,h).data;let area=0,after=0,changed=0,unmatched=0,interiorChanged=0;
 for(let i=0;i<w*h;i++){const p=i*4,a=data[p+3],v=mask[p+3];area+=a;let value=v;
  if(a!==v){
   // Do not replace real translucent fabric far from a solid edge.
   if(v>a&&a<224){const x=i%w,y=Math.floor(i/w);let best=26,q=-1;for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){const s=dx*dx+dy*dy,xx=x+dx,yy=y+dy;if(s>=best||xx<0||xx>=w||yy<0||yy>=h)continue;const j=(yy*w+xx)*4;if(data[j+3]>=224){best=s;q=j;}}if(q<0){value=a;unmatched++;}else out.set(data.subarray(q,q+3),p);}
   // Preserve low-opacity textile beyond the reconstructed binary contour
   // only if it is not near the visible edge; no filling open strap holes.
   if(a>0&&a<128&&v===0){const x=i%w,y=Math.floor(i/w);let near=false;for(let dy=-3;dy<=3&&!near;dy++)for(let dx=-3;dx<=3;dx++){const xx=x+dx,yy=y+dy;if(xx>=0&&xx<w&&yy>=0&&yy<h&&data[(yy*w+xx)*4+3]>=128){near=true;break;}}if(!near)value=a;}
   out[p+3]=value;if(value!==a)changed++;
  }
  after+=out[p+3];if(a===255&&out[p+3]===255&&(data[p]!==out[p]||data[p+1]!==out[p+1]||data[p+2]!==out[p+2]))interiorChanged++;
 }
 const drift=Math.abs(after-area)/Math.max(1,area);
 if(drift>.015||interiorChanged)throw Error('Detail contour drift '+JSON.stringify({drift,interiorChanged}));
 return {data:out,metrics:{method:'traced-bezier',loops:trace.loops.length,changed,areaDrift:drift,interiorChanged,unmatched}};
}
