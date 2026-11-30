// Both lead legs expose the medial landing surface when viewed head-on.
// Use the single available medial photograph and its reflected counterpart.
// The outer strapping view is preserved for Explore only.
import {deriveMainFace,recolourPhoto} from './colour.mjs';
import {prepareEdges,finishEdges} from './photo-edges.mjs';
import {padSilhouette,support} from './silhouette.mjs';
import {smooth,clamp} from './motion.mjs';
const ramp=(p,a,b)=>smooth((p-a)/(b-a));
export function tpushViewMix(phase,t){return phase.startsWith('tpush-')?ramp(t,0,.18)*(1-ramp(t,.66,.88)):0;}
const MEDIAL={file:'front-and-side.png',box:[388,14,980,920],seam:[[0,391],[28,393],[48,399],[350,400],[385,403],[420,405],[490,405],[600,406],[760,407],[915,411],[1000,411]],face:[[393,12],[480,9],[650,190],[728,302],[785,460],[801,756],[980,816],[990,901],[760,923],[708,854],[694,798],[692,627],[694,515],[686,419],[599,257],[482,112],[390,48]]};
export const SIDE_FILES=Object.freeze({left:MEDIAL.file,right:MEDIAL.file});
export const SIDE_SURFACE='medial';
function seamAt(points,y){let i=1;while(i<points.length-1&&y>points[i][0])i++;const a=points[i-1],b=points[i];return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0]);}
function polygonCoverage(x,y,poly){let inside=false,min=1e9;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
 const [ax,ay]=poly[j],[bx,by]=poly[i],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
 min=Math.min(min,(x-ax-t*dx)**2+(y-ay-t*dy)**2);
 if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
 }return smooth(( (inside?1:-1)*Math.sqrt(min)+1.6)/3.2);}
export function prepareSidePhoto(img,side){
 const cfg=MEDIAL;if(!['left','right'].includes(side)||img.width!==1250||img.height!==1250||!(img.data instanceof Uint8ClampedArray))throw Error('Side photo dimensions do not match calibrated source');
 const scale=img.width/1000,[x0,y0,x1,y1]=cfg.box.map(x=>Math.round(x*scale)),w=x1-x0,h=y1-y0,data=new Uint8ClampedArray(w*h*4),region=new Uint8Array(w*h),letters=new Uint8Array(w*h);
 let facePixels=0,letterPixels=0,opaque=0;
 for(let y=0;y<h;y++){const sy=(y+y0+.5)/scale,seam=cfg.seam?seamAt(cfg.seam,sy):0;
  for(let x=0;x<w;x++){const sourceX=side==='left'?w-1-x:x,sx=(sourceX+x0+.5)/scale,i=y*w+x,p=i*4,j=((y+y0)*img.width+sourceX+x0)*4;
   const a=img.data[j+3];if(!a)continue;const keep=cfg.seam?smooth((sx-seam+.5)/1.5):1;if(!keep)continue;data.set(img.data.subarray(j,j+4),p);data[p+3]=Math.round(a*keep);if(data[p+3]>224)opaque++;
   region[i]=Math.round(255*polygonCoverage(sx,sy,cfg.face));
   if(cfg.letter&&region[i]>220){const [lx,ly,rx,ry]=cfg.letter;if(sx>=lx&&sx<rx&&sy>=ly&&sy<ry){const shade=.2126*data[p]+.7152*data[p+1]+.0722*data[p+2];letters[i]=Math.round(255*clamp((158-shade)/105));if(letters[i]>128)letterPixels++;}}
  }
 }
 const masks={};if(letterPixels)masks['vanta-lettering']=letters;
 const face=deriveMainFace(data,masks,w,h);
 for(let i=0;i<face.length;i++){face[i]=Math.round(face[i]*region[i]/255);if(face[i]>128)facePixels++;}
 masks['main-face']=face;
 if(opaque<50000||facePixels<25000)throw Error('Side profile calibration failed '+side+' '+JSON.stringify({opaque,facePixels,letterPixels}));
 return {data,w,h,masks,plan:prepareEdges(data,w,h),geometry:padSilhouette(data,w,h),metrics:{opaque,facePixels,letterPixels,surface:SIDE_SURFACE,reflected:side==='left'}};
}
export function paintSidePhoto(source,palette){return finishEdges(recolourPhoto(source.data,source.masks,palette),source.plan);}
export function sidePose(front,profile,contact,ground,width,height){
 const ratio=profile.w/profile.h,angle=front.a,rad=angle*Math.PI/180,L=front.h,ext=support(profile.geometry,angle,ratio);
 const halfW=(ratio*Math.abs(Math.cos(rad))+Math.abs(Math.sin(rad)))*L/2;
 const halfH=(Math.abs(Math.cos(rad))+ratio*Math.abs(Math.sin(rad)))*L/2;
 const x=Math.max(halfW+2,Math.min(width-halfW-2,contact.x-ext.footX*L));
 const y=ground-ext.hiY*L;
 return {x,y,w:ratio*L,h:L,a:angle,contactY:y+ext.hiY*L,contactX:x+ext.footX*L,bounds:[x-halfW,y-halfH,x+halfW,y+halfH]};
}

