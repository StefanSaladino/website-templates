(()=>{"use strict";
const root=document.documentElement,cinema=document.querySelector('.cinema'),stage=document.querySelector('.cinema-stage'),hero=document.querySelector('.hero'),subject=document.querySelector('.hero-subject'),emblem=document.querySelector('.signature-emblem'),light=document.querySelector('#hero-light'),face=document.querySelector('#hero-face'),work=document.querySelector('.work'),arts=[...document.querySelectorAll('.artwork')],buttons=[...document.querySelectorAll('[data-project]')],nav=document.querySelector('.project-nav'),fragmentSvg=document.querySelector('.fragments'),reduced=matchMedia('(prefers-reduced-motion: reduce)'),sufficient=matchMedia('(min-height: 520px)'),ns='http://www.w3.org/2000/svg';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t,prop=(el,key,val)=>el.style.setProperty(key,String(val));
let raf=0,active=-1,visible=true,tx=0,ty=0,x=0,y=0,touchTimer=0,last=0,phase=0,targetPhase=0,framePieces=[],heroRect=null,artRect=null,dirty=true,playing=false;
const enabled=()=>!reduced.matches&&sufficient.matches;
const bridge=document.querySelector('.build-bridge'),bridgeSlot=bridge.querySelector('.bridge-slot'),liveViewport=document.querySelector('.demo-viewport'),viewportHome=liveViewport.parentElement,demoSection=document.querySelector('.demo');
let portalled=false,savedStyle='',savedSize='';
function mountBridge(on){
 if(on===portalled)return;
 if(on){
  savedStyle=liveViewport.dataset.style;savedSize=liveViewport.dataset.size;
  liveViewport.dataset.style='structure';liveViewport.dataset.size='wide';
  bridgeSlot.append(liveViewport);portalled=true;
 }else{
  viewportHome.append(liveViewport);
  liveViewport.dataset.style=savedStyle;liveViewport.dataset.size=savedSize;portalled=false;
 }
 cinema.dataset.bridgeMounted=String(portalled);
}

function svgElement(tag,attrs,parent){const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));if(parent)parent.append(e);return e}
/* Twelve cut areas of the approved lion, each with a continuous destination on the frame.
   The silhouette hands off to an elongated metal strip inside the same moving group.
   At the end the strips themselves ARE the border; no independent outline is faded in. */
