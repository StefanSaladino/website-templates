// Map normalized source-image coordinates into the actual CSS object-fit box.
// Never move an anchor to the edge if its photographed feature is cropped out.
export function projectPoint({x,y},width,height,iw,ih,fit='cover',px=.5,py=.5){
 if(![width,height,iw,ih].every(n=>Number.isFinite(n)&&n>0))return null;
 const scale=fit==='contain'?Math.min(width/iw,height/ih):Math.max(width/iw,height/ih);
 const w=iw*scale,h=ih*scale;
 return {x:(width-w)*px+x*w,y:(height-h)*py+y*h};
}
