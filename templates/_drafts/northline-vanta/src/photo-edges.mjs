// Boundary-only antialiasing of the calibrated front photograph. No interior
// sharpening, smoothing, resizing or modification of the original file.
const K=[1,4,6,4,1];
const clamp=(v,max)=>Math.min(max,Math.max(0,v));
export function prepareEdges(source,w,h){
 if(!(source instanceof Uint8ClampedArray)||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||source.length!==w*h*4)throw Error('Expected native RGBA source');
 const n=w*h,alpha=new Uint8Array(n),horizontal=new Uint16Array(n),indices=[],values=[];
 for(let i=0;i<n;i++)alpha[i]=source[i*4+3];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let a=0;for(let k=-2;k<=2;k++)a+=K[k+2]*alpha[y*w+clamp(x+k,w-1)];
  horizontal[y*w+x]=a;
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;let a=0;
  for(let k=-2;k<=2;k++)a+=K[k+2]*horizontal[clamp(y+k,h-1)*w+x];
  const next=Math.round(a/256);
  if(next!==alpha[i]||(next>0&&next<255&&alpha[i]<224)){indices.push(i);values.push(next)}
 }
 return {w,h,alpha,indices:Uint32Array.from(indices),values:Uint8Array.from(values)};
}
export function finishEdges(source,plan){
 const {w,h,alpha,indices,values}=plan;
 if(!(source instanceof Uint8ClampedArray)||source.length!==w*h*4)throw Error('Photo dimensions do not match edge plan');
 const out=new Uint8ClampedArray(source);
 for(let j=0;j<indices.length;j++){
  const i=indices[j],p=i*4,next=values[j];out[p+3]=next;
  if(next===0||alpha[i]>=224)continue;
  // Extend only nearby opaque pigment into the antialias transition, rather
  // than averaging transparent black or an uncoloured original fringe.
  const x=i%w,y=Math.floor(i/w),rgb=[0,0,0],fallback=[0,0,0];let count=0,all=0;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   const q=clamp(y+dy,h-1)*w+clamp(x+dx,w-1),a=alpha[q],k=K[dy+2]*K[dx+2];
   if(!a)continue;
   const weight=k*a;all+=weight;
   for(let c=0;c<3;c++)fallback[c]+=weight*source[q*4+c];
   if(a>=224){count+=k;for(let c=0;c<3;c++)rgb[c]+=k*source[q*4+c];}
  }
  if(count)for(let c=0;c<3;c++)out[p+c]=rgb[c]/count;
  else if(all)for(let c=0;c<3;c++)out[p+c]=fallback[c]/all;
 }
 return out;
}
