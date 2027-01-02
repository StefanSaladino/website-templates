(()=>{"use strict";
const root=document.documentElement,cinema=document.querySelector('.cinema'),stage=document.querySelector('.cinema-stage'),hero=document.querySelector('.hero'),subject=document.querySelector('.hero-subject'),emblem=document.querySelector('.signature-emblem'),light=document.querySelector('#hero-light'),face=document.querySelector('#hero-face'),work=document.querySelector('.work'),arts=[...document.querySelectorAll('.artwork')],buttons=[...document.querySelectorAll('[data-project]')],nav=document.querySelector('.project-nav'),fragmentSvg=document.querySelector('.fragments'),reduced=matchMedia('(prefers-reduced-motion: reduce)'),sufficient=matchMedia(document.body.classList.contains('home-polish')?'(min-height: 620px), (min-width: 980px) and (min-height: 400px) and (any-hover: hover)':'(min-height: 520px)'),short=matchMedia(document.body.classList.contains('home-polish')?'(min-width: 980px) and (max-height: 619.98px)':'not all'),ns='http://www.w3.org/2000/svg';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t,prop=(el,key,val)=>{const value=String(val);if(el.style.getPropertyValue(key)!==value)el.style.setProperty(key,value)};
let raf=0,active=-1,visible=true,tx=0,ty=0,x=0,y=0,touchTimer=0,last=0,phase=0,targetPhase=0,framePieces=[],heroRect=null,artRect=null,dirty=true,playing=false,geometry=null,frameMotionKey='';
let manualReduction=false;
try{manualReduction=sessionStorage.getItem('boomer-motion-reduced')==='1'}catch{}
const motionReduced=()=>reduced.matches||manualReduction;
const eventGallery=document.body.classList.contains('home-polish');
const enabled=()=>!motionReduced()&&sufficient.matches;
root.classList.toggle('motion-reduced',motionReduced());
const bridge=document.querySelector('.build-bridge'),bridgeGuide=bridge.querySelector('.bridge-rail-guide');
function svgElement(tag,attrs,parent){const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));if(parent)parent.append(e);return e}
/* Twelve cut areas of the approved lion, each with a continuous destination on the frame.
   Every piece is drawn once, as its own small picture, and then only moved, turned and faded.
   At the end the strips themselves ARE the border; no independent outline is faded in. */
const cellW=890/3,cellH=250;
function makePieces(){
 fragmentSvg.setAttribute('hidden','');fragmentSvg.dataset.renderReady='false';fragmentSvg.style.opacity='0';fragmentSvg.replaceChildren();framePieces=[];
 const batch=document.createDocumentFragment(),shape=document.querySelector('#hero-shape').getAttribute('d'),base=heroRect.w/890;
 // Clockwise frame order; source cells are mapped in perimeter order (including the four inner cells).
 const cells=[[0,0],[0,1],[0,2],[1,2],[2,2],[3,2],[3,1],[3,0],[2,0],[1,0],[2,1],[1,1]];
 cells.forEach(([row,col],i)=>{
  const xx=180+col*cellW,yy=100+row*cellH,cx=xx+cellW/2,cy=yy+cellH/2,w=cellW+.25,h=cellH+.25;
  const slice=svgElement('svg',{class:'fragment-slice','data-frame-piece':i,viewBox:[xx,yy,w,h].join(' '),width:w*base,height:h*base},batch);
  const grad=svgElement('linearGradient',{id:'piece-metal-'+i,x1:'.12',y1:'.08',x2:'.89',y2:'.92'},svgElement('defs',{},slice));
  for(const [offset,color] of [[0,'#65512b'],[.21,'#b8944d'],[.36,'#f1d49a'],[.43,'#957137'],[.63,'#5b4425'],[.81,'#d2af66'],[1,'#8b6b35']])svgElement('stop',{offset,'stop-color':color},grad);
  svgElement('path',{d:shape,'fill-rule':'evenodd',fill:'#4b3922',transform:'translate(6 9)'},slice);
  svgElement('path',{d:shape,'fill-rule':'evenodd',fill:'url(#piece-metal-'+i+')',stroke:'#cfb071','stroke-width':2.3},slice);
  const strip=document.createElement('div');strip.className='fragment-strip';strip.dataset.frameStrip=i;batch.append(strip);
  framePieces.push({slice,strip,cx,cy,row,col,base,w:0,h:0})
 });
 fragmentSvg.append(batch);
}
/* Place a strip by moving and scaling it. Its real size changes only when it comes to rest. */
function placeStrip(p,x,y,angle,length,thickness,w,h){
 if(p.w!==w||p.h!==h){p.w=w;p.h=h;p.strip.style.width=w.toFixed(3)+'px';p.strip.style.height=h.toFixed(3)+'px'}
 p.strip.style.transform='translate('+x.toFixed(3)+'px,'+y.toFixed(3)+'px) rotate('+angle.toFixed(3)+'deg) scale('+(length/w).toFixed(5)+','+(thickness/h).toFixed(5)+') translate(-50%,-50%)';
}
function clearPieces(){fragmentSvg.setAttribute('hidden','');fragmentSvg.dataset.renderReady='false';fragmentSvg.style.opacity='0';fragmentSvg.replaceChildren();framePieces=[];}
/* Find the largest complete 16:10 exhibition that fits the measured content.
   This runs on layout changes, never for each scroll frame. Shrinking can wrap
   the navigation, so remeasure its true height before settling the final width. */