// A registered single silhouette. Interpolate measured horizontal contours;
// sample each original photograph into that contour, and reveal material
// along a narrow seam rather than globally dissolving the two images.
// Cache frames per palette; no per-animation-frame pixel processing.
const HEIGHT=512,STEPS=18;
function raster(image){
 const w=Math.max(1,Math.round(image.width/image.height*HEIGHT)),c=document.createElement('canvas');c.width=w;c.height=HEIGHT;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,w,HEIGHT);
 const data=ctx.getImageData(0,0,w,HEIGHT).data,lo=new Int32Array(HEIGHT).fill(-1),hi=new Int32Array(HEIGHT).fill(-1);
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>=20){if(lo[y]<0)lo[y]=x;hi[y]=x;}
 return {w,h:HEIGHT,data,lo,hi};
}
const lerp=(a,b,t)=>a+(b-a)*t;
function sample(src,y,u,out){
 const lo=src.lo[y],hi=src.hi[y];if(lo<0){out.fill(0);return;}
 const x=lo+clamp(u)*(hi-lo),i=Math.floor(x),j=Math.min(hi,i+1),f=x-i,a=(y*src.w+i)*4,b=(y*src.w+j)*4;
 for(let k=0;k<4;k++)out[k]=lerp(src.data[a+k],src.data[b+k],f);
}
// Pure raster function for exact synthetic regression and browser use.
export function registeredFrame(front,side,mix,direction){
 const h=front.h,w=Math.max(1,Math.round(lerp(front.w,side.w,mix))),data=new Uint8ClampedArray(w*h*4),a=[0,0,0,0],b=[0,0,0,0];
 for(let y=0;y<h;y++){
  const f=front.lo[y]>=0,s=side.lo[y]>=0;if(!f&&!s)continue;
  const fl=f?front.lo[y]-front.w/2:side.lo[y]-side.w/2,fr=f?front.hi[y]-front.w/2:side.hi[y]-side.w/2;
  const sl=s?side.lo[y]-side.w/2:fl,sr=s?side.hi[y]-side.w/2:fr;
  const left=lerp(fl,sl,mix)+w/2,right=lerp(fr,sr,mix)+w/2,span=Math.max(1,right-left);
  for(let x=Math.max(0,Math.floor(left-.5));x<=Math.min(w-1,Math.ceil(right+.5));x++){
   const u=clamp((x-left)/span);sample(front,y,u,a);sample(side,y,u,b);
   // On a rightward turn, the medial material emerges on the left
   // of the front face; reverse the reveal for the opposite direction.
   const along=direction==='right'?u:1-u;
   let t=smooth((mix-along+.035)/.07);
   if(!f)t=1;if(!s)t=0;
   const aa=a[3],ba=b[3],alpha=lerp(aa,ba,t);
   const coverage=clamp(Math.min(x-left+1,right-x+1));
   const p=(y*w+x)*4;if(alpha<=0||coverage<=0)continue;
   // Blend premultiplied pigment only at the narrow texture seam.
   // Source holes are retained; a silhouette never fades wholesale.
   for(let k=0;k<3;k++)data[p+k]=(a[k]*aa*(1-t)+b[k]*ba*t)/alpha;
   data[p+3]=alpha*coverage;
  }
 }
 return {data,w,h};
}
export function buildRotationFrames(frontImage,sideImage,direction){
 const front=raster(frontImage),side=raster(sideImage),frames=[];
 for(let i=1;i<STEPS;i++){
  const m=i/STEPS,p=registeredFrame(front,side,m,direction),image=document.createElement('canvas');image.width=p.w;image.height=p.h;
  image.getContext('2d').putImageData(new ImageData(p.data,p.w,p.h),0,0);
  frames.push({image,w:p.w,h:p.h,geometry:padSilhouette(p.data,p.w,p.h),mix:m});
 }
 return frames;
}
export function rotationFrame(frames,mix){return frames[Math.max(0,Math.min(frames.length-1,Math.round(mix*STEPS)-1))];}
