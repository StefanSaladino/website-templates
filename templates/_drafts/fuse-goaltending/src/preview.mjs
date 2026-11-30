import {ZONES,SWATCHES,emptyPalette,setZone,recolourPhoto} from './colour.mjs';
const $=id=>document.getElementById(id);
const isLocal=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
if(isLocal)start();
function start(){
 $('gate').hidden=true;$('app').hidden=false;
 let original=null,masks={},palette=emptyPalette(),revision=0;
 const labels=z=>z.replace(/^zone-/,'Graphic zone ').replaceAll('-',' ');
 const zone=$('zone'),picker=$('picker'),hex=$('hex');
 for(const z of ZONES){const o=new Option(labels(z),z);zone.add(o)}
 for(const [name,c] of Object.entries(SWATCHES)){
  const b=document.createElement('button');b.type='button';b.style.backgroundColor=c;b.setAttribute('aria-label',name);b.title=name;b.dataset.colour=c;b.setAttribute('aria-pressed','false');b.disabled=true;b.addEventListener('click',()=>change(c));$('swatches').append(b)
 }
 function refresh(){
  const valid=!!(original&&masks[zone.value]);
  zone.disabled=!original;$('mask-file').disabled=!original;
  for(const el of [picker,hex,$('apply'),$('reset-zone')])el.disabled=!valid;
  $('reset-all').disabled=!original;
  for(const b of $('swatches').children){b.disabled=!valid;b.setAttribute('aria-pressed',String(palette[zone.value]===b.dataset.colour))}
  $('zone-status').textContent=valid?'Colour is applied to the calibrated area on both pads.':'No calibrated mask for this area yet.';
  const c=palette[zone.value]||'#ba1727';picker.value=c;hex.value=c;
  for(const o of zone.options)o.textContent=labels(o.value)+(masks[o.value]?' — ready':' — mask needed');
 }
 function render(){
  if(!original)return;
  const data=recolourPhoto(original.data,masks,palette);
  for(const id of ['hero-photo','custom-photo']){
   const canvas=$(id);if(canvas.width!==original.width||canvas.height!==original.height){canvas.width=original.width;canvas.height=original.height}
   canvas.getContext('2d').putImageData(new ImageData(data,original.width,original.height),0,0);canvas.hidden=false;
  }
  $('hero-empty').hidden=true;$('custom-empty').hidden=true;
  $('photo-status').textContent=Object.values(palette).filter(Boolean).length+' coloured areas · '+Object.keys(masks).length+' calibrated masks';
 }
 function change(c){if(!original||!masks[zone.value])return;try{palette=setZone(palette,zone.value,c);render();refresh();$('setup-status').textContent='Colour updated.'}catch(e){$('setup-status').textContent=e.message;hex.focus()}}
 zone.addEventListener('change',refresh);picker.addEventListener('change',()=>change(picker.value));$('apply').addEventListener('click',()=>change(hex.value));hex.addEventListener('keydown',e=>{if(e.key==='Enter')change(hex.value)});
 $('reset-zone').addEventListener('click',()=>change(null));$('reset-all').addEventListener('click',()=>{palette=emptyPalette();render();refresh()});
 async function decode(blob){const b=await createImageBitmap(blob);try{if(b.width*b.height>12000000)throw Error('Image exceeds 12 megapixels. Resize locally first.');const c=document.createElement('canvas');c.width=b.width;c.height=b.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(b,0,0);return ctx.getImageData(0,0,c.width,c.height)}finally{b.close()}}
 async function load(blob){const token=++revision;const img=await decode(blob);if(token!==revision)return;original=img;masks={};palette=emptyPalette();render();refresh();$('setup-status').textContent='Original photo loaded locally. Add source-matched masks.'}
 function error(e){$('setup-status').textContent=e.message||'Unable to load the image.'}
 $('photo-file').addEventListener('change',async e=>{const f=e.target.files[0];if(f)try{await load(f)}catch(e){error(e)}});
 $('load-local').addEventListener('click',async()=>{try{const r=await fetch('assets/local/front-pair.png');if(!r.ok)throw Error('Local front photo missing. Run acquisition utility or choose a file.');await load(await r.blob())}catch(e){error(e)}});
 $('mask-file').addEventListener('change',async e=>{const f=e.target.files[0],z=zone.value,token=revision;if(!f||!original)return;try{const img=await decode(f);if(token!==revision)return;if(img.width!==original.width||img.height!==original.height)throw Error('Mask dimensions must match the original photograph.');const m=new Uint8Array(img.width*img.height);let sum=0;for(let i=0;i<m.length;i++){const j=i*4;if(Math.max(img.data[j],img.data[j+1],img.data[j+2])-Math.min(img.data[j],img.data[j+1],img.data[j+2])>3)throw Error('Mask must be grayscale.');m[i]=Math.round(img.data[j]*img.data[j+3]/255);sum+=m[i]}if(!sum)throw Error('Mask is empty.');masks[z]=m;render();refresh();$('setup-status').textContent='Mask loaded for '+labels(z)+'.'}catch(e){error(e)}finally{e.target.value=''}});
 refresh();
}
