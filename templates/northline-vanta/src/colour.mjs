// Private-study colour state and photo compositing; no invented zone geometry.
export const ZONES=Object.freeze(['main-face','northline-lettering','vanta-lettering'].concat(Array.from({length:9},(_,i)=>'zone-'+(i+1)).concat(['top-welting','bottom-welting','calf-wrap','back-cover','center-channel','knee-calf-plate','bauer-logo','supreme-logo','fuse-logo','lacing','binding','elastic'])));
export const SWATCHES=Object.freeze({white:'#ffffff',black:'#171717',red:'#ba1727',royal:'#174ba5',navy:'#152744',green:'#176344',gold:'#c9a24b',orange:'#dc651e',purple:'#67469b',silver:'#a6a9ae'});
export const emptyPalette=()=>Object.fromEntries(ZONES.map(z=>[z,null]));
export function setZone(palette,zone,colour){
 if(!ZONES.includes(zone))throw Error('Unknown zone');
 if(colour!==null&&!/^#[0-9a-f]{6}$/i.test(colour))throw Error('Expected six-digit hex or null');
 return {...palette,[zone]:colour===null?null:colour.toLowerCase()};
}
export function restorePalette(raw){
 let p=emptyPalette();
 for(const z of ZONES){const c=raw?.[z];if(typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c))p=setZone(p,z,c)}
 return p;
}
// Each mask is an independently calibrated one-byte coverage map matching the
// neutral source's pixels, with no background or unrelated materials.
export function recolourPhoto(source,masks,palette){
 if(!(source instanceof Uint8ClampedArray)||source.length%4)throw Error('Expected RGBA source');
 const out=new Uint8ClampedArray(source);
 const active=[];
 for(const z of ZONES){
  const c=palette[z];if(c==null||!masks[z])continue;
  if(!/^#[0-9a-f]{6}$/i.test(c)||!(masks[z] instanceof Uint8Array)||masks[z].length!==source.length/4)throw Error('Invalid colour or mask');
  active.push([masks[z],[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),z==='main-face',z.endsWith('-lettering')]);
 }
 if(!active.length)return out;
 for(let i=0;i<source.length;i+=4){
  if(!source[i+3])continue;
  const shade=(.2126*source[i]+.7152*source[i+1]+.0722*source[i+2])/255;
  const hi=Math.pow(Math.max(0,(shade-.78)/.22),3)*.12;
  let coverage=0;const sums=[0,0,0];
  for(const [mask,rgb,face,lettering] of active){const a=mask[i/4]/255;if(!a)continue;coverage+=a;for(let k=0;k<3;k++)sums[k]+=a*(lettering?rgb[k]*(.94+.06*shade):rgb[k]*shade+(255-rgb[k])*hi*(face?.24:1))}
  if(coverage)for(let k=0;k<3;k++){const a=Math.min(1,coverage);out[i+k]=source[i+k]*(1-a)+(sums[k]/coverage)*a}
 }
 return out;
}

// Clean one-pixel mask noise without moving a normal straight or curved edge.
// Preserve original antialiasing where surrounding coverage supports it.
export function cleanAccentMask(mask,w,h){
 if(!(mask instanceof Uint8Array)||mask.length!==w*h)throw Error('Invalid accent mask size');
 const out=new Uint8Array(mask.length);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,v=mask[i];let high=0,low=0,count=0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;const a=mask[yy*w+xx];count++;if(a>=128)high++;if(a<=16)low++;}
  // A nonzero compression/dither speck is not an accent. Similarly,
  // a lone gap surrounded by a solid graphic belongs to that graphic.
  out[i]=v<=16?0:v>=239?255:v;
  if(count>=5&&low>=count-1)out[i]=0;
  else if(count>=5&&high>=count-1)out[i]=255;
 }
 return out;
}

/** Derive a continuous material coverage, not a binary per-pixel white key.
 * Keep original photo alpha; use spatial support to fill pinholes while
 * retaining significant graphic areas, dark lettering and material shading. */
export function deriveMainFace(source,accentMasks,w=source.length/4,h=1){
 if(!(source instanceof Uint8ClampedArray)||source.length!==w*h*4||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1)throw Error('Expected RGBA source and dimensions');
 const n=w*h,mask=new Uint8Array(n),raw=new Uint8Array(n),union=new Uint8Array(n),accents=Object.values(accentMasks);
 for(const a of accents)if(!(a instanceof Uint8Array)||a.length!==n)throw Error('Invalid accent mask');
 const soft=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
 for(let i=0;i<n;i++){const j=i*4;if(source[j+3]<16)continue;
  const r=source[j],g=source[j+1],b=source[j+2],shade=.2126*r+.7152*g+.0722*b,chroma=Math.max(r,g,b)-Math.min(r,g,b);
  let occupied=0;for(const a of accents)occupied=Math.max(occupied,a[i]);union[i]=occupied;
  raw[i]=Math.round(255*soft(shade,82,145)*(1-soft(chroma,35,85)));
 }
 // One integral image makes a 5x5 neighbourhood inexpensive even on phones.
 const stride=w+1,integral=new Uint32Array(stride*(h+1));
 for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){row+=raw[y*w+x];integral[(y+1)*stride+x+1]=integral[y*stride+x+1]+row;}}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,j=i*4;if(source[j+3]<16)continue;
  const r=source[j],g=source[j+1],b=source[j+2],shade=.2126*r+.7152*g+.0722*b;
  if(Math.max(r,g,b)<75)continue;
  const x0=Math.max(0,x-2),x1=Math.min(w,x+3),y0=Math.max(0,y-2),y1=Math.min(h,y+3);
  const mean=(integral[y1*stride+x1]-integral[y0*stride+x1]-integral[y1*stride+x0]+integral[y0*stride+x0])/((x1-x0)*(y1-y0));
  // Only fill gaps within a well-supported bright material region. A
  // soft dark-mark guard keeps lettering and dark seams from being painted.
  const fill=w>1&&h>1?255*soft(mean,170,220)*soft(shade,80,125):0;
  const coverage=Math.max(raw[i],fill);
  // Use fractional graphic coverage rather than treating every faint
  // mask pixel as a completely protected white hole.
  mask[i]=Math.round(coverage*(1-union[i]/255));
 }
 return mask;
}

// The four measured regions correspond to the exact 1250px rebranded source.
// Only the actual dark glyph pixels inside them are selected; no text redraw.
export const LETTER_REGIONS=Object.freeze({
 'northline-lettering':[[180,228,264,565],[995,239,1077,565]],
 'vanta-lettering':[[168,1028,226,1125],[1030,1028,1082,1125]]
});
export function deriveLettering(source,w,h){
 if(!(source instanceof Uint8ClampedArray)||source.length!==w*h*4||w!==1250||h!==1250)throw Error('Letter masks require the calibrated front photo');
 const masks={};
 for(const [zone,boxes] of Object.entries(LETTER_REGIONS)){
  const mask=new Uint8Array(w*h);
  for(const [x0,y0,x1,y1] of boxes)for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const i=y*w+x,j=i*4;if(source[j+3]<16)continue;
   const shade=.2126*source[j]+.7152*source[j+1]+.0722*source[j+2],a=Math.max(0,Math.min(1,(158-shade)/105));
   mask[i]=Math.round(255*a);
  }
  masks[zone]=mask;
 }
 return masks;
}