function fitGallery(){
 const head=work.querySelector('.gallery-head'),gallery=work.querySelector('.gallery'),plane=arts[0].querySelector('.art-plane');
 const style=getComputedStyle(work),px=k=>parseFloat(style.getPropertyValue(k))||0;
 const available=work.clientHeight-px('padding-top')-px('padding-bottom');
 const limit=Math.max(1,Math.min(1080,work.clientWidth-px('padding-left')-px('padding-right')));
 if(short.matches){
  // Short laptop window: the heading and project names stand beside the picture, so only its caption shares the height.
  const grid=getComputedStyle(gallery),side=parseFloat(grid.gridTemplateColumns)+(parseFloat(grid.columnGap)||0),progress=work.querySelector('.project-progress');
  const tall=available-(arts[0].offsetHeight-plane.offsetHeight)-progress.offsetHeight-8;
  prop(work,'--gallery-width',Math.floor(Math.min(limit,side+Math.max(1,tall)*1.6))+'px');
  return;
 }
 let width=limit;
 const gap=()=>parseFloat(getComputedStyle(head).marginBottom)||0;
 for(let pass=0;pass<7;pass++){
  prop(work,'--gallery-width',Math.floor(width)+'px');
  const overhead=head.offsetHeight+gap()+gallery.offsetHeight-plane.offsetHeight;
  const next=Math.min(width,Math.max(1,(available-overhead-8)*1.6));
  if(width-next<1)break;
  width=next;
 }
 prop(work,'--gallery-width',Math.floor(width)+'px');
}
function measure(){
 fitGallery();
 if(innerWidth>700){
  const copy=hero.querySelector('.hero-copy'),offer=copy.querySelector('.hero-offer'),header=document.querySelector('[data-site-header]');
  // Use the real rendered offer position; offsetParent differs between engines.
  const copyShift=parseFloat(getComputedStyle(copy).getPropertyValue('--hero-copy-y'))||0;
  const offerTop=offer.getBoundingClientRect().top-hero.getBoundingClientRect().top-copyShift;
  // On a short laptop window the lion starts 78px down, and its drawn part ends a little above the bottom of its box.
  const height=Math.max(120,short.matches?(offerTop-84)/.953:offerTop-(header?.offsetHeight||72)-28);
  prop(hero,'--hero-emblem-width',Math.floor(height*.89)+'px');
 }else hero.style.removeProperty('--hero-emblem-width');
 const s=stage.getBoundingClientRect(),a=arts[0].querySelector('.art-plane').getBoundingClientRect(),im=arts[0].querySelector('img');
 const bounds=cinema.getBoundingClientRect(),guide=bridgeGuide.getBoundingClientRect();
 geometry={distance:readDistances(),origin:scrollY+bounds.top,stageHeight:s.height,guide:{left:guide.left-s.left,right:guide.right-s.left,top:guide.top-s.top}};frameMotionKey='';
 // Measure the resting emblem, not a pointer-tilted bounding box. CSS uses right:50% + translateX(50%) on mobile.
 const style=getComputedStyle(emblem),sub=subject.getBoundingClientRect(),ew=parseFloat(style.width),eh=ew*1000/890;
 const left=sub.right-parseFloat(style.right)-ew+(innerWidth<=700?ew/2:0),top=sub.top+parseFloat(style.top);
 const e={left,top,width:ew,height:eh};
 
 heroRect={x:e.left-s.left,y:e.top-s.top,w:e.width,h:e.height};
 // The article starts with the image plane. Use its untransformed grid box, NOT the clipped/revealing plane.
 // All five images are 16:10 and occupy exactly the same grid area.
 const w=parseFloat(getComputedStyle(im).width),height=w/1.6;
 artRect={x:a.left-s.left,y:a.top-s.top,w,h:height};
 dirty=false;
}
function select(n){if(n===active)return;active=n;if(eventGallery)selectedProject=requestedProject=n;arts.forEach((a,i)=>{const on=i===n;a.dataset.active=String(on);a.inert=enabled()&&!on;if(enabled()&&!on)a.setAttribute('aria-hidden','true');else a.removeAttribute('aria-hidden')});buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)))}
function pieces(p){
 if(p<=.15){if(framePieces.length)clearPieces();fragmentSvg.dataset.assembled='false';return;}
 if(!heroRect||!artRect)return;
 if(!framePieces.length)makePieces();
 const baseScale=heroRect.w/890;
 const border=innerWidth<=700?2.5:3, gap=1, pad=gap+border/2;
 const left=artRect.x-pad,right=artRect.x+artRect.w+pad,top=artRect.y-pad,bottom=artRect.y+artRect.h+pad;
 const width=right-left,height=bottom-top;
 const edges=[{x:left,y:top,dx:width,dy:0,angle:0},{x:right,y:top,dx:0,dy:height,angle:90},{x:right,y:bottom,dx:-width,dy:0,angle:180},{x:left,y:bottom,dx:0,dy:-height,angle:270}];
 // Frame stays mounted once formed; reversing the scroll reverses precisely the same construction.
 fragmentSvg.style.opacity=String(smooth((p-.15)/.07));
 fragmentSvg.dataset.assembled=String(p>=.81);
 fragmentSvg.dataset.thickness=String(border);
 framePieces.forEach((piece,i)=>{
  const {slice,strip,cx,cy,row,col,base}=piece;
  const edge=edges[Math.floor(i/3)],j=i%3,along=(j+.5)/3;
  const ex=edge.x+edge.dx*along,ey=edge.y+edge.dy*along;
  const length=Math.hypot(edge.dx,edge.dy)/3+border+.25;
  const sx=heroRect.x+(cx-180)*baseScale,sy=heroRect.y+(cy-100)*baseScale;
  const delay=(i%3)*.025;
  // First visibly cut and separate the lion. Only then travel to the four edges.
  const split=smooth((p-.22-delay)/.20),q=smooth((p-.39-delay)/(.40-delay));
  const separation=split*(1-q),offsetX=(col-1)*Math.min(25,heroRect.w*.055),offsetY=(row-1.5)*Math.min(17,heroRect.h*.029);
  const px=mix(sx,ex,q)+offsetX*separation,py=mix(sy,ey,q)+offsetY*separation;
  // Stretch and flatten each piece along its future rail. The strip grows in the same local group.
  const morph=smooth((p-.47-delay)/(.32-delay));
  // Rotate only toward the nearer horizontal/vertical rail orientation.
  const targetAngle=edge.angle===270?-90:edge.angle===180?0:edge.angle;
  const angle=mix((i%2?1:-1)*separation*7,targetAngle,q);
  const sxScale=mix(baseScale,length/(890/3),morph);
  const syScale=mix(baseScale,border/250,morph);
  slice.style.transform='translate('+px.toFixed(3)+'px,'+py.toFixed(3)+'px) rotate('+angle.toFixed(3)+'deg) scale('+(sxScale/base).toFixed(5)+','+(syScale/base).toFixed(5)+') translate('+(-cellW/2*base)+'px,'+(-cellH/2*base)+'px)';
  const stripMix=smooth((morph-.28)/.72);
  slice.style.opacity=(1-stripMix).toFixed(3);
  const railLength=mix(Math.max(10,baseScale*85),length,morph),railThickness=mix(Math.max(4,baseScale*30),border,morph);
  placeStrip(piece,px,py,angle,railLength,railThickness,length,morph===1?border:border*2);
  strip.style.opacity=stripMix.toFixed(3);
 });
 // The pieces are ready before the group is shown.
 fragmentSvg.dataset.renderReady='true';fragmentSvg.removeAttribute('hidden');
}
/* Each value is written on the element that uses it, never on the whole stage,
   so a scroll step does not ask the browser to restyle everything inside. */
