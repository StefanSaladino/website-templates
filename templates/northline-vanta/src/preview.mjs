import {ZONES,SWATCHES,emptyPalette,setZone,restorePalette,recolourPhoto,deriveMainFace,cleanAccentMask,deriveLettering} from './colour.mjs?v=f07n';
import {clamp} from './motion.mjs';
import {campaignFrame} from './campaign.mjs?v=f07n';
import {iceState,createIceLayer} from './ice.mjs?v=f07n';
import {padSilhouette} from './silhouette.mjs?v=f07n';
import {validatePack,extractPad,decodeMask,brandingStatus} from './photo-pack.mjs?v=f07n';
import {createSimulator} from './simulator.mjs?v=f07n';
import {prepareEdges,finishEdges} from './photo-edges.mjs?v=f07n';
import {SIDE_FILES,prepareSidePhoto,paintSidePhoto,sidePose,buildRotationFrames,rotationFrame} from './side-photo.mjs?v=f07n';
import {contourPlan,paintContour} from './contour.mjs?v=f07n';
import {refineDetailPhoto} from './detail-contour.mjs?v=f07n';
import {createPadRenderer,createPhotoPresenter} from './device-render.mjs?v=f07n';
import {TEAM_PRESETS,PRESET_ZONES,paletteForPreset,matchingPreset} from './team-presets.mjs?v=f08a';
const $=id=>document.getElementById(id);
start();
function start(){
 $('app').hidden=false;
 let original=null,masks={},palette=emptyPalette(),revision=0,pack=null,zoneLabels={},frame=0,chapter=-1;
 const simulator=createSimulator();let panel='customize',lastStatus='',viewToken=0;
 let geometry=null,edgePlan=null,splitEdgePlans={},sidePhotos=null,rotationFrames=null,rotationGeneration=0;
 function prepareRotation(){if(!sidePhotos||rotationFrames)return;rotationFrames=Object.fromEntries(['left','right'].map(side=>[side,buildRotationFrames($('pad-'+side),$('side-'+side),side)]));rotationGeneration++;}
 const padRenderer=createPadRenderer($('pad-display'));
 const presenters=['custom-photo','explore-photo'].map(id=>createPhotoPresenter($(id),$(id+'-display')));
 const detailCache=new Map();
 async function prepareDetail(img){
  if(detailCache.has(img))return detailCache.get(img);
  const promise=(async()=>{await img.decode();const source=document.createElement('canvas');source.width=img.naturalWidth;source.height=img.naturalHeight;const ctx=source.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);const raw=ctx.getImageData(0,0,source.width,source.height);let result;
   try{result=refineDetailPhoto(raw.data,raw.width,raw.height);}catch(e){console.warn('Detail contour fallback',e);result={data:finishEdges(raw.data,prepareEdges(raw.data,raw.width,raw.height,true)),metrics:{method:'boundary-antialias-fallback',reason:e.message}};}
   ctx.putImageData(new ImageData(result.data,raw.width,raw.height),0,0);const display=img.nextElementSibling,presenter=createPhotoPresenter(source,display,img);display.dataset.edgeMetrics=JSON.stringify(result.metrics);return {presenter,display};})();
  detailCache.set(img,promise);try{return await promise;}catch(e){detailCache.delete(img);throw e;}
 }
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
 const team=$('preset-team'),search=$('preset-search'),applyPreset=$('preset-apply');
 let appliedPreset='';
 function listPresets(){const previous=team.value,q=search.value.trim().toLowerCase();team.replaceChildren(new Option('Choose a colourway',''));for(const category of ['Current','Alternate','Retro']){const matches=TEAM_PRESETS.filter(p=>p.category===category&&p.name.toLowerCase().includes(q));if(!matches.length)continue;const group=document.createElement('optgroup');group.label=category;for(const p of matches)group.append(new Option(p.name,p.id));team.append(group);}if([...team.options].some(o=>o.value===previous))team.value=previous;previewPreset();}
 function previewPreset(){const p=TEAM_PRESETS.find(p=>p.id===team.value);$('preset-colours').replaceChildren();if(p)for(const c of p.colours){const chip=document.createElement('span');chip.style.backgroundColor=c;chip.title=c;chip.setAttribute('aria-label',c);$('preset-colours').append(chip);}applyPreset.disabled=!original||!p;}
 search.addEventListener('input',listPresets);team.addEventListener('change',previewPreset);
 applyPreset.addEventListener('click',()=>{if(!original||!team.value||!PRESET_ZONES.every(z=>masks[z]))return;const p=TEAM_PRESETS.find(p=>p.id===team.value);palette=paletteForPreset(p.id);appliedPreset=p.id;persist();render();refresh();$('preset-status').textContent=p.name+' applied. All nine areas remain editable.';});
 listPresets();
 function refresh(){
  const valid=!!(original&&masks[zone.value]);
  zone.disabled=!original;team.disabled=search.disabled=!original;previewPreset();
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
  track.dataset.movement=q.phase;track.dataset.action=q.action;track.dataset.phaseProgress=String(q.local);track.dataset.pushLoad=String(q.load);track.dataset.pushSide=q.push||'none';track.dataset.sprayStrength=String(state.active?q.spray:0);track.dataset.sealGap=String(q.sealGap);track.dataset.ground=String(q.ground);track.dataset.contactY=q.contact.map(v=>v.y).join(',');track.dataset.padLength=String(q.pads[0].h);track.dataset.stance=state.stance;track.dataset.busy=String(state.active);track.dataset.position=String(state.pos);track.dataset.stanceMetrics=JSON.stringify(q.stanceMetrics);
  for(const el of document.querySelectorAll('.movement-grid [data-command],.control-head [data-command]')){const active=state.active&&(el.dataset.command===state.command||(el.dataset.command==='reset'&&state.command==='recenter'));el.classList.toggle('is-running',active);}
  const status=state.active?state.command.replaceAll('-',' ')+' · '+q.action+(state.queued?' · '+state.queued+' queued':''):(state.stance==='butterfly'?'Butterfly':'Standing')+' · ready';
  if(status!==lastStatus){lastStatus=status;$('ice-status').textContent=status;}
  $('campaign-floor').style.opacity='1';hero.style.setProperty('--ice-line',(r.top-hero.getBoundingClientRect().top+q.ground)+'px');
  const reflections=[];
  function place(c,v){c.style.width=v.w+'px';c.style.height=v.h+'px';c.style.transform='translate3d('+(v.x-v.w/2)+'px,'+(v.y-v.h/2)+'px,0) rotate('+v.a+'deg)';c.dataset.pose=JSON.stringify({x:v.x,y:v.y,w:v.w,h:v.h,a:v.a});}
  for(const [i,side] of ['left','right'].entries()){
   const c=$('pad-'+side),s=$('side-'+side),blend=$('blend-'+side),v=q.pads[i],mix=sidePhotos?v.viewMix:0;
   place(c,v);c.dataset.viewMix=String(mix);c.style.opacity=mix>0?'0':'1';s.hidden=true;s.style.opacity='0';blend.hidden=true;
   reflections[i]=[{image:c,pose:v,opacity:1}];
   if(mix>0){
    const p=sidePose(v,sidePhotos[side],q.contact[i],q.ground,r.width,r.height);place(s,p);s.dataset.contactY=String(p.contactY);s.dataset.contactX=String(p.contactX);s.dataset.bounds=p.bounds.join(',');
    if(mix>=.999){s.hidden=false;s.style.opacity='1';reflections[i]=[{image:s,pose:p,opacity:1}];}
    else{
     const frame=rotationFrame(rotationFrames[side],mix),combined=sidePose(v,frame,q.contact[i],q.ground,r.width,r.height);
     if(blend.dataset.frame!==String(frame.mix)||blend.dataset.palette!==String(rotationGeneration)){
      blend.width=frame.w;blend.height=frame.h;blend.getContext('2d').drawImage(frame.image,0,0);blend.dataset.frame=String(frame.mix);blend.dataset.palette=String(rotationGeneration);
     }
     place(blend,combined);blend.hidden=false;blend.dataset.contactY=String(combined.contactY);blend.dataset.bounds=combined.bounds.join(',');reflections[i]=[{image:blend,pose:combined,opacity:1}];
    }
   }
  }
  padRenderer.draw(reflections,r.width,r.height);
  iceLayer.draw(q,iceState(0,0,state.active?1:0,r.width,r.height,q),[$('pad-left'),$('pad-right')],reflections);
  if(state.active)schedule();
 }
 function schedule(){if(!frame&&!document.hidden&&panel==='ride-track'&&!motionDisabled())frame=requestAnimationFrame(pose)}
 function syncMotion(){const on=!!pack&&!motionDisabled();$('motion-toggle').hidden=!pack;$('motion-toggle').textContent=on?'Pause motion':'Enable motion';$('motion-toggle').setAttribute('aria-pressed',String(on));$('ride-track').classList.toggle('is-motion',on);$('hero-photo').hidden=on||!original;for(const side of ['left','right']){$('pad-'+side).hidden=!on;if(!on){$('side-'+side).hidden=true;$('blend-'+side).hidden=true;}}
  for(const el of document.querySelectorAll('[data-command]'))el.disabled=!on;
  simulator.visibility(on&&panel==='ride-track'&&!document.hidden);
  if(on)schedule();else{padRenderer.clear();iceLayer.clear();if(frame){cancelAnimationFrame(frame);frame=0}$('ice-status').textContent='Motion paused · enable to continue';}
 }
 function showPanel(id,focus=true){
  if(!['customize','ride-track','construction'].includes(id))id='customize';
  panel=id;for(const p of ['customize','ride-track','construction'])$(p).hidden=p!==id;
  for(const a of document.querySelectorAll('header [data-panel]')){if(a.dataset.panel===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
  if(id==='ride-track'){prepareRotation();if(!pack){$('ice-status').textContent='Preparing your pads…';}syncMotion();}
  else{simulator.visibility(false);if(frame){cancelAnimationFrame(frame);frame=0}}
  for(const presenter of presenters)presenter.draw();if(id==='construction')for(const [img,promise] of detailCache)if(!img.closest('article').hidden)promise.then(v=>v.presenter.draw()).catch(()=>{});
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
  if(img){let message=figure.querySelector('.image-error');if(message)message.remove();img.loading='eager';try{await img.decode();if(token!==viewToken)return;img.hidden=false;const detail=await prepareDetail(img);if(token!==viewToken)return;detail.presenter.draw();if(!detail.display.hidden)img.classList.add('detail-presented');}catch{if(token!==viewToken)return;img.hidden=true;message=document.createElement('p');message.className='image-error';message.textContent='Photograph could not load. ';const retry=document.createElement('button');retry.type='button';retry.textContent='Retry photograph';retry.addEventListener('click',()=>{detailCache.delete(img);img.classList.remove('detail-presented');img.nextElementSibling.hidden=true;img.src=img.src.split('?')[0]+'?retry='+Date.now();button.click()});message.append(retry);figure.append(message)}}
 });
 function persist(){try{localStorage.setItem('northline-vanta-palette-v1',JSON.stringify(palette))}catch{}}
 function loadPalette(){try{return restorePalette(JSON.parse(localStorage.getItem('northline-vanta-palette-v1')||'{}'))}catch{return emptyPalette()}}
 function chooseZone(id){if(!masks[id])return;zone.value=id;refresh()}
 $('custom-photo').addEventListener('click',e=>{if(!original)return;const canvas=e.currentTarget,r=canvas.getBoundingClientRect(),scale=Math.min(r.width/canvas.width,r.height/canvas.height),x=Math.floor((e.clientX-r.left-(r.width-canvas.width*scale)/2)/scale),y=Math.floor((e.clientY-r.top-(r.height-canvas.height*scale)/2)/scale);if(x<0||y<0||x>=canvas.width||y>=canvas.height)return;const i=y*canvas.width+x;const ids=Object.keys(masks).filter(z=>masks[z][i]>100).sort((a,b)=>masks[b][i]-masks[a][i]);if(ids.length)chooseZone(ids[0]);});
 function render(){
  if(!original)return;
  const data=recolourPhoto(original.data,masks,palette),display=paintContour(data,edgePlan);
  for(const id of ['hero-photo','custom-photo','explore-photo']){
   const canvas=$(id);if(canvas.width!==original.width||canvas.height!==original.height){canvas.width=original.width;canvas.height=original.height}
   canvas.getContext('2d').putImageData(new ImageData(display,original.width,original.height),0,0);canvas.hidden=false;
  }
  for(const presenter of presenters)presenter.invalidate();
  if(pack){const shapes=[];for(const side of ['left','right']){const c=$('pad-'+side),p=extractPad(data,original.width,original.height,pack,side);c.width=p.width;c.height=p.height;const plan=splitEdgePlans[side]||(splitEdgePlans[side]=contourPlan(p.data,p.width,p.height,side));const smoothPhoto=paintContour(p.data,plan);c.getContext('2d').putImageData(new ImageData(smoothPhoto,p.width,p.height),0,0);if(!geometry)shapes.push(padSilhouette(smoothPhoto,p.width,p.height))}if(!geometry)geometry=shapes;}
  if(sidePhotos)for(const side of ['left','right']){const p=sidePhotos[side],c=$('side-'+side);c.width=p.w;c.height=p.h;c.getContext('2d').putImageData(new ImageData(paintSidePhoto(p,palette),p.w,p.h),0,0);}
  $('customize').dataset.contourMetrics=JSON.stringify([edgePlan.metrics,...Object.values(splitEdgePlans).map(p=>p.metrics)]);rotationFrames=null;if(panel==='ride-track')prepareRotation();
  syncMotion();
  $('hero-fallback').hidden=true;$('custom-fallback').hidden=true;$('hero-empty').hidden=true;$('custom-empty').hidden=true;
  $('photo-status').textContent=Object.values(palette).filter(Boolean).length+' coloured areas · '+Object.keys(masks).length+' available areas';
 }
 function change(c){if(!original||!masks[zone.value])return;try{palette=setZone(palette,zone.value,c);if(appliedPreset){$('preset-status').textContent='Colourway customized.';appliedPreset='';}persist();render();refresh();$('setup-status').textContent='Colour updated.'}catch(e){$('setup-status').textContent=e.message;hex.focus()}}
 zone.addEventListener('change',refresh);picker.addEventListener('change',()=>change(picker.value));$('apply').addEventListener('click',()=>change(hex.value));hex.addEventListener('keydown',e=>{if(e.key==='Enter')change(hex.value)});
 $('reset-zone').addEventListener('click',()=>change(null));$('reset-all').addEventListener('click',()=>{palette=emptyPalette();appliedPreset='';team.value='';search.value='';listPresets();$('preset-status').textContent='';persist();render();refresh()});
 async function decode(blob){let b,url;try{if(typeof createImageBitmap==='function'){try{b=await createImageBitmap(blob)}catch{}}if(!b){url=URL.createObjectURL(blob);b=new Image();await new Promise((resolve,reject)=>{b.onload=resolve;b.onerror=()=>reject(Error('Unable to decode photograph'));b.src=url})}const w=b.width,h=b.height;if(w*h>12000000)throw Error('Image exceeds 12 megapixels');const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(b,0,0);return ctx.getImageData(0,0,w,h)}finally{if(b?.close)b.close();if(url)URL.revokeObjectURL(url)}}
 async function loadPack(){
  const token=++revision,root='assets/preview/';
  const [mr,pr]=await Promise.all([fetch(root+'manifest.json'),fetch(root+'front-pair.png')]);
  if(!mr.ok||!pr.ok)throw Error('Prepared local asset pack missing. Extract the ZIP into this draft directory.');
  const [m,img]=await Promise.all([mr.json(),pr.blob().then(decode)]);
  validatePack(m,img.width,img.height);
  const loaded={};for(const z of ZONES){const path=m.masks?.[z];if(path!=='masks/'+z+'.png')continue;const r=await fetch(root+path);if(!r.ok)throw Error('Missing local mask: '+z);loaded[z]=cleanAccentMask(decodeMask(await decode(await r.blob()),img.width,img.height),img.width,img.height)}
  // Side views are optional on load failure: keep the front-only simulator
  // functional, surface the fallback, and never substitute mirrored artwork.
  try{const res=await fetch(root+SIDE_FILES.right);if(!res.ok)throw Error('Missing medial photograph');const img=await decode(await res.blob());const views=['left','right'].map(side=>[side,prepareSidePhoto(img,side)]);sidePhotos=Object.fromEntries(views);$('ride-track').dataset.sideViews='ready';$('ride-track').dataset.sideMetrics=JSON.stringify(Object.fromEntries(views.map(([side,p])=>[side,p.metrics])));}catch(e){$('ride-track').dataset.sideViews='unavailable';console.warn('Side photo fallback',e);}
  if(token!==revision)return;
  Object.assign(loaded,deriveLettering(img.data,img.width,img.height));
  loaded['main-face']=deriveMainFace(img.data,loaded,img.width,img.height);
  if(!loaded['main-face'].some(Boolean))throw Error('Main face mask is empty');
  for(const option of [...zone.options])if(!loaded[option.value])option.remove();
  zone.value='main-face';
  original=img;edgePlan=contourPlan(img.data,img.width,img.height,'pair');pack=m;masks=loaded;zoneLabels=Object.fromEntries(ZONES.filter(z=>typeof m.zoneLabels?.[z]==='string').map(z=>[z,m.zoneLabels[z]]));palette=loadPalette();appliedPreset=matchingPreset(palette);if(appliedPreset){team.value=appliedPreset;$('preset-status').textContent='Saved colourway restored.';}render();refresh();$('take-ice').disabled=false;if(m.iceSpray?.approved===true&&m.iceSpray?.source&&m.iceSpray?.license)iceLayer.loadTexture(m.iceSpray.path).then(ok=>{ $('ride-track').dataset.iceTexture=ok?'ready':'unavailable';if(ok)schedule()});$('setup-status').textContent='Photographs and '+Object.keys(masks).length+' colour zones ready.'+(sidePhotos?' Medial T-push profiles ready.':' Side profiles unavailable; front-only motion enabled.');
 }
 refresh();showPanel(location.hash.slice(1),false);
 
 loadPack().catch(e=>{$('hero-empty').hidden=false;$('custom-empty').textContent='Interactive colour controls could not initialize. Reload to retry.';$('setup-status').textContent=e.message;console.error(e)});
 
}
