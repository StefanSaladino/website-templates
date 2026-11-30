import {ZONES,SWATCHES,emptyPalette,setZone,recolourPhoto,deriveMainFace,cleanAccentMask} from './colour.mjs?v=f06p';
import {clamp} from './motion.mjs';
import {campaignFrame,campaignClock,chapters} from './campaign.mjs?v=f06p';
import {iceState,createIceLayer} from './ice.mjs?v=f06p';
import {padSilhouette} from './silhouette.mjs?v=f06p';
import {validatePack,extractPad,decodeMask,brandingStatus} from './photo-pack.mjs';
const $=id=>document.getElementById(id);
start();
function start(){
 $('app').hidden=false;
 let original=null,masks={},palette=emptyPalette(),revision=0,pack=null,zoneLabels={},frame=0,chapter=-1;
 let glideJourney=campaignClock();
 let geometry=null;
 const iceLayer=createIceLayer($('ice-contact'),$('ice-spray'));
 const query='(prefers-reduced-motion: reduce)',reduce=matchMedia(query);let motionOverride=null,lastPreference=reduce.matches;const preference=()=>matchMedia(query).matches;const motionDisabled=()=>motionOverride===null?preference():!motionOverride;
 $('motion-toggle').addEventListener('click',()=>{motionOverride=motionDisabled();syncMotion()});
 function reconcilePreference(){const next=preference();if(next!==lastPreference){lastPreference=next;motionOverride=null;syncMotion()}}
 $('motion-preference-sentinel').addEventListener('animationstart',reconcilePreference);
 addEventListener('pageshow',reconcilePreference);
 const labels=z=>zoneLabels[z]||z.replace(/^zone-/,'Graphic zone ').replaceAll('-',' ');
 const zone=$('zone'),picker=$('picker'),hex=$('hex');
 for(const z of ZONES){const o=new Option(labels(z),z);zone.add(o)}
 for(const [name,c] of Object.entries(SWATCHES)){
  const b=document.createElement('button');b.type='button';b.style.backgroundColor=c;b.setAttribute('aria-label',name);b.title=name;b.dataset.colour=c;b.setAttribute('aria-pressed','false');b.disabled=true;b.addEventListener('click',()=>change(c));$('swatches').append(b)
 }
 function refresh(){
  const valid=!!(original&&masks[zone.value]);
  zone.disabled=!original;
  for(const el of [picker,hex,$('apply'),$('reset-zone')])el.disabled=!valid;
  $('reset-all').disabled=!original;
  for(const b of $('swatches').children){b.disabled=!valid;b.setAttribute('aria-pressed',String(palette[zone.value]===b.dataset.colour))}
  $('zone-status').textContent=valid?'Colour applies to the selected area on both pads.':'No calibrated mask for this area yet.';
  const c=palette[zone.value]||'#ba1727';picker.value=c;hex.value=c;
  for(const o of zone.options)o.textContent=labels(o.value)+(masks[o.value]?' — ready':' — mask needed');
 }
 function pose(now){
  frame=0;reconcilePreference();if(!pack||motionDisabled())return;
  const stage=$('hero-stage'),track=$('ride-track'),r=stage.getBoundingClientRect(),t=track.getBoundingClientRect(),hero=track.firstElementChild;
  const p=clamp((Math.max(0,headerHeight()-t.top))/Math.max(1,track.offsetHeight-hero.offsetHeight));
  const motion=glideJourney.observe(p,now);
  track.dataset.glidePhase=motion.phase;track.dataset.glideProgress=String(motion.progress);track.dataset.glideTarget=String(motion.target);
  if(r.width<=0||r.height<=0)return;
  const a=['left','right'].map(side=>{const c=$('pad-'+side);return c.width/c.height});
  let q=campaignFrame(motion.progress,0,r.width,r.height,a,geometry);const current=q.chapter;
  if(current!==chapter){const previous=chapter;chapter=current;const [k,title,copy]=chapters[current];$('campaign-kicker').textContent=k;$('headline').textContent=title;$('hero-chapter').textContent=copy;track.dataset.chapter=String(current);if(previous>=0&&!preference())$('hero-text').animate([{opacity:.72,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:170,easing:'ease-out'});$('campaign-action').textContent=current===3?'Explore the construction':'Explore the pads';const bounds=stage.getBoundingClientRect();if(bounds.width>0&&bounds.height>0)q=campaignFrame(motion.progress,0,bounds.width,bounds.height,a,geometry)}
  track.dataset.movement=q.phase;track.dataset.phaseProgress=String(q.local);track.dataset.action=q.action;track.dataset.pushLoad=String(q.load);track.dataset.pushSide=q.push||'none';track.dataset.sprayStrength=String(motion.direction>0?q.spray:0);track.dataset.sealGap=String(q.sealGap);track.dataset.ground=String(q.ground);track.dataset.contactY=q.contact.map(v=>v.y).join(',');track.dataset.padLength=String(q.pads[0].h);
  $('campaign-wash').style.opacity=String(q.light);$('campaign-floor').style.opacity=String(q.ice);hero.style.setProperty('--ice-line',(stage.getBoundingClientRect().top-hero.getBoundingClientRect().top+q.ground)+'px');track.classList.toggle('is-light',q.light>.5);
  
  for(const [i,side] of ['left','right'].entries()){const c=$('pad-'+side),v=q.pads[i];c.style.width=v.w+'px';c.style.height=v.h+'px';c.style.transform='translate3d('+ (v.x-v.w/2)+'px,'+(v.y-v.h/2)+'px,0) rotate('+v.a+'deg)'}
  const bounds=stage.getBoundingClientRect();if(bounds.width>0&&bounds.height>0)iceLayer.draw(q,iceState(p,motion.progress,motion.direction,bounds.width,bounds.height,q),[$('pad-left'),$('pad-right')]);
  if(motion.active)schedule();
 }
 function headerHeight(){return document.querySelector('header').getBoundingClientRect().height}
 function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(pose)}
 function syncMotion(){$('motion-toggle').hidden=!pack;$('motion-toggle').textContent=motionDisabled()?'Enable motion':'Pause motion';$('motion-toggle').setAttribute('aria-pressed',String(!motionDisabled()));document.documentElement.style.setProperty('--header-height',headerHeight()+'px');const on=!!pack&&!motionDisabled();$('ride-track').classList.toggle('is-motion',on);$('hero-photo').hidden=on||!original;for(const side of ['left','right'])$('pad-'+side).hidden=!on;if(on)schedule();else{iceLayer.clear();glideJourney=campaignClock();$('ride-track').dataset.glidePhase='ready';$('ride-track').dataset.glideProgress='0';$('ride-track').dataset.glideTarget='0';$('ride-track').dataset.chapter='0';chapter=-1;$('campaign-action').textContent='Explore the pads';$('hero-chapter').textContent=chapters[0][2];$('campaign-kicker').textContent=chapters[0][0];$('headline').textContent=chapters[0][1];$('campaign-wash').style.opacity='0';$('campaign-floor').style.opacity='0';$('ride-track').classList.remove('is-light');if(frame){cancelAnimationFrame(frame);frame=0}}}
 addEventListener('scroll',()=>{reconcilePreference();if(pack&&!motionDisabled())schedule()},{passive:true});addEventListener('resize',()=>{reconcilePreference();document.documentElement.style.setProperty('--header-height',headerHeight()+'px');if(pack&&!motionDisabled())schedule()});if(reduce.addEventListener)reduce.addEventListener('change',reconcilePreference);else if(reduce.addListener)reduce.addListener(reconcilePreference);
 document.addEventListener('visibilitychange',()=>{reconcilePreference();glideJourney.visibility(!document.hidden,performance.now());if(document.hidden&&frame){cancelAnimationFrame(frame);frame=0}else if(!document.hidden&&pack&&!motionDisabled())schedule()});
 function render(){
  if(!original)return;
  const data=recolourPhoto(original.data,masks,palette);
  for(const id of ['hero-photo','custom-photo']){
   const canvas=$(id);if(canvas.width!==original.width||canvas.height!==original.height){canvas.width=original.width;canvas.height=original.height}
   canvas.getContext('2d').putImageData(new ImageData(data,original.width,original.height),0,0);canvas.hidden=false;
  }
  if(pack){const shapes=[];for(const side of ['left','right']){const c=$('pad-'+side),p=extractPad(data,original.width,original.height,pack,side);c.width=p.width;c.height=p.height;c.getContext('2d').putImageData(new ImageData(p.data,p.width,p.height),0,0);if(!geometry)shapes.push(padSilhouette(p.data,p.width,p.height))}if(!geometry)geometry=shapes;}
  syncMotion();
  $('hero-fallback').hidden=true;$('custom-fallback').hidden=true;$('hero-empty').hidden=true;$('custom-empty').hidden=true;
  $('photo-status').textContent=Object.values(palette).filter(Boolean).length+' coloured areas · '+Object.keys(masks).length+' available areas';
 }
 function change(c){if(!original||!masks[zone.value])return;try{palette=setZone(palette,zone.value,c);render();refresh();$('setup-status').textContent='Colour updated.'}catch(e){$('setup-status').textContent=e.message;hex.focus()}}
 zone.addEventListener('change',refresh);picker.addEventListener('change',()=>change(picker.value));$('apply').addEventListener('click',()=>change(hex.value));hex.addEventListener('keydown',e=>{if(e.key==='Enter')change(hex.value)});
 $('reset-zone').addEventListener('click',()=>change(null));$('reset-all').addEventListener('click',()=>{palette=emptyPalette();render();refresh()});
 async function decode(blob){let b,url;try{if(typeof createImageBitmap==='function'){try{b=await createImageBitmap(blob)}catch{}}if(!b){url=URL.createObjectURL(blob);b=new Image();await new Promise((resolve,reject)=>{b.onload=resolve;b.onerror=()=>reject(Error('Unable to decode photograph'));b.src=url})}const w=b.width,h=b.height;if(w*h>12000000)throw Error('Image exceeds 12 megapixels');const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(b,0,0);return ctx.getImageData(0,0,w,h)}finally{if(b?.close)b.close();if(url)URL.revokeObjectURL(url)}}
 async function loadPack(){
  const token=++revision,root='assets/preview/';
  const [mr,pr]=await Promise.all([fetch(root+'manifest.json'),fetch(root+'front-pair.png')]);
  if(!mr.ok||!pr.ok)throw Error('Prepared local asset pack missing. Extract the ZIP into this draft directory.');
  const [m,img]=await Promise.all([mr.json(),pr.blob().then(decode)]);
  validatePack(m,img.width,img.height);
  const loaded={};for(const z of ZONES){const path=m.masks?.[z];if(path!=='masks/'+z+'.png')continue;const r=await fetch(root+path);if(!r.ok)throw Error('Missing local mask: '+z);loaded[z]=cleanAccentMask(decodeMask(await decode(await r.blob()),img.width,img.height),img.width,img.height)}
  if(token!==revision)return;
  loaded['main-face']=deriveMainFace(img.data,loaded,img.width,img.height);
  if(!loaded['main-face'].some(Boolean))throw Error('Main face mask is empty');
  for(const option of [...zone.options])if(!loaded[option.value])option.remove();
  zone.value='main-face';
  glideJourney=campaignClock();original=img;pack=m;masks=loaded;zoneLabels=Object.fromEntries(ZONES.filter(z=>typeof m.zoneLabels?.[z]==='string').map(z=>[z,m.zoneLabels[z]]));palette=emptyPalette();render();refresh();if(m.iceSpray?.approved===true&&m.iceSpray?.source&&m.iceSpray?.license)iceLayer.loadTexture(m.iceSpray.path).then(ok=>{ $('ride-track').dataset.iceTexture=ok?'ready':'unavailable';if(ok)schedule()});$('setup-status').textContent='Photographs and '+Object.keys(masks).length+' colour zones ready.';
 }
 refresh();
 
 loadPack().catch(e=>{$('hero-empty').hidden=false;$('custom-empty').textContent='Interactive colour controls could not initialize. Reload to retry.';$('setup-status').textContent=e.message;console.error(e)});
 
}