const glows=document.createElement('div');glows.className='scene-glows';glows.setAttribute('aria-hidden','true');
const sheets=[0,1].map(()=>{const el=document.createElement('div');el.className='scene-glow';glows.append(el);return{el,key:''}});document.querySelector('.scene-light').append(glows);
const lit=glows,heroCopyParts=[...stage.querySelectorAll('.hero-copy,.scroll-note')],labelParts=[...stage.querySelectorAll('.gallery-head,.art-caption,.project-nav,.project-progress')],bridgeText=[...stage.querySelectorAll('.bridge-copy,.bridge-note')],progressBar=stage.querySelector('.project-progress span'),written=new Map();
function put(els,key,val){for(const el of Array.isArray(els)?els:[els]){let keys=written.get(el);if(!keys)written.set(el,keys={});const v=String(val);if(keys[key]!==v){keys[key]=v;el.style.setProperty(key,v)}}}
function unput(){written.forEach((keys,el)=>{for(const k in keys)el.style.removeProperty(k)});written.clear()}
/* Allocate independent scroll distances to the transformation and four artwork changes.
   The stage still uses native scrolling, with no wheel or touch interception. */
function readDistances(){
 const style=getComputedStyle(cinema),a=parseFloat(style.getPropertyValue('--intro-run'))||1.45,b=parseFloat(style.getPropertyValue('--project-run'))||.71;
 const bridgeRun=parseFloat(style.getPropertyValue('--bridge-run')),c=Number.isFinite(bridgeRun)?Math.max(0,bridgeRun):1.06,run=Math.max(1,cinema.offsetHeight-stage.offsetHeight),unit=run/(a+4*b+c);
 return {run,intro:unit*a,project:unit*b,bridge:unit*c};
}
function distances(){return geometry?.distance||readDistances()}
function progress(){
 const d=distances(),s=clamp(scrollY-(geometry?.origin??(scrollY+cinema.getBoundingClientRect().top)),0,d.run);
 const galleryEnd=d.intro+4*d.project;return s<=d.intro?s/d.intro:s<=galleryEnd||!d.bridge?Math.min(5,1+(s-d.intro)/d.project):5+(s-galleryEnd)/d.bridge;
}
let pace=0;
function easedPhase(target,dt){
 const delta=target-phase;
 if(Math.abs(delta)<.0015){pace=0;return target}
 // More deliberate motion across the first phase, including fast/reverse swipes.
 // Project browsing catches up quickly; do not slow normal page scrolling.
 const crossing=phase<1&&target>phase||phase>0&&target<1||phase>=5&&target>phase||phase>5&&target<phase;
 const distant=Math.abs(delta)>1.25;
 const tau=distant?95:crossing?180:115,rate=distant?7.5:crossing?1.55:5.5;
 // The speed itself builds up and dies down, so a flick or a change of direction never starts with a jerk.
 const wanted=Math.sign(delta)*Math.min(Math.abs(delta)/tau,rate/1000);
 pace+=(wanted-pace)*(1-Math.exp(-dt*4/tau));
 const step=pace*dt;
 if(step*delta>0&&Math.abs(step)>=Math.abs(delta)){pace=0;return target}
 return phase+step;
}
/* B10f — light reflected from the actual artwork, not another image or scene.
   Sample each local, authentic screenshot once. Only two small RGB vectors survive;
   no screenshot-derived image, canvas, or synthetic environment is displayed. */