function makePieces(){
 fragmentSvg.replaceChildren();framePieces=[];
 const defs=svgElement('defs',{},fragmentSvg),shape=document.querySelector('#hero-shape').getAttribute('d');
 const grad=svgElement('linearGradient',{id:'piece-metal',x1:'.12',y1:'.08',x2:'.89',y2:'.92'},defs);
 for(const [offset,color] of [[0,'#65512b'],[.21,'#b8944d'],[.36,'#f1d49a'],[.43,'#957137'],[.63,'#5b4425'],[.81,'#d2af66'],[1,'#8b6b35']])svgElement('stop',{offset,'stop-color':color},grad);
 const rail=svgElement('linearGradient',{id:'rail-metal',x1:'0',y1:'0',x2:'0',y2:'1'},defs);
 for(const [offset,color] of [[0,'#f4ddb0'],[.24,'#cba568'],[.55,'#a88040'],[.82,'#765426'],[1,'#d1b079']])svgElement('stop',{offset,'stop-color':color},rail);
 // Clockwise frame order; source cells are mapped in perimeter order (including the four inner cells).
 const cells=[[0,0],[0,1],[0,2],[1,2],[2,2],[3,2],[3,1],[3,0],[2,0],[1,0],[2,1],[1,1]];
 cells.forEach(([row,col],i)=>{
  const xx=180+col*890/3,yy=100+row*250,cx=xx+890/6,cy=yy+125;
  const clip=svgElement('clipPath',{id:'fragment-'+i},defs);svgElement('rect',{x:xx,y:yy,width:890/3+.25,height:250.25},clip);
  const group=svgElement('g',{'data-frame-piece':i},fragmentSvg);
  const slice=svgElement('g',{},group),inner=svgElement('g',{'clip-path':'url(#fragment-'+i+')',transform:'translate('+(-cx)+' '+(-cy)+')'},slice);
  svgElement('path',{d:shape,'fill-rule':'evenodd',fill:'#4b3922',transform:'translate(6 9)'},inner);
  svgElement('path',{d:shape,'fill-rule':'evenodd',fill:'url(#piece-metal)',stroke:'#cfb071','stroke-width':2.3},inner);
  const strip=svgElement('rect',{'data-frame-strip':i,fill:'url(#rail-metal)',opacity:0,rx:0},group);
  framePieces.push({group,slice,strip,cx,cy,row,col})
 });
}
makePieces();
function measure(){
 const s=stage.getBoundingClientRect(),a=arts[0].getBoundingClientRect(),im=arts[0].querySelector('img');
 // Measure the resting emblem, not a pointer-tilted bounding box. CSS uses right:50% + translateX(50%) on mobile.
 const style=getComputedStyle(emblem),sub=subject.getBoundingClientRect(),ew=parseFloat(style.width),eh=ew*1000/890;
 const left=sub.right-parseFloat(style.right)-ew+(innerWidth<=700?ew/2:0),top=sub.top+parseFloat(style.top);
 const e={left,top,width:ew,height:eh};
 fragmentSvg.setAttribute('viewBox','0 0 '+s.width+' '+s.height);
 heroRect={x:e.left-s.left,y:e.top-s.top,w:e.width,h:e.height};
 // The article starts with the image plane. Use its untransformed grid box, NOT the clipped/revealing plane.
 // All five images are 16:10 and occupy exactly the same grid area.
 const w=parseFloat(getComputedStyle(im).width),height=w/1.6;
 artRect={x:a.left-s.left,y:a.top-s.top,w,h:height};
 dirty=false;
}
function select(n){if(n===active)return;active=n;arts.forEach((a,i)=>{const on=i===n;a.dataset.active=String(on);a.inert=enabled()&&!on;if(enabled()&&!on)a.setAttribute('aria-hidden','true');else a.removeAttribute('aria-hidden')});buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)))}
function pieces(p){
 if(!heroRect||!artRect)return;
 const baseScale=heroRect.w/890;
 const border=innerWidth<=700?2.5:3, gap=1, pad=gap+border/2;
 const left=artRect.x-pad,right=artRect.x+artRect.w+pad,top=artRect.y-pad,bottom=artRect.y+artRect.h+pad;
 const width=right-left,height=bottom-top;
 const edges=[{x:left,y:top,dx:width,dy:0,angle:0},{x:right,y:top,dx:0,dy:height,angle:90},{x:right,y:bottom,dx:-width,dy:0,angle:180},{x:left,y:bottom,dx:0,dy:-height,angle:270}];
 // Frame stays mounted once formed; reversing the scroll reverses precisely the same construction.
 fragmentSvg.style.opacity=String(smooth((p-.15)/.07));
 fragmentSvg.dataset.assembled=String(p>=.81);
 fragmentSvg.dataset.thickness=String(border);
 framePieces.forEach(({group,slice,strip,cx,cy,row,col},i)=>{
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
  group.setAttribute('transform','translate('+px.toFixed(3)+' '+py.toFixed(3)+') rotate('+angle.toFixed(3)+')');
  slice.setAttribute('transform','scale('+sxScale.toFixed(5)+' '+syScale.toFixed(5)+')');
  const stripMix=smooth((morph-.28)/.72);
  slice.setAttribute('opacity',(1-stripMix).toFixed(3));
  const railLength=mix(Math.max(10,baseScale*85),length,morph),railThickness=mix(Math.max(4,baseScale*30),border,morph);
  strip.setAttribute('x',(-railLength/2).toFixed(3));strip.setAttribute('y',(-railThickness/2).toFixed(3));
  strip.setAttribute('width',railLength.toFixed(3));strip.setAttribute('height',railThickness.toFixed(3));strip.setAttribute('opacity',stripMix.toFixed(3));
 });
}
/* Allocate independent scroll distances to the transformation and four artwork changes.
   The stage still uses native scrolling, with no wheel or touch interception. */
