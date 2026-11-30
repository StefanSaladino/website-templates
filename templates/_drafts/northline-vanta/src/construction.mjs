import {assetURL} from './browser-assets.mjs';
// Exact user-supplied local views. Never substitute synthetic geometry.
export const VIEWS=Object.freeze(['front-and-side','side-profile','rear-pair','knee-block','strap-detail']);
export async function prepareConstruction(root){
 const results=await Promise.allSettled(VIEWS.map(async name=>{
  const article=root.querySelector('[data-view="'+name+'"]');
  if(!article)throw Error('Missing chapter '+name);
  const img=article.querySelector('img'),figure=article.querySelector('figure');
  img.src=assetURL(name+'.png');
  try{await img.decode();figure.hidden=false;article.classList.add('has-photo');return name}
  catch{img.removeAttribute('src');figure.hidden=true;article.classList.remove('has-photo');throw Error('Missing local photo '+name)}
 }));
 return results.filter(r=>r.status==='fulfilled').map(r=>r.value);
}
export function chapterAt(progress){
 const p=Math.min(1,Math.max(0,progress));
 return p<.34?0:p<.7?1:2;
}