const neutralPalette=[[102,91,71],[65,76,75]],palettes=arts.map(()=>neutralPalette),paletteReady=arts.map(()=>false);
function samplePalette(img){
 const c=document.createElement('canvas');c.width=48;c.height=30;
 const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas unavailable');
 ctx.drawImage(img,0,0,48,30);const data=ctx.getImageData(0,0,48,30).data;
 function region(from,to){
  let weight=0,sum=[0,0,0],fallback=[0,0,0],count=0;
  const bins=Array.from({length:12},()=>({weight:0,sum:[0,0,0]}));
  for(let y=2;y<28;y++)for(let x=from;x<to;x++){
   const k=(y*48+x)*4,r=data[k],g=data[k+1],b=data[k+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b),chroma=hi-lo,lum=.2126*r+.7152*g+.0722*b;
   if(data[k+3]<200||lum<19||lum>242)continue;
   fallback[0]+=r;fallback[1]+=g;fallback[2]+=b;count++;
   if(chroma<12)continue;
   let hue=hi===r?(g-b)/chroma:hi===g?2+(b-r)/chroma:4+(r-g)/chroma;
   hue=(hue+6)%6;const bin=bins[Math.floor(hue*2)%12],w=Math.pow(chroma/255,1.6)*Math.min(1,lum/55);
   bin.weight+=w;bin.sum[0]+=r*w;bin.sum[1]+=g*w;bin.sum[2]+=b*w;
  }
  // Use the strongest actual colour family, rather than averaging complementary colours into mud.
  const dominant=bins.reduce((a,b)=>a.weight>b.weight?a:b);
  if(dominant.weight>0.5){weight=dominant.weight;sum=dominant.sum}else if(count){weight=count;sum=fallback}else return [...neutralPalette[0]];
  const rgb=sum.map(n=>n/weight),peak=Math.max(...rgb,1),floor=Math.min(...rgb);
  // Gentle, bounded exposure compensation. Preserve the sampled colour relationship.
  const exposure=clamp(174/peak,.72,2.15);
  return rgb.map(v=>Math.round(clamp((v-floor)*exposure+floor*exposure*.87,24,196)));
 }
 return [region(1,24),region(24,47)];
}
let lastRenderedPhase=NaN,paletteDirty=true;
arts.forEach((a,i)=>{
 const img=a.querySelector('img');
 function readPalette(){
  if(paletteReady[i]||!img.naturalWidth)return;
  try{palettes[i]=samplePalette(img);paletteReady[i]=true;paletteDirty=true;img.dataset.paletteSource='capture';img.dataset.palette=palettes[i].flat().join(',');request()}
  catch{img.dataset.paletteSource='neutral-fallback'}
 }
 img.addEventListener('load',readPalette,{once:true});
 if(img.complete&&img.naturalWidth)readPalette();
});

function paintSheet(sheet,p){const a=p[0].join(' '),b=p[1].join(' ');if(sheet.key===a+'|'+b)return;sheet.key=a+'|'+b;sheet.el.style.setProperty('--ambient-primary',a);sheet.el.style.setProperty('--ambient-secondary',b)}
/* The current project's light lies underneath, the next one fades in above it: the same colours as mixing them, without repainting. */
function ambient(lo,next,blend){
 const under=sheets[lo%2],over=sheets[(lo+1)%2];
 paintSheet(under,palettes[lo]);put(under.el,'opacity',1);put(under.el,'z-index',0);
 put(over.el,'opacity',next===lo?0:blend.toFixed(3));put(over.el,'z-index',1);if(next!==lo)paintSheet(over,palettes[next]);
 stage.dataset.ambientFrom=String(lo);stage.dataset.ambientTo=String(next);
 stage.dataset.ambientBlend=blend.toFixed(3);
}
/* B12r: unfold the same twelve gold strips into one continuous L-shaped rail.
   Its lower endpoint is flush with the next section's rail. No replacement card. */
