import {ZONES,SWATCHES,emptyPalette,setZone,recolourPhoto} from './colour.mjs';
import {clamp} from './motion.mjs';
import {campaignFrame,campaignClock,chapters} from './campaign.mjs';
import {validatePack,extractPad,decodeMask,brandingStatus} from './photo-pack.mjs';
import {prepareConstruction} from './construction.mjs';
import {unpack,asset,assetURL,cached,cache} from './browser-assets.mjs';
const $=id=>document.getElementById(id);
let starting=false;
async function openPack(file,save=false){
 if(!file||starting)return;
 starting=true;$('pack-file').disabled=true;$('import-status').textContent='Preparing photographs…';
 try{await unpack(file);if(save)cache(file).catch(()=>{});start();}
 catch(e){$('import-status').textContent=e.message;starting=false;$('pack-file').disabled=false;}
}
$('pack-file').addEventListener('change',e=>openPack(e.target.files[0],true));
cached().then(f=>{if(f)openPack(f)}).catch(()=>{});
function start(){
 $('gate').hidden=true;$('app').hidden=false;
 let original=null,masks={},palette=emptyPalette(),revision=0,pack=null,zoneLabels={},frame=0,chapter=-1;
 let glideJourney=campaignClock();
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const labels=z=>zoneLabels[z]||z.replace(/^zone-/,'Graphic zone ').replaceAll('-',' ');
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
 function pose(now){
  frame=0;if(!pack||reduce.matches)return;
  const stage=$('hero-stage'),track=$('ride-track'),r=stage.getBoundingClientRect(),t=track.getBoundingClientRect(),hero=track.firstElementChild;
  const p=clamp((Math.max(0,headerHeight()-t.top))/Math.max(1,track.offsetHeight-hero.offsetHeight));
  const motion=glideJourney.observe(p,now);
  track.dataset.glidePhase=motion.phase;track.dataset.glideProgress=String(motion.progress);track.dataset.glideTarget=String(motion.target);
  if(r.width<=0||r.height<=0)return;
  const a=['left','right'].map(side=>{const c=$('pad-'+side);return c.width/c.height});
  const q=campaignFrame(p,motion.progress,r.width,r.height,a),current=q.chapter;
  if(current!==chapter){chapter=current;const [k,title,copy]=chapters[current];$('campaign-kicker').textContent=k;$('headline').textContent=title;$('hero-chapter').textContent=copy;track.dataset.chapter=String(current)}
  $('campaign-wash').style.opacity=String(q.light);$('campaign-floor').style.opacity=String(q.ice);track.classList.toggle('is-light',q.light>.5);
  $('campaign-detail').style.opacity=String(q.detail);
  for(const [i,side] of ['left','right'].entries()){const c=$('pad-'+side),v=q.pads[i];c.style.width=v.w+'px';c.style.height=v.h+'px';c.style.transform='translate3d('+ (v.x-v.w/2)+'px,'+(v.y-v.h/2)+'px,0) rotate('+v.a+'deg)'}
  if(motion.active)schedule();
 }
 function headerHeight(){return document.querySelector('header').getBoundingClientRect().height}
 function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(pose)}
 function syncMotion(){document.documentElement.style.setProperty('--header-height',headerHeight()+'px');const on=!!pack&&!reduce.matches;$('ride-track').classList.toggle('is-motion',on);$('hero-photo').hidden=on||!original;for(const side of ['left','right'])$('pad-'+side).hidden=!on;if(on)schedule();else{glideJourney=campaignClock();$('ride-track').dataset.glidePhase='ready';$('ride-track').dataset.glideProgress='0';$('ride-track').dataset.glideTarget='0';$('ride-track').dataset.chapter='0';chapter=-1;$('hero-chapter').textContent=chapters[0][2];$('campaign-kicker').textContent=chapters[0][0];$('headline').textContent=chapters[0][1];$('campaign-wash').style.opacity='0';$('campaign-floor').style.opacity='0';$('campaign-detail').style.opacity='0';$('ride-track').classList.remove('is-light');if(frame){cancelAnimationFrame(frame);frame=0}}}
 addEventListener('scroll',()=>{if(pack&&!reduce.matches)schedule()},{passive:true});addEventListener('resize',()=>{document.documentElement.style.setProperty('--header-height',headerHeight()+'px');if(pack&&!reduce.matches)schedule()});reduce.addEventListener('change',syncMotion);
 document.addEventListener('visibilitychange',()=>{glideJourney.visibility(!document.hidden,performance.now());if(document.hidden&&frame){cancelAnimationFrame(frame);frame=0}else if(!document.hidden&&pack&&!reduce.matches)schedule()});
 function render(){
  if(!original)return;
  const data=recolourPhoto(original.data,masks,palette);
  for(const id of ['hero-photo','custom-photo']){
   const canvas=$(id);if(canvas.width!==original.width||canvas.height!==original.height){canvas.width=original.width;canvas.height=original.height}
   canvas.getContext('2d').putImageData(new ImageData(data,original.width,original.height),0,0);canvas.hidden=false;
  }
  if(pack){for(const side of ['left','right']){const c=$('pad-'+side),p=extractPad(data,original.width,original.height,pack,side);c.width=p.width;c.height=p.height;c.getContext('2d').putImageData(new ImageData(p.data,p.width,p.height),0,0)}}
  syncMotion();
  $('hero-empty').hidden=true;$('custom-empty').hidden=true;
  $('photo-status').textContent=Object.values(palette).filter(Boolean).length+' coloured areas · '+Object.keys(masks).length+' calibrated masks';
 }
 function change(c){if(!original||!masks[zone.value])return;try{palette=setZone(palette,zone.value,c);render();refresh();$('setup-status').textContent='Colour updated.'}catch(e){$('setup-status').textContent=e.message;hex.focus()}}
 zone.addEventListener('change',refresh);picker.addEventListener('change',()=>change(picker.value));$('apply').addEventListener('click',()=>change(hex.value));hex.addEventListener('keydown',e=>{if(e.key==='Enter')change(hex.value)});
 $('reset-zone').addEventListener('click',()=>change(null));$('reset-all').addEventListener('click',()=>{palette=emptyPalette();render();refresh()});
 async function decode(blob){const b=await createImageBitmap(blob);try{if(b.width*b.height>12000000)throw Error('Image exceeds 12 megapixels. Resize locally first.');const c=document.createElement('canvas');c.width=b.width;c.height=b.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(b,0,0);return ctx.getImageData(0,0,c.width,c.height)}finally{b.close()}}
 async function load(blob){const token=++revision;const img=await decode(blob);if(token!==revision)return;original=img;masks={};palette=emptyPalette();pack=null;zoneLabels={};$('branding-status').textContent='Manually imported photograph; branding not verified. Local study only.';render();refresh();$('setup-status').textContent='Original photo loaded locally. Add source-matched masks.'}
 function error(e){$('setup-status').textContent=e.message||'Unable to load the image.'}
 $('photo-file').addEventListener('change',async e=>{const f=e.target.files[0];if(f)try{await load(f)}catch(e){error(e)}});
 async function loadPack(){
  const token=++revision;
  const [mr,pr]=await Promise.all([asset('manifest.json'),asset('front-pair.png')]);
  if(!mr.ok||!pr.ok)throw Error('Prepared local asset pack missing. Extract the ZIP into this draft directory.');
  const [m,img]=await Promise.all([mr.json(),pr.blob().then(decode)]);
  validatePack(m,img.width,img.height);
  const loaded={};for(const z of ZONES){const path=m.masks?.[z];if(path!=='masks/'+z+'.png')continue;const r=await asset(path);if(!r.ok)throw Error('Missing local mask: '+z);loaded[z]=decodeMask(await decode(await r.blob()),img.width,img.height)}
  if(token!==revision)return;
  $('branding-status').textContent=brandingStatus(m)==='rebrand-candidate'?'NORTHLINE / VANTA local rebrand candidate. Small original hardware marks may remain. No publication clearance.':'Original or unverified photo pack. Install the rebrand candidate for updated printed wordmarks.';
  glideJourney=campaignClock();original=img;pack=m;masks=loaded;zoneLabels=Object.fromEntries(ZONES.filter(z=>typeof m.zoneLabels?.[z]==='string').map(z=>[z,m.zoneLabels[z]]));palette=emptyPalette();render();refresh();$('setup-status').textContent='Prepared local photographs and '+Object.keys(masks).length+' provisional masks loaded.';
 }
 $('load-local').addEventListener('click',()=>loadPack().catch(error));
 $('mask-file').addEventListener('change',async e=>{const f=e.target.files[0],z=zone.value,token=revision;if(!f||!original)return;try{const img=await decode(f);if(token!==revision)return;masks[z]=decodeMask(img,original.width,original.height);render();refresh();$('setup-status').textContent='Mask loaded for '+labels(z)+'.'}catch(e){error(e)}finally{e.target.value=''}});
 refresh();
 const detail=$('campaign-detail');detail.src=assetURL('side-profile.png');detail.decode().then(()=>{detail.hidden=false}).catch(()=>{detail.removeAttribute('src')});
 // Missing pack is normal in a clean checkout or public CI; manual import remains available.
 loadPack().catch(e=>{$('gate').hidden=false;$('app').hidden=true;$('import-status').textContent=e.message;starting=false;$('pack-file').disabled=false});
 prepareConstruction($('construction-journey')).then(views=>{if(views.length!==5)$('construction-note').textContent=views.length+' of 5 local construction views available. Extract the prepared asset pack to see all photographs. Original colours are retained until masks are prepared.'});
}
