// Read the alpha silhouette once, never modify the photographed pixels.
// Coordinates are in pad-length units about the canvas centre.
const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
export function padSilhouette(data,w,h){
 if(data.length!==w*h*4||w<1||h<1)throw Error('Invalid pad pixels');
 const points=[],top=new Int32Array(w).fill(h);let minX=w,maxX=-1;
 for(let y=0;y<h;y++){let lo=w,hi=-1;for(let x=0;x<w;x++){if(data[(y*w+x)*4+3]<128)continue;if(lo>x)lo=x;hi=x;if(y<top[x])top[x]=y;}
 if(hi>=0){minX=Math.min(minX,lo);maxX=Math.max(maxX,hi);points.push([lo,y],[hi,y]);}}
 if(points.length<4)throw Error('Empty pad silhouette');
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const half=seq=>{const out=[];for(const p of seq){while(out.length>=2&&cross(out[out.length-2],out[out.length-1],p)<=0)out.pop();out.push(p);}return out;};
 const l=half(points),u=half([...points].reverse());l.pop();u.pop();
 return {hull:l.concat(u).map(([x,y])=>[(x+.5-w/2)/h,(y+.5-h/2)/h]),top,minX,maxX,w,h};
}
export function support(s,deg,ratio){
 const rad=deg*Math.PI/180,c=Math.cos(rad),sin=Math.sin(rad);
 const points=s?.hull||[[-ratio/2,-.5],[-ratio/2,.5],[ratio/2,-.5],[ratio/2,.5]];
 let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity,footX=0;
 for(const [x,y] of points){const xx=x*c-y*sin,yy=x*sin+y*c;loX=Math.min(loX,xx);hiX=Math.max(hiX,xx);loY=Math.min(loY,yy);if(yy>hiY){hiY=yy;footX=xx;}}
 return {loX,hiX,loY,hiY,footX};
}
// At +/-90 degrees, compare the real top-edge contours at corresponding heights
// above the common ice plane; a small overlap closes the central seam.
export function sealInset(pair){
 if(!pair?.[0]||!pair?.[1])return .006;
 const [l,r]=pair,width=Math.min((l.maxX-l.minX)/l.h,(r.maxX-r.minX)/r.h),gaps=[];
 for(let i=1;i<=9;i++){const z=width*(.12+.76*i/10),lx=Math.round(l.maxX-z*l.h),rx=Math.round(r.minX+z*r.h);
 if(l.top[lx]<l.h&&r.top[rx]<r.h)gaps.push(l.top[lx]/l.h+r.top[rx]/r.h);}
 gaps.sort((a,b)=>a-b);
 return Math.min(.035,Math.max(.003,(gaps[Math.floor(gaps.length*.7)]||0)+.003));
}

// Cross-section of the photographed hull at a given height above its planted
// contact, in pad-length units. Used for knee overlap and lower stance width.
export function groundedSection(s,deg,ratio,heightAboveIce){
 const rad=deg*Math.PI/180,c=Math.cos(rad),sn=Math.sin(rad),points=(s?.hull||[[-ratio/2,-.5],[ratio/2,-.5],[ratio/2,.5],[-ratio/2,.5]]).map(([x,y])=>[x*c-y*sn,x*sn+y*c]);
 const ground=Math.max(...points.map(p=>p[1])),y=ground-heightAboveIce,xs=[];
 for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));}
 return xs.length?{lo:Math.min(...xs),hi:Math.max(...xs)}:null;
}