function buildHandoff(p){
 const moving=p>.01,t=clamp(p);
 const leave=smooth((t-.03)/.29),copy=smooth((t-.38)/.35);
 put(work,'--work-exit',1-leave);put(bridge,'--bridge-visible',moving?'visible':'hidden');put(bridgeText,'--bridge-copy',copy);put(bridgeText,'--bridge-copy-y',((1-copy)*14)+'px');put(bridge,'--bridge-surface',smooth((t-.12)/.5));put(lit,'--bridge-dim',smooth((t-.25)/.65));
 cinema.dataset.bridgeProgress=t.toFixed(4);
 fragmentSvg.toggleAttribute('data-moving',moving);
 if(!moving||!artRect){fragmentSvg.dataset.bridgeAssembled='false';return;}
 const guide=geometry.guide,border=innerWidth<=700?2.5:3,pad=1+border/2;
 const l=guide.left,r=guide.right,top=guide.top,bottom=geometry.stageHeight;
 // Four upper pieces trace the horizontal rail, eight form its vertical continuation.
 const targets=Array.from({length:12},(_,i)=>i<4?[r-(r-l)*i/4,top,r-(r-l)*(i+1)/4,top]:[l,top+(bottom-top)*(i-4)/8,l,top+(bottom-top)*(i-3)/8]);
 const al=artRect.x-pad,ar=artRect.x+artRect.w+pad,at=artRect.y-pad,ab=artRect.y+artRect.h+pad,aw=ar-al,ah=ab-at;
 const oldEdges=[[al,at,aw,0,0],[ar,at,0,ah,90],[ar,ab,-aw,0,0],[al,ab,0,-ah,-90]];
 framePieces.forEach((piece,i)=>{
  const [x,y,dx,dy,angle]=oldEdges[Math.floor(i/3)],fraction=(i%3+.5)/3,sx=x+dx*fraction,sy=y+dy*fraction,oldLen=Math.hypot(dx,dy)/3+border+.25;
  const [x1,y1,x2,y2]=targets[i],ex=(x1+x2)/2,ey=(y1+y2)/2,newAngle=x1===x2?(angle<0?-90:90):0;
  const delay=(i%4)*.025,move=smooth((t-.12-delay)/(.62-delay)),open=Math.sin(move*Math.PI);
  const px=mix(sx,ex,move)+(i%2?1:-1)*open*8,py=mix(sy,ey,move)+(i%3-1)*open*6;
  const len=mix(oldLen,Math.hypot(x2-x1,y2-y1)+border+.25,move),rot=mix(angle,newAngle,move);
  placeStrip(piece,px,py,rot,len,border,oldLen,border);
 });
 fragmentSvg.dataset.bridgeAssembled=String(t>=.74);
}
function draw(now){raf=0;if(document.hidden||!visible||playing)return;const dt=last?Math.min(50,now-last):16;last=now;const on=enabled();if(on&&(dirty||!geometry))measure();targetPhase=on?progress():0;
 // At the actual end of the pinned stage, finish rather than leave stale animation behind.
 const end=geometry?.distance.bridge?6:5,exiting=targetPhase>=end-.001&&geometry&&scrollY>geometry.origin+geometry.distance.run+2;
 const candidate=exiting?end:easedPhase(targetPhase,dt),q=Math.abs(candidate-targetPhase)<.0015?targetPhase:candidate;phase=q;cinema.dataset.targetPhase=targetPhase.toFixed(4);
 const intro=clamp(q),gallery=smooth((intro-.32)/.47),artReveal=smooth((intro-.81)/.18),heroCopy=1-smooth((intro-.17)/.23),labels=smooth((intro-.47)/.24);if(on&&(frameMotionKey===''||q!==lastRenderedPhase||paletteDirty)){lastRenderedPhase=q;paletteDirty=false;
put(lit,'--stage-light',gallery);put(heroCopyParts,'--hero-copy-opacity',heroCopy);put(heroCopyParts,'--hero-copy-y',(-18*(1-heroCopy))+'px');put(heroCopyParts,'--hero-copy-visible',intro<.40?'visible':'hidden');put(hero,'--hero-visible',q<.98?'visible':'hidden');put(hero,'--hero-events',q<.36?'auto':'none');put(subject,'--lion-opacity',1-smooth((intro-.15)/.07));put(labelParts,'--gallery-label-opacity',labels);put(work,'--gallery-visible',q>.28?'visible':'hidden');put(work,'--gallery-events',q>.97?'auto':'none');hero.inert=q>=.36;work.inert=q<=.97;
const frameKey=intro<1?intro.toFixed(5):q>5?'bridge-'+(q-5).toFixed(5):'assembled';
 if(frameKey!==frameMotionKey){
  // During the rail handoff, only write the final interpolated strip transforms.
  if(q<=5||!frameMotionKey.startsWith('bridge-')||!framePieces.length)pieces(intro);
  buildHandoff(clamp(q-5));frameMotionKey=frameKey;
 }if(q>5.18){work.inert=true;put(work,'--gallery-events','none')}
const last=arts.length-1,t=clamp(q-1,0,4)*last/4,lo=Math.min(last,Math.floor(t+1e-6)),blend=smooth((t-lo-.52)/.48),chosen=blend<.60?lo:Math.min(last,lo+1);select(chosen);ambient(lo,Math.min(last,lo+1),blend);put(progressBar,'--project-share',((t+1)/arts.length).toFixed(4));arts.forEach((a,i)=>{const first=i===lo,next=i===lo+1&&lo<last&&blend>0;const vis=String(first||next);if(a.dataset.visible!==vis)a.dataset.visible=vis;const z=next?'2':'1';if(a.style.zIndex!==z)a.style.zIndex=z;prop(a,'--image-clip',(q<1?(1-artReveal)*100:next?(1-blend)*100:0).toFixed(2)+'%');prop(a,'--image-scale',1);prop(a,'--image-y','0px');if(first||next||i===lo+1)a.querySelector('img').loading='eager'})
}
const ease=1-Math.exp(-dt/150);x+=(tx-x)*ease;y+=(ty-y)*ease;const strength=on?1-smooth((q-.02)/.12):1;prop(emblem,'--lion-x',(x*18*strength).toFixed(2)+'px');prop(emblem,'--lion-y',(y*11*strength).toFixed(2)+'px');prop(emblem,'--lion-rx',(-y*6*strength).toFixed(2)+'deg');prop(emblem,'--lion-ry',(x*8*strength).toFixed(2)+'deg');if(strength>0){const attr=(el,k,v)=>{if(el.getAttribute(k)!==v)el.setAttribute(k,v)};attr(light,'cx',(.46+x*.29).toFixed(4));attr(light,'cy',(.34+y*.29).toFixed(4));attr(face,'x1',(.12+x*.13).toFixed(3));attr(face,'x2',(.89+x*.08).toFixed(3));}emblem.dataset.lightX=x.toFixed(3);emblem.dataset.lightY=y.toFixed(3);cinema.dataset.phase=q.toFixed(4);if(!motionReduced()&&(Math.abs(targetPhase-q)>.0015||Math.abs(tx-x)+Math.abs(ty-y)>.005))request();else last=0}
function request(){if(!raf&&visible&&!document.hidden&&!playing&&!motionReduced())raf=requestAnimationFrame(draw)}
function resetLion(){clearTimeout(touchTimer);tx=ty=x=y=0;for(const key of ['--lion-x','--lion-y','--lion-rx','--lion-ry'])emblem.style.removeProperty(key);light.setAttribute('cx','.46');light.setAttribute('cy','.34');emblem.dataset.lightX='0';emblem.dataset.lightY='0'}
function setup(){projectRequest++;geometry=null;frameMotionKey='';lastRenderedPhase=NaN;const on=enabled();root.classList.toggle('cinema-active',on);nav.hidden=!on&&!eventGallery;active=-1;dirty=true;if(on){nav.closest('.gallery').removeAttribute('data-gallery-ready');arts.forEach(a=>{a.hidden=false;a.inert=false;a.removeAttribute('aria-hidden')});measure();phase=targetPhase=progress();select(Math.min(arts.length-1,Math.max(0,Math.round(phase-1))));request()}else{phase=targetPhase=0;hero.inert=work.inert=false;stage.removeAttribute('style');unput();clearPieces();fragmentSvg.dataset.assembled='false';arts.forEach(a=>{a.inert=false;a.removeAttribute('style');a.removeAttribute('aria-hidden');delete a.dataset.active;delete a.dataset.visible});if(eventGallery)showProject(selectedProject);if(motionReduced()){cancelAnimationFrame(raf);raf=0;resetLion()}else request()}}
function seek(q){if(!enabled())return;const top=scrollY+cinema.getBoundingClientRect().top,d=distances(),offset=q<=1?d.intro*q:q<=5?d.intro+d.project*(q-1):d.intro+4*d.project+d.bridge*(q-5);scrollTo({top:top+offset,behavior:motionReduced()?'instant':'smooth'})}
// Accessible direct-selection alternative for reduced motion and short screens.
let selectedProject=0,requestedProject=0,projectRequest=0;
const workAccents=['37 69 76','46 58 79','92 70 48','70 65 55','84 49 32','46 73 63'];
function showProject(index){
 selectedProject=(index+arts.length)%arts.length;
 requestedProject=selectedProject;
 work.style.setProperty('--work-accent',workAccents[selectedProject]);
 arts.forEach((article,i)=>{
  const selected=i===selectedProject;
  article.hidden=!selected;
  article.inert=!selected;
  if(selected){article.querySelector('img').loading='eager';article.removeAttribute('aria-hidden')}
  else article.setAttribute('aria-hidden','true');
 });
 buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===selectedProject)));
 nav.hidden=false;
 nav.closest('.gallery').setAttribute('data-gallery-ready','');
}
// Preload the small, already-authorized local portfolio images. Leave the
// previous project visible until its replacement decodes; never flash a blank frame.
if(eventGallery)arts.forEach(article=>{const img=article.querySelector('img');img.loading='eager';img.decode().catch(()=>{});});
async function chooseProject(index){
 const next=(index+arts.length)%arts.length;
 requestedProject=next;
 const token=++projectRequest;
 const img=arts[next].querySelector('img');
 try{if(!img.complete||!img.naturalWidth)await img.decode()}catch{}
 if(token===projectRequest&&!enabled())showProject(next);
}
buttons.forEach((b,i)=>b.addEventListener('click',()=>enabled()?seek(1+i*4/Math.max(1,arts.length-1)):eventGallery?chooseProject(i):null));
if(eventGallery)nav.addEventListener('keydown',e=>{
 const keys=['ArrowLeft','ArrowUp','ArrowRight','ArrowDown','Home','End'];
 if(!keys.includes(e.key))return;
 e.preventDefault();
 const current=enabled()?Math.max(0,active):requestedProject;
 const next=e.key==='Home'?0:e.key==='End'?arts.length-1:current+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1);
 if(enabled())seek(1+((next+arts.length)%arts.length)*4/Math.max(1,arts.length-1));else chooseProject(next);
 buttons[(next+arts.length)%arts.length].focus({preventScroll:true});
});
document.querySelectorAll('[data-work-link]').forEach(a=>a.addEventListener('click',e=>{if(enabled()){e.preventDefault();seek(1);history.replaceState(null,'','#work')}}));
function pointer(e){if(motionReduced()||playing||phase>.15)return;const r=hero.getBoundingClientRect();tx=clamp((e.clientX-r.left)/r.width*2-1,-1,1);ty=clamp((e.clientY-r.top)/r.height*2-1,-1,1);request()}
hero.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')pointer(e)},{passive:true});hero.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'){tx=ty=0;request()}},{passive:true});hero.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){clearTimeout(touchTimer);pointer(e);touchTimer=setTimeout(()=>{tx=ty=0;request()},1150)}},{passive:true});hero.addEventListener('pointercancel',()=>{tx=ty=0;request()},{passive:true});
addEventListener('scroll',()=>{if(enabled())request()},{passive:true});/* A phone's address bar sliding away also counts as a resize, but the stage keeps its size (svh) and nothing has moved. */
let lastWidth=innerWidth;const touchScreen=matchMedia('(pointer: coarse)');
addEventListener('resize',()=>{if(touchScreen.matches&&innerWidth===lastWidth)return;lastWidth=innerWidth;dirty=true;if(playing)finish(false);request()},{passive:true});reduced.addEventListener('change',()=>{if(playing)finish(false);setup()});sufficient.addEventListener('change',setup);new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(!visible){cancelAnimationFrame(raf);raf=0;last=0}else{dirty=true;
 // Back on screen after a jump: start from where the page is now instead of replaying everything in between.
 if(enabled()&&!playing){measure();phase=progress();pace=0}
 request()}}).observe(cinema);new IntersectionObserver(([e])=>cinema.toggleAttribute('data-away',!e.isIntersecting),{rootMargin:'60% 0px'}).observe(cinema);document.addEventListener('visibilitychange',()=>{last=0;request()});