function distances(){
 const style=getComputedStyle(cinema),a=parseFloat(style.getPropertyValue('--intro-run'))||1.45,b=parseFloat(style.getPropertyValue('--project-run'))||.71;
 const c=parseFloat(style.getPropertyValue('--bridge-run'))||1.06,run=Math.max(1,cinema.offsetHeight-stage.offsetHeight),unit=run/(a+4*b+c);
 return {run,intro:unit*a,project:unit*b,bridge:unit*c};
}
function progress(){
 const d=distances(),s=clamp(-cinema.getBoundingClientRect().top,0,d.run);
 const galleryEnd=d.intro+4*d.project;return s<=d.intro?s/d.intro:s<=galleryEnd?1+(s-d.intro)/d.project:5+(s-galleryEnd)/d.bridge;
}
function easedPhase(target,dt){
 const delta=target-phase;
 if(Math.abs(delta)<.0015)return target;
 // More deliberate motion across the first phase, including fast/reverse swipes.
 // Project browsing catches up quickly; do not slow normal page scrolling.
 const crossing=phase<1&&target>phase||phase>0&&target<1||phase>=5&&target>phase||phase>5&&target<phase;
 const tau=crossing?105:65,rate=crossing?1.65:12;
 return phase+Math.sign(delta)*Math.min(Math.abs(delta),Math.abs(delta)*(1-Math.exp(-dt/tau)),rate*dt/1000);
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
arts.forEach((a,i)=>{
 const img=a.querySelector('img');
 function readPalette(){
  if(paletteReady[i]||!img.naturalWidth)return;
  try{palettes[i]=samplePalette(img);paletteReady[i]=true;img.dataset.paletteSource='capture';img.dataset.palette=palettes[i].flat().join(',');request()}
  catch{img.dataset.paletteSource='neutral-fallback'}
 }
 img.addEventListener('load',readPalette,{once:true});
 if(img.complete&&img.naturalWidth)readPalette();
});
let ambientKey='';
function ambient(lo,next,blend){
 const p=palettes[lo],n=palettes[next];
 const rgb=i=>p[i].map((v,j)=>Math.round(mix(v,n[i][j],blend))).join(' ');
 const a=rgb(0),b=rgb(1),key=a+'|'+b;
 if(key!==ambientKey){prop(stage,'--ambient-primary',a);prop(stage,'--ambient-secondary',b);ambientKey=key}
 stage.dataset.ambientFrom=String(lo);stage.dataset.ambientTo=String(next);
 stage.dataset.ambientBlend=blend.toFixed(3);
}
/* Keep the original rail groups. Transform their current geometry to the actual
   HTML component's outer edges and header/footer boundaries, not a fabricated room. */
function buildHandoff(p){
 // Ignore subpixel scroll rounding at the last gallery stop.
 const moving=p>.01,stageBox=stage.getBoundingClientRect();
 const homeNeeded=!moving||stageBox.bottom<=2||demoSection.getBoundingClientRect().top<=0;
 mountBridge(!homeNeeded);
 const t=clamp(p),leave=smooth((t-.03)/.28),copy=smooth((t-.35)/.30),component=smooth((t-.64)/.28);
 prop(stage,'--work-exit',1-leave);prop(stage,'--bridge-visible',moving?'visible':'hidden');prop(stage,'--bridge-copy',copy);prop(stage,'--bridge-copy-y',((1-copy)*14)+'px');prop(stage,'--bridge-component',component);prop(stage,'--bridge-dim',smooth((t-.25)/.65));
 cinema.dataset.bridgeProgress=t.toFixed(4);
 if(!moving||!artRect){fragmentSvg.dataset.bridgeAssembled='false';return;}
 const box=bridgeSlot.getBoundingClientRect(),border=innerWidth<=700?2.5:3,pad=1+border/2;
 const l=box.left-stageBox.left-pad,r=box.right-stageBox.left+pad,top=box.top-stageBox.top-pad,bottom=box.bottom-stageBox.top+pad;
 const mid=(l+r)/2,cy=(top+bottom)/2,header=box.top-stageBox.top+38,footer=box.bottom-stageBox.top-30;
 const targets=[[l,top,mid,top],[mid,top,r,top],[mid,header,r,header],
 [r,top,r,cy],[r,cy,r,bottom],[mid,footer,r,footer],
 [mid,bottom,r,bottom],[l,bottom,mid,bottom],[l,footer,mid,footer],
 [l,cy,l,bottom],[l,top,l,cy],[l,header,mid,header]];
 // Original frame endpoints are measured from the identical artwork box used by pieces().
 const al=artRect.x-pad,ar=artRect.x+artRect.w+pad,at=artRect.y-pad,ab=artRect.y+artRect.h+pad,aw=ar-al,ah=ab-at;
 const oldEdges=[[al,at,aw,0,0],[ar,at,0,ah,90],[ar,ab,-aw,0,0],[al,ab,0,-ah,-90]];
 framePieces.forEach(({group,strip},i)=>{
  const [x,y,dx,dy,angle]=oldEdges[Math.floor(i/3)],fraction=(i%3+.5)/3,sx=x+dx*fraction,sy=y+dy*fraction,oldLen=Math.hypot(dx,dy)/3+border+.25;
  const [x1,y1,x2,y2]=targets[i],ex=(x1+x2)/2,ey=(y1+y2)/2,newAngle=x1===x2?(angle<0?-90:90):0;
  const delay=(i%3)*.025,move=smooth((t-.15-delay)/(.55-delay)),open=Math.sin(move*Math.PI);
  const px=mix(sx,ex,move)+(i%2?1:-1)*open*8,py=mix(sy,ey,move)+(i%3-1)*open*6;
  const len=mix(oldLen,Math.hypot(x2-x1,y2-y1)+border+.25,move),rot=mix(angle,newAngle,move);
  group.setAttribute('transform','translate('+px.toFixed(3)+' '+py.toFixed(3)+') rotate('+rot.toFixed(3)+')');
  strip.setAttribute('x',(-len/2).toFixed(3));strip.setAttribute('width',len.toFixed(3));
 });
 fragmentSvg.dataset.bridgeAssembled=String(t>=.70);
}
function draw(now){raf=0;if(document.hidden||!visible||playing)return;const dt=last?Math.min(48,now-last):16;last=now;targetPhase=enabled()?progress():0;
 // At the actual end of the pinned stage, finish rather than leave stale animation behind.
 const exiting=targetPhase>=5.999&&stage.getBoundingClientRect().top< -2;
 const q=exiting?6:easedPhase(targetPhase,dt);phase=q;cinema.dataset.targetPhase=targetPhase.toFixed(4);
 const intro=clamp(q),gallery=smooth((intro-.32)/.47),artReveal=smooth((intro-.81)/.18),heroCopy=1-smooth((intro-.17)/.23),labels=smooth((intro-.47)/.24);if(enabled()){
if(dirty)measure();prop(stage,'--stage-light',gallery);prop(stage,'--hero-copy-opacity',heroCopy);prop(stage,'--hero-copy-y',(-18*(1-heroCopy))+'px');prop(stage,'--hero-copy-visible',intro<.40?'visible':'hidden');prop(stage,'--hero-visible',q<.98?'visible':'hidden');prop(stage,'--hero-events',q<.36?'auto':'none');prop(stage,'--lion-opacity',1-smooth((intro-.15)/.07));prop(stage,'--gallery-label-opacity',labels);prop(stage,'--gallery-label-y',(14*(1-labels))+'px');prop(stage,'--gallery-visible',q>.28?'visible':'hidden');prop(stage,'--gallery-events',q>.97?'auto':'none');hero.inert=q>=.36;work.inert=q<=.97;
pieces(intro);buildHandoff(clamp(q-5));if(q>5.18){work.inert=true;prop(stage,'--gallery-events','none')}
const t=clamp(q-1,0,4),lo=Math.floor(t),blend=smooth((t-lo-.52)/.48),chosen=blend<.60?lo:Math.min(4,lo+1);select(chosen);ambient(lo,Math.min(4,lo+1),blend);prop(stage,'--project-progress',((t+1)*20).toFixed(2)+'%');arts.forEach((a,i)=>{const first=i===lo,next=i===lo+1&&lo<4&&blend>0;a.dataset.visible=String(first||next);a.style.zIndex=next?'2':'1';prop(a,'--image-clip',(q<1?(1-artReveal)*100:next?(1-blend)*100:0).toFixed(2)+'%');prop(a,'--image-scale',1);prop(a,'--image-y','0px');if(first||next||i===lo+1)a.querySelector('img').loading='eager'})
}
const ease=1-Math.exp(-dt/110);x+=(tx-x)*ease;y+=(ty-y)*ease;const glint=Math.sin(now/1700)*.12;const strength=enabled()?1-smooth((q-.02)/.12):1;prop(emblem,'--lion-x',(x*18*strength).toFixed(2)+'px');prop(emblem,'--lion-y',(y*11*strength).toFixed(2)+'px');prop(emblem,'--lion-rx',(-y*6*strength).toFixed(2)+'deg');prop(emblem,'--lion-ry',(x*8*strength).toFixed(2)+'deg');light.setAttribute('cx',(.46+x*.29+glint).toFixed(4));light.setAttribute('cy',(.34+y*.29+Math.cos(now/2000)*.06).toFixed(4));face.setAttribute('x1',(.12+x*.13).toFixed(3));face.setAttribute('x2',(.89+x*.08).toFixed(3));emblem.dataset.lightX=x.toFixed(3);emblem.dataset.lightY=y.toFixed(3);cinema.dataset.phase=q.toFixed(4);if(!reduced.matches&&(q<.20||Math.abs(targetPhase-q)>.0015||Math.abs(tx-x)+Math.abs(ty-y)>.005))request();else last=0}
function request(){if(!raf&&visible&&!document.hidden&&!playing&&!reduced.matches)raf=requestAnimationFrame(draw)}
function resetLion(){clearTimeout(touchTimer);tx=ty=x=y=0;for(const key of ['--lion-x','--lion-y','--lion-rx','--lion-ry'])emblem.style.removeProperty(key);light.setAttribute('cx','.46');light.setAttribute('cy','.34');emblem.dataset.lightX='0';emblem.dataset.lightY='0'}
function setup(){const on=enabled();root.classList.toggle('cinema-active',on);nav.hidden=!on;active=-1;dirty=true;if(on){phase=targetPhase=progress();select(0);request()}else{phase=targetPhase=0;hero.inert=work.inert=false;mountBridge(false);stage.removeAttribute('style');ambientKey='';fragmentSvg.style.opacity='0';fragmentSvg.dataset.assembled='false';arts.forEach(a=>{a.inert=false;a.removeAttribute('style');a.removeAttribute('aria-hidden');delete a.dataset.active;delete a.dataset.visible});if(reduced.matches){cancelAnimationFrame(raf);raf=0;resetLion()}else request()}}
function seek(q){if(!enabled())return;const top=scrollY+cinema.getBoundingClientRect().top,d=distances(),offset=q<=1?d.intro*q:q<=5?d.intro+d.project*(q-1):d.intro+4*d.project+d.bridge*(q-5);scrollTo({top:top+offset,behavior:reduced.matches?'instant':'smooth'})}
buttons.forEach((b,i)=>b.addEventListener('click',()=>seek(i+1)));document.querySelectorAll('[data-work-link]').forEach(a=>a.addEventListener('click',e=>{if(enabled()){e.preventDefault();seek(1);history.replaceState(null,'','#work')}}));
function pointer(e){if(reduced.matches||playing||phase>.15)return;const r=hero.getBoundingClientRect();tx=clamp((e.clientX-r.left)/r.width*2-1,-1,1);ty=clamp((e.clientY-r.top)/r.height*2-1,-1,1);request()}
hero.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')pointer(e)},{passive:true});hero.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'){tx=ty=0;request()}},{passive:true});hero.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){clearTimeout(touchTimer);pointer(e);touchTimer=setTimeout(()=>{tx=ty=0;request()},1150)}},{passive:true});hero.addEventListener('pointercancel',()=>{tx=ty=0;request()},{passive:true});
addEventListener('scroll',request,{passive:true});addEventListener('resize',()=>{dirty=true;if(playing)finish(false);request()},{passive:true});reduced.addEventListener('change',()=>{if(playing)finish(false);setup()});sufficient.addEventListener('change',setup);new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(!visible){mountBridge(false);cancelAnimationFrame(raf);raf=0;last=0}else{dirty=true;request()}}).observe(cinema);document.addEventListener('visibilitychange',()=>{last=0;request()});
setup();if(location.hash==='#work'&&enabled())requestAnimationFrame(()=>seek(1));
/* B12a: one actual responsive HTML component, guided and manual controls,
   and a local example inquiry carrying explicit source metadata. */
