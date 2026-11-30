// A one-way camera approach. At rest the closer composition remains in place.
export const clamp=v=>Math.min(1,Math.max(0,v));
export const MAX_ZOOM=1.32;
export function lens(p){
 const t=clamp(p),e=t*t*t*(10-15*t+6*t*t);
 return {zoom:1+(MAX_ZOOM-1)*e,blur:.035*16*t*t*(1-t)*(1-t)};
}
export function focusForCrop(cx,cy,ox,oy){
 return {x:Math.min(.88,Math.max(.12,(.43-ox)/cx)),y:Math.min(.82,Math.max(.18,(.63-oy)/cy))};
}
export function sample(position,focus,progress,shutter=0){
 const {zoom,blur}=lens(progress);return focus+(position-focus)/(zoom+shutter*blur);
}