setup();if('ResizeObserver' in window){const layoutObserver=new ResizeObserver(()=>{dirty=true;request()});layoutObserver.observe(stage);layoutObserver.observe(hero.querySelector('.hero-copy'));layoutObserver.observe(hero.querySelector('.hero-offer'))}document.fonts?.ready.then(()=>{dirty=true;request()});if(location.hash==='#work'&&enabled())requestAnimationFrame(()=>seek(1));
/* B12r: a reversible travelling light on the actual document rail.
   All service text is static and visible, including reduced motion and no JS. */
const connected=document.querySelector('.connected-experience'),chapters=[...connected.querySelectorAll('[data-chapter]')];
let railRaf=0,railBox=null,railChapter=null;
const railFill=connected.querySelector('.continuity-fill'),railLight=connected.querySelector('.continuity-light');
function measureRail(){const y=scrollY,b=connected.getBoundingClientRect();railBox={top:b.top+y,height:Math.max(1,b.height),focus:innerHeight*.45,chapters:chapters.map(e=>{const r=e.getBoundingClientRect();return[e,r.top+y,r.bottom+y]})}}
function drawRail(){
 railRaf=0;
 if(motionReduced()){connected.removeAttribute('data-rail-motion');railFill.style.removeProperty('transform');railLight.style.removeProperty('transform');chapters.forEach(e=>e.removeAttribute('data-current'));railChapter=null;railBox=null;return;}
 if(!railBox)measureRail();
 const {top,height,focus}=railBox,y=scrollY,at=y+focus;
 if(top-y>innerHeight||top+height<y)return;
 const share=clamp((at-top)/height);
 if(!connected.hasAttribute('data-rail-motion'))connected.setAttribute('data-rail-motion','');
 railFill.style.transform='scaleY('+share.toFixed(5)+')';
 railLight.style.transform='translate3d(0,'+(clamp(share,.005,.995)*height).toFixed(1)+'px,0) translateY(-50%)';
 const current=railBox.chapters.find(([,a,b])=>a<=at&&b>at)?.[0]||null;
 if(current!==railChapter){railChapter?.removeAttribute('data-current');current?.setAttribute('data-current','');railChapter=current}
}
function requestRail(){if(!railRaf)railRaf=requestAnimationFrame(drawRail)}
const railMoved=()=>{railBox=null;requestRail()};let railWidth=innerWidth;
addEventListener('scroll',requestRail,{passive:true});addEventListener('resize',()=>{if(touchScreen.matches&&innerWidth===railWidth)return;railWidth=innerWidth;railMoved()},{passive:true});reduced.addEventListener('change',railMoved);
if('ResizeObserver' in window){const o=new ResizeObserver(railMoved);o.observe(connected);o.observe(cinema)}requestRail();
/* Restore the original 2.25s centered lion travel and match cut.
   The original vector is rendered as a self-contained image, not a second inline SVG. */
