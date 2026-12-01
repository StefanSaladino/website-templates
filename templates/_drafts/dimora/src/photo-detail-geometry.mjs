// Fit the authentic photograph without warping. Pan only across actual pixels.
export function fitBounds(w,h,iw,ih,zoom){
 if(![w,h,iw,ih,zoom].every(n=>Number.isFinite(n)&&n>0))return null;
 const fit=Math.min(w/iw,h/ih),width=iw*fit*zoom,height=ih*fit*zoom;
 return {width,height,maxX:Math.max(0,(width-w)/2),maxY:Math.max(0,(height-h)/2)};
}
export function clampPan(x,y,b){return {x:Math.max(-b.maxX,Math.min(b.maxX,x)),y:Math.max(-b.maxY,Math.min(b.maxY,y))};}
