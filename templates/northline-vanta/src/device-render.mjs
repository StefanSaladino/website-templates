// Render photographs at the actual device pixel grid, rather than ask the
// browser compositor to shrink and rotate native canvases in one CSS transform.
// Two-times supersampling in a bounded local tile; no source image changes.
export function rasterSize(w,h,dpr=1){const d=Math.min(3,Math.max(.5,dpr),Math.sqrt(4000000/Math.max(1,w*h)));return {w:Math.max(1,Math.round(w*d)),h:Math.max(1,Math.round(h*d))};}
function resize(c,w,h){if(c.width!==w)c.width=w;if(c.height!==h)c.height=h;return c.getContext('2d');}
function quality(ctx){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';}
export function createPadRenderer(canvas){
 const tile=document.createElement('canvas');let output=null;
 function draw(views,w,h,dpr=window.devicePixelRatio||1){
  const size=rasterSize(w,h,dpr),ctx=resize(canvas,size.w,size.h),sx=size.w/w,sy=size.h/h;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,size.w,size.h);quality(ctx);
  for(const group of views)for(const {image,pose:p,opacity=1} of group){
   if(opacity<=0)continue;const rad=p.a*Math.PI/180,c=Math.abs(Math.cos(rad)),s=Math.abs(Math.sin(rad));
   const ex=(p.w*c+p.h*s)*sx/2,ey=(p.w*s+p.h*c)*sy/2;
   const x=Math.max(0,Math.floor(p.x*sx-ex)-2),y=Math.max(0,Math.floor(p.y*sy-ey)-2),right=Math.min(size.w,Math.ceil(p.x*sx+ex)+2),bottom=Math.min(size.h,Math.ceil(p.y*sy+ey)+2),tw=right-x,th=bottom-y;if(tw<1||th<1)continue;
   const factor=Math.max(1,Math.min(2,Math.floor(Math.sqrt(1800000/(tw*th))))),t=resize(tile,tw*factor,th*factor);t.setTransform(1,0,0,1,0,0);t.clearRect(0,0,tile.width,tile.height);quality(t);
   t.setTransform(sx*factor,0,0,sy*factor,(p.x*sx-x)*factor,(p.y*sy-y)*factor);t.rotate(rad);t.drawImage(image,-p.w/2,-p.h/2,p.w,p.h);
   ctx.globalAlpha=opacity;ctx.drawImage(tile,0,0,tile.width,tile.height,x,y,tw,th);ctx.globalAlpha=1;
  }
  canvas.hidden=false;output={...size,dpr,sx,sy};canvas.dataset.raster=JSON.stringify(output);return output;
 }
 function clear(){canvas.hidden=true;}
 return {draw,clear};
}
// Static studio/Explorer images use the same native device-sized backing.
// Source stays native for colour selection and pixel-level QA.
export function createPhotoPresenter(source,display,layout=source){
 const tile=document.createElement('canvas');let dirty=true,last='';
 function draw(){
  const r=layout.getBoundingClientRect();if(r.width<=0||r.height<=0||layout.hidden)return;
  const size=rasterSize(r.width,r.height,window.devicePixelRatio||1),key=size.w+'x'+size.h;
  if(!dirty&&key===last)return;dirty=false;last=key;
  const ctx=resize(display,size.w,size.h);ctx.clearRect(0,0,size.w,size.h);quality(ctx);
  const factor=Math.max(1,Math.min(2,Math.floor(Math.sqrt(4000000/(size.w*size.h))))),t=resize(tile,size.w*factor,size.h*factor);t.clearRect(0,0,tile.width,tile.height);quality(t);
  const scale=Math.min(tile.width/source.width,tile.height/source.height),w=source.width*scale,h=source.height*scale;
  t.drawImage(source,(tile.width-w)/2,(tile.height-h)/2,w,h);ctx.drawImage(tile,0,0,size.w,size.h);
  display.hidden=false;display.dataset.raster=JSON.stringify(size);
 }
 const observer=new ResizeObserver(draw);observer.observe(layout);addEventListener('resize',draw);
 return {draw,invalidate(){dirty=true;draw();}};
}