const opening=document.querySelector('#opening'),travel=opening.querySelector('.opening-travel'),introImage=travel.querySelector('img'),veil=opening.querySelector('.opening-veil'),skip=opening.querySelector('#skip-opening'),replay=document.querySelector('#replay-opening'),outside=[...document.body.children].filter(e=>e!==opening&&!['SCRIPT','STYLE'].includes(e.tagName));let travels=[],primer=0,timer=0,keyboard=false,prior=null,openingToken=0;
function finish(manual=false){
 if(!playing)return;playing=false;openingToken++;clearTimeout(timer);clearTimeout(primer);
 const had=opening.contains(document.activeElement);if(had)document.activeElement.blur();
 travel.style.visibility='hidden';opening.hidden=true;travels.forEach(a=>a.cancel());travels=[];root.classList.remove('opening-active','intro-arriving');outside.forEach(e=>e.inert=false);
 if(keyboard&&had){const target=prior&&prior.isConnected&&prior!==document.body&&prior!==replay?prior:document.querySelector('.brand');target.focus({preventScroll:true})}
 prior=null;dirty=true;last=0;request();
}
function play(){
 if(playing||motionReduced())return;cancelAnimationFrame(raf);raf=0;resetLion();clearPieces();
 if(emblem.getBoundingClientRect().width<10){request();return;}
 playing=true;prior=document.activeElement;if(prior!==document.body)prior.blur();root.classList.add('opening-active');outside.forEach(e=>e.inert=true);
 const rect=emblem.getBoundingClientRect(),duration=2450,w=Math.min(innerWidth*.62,innerHeight*.45,300),h=w*1000/890,fromX=(innerWidth-w)/2,fromY=(innerHeight-h)/2;
 // Drawn at its final size, so it lands sharp, and handed to the browser as one finished movement:
 // pictures and fonts that are still arriving can no longer hold it up.
 const start='translate3d('+(fromX-rect.left)+'px,'+(fromY-rect.top)+'px,0) scale('+(w/rect.width)+','+(h/rect.height)+')';
 Object.assign(travel.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',transform:start,visibility:'visible',opacity:'1'});
 veil.style.opacity='1';opening.hidden=false;if(keyboard)skip.focus({preventScroll:true});
 const token=++openingToken,live=()=>playing&&token===openingToken,even='cubic-bezier(.33333,0,.66667,1)',arrive=duration*.86;
 function run(){
  if(!live())return;
  // Two frames, so the first picture is on screen before it starts to move.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(!live())return;
   travels=[travel.animate([{transform:start,easing:'linear'},{transform:start,offset:.35/.86,easing:even},{transform:'translate3d(0,0,0) scale(1,1)'}],{duration:arrive,fill:'forwards'}),
    veil.animate([{opacity:1},{opacity:0}],{duration:duration-arrive,delay:arrive,easing:even,fill:'both'})];
   // The page's own lion is drawn early, behind the closed curtain.
   primer=setTimeout(()=>{if(live())root.classList.add('intro-arriving')},duration*.04);
   travels[0].finished.then(()=>{if(live()){travel.style.visibility='hidden';root.classList.add('intro-arriving')}},()=>{});
   travels[1].finished.then(()=>{if(live())finish()},()=>{});
  }));
 }
 timer=setTimeout(()=>finish(),duration+1200);
 if(introImage.complete&&introImage.naturalWidth)run();else introImage.decode().then(run,()=>finish());
}
document.addEventListener('keydown',e=>{if(e.key==='Tab'||e.key==='Escape')keyboard=true;if(!playing)return;if(e.key==='Escape'){e.preventDefault();finish(true)}else if(e.key==='Tab'){e.preventDefault();skip.focus({preventScroll:true})}});document.addEventListener('pointerdown',()=>{keyboard=false},{passive:true});skip.addEventListener('click',()=>finish(true));replay.hidden=motionReduced();reduced.addEventListener('change',()=>{replay.hidden=motionReduced()});replay.addEventListener('click',()=>{scrollTo({top:0,behavior:'instant'});phase=targetPhase=0;dirty=true;visible=true;cancelAnimationFrame(raf);raf=0;draw(performance.now());play()});const motionButton=document.querySelector('#motion-control');
function syncMotionButton(){
 root.classList.toggle('motion-reduced',motionReduced());
 motionButton.hidden=false;
 motionButton.disabled=reduced.matches;
 motionButton.setAttribute('aria-pressed',String(motionReduced()));
 motionButton.textContent=reduced.matches?'Reduced motion (device setting)':manualReduction?'Reduce motion: on':'Reduce motion';
 replay.hidden=motionReduced();
}
motionButton.addEventListener('click',()=>{
 manualReduction=!manualReduction;
 try{sessionStorage.setItem('boomer-motion-reduced',manualReduction?'1':'0')}catch{}
 if(playing)finish(false);
 syncMotionButton();setup();railMoved();
 // Layout changes from pinned to normal flow. Keep the focused footer control in view.
 motionButton.scrollIntoView({block:'nearest',behavior:'instant'});
});
reduced.addEventListener('change',syncMotionButton);syncMotionButton();
let seen=false;try{seen=sessionStorage.getItem('boomer-cinema-b12r4')==='1';sessionStorage.setItem('boomer-cinema-b12r4','1')}catch{}if((!seen||new URLSearchParams(location.search).get('intro')==='1')&&!location.hash&&scrollY<10)play();
})();