const viewport=document.querySelector('.demo-viewport'),designButtons=[...document.querySelectorAll('[data-design]')],sizeButtons=[...document.querySelectorAll('[data-viewport]')],action=document.querySelector('.sample-action'),reset=document.querySelector('.reset-flow'),nodes=[...document.querySelectorAll('[data-flow]')],status=document.querySelector('.flow-status'),source=document.querySelector('#demo-source'),record=document.querySelector('.inquiry-record'),recordSource=record.querySelector('[data-record-source]'),recordRoute=record.querySelector('[data-record-route]'),recordEvent=record.querySelector('[data-record-event]'),stepButtons=[...document.querySelectorAll('[data-build-step]')],description=document.querySelector('.build-description'),playBuild=document.querySelector('.play-build');
let flowTimers=[],guideTimers=[],guideRunning=false,step=0;
document.querySelector('.demo-controls').hidden=false;document.querySelector('.guided-build').hidden=false;document.querySelector('.demo-context').hidden=false;action.hidden=false;reset.hidden=false;
const descriptions=['The content, navigation and action are already real HTML.','Typography, spacing and colour give the same component an identity.','The actual layout reflows at a smaller width, not a scaled-down screenshot.','An example inquiry carries its selected source into a local workflow.'];
function design(mode){mountBridge(false);viewport.dataset.style=mode;designButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.design===mode)))}
function size(mode){mountBridge(false);viewport.dataset.size=mode;sizeButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.viewport===mode)))}
function markStep(n){step=n;stepButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));description.textContent=descriptions[n];demoSection.dataset.buildStep=String(n)}
function stopGuide(){guideTimers.forEach(clearTimeout);guideTimers=[];guideRunning=false;playBuild.textContent='Play demonstration'}
function resetFlow(){flowTimers.forEach(clearTimeout);flowTimers=[];nodes.forEach(n=>delete n.dataset.state);action.disabled=false;record.hidden=true;recordSource.textContent='Not yet captured';recordRoute.textContent='Awaiting inquiry';recordEvent.textContent='Not yet recorded';status.textContent='Send an example inquiry from the website.'}
function runFlow(){
 resetFlow();action.disabled=true;record.hidden=false;recordSource.textContent=source.value;nodes[0].dataset.state='active';
 const lines=['Example inquiry captured from '+source.value+'.','Example inquiry routed to the team.','Example inquiry attributed to its source.'];
 nodes.forEach((node,i)=>{flowTimers.push(setTimeout(()=>{node.dataset.state='done';if(nodes[i+1])nodes[i+1].dataset.state='active';status.textContent=lines[i];if(i===1)recordRoute.textContent='Team follow-up';if(i===2){recordEvent.textContent='example_inquiry';action.disabled=false}},reduced.matches?0:(i+1)*550))});
}
function goStep(n){
 markStep(n);
 if(n<3)resetFlow();
 design(n===0?'structure':'design');size(n>=2?'narrow':'wide');
 if(n===3)runFlow();
}
function playGuide(){
 if(guideRunning){stopGuide();return}
 stopGuide();guideRunning=true;playBuild.textContent='Stop demonstration';goStep(0);
 const intervals=reduced.matches?[0,700,1400,2100]:[0,1550,3150,4900];
 for(let n=1;n<4;n++)guideTimers.push(setTimeout(()=>goStep(n),intervals[n]));
 guideTimers.push(setTimeout(()=>{guideRunning=false;guideTimers=[];playBuild.textContent='Replay demonstration'},intervals[3]+(reduced.matches?250:1750)));
}
stepButtons.forEach((b,i)=>b.addEventListener('click',()=>{stopGuide();goStep(i)}));
designButtons.forEach(b=>b.addEventListener('click',()=>{stopGuide();design(b.dataset.design);markStep(b.dataset.design==='structure'?0:1)}));
sizeButtons.forEach(b=>b.addEventListener('click',()=>{stopGuide();size(b.dataset.viewport);markStep(b.dataset.viewport==='narrow'?2:viewport.dataset.style==='structure'?0:1)}));
source.addEventListener('change',()=>{stopGuide();resetFlow()});
action.addEventListener('click',()=>{stopGuide();markStep(3);runFlow()});reset.addEventListener('click',()=>{stopGuide();resetFlow();markStep(viewport.dataset.size==='narrow'?2:viewport.dataset.style==='structure'?0:1)});
playBuild.addEventListener('click',playGuide);
design('structure');markStep(0);
/* A measured match cut: the same sculpture lands in the hero. */
const opening=document.querySelector('#opening'),travel=opening.querySelector('.opening-travel'),veil=opening.querySelector('.opening-veil'),skip=document.querySelector('#skip-opening'),replay=document.querySelector('#replay-opening'),outside=[...document.body.children].filter(e=>e!==opening&&!['SCRIPT','STYLE'].includes(e.tagName));let anim=[],timer=0,arrive=0,keyboard=false,prior=null;
function finish(manual=false){if(!playing)return;playing=false;clearTimeout(timer);clearTimeout(arrive);const had=opening.contains(document.activeElement);if(had)document.activeElement.blur();opening.hidden=true;root.classList.remove('opening-active','intro-arriving');outside.forEach(e=>e.inert=false);anim.forEach(a=>a.cancel());anim=[];if(manual&&keyboard&&had){const target=prior&&prior.isConnected&&prior!==document.body&&prior!==replay?prior:document.querySelector('.brand');target.focus({preventScroll:true})}prior=null;dirty=true;last=0;request()}
function play(){if(playing||reduced.matches||!travel.animate)return;cancelAnimationFrame(raf);raf=0;resetLion();const rect=emblem.getBoundingClientRect();if(rect.width<10||rect.height<10)return;playing=true;prior=document.activeElement;if(prior!==document.body)prior.blur();const w=Math.min(innerWidth*.62,innerHeight*.45,300),height=w*1000/890,dx=(innerWidth-w)/2-rect.left,dy=(innerHeight-height)/2-rect.top,s=w/rect.width;Object.assign(travel.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});outside.forEach(e=>e.inert=true);root.classList.add('opening-active');opening.hidden=false;if(keyboard)skip.focus({preventScroll:true});const duration=2250,from='translate('+dx+'px,'+dy+'px) scale('+s+')';anim.push(travel.animate([{transform:from,opacity:1,offset:0},{transform:from,opacity:1,offset:.35},{transform:'translate(0px,0px) scale(1)',opacity:1,offset:.86},{transform:'translate(0px,0px) scale(1)',opacity:0,offset:1}],{duration,easing:'cubic-bezier(.35,.05,.22,1)',fill:'both'}));anim.push(veil.animate([{opacity:1,offset:0},{opacity:1,offset:.42},{opacity:0,offset:.88},{opacity:0,offset:1}],{duration,fill:'both'}));arrive=setTimeout(()=>root.classList.add('intro-arriving'),Math.round(duration*.74));timer=setTimeout(()=>finish(),duration+30)}
document.addEventListener('keydown',e=>{if(e.key==='Tab'||e.key==='Escape')keyboard=true;if(!playing)return;if(e.key==='Escape'){e.preventDefault();finish(true)}else if(e.key==='Tab'){e.preventDefault();skip.focus({preventScroll:true})}});document.addEventListener('pointerdown',()=>{keyboard=false},{passive:true});skip.addEventListener('click',()=>finish(true));replay.hidden=reduced.matches;reduced.addEventListener('change',()=>{replay.hidden=reduced.matches});replay.addEventListener('click',()=>{scrollTo({top:0,behavior:'instant'});phase=targetPhase=0;dirty=true;visible=true;cancelAnimationFrame(raf);raf=0;draw(performance.now());play()});let seen=false;try{seen=sessionStorage.getItem('boomer-cinema-b10a')==='1';sessionStorage.setItem('boomer-cinema-b10a','1')}catch{}if(!seen&&!location.hash&&scrollY<10)play();
})();