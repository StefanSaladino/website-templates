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

// A single premultiplied photographic composite, not two transparent DOM
// layers. The additive weighted draw keeps overlap opaque at every blend.
export function rotationComposite(canvas,frontImage,front,sideImage,side,mix,dpr=1){
 const bounds=p=>{const a=p.a*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),x=(p.w*c+p.h*s)/2,y=(p.h*c+p.w*s)/2;return [p.x-x,p.y-y,p.x+x,p.y+y]};
 const a=bounds(front),b=bounds(side),x=Math.floor(Math.min(a[0],b[0]))-1,y=Math.floor(Math.min(a[1],b[1]))-1,w=Math.ceil(Math.max(a[2],b[2]))-x+1,h=Math.ceil(Math.max(a[3],b[3]))-y+1;
 const ratio=Math.min(3,Math.max(1,dpr),Math.sqrt(500000/(w*h))),pw=Math.ceil(w*ratio),ph=Math.ceil(h*ratio);
 if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
 const ctx=canvas.getContext('2d');ctx.setTransform(pw/w,0,0,ph/h,0,0);ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.globalCompositeOperation='lighter';
 for(const [img,p,weight] of [[frontImage,front,1-mix],[sideImage,side,mix]]){if(weight<=0)continue;ctx.save();ctx.globalAlpha=weight;ctx.translate(p.x-x,p.y-y);ctx.rotate(p.a*Math.PI/180);ctx.drawImage(img,-p.w/2,-p.h/2,p.w,p.h);ctx.restore();}
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';return {x:x+w/2,y:y+h/2,w,h,a:0};
}
