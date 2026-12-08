// Source-image rig: localized inverse texture deformation, ground contacts pinned.
// This is a 2D mesh approximation, not a 3D skeletal reconstruction.
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
export function createHussRig(scene,onReady){
 const image=scene.querySelector('.huss-art'),canvas=scene.querySelector('.huss-pose');
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)return ()=>{};
 let src=null,out=null,W=0,H=0,last=-10;
 function render(push=0){
  if(!src||Math.abs(push-last)<.009)return;last=push;
  const pixels=src.data,dst=out.data;
  // Vary the body displacement by column. Shoulders/head travel vertically,
  // elbows flex, while the image of the palms and toes stays pinned to the floor.
  for(let x=0;x<W;x++){
   const u=x/(W-1),weight=smooth((u-.055)/.15)*smooth((.59-u)/.105);
   const y0=H*.355,y1=H*.535,y2=H*.708,y3=H*.885;
   const dy=H*weight*(-.092+.146*push),a=y1+dy,b=y2+dy*.7;
   for(let y=0;y<H;y++){
    let sy=y;
    if(y>y0&&y<a)sy=y0+(y-y0)*(y1-y0)/(a-y0);
    else if(y>=a&&y<b)sy=y1+(y-a)*(y2-y1)/(b-a);
    else if(y>=b&&y<y3)sy=y2+(y-b)*(y3-y2)/(y3-b);
    sy=Math.max(0,Math.min(H-1,sy));
    const top=Math.floor(sy),bot=Math.min(H-1,top+1),t=sy-top,i=(y*W+x)*4,j=(top*W+x)*4,k=(bot*W+x)*4;
    dst[i]=pixels[j]*(1-t)+pixels[k]*t;dst[i+1]=pixels[j+1]*(1-t)+pixels[k+1]*t;dst[i+2]=pixels[j+2]*(1-t)+pixels[k+2]*t;dst[i+3]=255;
   }
  }
  ctx.putImageData(out,0,0);scene.dataset.hussPose=push.toFixed(3);
 }
 image.decode().then(()=>{
  W=canvas.width=image.naturalWidth;H=canvas.height=image.naturalHeight;ctx.drawImage(image,0,0);src=ctx.getImageData(0,0,W,H);out=ctx.createImageData(W,H);scene.dataset.hussRig='ready';render(0);onReady?.();
 }).catch(()=>{scene.dataset.hussRig='fallback'});
 return render;
}
