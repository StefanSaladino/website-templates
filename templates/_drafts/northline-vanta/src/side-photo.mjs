// Two real photographic directions; no horizontal flip, synthetic geometry or
// scaling of the front photograph into an invented side silhouette.
import {deriveMainFace,recolourPhoto} from './colour.mjs';
import {prepareEdges,finishEdges} from './photo-edges.mjs';
import {padSilhouette,support} from './silhouette.mjs';
import {smooth,clamp} from './motion.mjs';
const ramp=(p,a,b)=>smooth((p-a)/(b-a));
export function tpushViewMix(phase,t){return phase.startsWith('tpush-')?ramp(t,0,.18)*(1-ramp(t,.66,.88)):0;}
const CAL={
 left:{file:'side-profile.png',box:[300,15,700,985],face:[[298,0],[485,0],[470,175],[421,320],[402,435],[425,487],[472,540],[493,642],[553,780],[568,835],[531,884],[420,940],[305,981],[285,981]],letter:[375,527,470,704]},
 right:{file:'front-and-side.png',box:[388,14,980,920],seam:[[0,391],[28,393],[48,399],[350,400],[385,403],[420,405],[490,405],[600,406],[760,407],[915,411],[1000,411]],face:[[393,12],[480,9],[650,190],[728,302],[785,460],[801,756],[980,816],[990,901],[760,923],[708,854],[694,798],[692,627],[694,515],[686,419],[599,257],[482,112],[390,48]]}
};
export const SIDE_FILES=Object.freeze({left:CAL.left.file,right:CAL.right.file});
function seamAt(points,y){let i=1;while(i<points.length-1&&y>points[i][0])i++;const a=points[i-1],b=points[i];return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0]);}
function polygonCoverage(x,y,poly){let inside=false,min=1e9;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
 const [ax,ay]=poly[j],[bx,by]=poly[i],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
 min=Math.min(min,(x-ax-t*dx)**2+(y-ay-t*dy)**2);
 if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
 }return smooth(( (inside?1:-1)*Math.sqrt(min)+1.6)/3.2);}
export function prepareSidePhoto(img,side){
 const cfg=CAL[side];if(!cfg||img.width!==1250||img.height!==1250||!(img.data instanceof Uint8ClampedArray))throw Error('Side photo dimensions do not match calibrated source');
 const scale=img.width/1000,[x0,y0,x1,y1]=cfg.box.map(x=>Math.round(x*scale)),w=x1-x0,h=y1-y0,data=new Uint8ClampedArray(w*h*4),region=new Uint8Array(w*h),letters=new Uint8Array(w*h);
 let facePixels=0,letterPixels=0,opaque=0;
 for(let y=0;y<h;y++){const sy=(y+y0+.5)/scale,seam=cfg.seam?seamAt(cfg.seam,sy):0;
  for(let x=0;x<w;x++){const sx=(x+x0+.5)/scale,i=y*w+x,p=i*4,j=((y+y0)*img.width+x+x0)*4;
   const a=img.data[j+3];if(!a)continue;const keep=cfg.seam?smooth((sx-seam+.5)/1.5):1;if(!keep)continue;data.set(img.data.subarray(j,j+4),p);data[p+3]=Math.round(a*keep);if(data[p+3]>224)opaque++;
   region[i]=Math.round(255*polygonCoverage(sx,sy,cfg.face));
   if(cfg.letter&&region[i]>220){const [lx,ly,rx,ry]=cfg.letter;if(sx>=lx&&sx<rx&&sy>=ly&&sy<ry){const shade=.2126*data[p]+.7152*data[p+1]+.0722*data[p+2];letters[i]=Math.round(255*clamp((158-shade)/105));if(letters[i]>128)letterPixels++;}}
  }
 }
 const masks={};if(letterPixels)masks['vanta-lettering']=letters;
 const face=deriveMainFace(data,masks,w,h);
 for(let i=0;i<face.length;i++){face[i]=Math.round(face[i]*region[i]/255);if(face[i]>128)facePixels++;}
 masks['main-face']=face;
 if(opaque<50000||facePixels<25000||(side==='left'&&letterPixels<500))throw Error('Side profile calibration failed '+side+' '+JSON.stringify({opaque,facePixels,letterPixels}));
 return {data,w,h,masks,plan:prepareEdges(data,w,h),geometry:padSilhouette(data,w,h),metrics:{opaque,facePixels,letterPixels}};
}
export function paintSidePhoto(source,palette){return finishEdges(recolourPhoto(source.data,source.masks,palette),source.plan);}
export function sidePose(front,profile,contact,ground,width,height){
 const ratio=profile.w/profile.h,angle=front.a,rad=angle*Math.PI/180,L=front.h,ext=support(profile.geometry,angle,ratio);
 const halfW=(ratio*Math.abs(Math.cos(rad))+Math.abs(Math.sin(rad)))*L/2;
 const halfH=(Math.abs(Math.cos(rad))+ratio*Math.abs(Math.sin(rad)))*L/2;
 const x=Math.max(halfW+2,Math.min(width-halfW-2,contact.x-ext.footX*L));
 const y=ground-ext.hiY*L;
 return {x,y,w:ratio*L,h:L,a:angle,contactY:y+ext.hiY*L,bounds:[x-halfW,y-halfH,x+halfW,y+halfH]};
}
