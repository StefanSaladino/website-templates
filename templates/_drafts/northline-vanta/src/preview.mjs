import {ZONES,SWATCHES,emptyPalette,setZone,restorePalette,recolourPhoto,deriveMainFace,cleanAccentMask,deriveLettering} from './colour.mjs?v=f07c';
import {clamp} from './motion.mjs';
import {campaignFrame} from './campaign.mjs?v=f07c';
import {iceState,createIceLayer} from './ice.mjs?v=f07c';
import {padSilhouette} from './silhouette.mjs?v=f07c';
import {validatePack,extractPad,decodeMask,brandingStatus} from './photo-pack.mjs';
import {createSimulator} from './simulator.mjs?v=f07c';
import {prepareEdges,finishEdges} from './photo-edges.mjs?v=f07c';
const $=id=>document.getElementById(id);
start();
function start(){
 $('app').hidden=false;
 let original=null,masks={},palette=emptyPalette(),revision=0,pack=null,zoneLabels={},frame=0,chapter=-1;
 const simulator=createSimulator();let panel='customize',lastStatus='',viewToken=0;
 let geometry=null,edgePlan=null;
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
  for(const o of zone.options)o.textContent=labels(o.value);
  $('zone-tiles').replaceChildren();for(const z of ZONES){if(!masks[z])continue;const btn=document.createElement('button');btn.type='button';btn.textContent=labels(z);btn.setAttribute('aria-pressed',String(z===zone.value));btn.addEventListener('click',()=>chooseZone(z));$('zone-tiles').append(btn);}
 }
 function pose(now){
  frame=0;reconcilePreference();if(!pack||panel!=='ride-track'||motionDisabled())return;
  const stage=$('hero-stage'),track=$('ride-track'),r=stage.getBoundingClientRect(),hero=track.firstElementChild;
  if(r.width<=0||r.height<=0)return;
  const state=simulator.tick(now),a=['left','right'].map(side=>{const c=$('pad-'+side);return c.width/c.height});
  const q=campaignFrame(0,0,r.width,r.height,a,geometry,state.frame);
  track.dataset.movement=q.phase;track.dataset.action=q.action;track.dataset.phaseProgress=String(q.local);track.dataset.pushLoad=String(q.load);track.dataset.pushSide=q.push||'none';track.dataset.sprayStrength=String(state.active?q.spray:0);track.dataset.sealGap=String(q.sealGap);track.dataset.ground=String(q.ground);track.dataset.contactY=q.contact.map(v=>v.y).join(',');track.dataset.padLength=String(q.pads[0].h);track.dataset.stance=state.stance;track.dataset.busy=String(state.active);track.dataset.position=String(state.pos);
  const status=state.active?state.command.replaceAll('-',' ')+' · '+q.action+(state.queued?' · '+state.queued+' queued':''):(state.stance==='butterfly'?'Butterfly':'Standing')+' · ready';
  if(status!==lastStatus){lastStatus=status;$('ice-status').textContent=status;}
  $('campaign-floor').style.opacity='1';hero.style.setProperty('--ice-line',(r.top-hero.getBoundingClientRect().top+q.ground)+'px');
  for(const [i,side] of ['left','right'].entries()){const c=$('pad-'+side),v=q.pads[i];c.style.width=v.w+'px';c.style.height=v.h+'px';c.style.transform='translate3d('+ (v.x-v.w/2)+'px,'+(v.y-v.h/2)+'px,0) rotate('+v.a+'deg)'}
  iceLayer.draw(q,iceState(0,0,state.active?1:0,r.width,r.height,q),[$('pad-left'),$('pad-right')]);
  if(state.active)schedule();
 }
 function schedule(){if(!frame&&!document.hidden&&panel==='ride-track'&&!motionDisabled())frame=requestAnimationFrame(pose)}
 function syncMotion(){const on=!!pack&&!motionDisabled();$('motion-toggle').hidden=!pack;$('motion-toggle').textContent=on?'Pause motion':'Enable motion';$('motion-toggle').setAttribute('aria-pressed',String(on));$('ride-track').classList.toggle('is-motion',on);$('hero-photo').hidden=on||!original;for(const side of ['left','right'])$('pad-'+side).hidden=!on;
  for(const el of document.querySelectorAll('[data-command]'))el.disabled=!on;
  simulator.visibility(on&&panel==='ride-track'&&!document.hidden);
  if(on)schedule();else{iceLayer.clear();if(frame){cancelAnimationFrame(frame);frame=0}$('ice-status').textContent='Motion paused · enable to continue';}
 }
 function showPanel(id,focus=true){
  if(!['customize','ride-track','construction'].includes(id))id='customize';
  panel=id;for(const p of ['customize','ride-track','construction'])$(p).hidden=p!==id;
  for(const a of document.querySelectorAll('header [data-panel]')){if(a.dataset.panel===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
  if(id==='ride-track'){if(!pack){$('ice-status').textContent='Preparing your pads…';}syncMotion();}
  else{simulator.visibility(false);if(frame){cancelAnimationFrame(frame);frame=0}}
  window.scrollTo({top:0,behavior:'instant'});
  if(focus){const heading=$(id).querySelector('h1,h2');heading?.setAttribute('tabindex','-1');heading?.focus({preventScroll:true});}
 }
 function navigate(id){if(location.hash!=='#'+id)history.pushState(null,'','#'+id);showPanel(id);}
 document.addEventListener('click',e=>{const a=e.target.closest('[data-panel]');if(a){e.preventDefault();navigate(a.dataset.panel)}});
 $('take-ice').addEventListener('click',()=>navigate('ride-track'));
 addEventListener('popstate',()=>showPanel(location.hash.slice(1),false));
 addEventListener('hashchange',()=>showPanel(location.hash.slice(1),false));
 for(const el of document.querySelectorAll('[data-command]'))el.addEventListener('click',()=>{if(!pack||motionDisabled())return;if(!simulator.enqueue(el.dataset.command)){$('ice-status').textContent='Movement queue full';return;}const state=simulator.state();$('ride-track').dataset.busy=String(state.active);schedule()});
 addEventListener('resize',schedule);if(reduce.addEventListener)reduce.addEventListener('change',reconcilePreference);else if(reduce.addListener)reduce.addListener(reconcilePreference);
 document.addEventListener('visibilitychange',()=>{simulator.visibility(!document.hidden&&panel==='ride-track'&&!motionDisabled());if(document.hidden&&frame){cancelAnimationFrame(frame);frame=0}else schedule()});
 for(const button of document.querySelectorAll('[data-view-select]'))button.addEventListener('click',async()=>{
  const name=button.dataset.viewSelect,token=++viewToken;
  for(const b of document.querySelectorAll('[data-view-select]'))b.setAttribute('aria-pressed',String(b===button));
  for(const article of document.querySelectorAll('#construction-journey [data-view]'))article.hidden=article.dataset.view!==name;
  const figure=document.querySelector('#construction-journey [data-view="'+name+'"] figure'),img=figure.querySelector('img');
  if(img){let message=figure.querySelector('.image-error');if(message)message.remove();img.loading='eager';try{await img.decode();if(token!==viewToken)return;img.hidden=false;}catch{if(token!==viewToken)return;img.hidden=true;message=document.createElement('p');message.className='image-error';message.textContent='Photograph could not load. ';const retry=document.createElement('button');retry.type='button';retry.textContent='Retry photograph';retry.addEventListener('click',()=>{img.src=img.src.split('?')[0]+'?retry='+Date.now();button.click()});message.append(retry);figure.append(message)}}
 });
 function persist(){try{localStorage.setItem('northline-vanta-palette-v1',JSON.stringify(palette))}catch{}}
 function loadPalette(){try{return restorePalette(JSON.parse(localStorage.getItem('northline-vanta-palette-v1')||'{}'))}catch{return emptyPalette()}}
 function chooseZone(id){if(!masks[id])return;zone.value=id;refresh()}
 $('custom-photo').addEventListener('click',e=>{if(!original)return;const canvas=e.currentTarget,r=canvas.getBoundingClientRect(),scale=Math.min(r.width/canvas.width,r.height/canvas.height),x=Math.floor((e.clientX-r.left-(r.width-canvas.width*scale)/2)/scale),y=Math.floor((e.clientY-r.top-(r.height-canvas.height*scale)/2)/scale);if(x<0||y<0||x>=canvas.width||y>=canvas.height)return;const i=y*canvas.width+x;const ids=Object.keys(masks).filter(z=>masks[z][i]>100).sort((a,b)=>masks[b][i]-masks[a][i]);if(ids.length)chooseZone(ids[0]);});
 function render(){
  if(!original)return;
  const data=recolourPhoto(original.data,masks,palette),display=finishEdges(data,edgePlan);
  for(const id of ['hero-photo','custom-photo','explore-photo']){
   const canvas=$(id);if(canvas.width!==original.width||canvas.height!==original.height){canvas.width=original.width;canvas.height=original.height}
   canvas.getContext('2d').putImageData(new ImageData(display,original.width,original.height),0,0);canvas.hidden=false;
  }
  if(pack){const shapes=[];for(const side of ['left','right']){const c=$('pad-'+side),p=extractPad(data,original.width,original.height,pack,side);c.width=p.width;c.height=p.height;c.getContext('2d').putImageData(new ImageData(p.data,p.width,p.height),0,0);if(!geometry)shapes.push(padSilhouette(p.data,p.width,p.height))}if(!geometry)geometry=shapes;}
  syncMotion();
  $('hero-fallback').hidden=true;$('custom-fallback').hidden=true;$('hero-empty').hidden=true;$('custom-empty').hidden=true;
  $('photo-status').textContent=Object.values(palette).filter(Boolean).length+' coloured areas · '+Object.keys(masks).length+' available areas';
 }
 function change(c){if(!original||!masks[zone.value])return;try{palette=setZone(palette,zone.value,c);persist();render();refresh();$('setup-status').textContent='Colour updated.'}catch(e){$('setup-status').textContent=e.message;hex.focus()}}
 zone.addEventListener('change',refresh);picker.addEventListener('change',()=>change(picker.value));$('apply').addEventListener('click',()=>change(hex.value));hex.addEventListener('keydown',e=>{if(e.key==='Enter')change(hex.value)});
 $('reset-zone').addEventListener('click',()=>change(null));$('reset-all').addEventListener('click',()=>{palette=emptyPalette();persist();render();refresh()});
 async function decode(blob){let b,url;try{if(typeof createImageBitmap==='function'){try{b=await createImageBitmap(blob)}catch{}}if(!b){url=URL.createObjectURL(blob);b=new Image();await new Promise((resolve,reject)=>{b.onload=resolve;b.onerror=()=>reject(Error('Unable to decode photograph'));b.src=url})}const w=b.width,h=b.height;if(w*h>12000000)throw Error('Image exceeds 12 megapixels');const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(b,0,0);return ctx.getImageData(0,0,w,h)}finally{if(b?.close)b.close();if(url)URL.revokeObjectURL(url)}}
 async function loadPack(){
  const token=++revision,root='assets/preview/';
  const [mr,pr]=await Promise.all([fetch(root+'manifest.json'),fetch(root+'front-pair.png')]);
  if(!mr.ok||!pr.ok)throw Error('Prepared local asset pack missing. Extract the ZIP into this draft directory.');
  const [m,img]=await Promise.all([mr.json(),pr.blob().then(decode)]);
  validatePack(m,img.width,img.height);
  const loaded={};for(const z of ZONES){const path=m.masks?.[z];if(path!=='masks/'+z+'.png')continue;const r=await fetch(root+path);if(!r.ok)throw Error('Missing local mask: '+z);loaded[z]=cleanAccentMask(decodeMask(await decode(await r.blob()),img.width,img.height),img.width,img.height)}
  if(token!==revision)return;
  Object.assign(loaded,deriveLettering(img.data,img.width,img.height));
  loaded['main-face']=deriveMainFace(img.data,loaded,img.width,img.height);
  if(!loaded['main-face'].some(Boolean))throw Error('Main face mask is empty');
  for(const option of [...zone.options])if(!loaded[option.value])option.remove();
  zone.value='main-face';
  original=img;edgePlan=prepareEdges(img.data,img.width,img.height);pack=m;masks=loaded;zoneLabels=Object.fromEntries(ZONES.filter(z=>typeof m.zoneLabels?.[z]==='string').map(z=>[z,m.zoneLabels[z]]));palette=loadPalette();render();refresh();$('take-ice').disabled=false;if(m.iceSpray?.approved===true&&m.iceSpray?.source&&m.iceSpray?.license)iceLayer.loadTexture(m.iceSpray.path).then(ok=>{ $('ride-track').dataset.iceTexture=ok?'ready':'unavailable';if(ok)schedule()});$('setup-status').textContent='Photographs and '+Object.keys(masks).length+' colour zones ready.';
 }
 refresh();showPanel(location.hash.slice(1),false);
 
 loadPack().catch(e=>{$('hero-empty').hidden=false;$('custom-empty').textContent='Interactive colour controls could not initialize. Reload to retry.';$('setup-status').textContent=e.message;console.error(e)});
 
}
