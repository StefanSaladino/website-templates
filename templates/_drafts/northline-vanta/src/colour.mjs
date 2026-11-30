// Private-study colour state and photo compositing; no invented zone geometry.
export const ZONES=Object.freeze(['main-face'].concat(Array.from({length:9},(_,i)=>'zone-'+(i+1)).concat(['top-welting','bottom-welting','calf-wrap','back-cover','center-channel','knee-calf-plate','bauer-logo','supreme-logo','fuse-logo','lacing','binding','elastic'])));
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
  active.push([masks[z],[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))]);
 }
 if(!active.length)return out;
 for(let i=0;i<source.length;i+=4){
  if(!source[i+3])continue;
  const shade=(.2126*source[i]+.7152*source[i+1]+.0722*source[i+2])/255;
  const hi=Math.pow(Math.max(0,(shade-.78)/.22),3)*.12;
  let coverage=0;const sums=[0,0,0];
  for(const [mask,rgb] of active){const a=mask[i/4]/255;if(!a)continue;coverage+=a;for(let k=0;k<3;k++)sums[k]+=a*(rgb[k]*shade+(255-rgb[k])*hi)}
  if(coverage)for(let k=0;k<3;k++){const a=Math.min(1,coverage);out[i+k]=source[i+k]*(1-a)+(sums[k]/coverage)*a}
 }
 return out;
}

/** Candidate material mask derived from the original photo, excluding every
 * existing graphic mask and strongly pigmented/dark marks. No new photograph
 * or manufacturer zone geometry. Alpha and underlying photographic shading stay intact. */
export function deriveMainFace(source,accentMasks){
 if(!(source instanceof Uint8ClampedArray)||source.length%4)throw Error('Expected RGBA source');
 const n=source.length/4,mask=new Uint8Array(n),accents=Object.values(accentMasks);
 for(const a of accents)if(!(a instanceof Uint8Array)||a.length!==n)throw Error('Invalid accent mask');
 const soft=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
 for(let i=0;i<n;i++){const j=i*4;if(source[j+3]<16)continue;
  const r=source[j],g=source[j+1],b=source[j+2],shade=.2126*r+.7152*g+.0722*b,chroma=Math.max(r,g,b)-Math.min(r,g,b);
  let occupied=0;for(const a of accents)occupied=Math.max(occupied,a[i]);if(occupied)continue;
  mask[i]=Math.round(255*soft(shade,88,165)*(1-soft(chroma,26,60)));
 }
 return mask;
}
