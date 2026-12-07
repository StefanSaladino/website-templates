import * as THREE from './vendor/three.module.js';
import {createExhibition,drawExhibition,ENTRY_KEY} from './exhibition.mjs?v=d05a';
// C02 — final photographic studio polish. Preserve approved C01 art direction. The approved Tung and exhibition assets are the two explicit image exceptions.
const stage=document.getElementById('awakening-stage'),runway=stage.closest('.campaign-runway'),canvas=document.getElementById('campaign-canvas'),root=document.documentElement,copy=document.querySelector('.campaign-poster-copy'),link=copy.querySelector('a');
const crossingCopy=document.getElementById('crossing-copy'),crossingAnchor=document.getElementById('crossing-anchor'),legacySix=document.getElementById('six');
const coastLayer=document.getElementById('coast-layer'),coastImage=document.getElementById('coast-image'),coastAnchor=document.getElementById('coast-anchor'),coastFallback=document.getElementById('cast');
let coastDistance=0,encounterDistance=0,priorCoast=-1;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const points=[0,.18,.38,.57,.75,.86,1];function key(p,values){let i=0;while(i<points.length-2&&p>points[i+1])i++;return mix(values[i],values[i+1],smooth(points[i],points[i+1],p));}
let renderer,scene,camera,hero,back,floor,typ,foreground,exhibition,hallStart=null,lastMotionFrame=0,ready=false,frame=0,observer,visible=true,dirty=true,prior=-1;
const H=4.0,W=H*1086/1448,BASE=-H/2+.023;
// Measured pupil centre on the approved 1086×1448 asset (image origin top-left).
const pupil=new THREE.Vector3((454/1086-.5)*W,(.5-230/1448)*H,0);
const lighting={keyEdge:{value:.445},softness:{value:.075},fill:{value:.028},power:{value:1.12},side:{value:0}};
function fail(e){console.error('Studio initialization failed:',e);stage.dataset.renderer='static';stage.dataset.sceneError=String(e);root.classList.remove('campaign-motion','optical-crossing','coast-motion');coastAnchor.id='coast-anchor';coastFallback.id='cast';coastLayer.inert=true;coastLayer.setAttribute('aria-hidden','true');runway.style.removeProperty('--coast-run');crossingAnchor.style.removeProperty('top');coastAnchor.style.removeProperty('top');crossingAnchor.id='crossing-anchor';legacySix.id='six';crossingCopy.inert=true;crossingCopy.setAttribute('aria-hidden','true');link.inert=false;link.removeAttribute('tabindex');ready=false;cancelAnimationFrame(frame);frame=0;observer?.disconnect();renderer?.dispose();}
const noise=`float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(.8,-.6,.6,.8)*p*2.13+7.;a*=.5;}return s;}`;
const lightGLSL=`float keyAt(vec2 uv){float edge=keyEdge+.16*(uv.y-.80)+side*.035;float k=1.-smoothstep(edge-softness,edge+softness,uv.x);return fill+power*k;}`;
function makeType(lines,near=false){const c=document.createElement('canvas');c.width=1800;c.height=near?680:1900;const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.font='italic 400 570px Georgia, "Times New Roman", serif';ctx.textBaseline='middle';ctx.textAlign='center';lines.forEach((line,i)=>{const w=ctx.measureText(line).width,scale=Math.min(1,1710/w);ctx.save();ctx.translate(900,near?340:390+i*550);ctx.scale(scale,1);const grad=ctx.createLinearGradient(-w/2,0,w/2,0);grad.addColorStop(0,'#677685');grad.addColorStop(.46,'#ebe7da');grad.addColorStop(1,'#86929b');ctx.fillStyle=grad;ctx.fillText(line,0,0);ctx.restore()});const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:.8,depthWrite:false,toneMapped:false});const plane=new THREE.Mesh(new THREE.PlaneGeometry(3.15,near?1.19:3.325),mat);plane.renderOrder=near?4:1;scene.add(plane);return plane;}
// D04b — exact approved text-free photographic exhibition, animated in image space.
 // Two independent contour-calibrated displacement fields maintain the original composition at rest.
 // 6/7 motion is alternating up/down; no reconstructed geometry or replacement imagery.
async function makeExhibition(){exhibition=await createExhibition(renderer);}
function renderExhibition(t,mobile,now,push=0){
 const reveal=smooth(0,1,t);let elapsed=0;
 if(t>.97){if(hallStart===null)hallStart=now;elapsed=(now-hallStart)/1000;}else hallStart=null;
 const [six,seven]=drawExhibition(renderer,exhibition,{aspect:camera.aspect,mobile,arrival:reveal,push,elapsed});
 stage.dataset.exhibitionQuality='D04b';stage.dataset.exhibitionSource='approved-image';stage.dataset.exhibitionMotion='alternating-6-7';stage.dataset.exhibitionNumerals='2';stage.dataset.exhibitionScale=reveal.toFixed(3);stage.dataset.lift6=six.toFixed(4);stage.dataset.lift7=seven.toFixed(4);return elapsed;
}
async function init(){if(reduced.matches||compact.matches)return;
renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<701?1.55:1.85));renderer.outputColorSpace=THREE.SRGBColorSpace;scene=new THREE.Scene();scene.background=new THREE.Color(0x080d13);camera=new THREE.PerspectiveCamera(43,1,.012,65);
back=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{phase:{value:0},resolution:{value:new THREE.Vector2(1,1)}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}`,fragmentShader:`varying vec2 vUv;uniform float phase;uniform vec2 resolution;${noise}
void main(){vec2 uv=vUv;float ar=clamp(resolution.x/resolution.y,.75,1.85);vec2 p=vec2((uv.x-.5)*ar,uv.y-.5);float ray=p.x+.78*p.y+.14-phase*.18;float width=.09+.13*(1.-uv.y);float cone=exp(-pow(ray/width,2.));float vapour=fbm(p*vec2(7.,9.)+vec2(phase*.1,0.));float wisps=fbm(p*vec2(4.,13.)+vapour*2.8);float halo=exp(-dot(p*vec2(2.,2.8),p*vec2(2.,2.8)));float low=exp(-pow((uv.y-.17)*6.,2.));vec3 col=vec3(.002,.004,.007)+vec3(.012,.024,.038)*halo+vec3(.19,.27,.35)*cone*(.24+.66*vapour)*(.60+.40*wisps)*(1.-.55*phase)+vec3(.045,.065,.08)*low*wisps;float vign=1.-smoothstep(.25,.95,length(p*vec2(.9,.8)));col*=.45+.55*vign;col+=(hash(gl_FragCoord.xy)-.5)*.0028;gl_FragColor=vec4(max(col,0.),1.);
#include <colorspace_fragment>
}`}));back.frustumCulled=false;back.renderOrder=-1000;scene.add(back);
const art=await new THREE.TextureLoader().loadAsync('./assets/tung-studio.webp');art.colorSpace=THREE.SRGBColorSpace;art.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const skin=new THREE.MeshBasicMaterial({map:art,transparent:true,alphaTest:.035,depthWrite:true,toneMapped:false});skin.onBeforeCompile=sh=>{Object.assign(sh.uniforms,lighting);sh.fragmentShader='uniform float keyEdge,softness,fill,power,side;\n'+lightGLSL+'\n'+sh.fragmentShader;sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
float k=keyAt(vMapUv);vec3 base=diffuseColor.rgb;float rim=max(0.,diffuseColor.a-min(texture2D(map,vMapUv+vec2(.0015,0.)).a,texture2D(map,vMapUv+vec2(0.,.0015)).a));diffuseColor.rgb=base*vec3(1.00,.96,.93)*k+base*vec3(.17,.24,.38)*fill+rim*vec3(.09,.15,.23)*.32;`);};
hero=new THREE.Mesh(new THREE.PlaneGeometry(W,H),skin);hero.position.set(0,0,0);hero.renderOrder=2;scene.add(hero);
// Textured slate stage with analytic planar reflection: each floor pixel projects a reflected
// view ray into the same original artwork. No raster background or baked character shadow.
const fu={art:{value:art},subjectX:{value:0},stagePhase:{value:0},resolution:back.material.uniforms.resolution,...lighting};
floor=new THREE.Mesh(new THREE.PlaneGeometry(64,70),new THREE.ShaderMaterial({uniforms:fu,transparent:false,depthWrite:true,side:THREE.DoubleSide,vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fragmentShader:`varying vec3 wp;uniform sampler2D art;uniform vec2 resolution;uniform float subjectX,stagePhase,keyEdge,softness,fill,power,side;${noise}${lightGLSL}
vec3 studioField(vec2 uv,float phase){float ar=clamp(resolution.x/resolution.y,.75,1.85);vec2 p=vec2((uv.x-.5)*ar,uv.y-.5);float ray=p.x+.78*p.y+.14-phase*.18;float width=.09+.13*(1.-uv.y);float cone=exp(-pow(ray/width,2.));float vapour=fbm(p*vec2(7.,9.)+vec2(phase*.1,0.));float wisps=fbm(p*vec2(4.,13.)+vapour*2.8);float halo=exp(-dot(p*vec2(2.,2.8),p*vec2(2.,2.8)));float low=exp(-pow((uv.y-.17)*6.,2.));vec3 col=vec3(.002,.004,.007)+vec3(.012,.024,.038)*halo+vec3(.19,.27,.35)*cone*(.24+.66*vapour)*(.60+.40*wisps)*(1.-.55*phase)+vec3(.045,.065,.08)*low*wisps;float vign=1.-smoothstep(.25,.95,length(p*vec2(.9,.8)));col*=.45+.55*vign;col+=(hash(gl_FragCoord.xy)-.5)*.0028;return max(col,0.);}
void main(){vec2 p=wp.xz;float n=fbm(p*vec2(6.,14.)),detail=noise(p*vec2(52.,92.));float seams=pow(abs(sin(p.x*1.27+noise(p*3.)*.05)),28.);float pool=exp(-pow((p.x+.65)*.72,2.)-pow((p.y-.72)*.53,2.));float streak=exp(-pow((p.x+.85+p.y*.16)*2.5,2.))*exp(-abs(p.y)*.32);vec3 col=vec3(.009,.016,.024)+vec3(.12,.15,.18)*pool*(.30+.65*n)+vec3(.12,.13,.14)*streak*(.24+.76*n)+vec3(.017,.025,.035)*(detail-.35)-seams*.002;vec3 d=normalize(wp-cameraPosition);d.y=-d.y;float t=-wp.z/min(d.z,-.0001);vec3 hit=wp+t*d;vec2 uv=vec2((hit.x-subjectX)/3.+.5,hit.y/4.+.5);float valid=step(0.,t)*step(d.z,-.0001)*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);float spread=.003+.014*smoothstep(-1.98,.6,hit.y);vec2 ripple=vec2(noise(p*14.)-.5,noise(p*10.+8.)-.5)*spread;vec2 tap=vec2(spread*.65,spread*.23);vec4 refl=texture2D(art,clamp(uv+ripple,0.,1.))*.50+texture2D(art,clamp(uv+ripple+tap,0.,1.))*.25+texture2D(art,clamp(uv+ripple-tap,0.,1.))*.25;float fresnel=pow(1.-max(0.,dot(normalize(cameraPosition-wp),vec3(0,1,0))),2.);float alpha=valid*refl.a*exp(-max(0.,hit.y+1.98)*1.3)*(.13+.50*fresnel)*(.45+.55*n);col=mix(col,refl.rgb*keyAt(uv)*vec3(.82,.90,1.),alpha);float contact=exp(-pow((p.x-subjectX+.05)*1.85,2.)-pow(p.y*4.5,2.));col*=1.-contact*.64;float atmosphere=smoothstep(2.0,16.0,-p.y);col=mix(col,studioField(gl_FragCoord.xy/resolution,stagePhase),atmosphere);gl_FragColor=vec4(max(col,0.),1.);
#include <colorspace_fragment>
}`}));floor.rotation.x=-Math.PI/2;floor.position.set(0,BASE,-18);floor.renderOrder=-10;scene.add(floor);
typ=makeType(['HE','SEES','YOU.']);foreground=makeType(['SEES'],true);foreground.visible=false;await makeExhibition();await coastImage.decode();
stage.dataset.renderer='webgl';stage.dataset.environment='photographic-studio';legacySix.id='six-fallback';crossingAnchor.id='six';coastFallback.id='cast-fallback';coastAnchor.id='cast';root.classList.add('campaign-motion','optical-crossing','coast-motion');ready=true;resize();render(true);stage.dataset.firstFrame='true';observer=new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)schedule();},{rootMargin:'100px'});observer.observe(runway);
}
function resize(){if(!ready)return;coastDistance=Math.round(stage.clientHeight*1.18);encounterDistance=Math.round(stage.clientHeight*1.35);runway.style.setProperty('--coast-run',(coastDistance+encounterDistance)+'px');stage.dataset.encounterDistance=String(encounterDistance);const storyDistance=Math.max(1,runway.offsetHeight-stage.clientHeight-coastDistance-encounterDistance);crossingAnchor.style.top=(storyDistance*.995)+'px';coastAnchor.style.top=(storyDistance+coastDistance*.995)+'px';stage.dataset.storyDistance=String(storyDistance);stage.dataset.coastDistance=String(coastDistance);renderer.setSize(stage.clientWidth,stage.clientHeight,false);camera.aspect=stage.clientWidth/stage.clientHeight;camera.fov=stage.clientWidth<701?46:43;camera.updateProjectionMatrix();renderer.getDrawingBufferSize(back.material.uniforms.resolution.value);dirty=true;schedule();}
let entryFrame=0,entering=false;
function schedule(){if(ready&&!entering&&!frame&&!document.hidden&&visible)frame=requestAnimationFrame(()=>{frame=0;render();});}
function render(force=false){if(!ready||entering)return;const offset=-runway.getBoundingClientRect().top,storyDistance=Math.max(1,runway.offsetHeight-stage.clientHeight-coastDistance-encounterDistance),journey=clamp(offset/storyDistance),coast=clamp((offset-storyDistance)/Math.max(1,coastDistance));const p=clamp(journey/.72);const now=performance.now(),animating=journey>=.985&&coast<.84&&visible&&!document.hidden;if(!force&&!dirty&&Math.abs(prior-journey)<.0001&&Math.abs(priorCoast-coast)<.0001){if(!animating)return;if(now-lastMotionFrame<30){schedule();return;}}lastMotionFrame=now;dirty=false;prior=journey;priorCoast=coast;const mobile=stage.clientWidth<701;
const depth=key(p,mobile?[7.8,7.1,5.45,4.2,2.8,1.96,1.96]:[6.0,5.65,5.0,4.0,2.8,1.66,1.66]);
const y=key(p,mobile?[-1.10,-.88,-.15,.42,.87,1.22,1.22]:[.02,.06,.26,.55,.93,1.33,1.33]);const x=key(p,mobile?[-.02,-.03,-.04,.20,.19,.08,.08]:[-.04,-.20,-.40,.10,-.23,-.49,-.49]);const drift=key(p,mobile?[0,-.14,.30,-.32,.13,0,0]:[0,-.25,.40,-.42,.17,0,0]);
camera.position.set(x+drift,y+.24*(1-smooth(.45,.86,p)),depth);camera.lookAt(x,y,0);camera.updateMatrixWorld();hero.position.x=key(p,mobile?[.05,.04,.01,.02,.02,0,0]:[.24,.23,.12,.02,.02,0,0]);hero.rotation.y=key(p,[0,-.055,.055,-.045,.035,0,0]);floor.material.uniforms.subjectX.value=hero.position.x;floor.material.uniforms.stagePhase.value=p;back.material.uniforms.phase.value=p;
lighting.keyEdge.value=key(p,[.445,.52,.66,.76,.64,.51,.51]);lighting.softness.value=key(p,[.055,.075,.11,.13,.10,.065,.065]);lighting.fill.value=key(p,[.026,.048,.20,.29,.14,.045,.045]);lighting.power.value=key(p,[1.24,1.19,.98,.90,1.02,1.24,1.24]);lighting.side.value=key(p,[0,.18,.45,-.18,.10,0,0]);
const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),ar=camera.aspect;
const farSpan=2*(depth+1.5)*tan*ar,farHeight=2*(depth+1.5)*tan;
const show=1-smooth(.37,.51,p);typ.scale.setScalar(farSpan*(mobile?.40:.34)/3.15);typ.position.set(x+farSpan*(mobile?.27:.26)+drift*.36,y+farHeight*(mobile?.13:.035),-1.5);typ.rotation.set(0,-.13,.08);typ.material.opacity=(mobile?.64:.81)*show;typ.visible=show>.005;
const pass=smooth(.515,.585,p)*(1-smooth(.65,.755,p)),nearSpan=2*(depth-.72)*tan*ar,nearHeight=2*(depth-.72)*tan;
foreground.scale.setScalar(nearSpan*(mobile?.68:.50)/3.15);foreground.position.set(x+nearSpan*key(p,[-.35,-.35,-.35,-.12,-.78,-.82,-.82])-drift*.34,y-nearHeight*(mobile?.28:.14),.72);foreground.rotation.set(0,.10,-.045);foreground.material.opacity=pass*.72;foreground.visible=pass>.005;
// Hold the fully resolved C02 composition before movement resumes. Track the real pupil
// in world space; focus first, then dolly exponentially into its dark centre.
const focus=smooth(.758,.815,journey),dolly=smooth(.796,.91,journey);
hero.updateMatrixWorld(true);const target=hero.localToWorld(pupil.clone());
if(journey>.758){
 const distance=depth*Math.pow(.044/depth,dolly);
 camera.position.set(mix(x+drift,target.x,focus),mix(y,target.y,focus),distance);
 camera.lookAt(mix(x,target.x,focus),mix(y,target.y,focus),0);camera.updateMatrixWorld();
 lighting.keyEdge.value=mix(lighting.keyEdge.value,.49,focus);
}
const projected=target.clone().project(camera);
const eyeCover=smooth(.875,.915,journey),hallArrival=smooth(.933,.989,journey),inHall=journey>=.925;
const blackout=inHall?1-hallArrival:eyeCover;
const exitWords=1-smooth(.758,.792,journey),intro=1-smooth(.12,.33,p),he=smooth(.86,.895,p)*exitWords,sees=smooth(.895,.93,p)*exitWords,you=smooth(.93,.965,p)*exitWords,statement=you;
stage.style.setProperty('--shot',p.toFixed(4));stage.style.setProperty('--intro',intro.toFixed(4));stage.style.setProperty('--statement',statement.toFixed(4));stage.style.setProperty('--he',he.toFixed(4));stage.style.setProperty('--sees',sees.toFixed(4));stage.style.setProperty('--you',you.toFixed(4));stage.style.setProperty('--scrim',(smooth(.80,.87,p)*exitWords).toFixed(4));stage.style.setProperty('--meta',(1-smooth(.70,.87,p)).toFixed(4));link.inert=intro<.12;link.tabIndex=intro<.12?-1:0;
stage.dataset.beats=[he,sees,you].map(v=>v.toFixed(3)).join(',');stage.dataset.cameraX=(x+drift).toFixed(3);stage.dataset.rearType=String(typ.visible);stage.dataset.nearType=String(foreground.visible);
stage.style.setProperty('--cross-dark',blackout.toFixed(4));stage.style.setProperty('--cross-arrival',(smooth(.75,.98,hallArrival)*(1-smooth(.05,.25,coast))).toFixed(4));stage.style.setProperty('--cross-progress',(1-smooth(.758,.805,journey)).toFixed(4));
const arrived=hallArrival>.95&&coast<.12;crossingCopy.inert=!arrived;crossingCopy.setAttribute('aria-hidden',String(!arrived));
 // D06.1: retain the original D04b anchors, then a continuous warm-light handoff.
 const coastReveal=smooth(.22,.80,coast),warm=smooth(.08,.39,coast)*(1-smooth(.47,.84,coast))*.94,coastCopy=smooth(.84,.99,coast);
 stage.style.setProperty('--coast-reveal',coastReveal.toFixed(4));stage.style.setProperty('--coast-warm',warm.toFixed(4));stage.style.setProperty('--coast-copy',coastCopy.toFixed(4));stage.style.setProperty('--coast-scale',(1+.075*(1-smooth(.25,1,coast))).toFixed(4));
 const coastReady=coastCopy>.95;coastLayer.inert=!coastReady;coastLayer.setAttribute('aria-hidden',String(!coastReady));
 stage.dataset.coastProgress=coast.toFixed(4);stage.dataset.coastReveal=coastReveal.toFixed(4);stage.dataset.coastWarm=warm.toFixed(4);stage.dataset.coastState=coastReady?'settled':coast>.001?'crossing':'waiting';
stage.dataset.journey=journey.toFixed(4);stage.dataset.crossing=inHall?'exhibition':journey>.758?'pupil':'studio';stage.dataset.eyeX=projected.x.toFixed(4);stage.dataset.eyeY=projected.y.toFixed(4);stage.dataset.blackout=blackout.toFixed(4);stage.dataset.hallArrival=hallArrival.toFixed(4);
if(inHall){if(coast<.86)renderExhibition(hallArrival,mobile,now,smooth(.04,.35,coast)*.34);}else{hallStart=null;renderer.render(scene,camera);}
stage.dataset.shot=p.toFixed(4);stage.dataset.cameraZ=camera.position.z.toFixed(3);stage.dataset.keyEdge=lighting.keyEdge.value.toFixed(3);stage.dataset.shadowFill=lighting.fill.value.toFixed(3);stage.dataset.types=String(Number(typ.visible)+Number(foreground.visible));stage.dataset.statement=statement.toFixed(3);stage.dataset.drawCalls=String(renderer.info.render.calls);if(animating)schedule();
}
// D05.1: the exhibition CTA has its own optical handoff.
const entryLink=crossingCopy.querySelector('[data-exhibition-entry]');
function resetEntry(){cancelAnimationFrame(entryFrame);entryFrame=0;entering=false;stage.removeAttribute('data-exhibition-entry');stage.style.removeProperty('--entry-copy');stage.style.removeProperty('--entry-dark');dirty=true;schedule()}
entryLink.addEventListener('click',e=>{
 if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||entryLink.target||!ready||reduced.matches||compact.matches||crossingCopy.inert)return;
 e.preventDefault();if(entering)return;entering=true;cancelAnimationFrame(frame);frame=0;
 const dest=new URL(entryLink.href),started=performance.now();stage.dataset.exhibitionEntry='pushing';
 function tick(now){if(!entering)return;if(!ready||reduced.matches||compact.matches){location.assign(dest.href);return}
 const t=clamp((now-started)/950),elapsed=renderExhibition(1,stage.clientWidth<701,now,smooth(0,.91,t));
 stage.style.setProperty('--entry-copy',String(1-smooth(0,.48,t)));stage.style.setProperty('--entry-dark',String(smooth(.66,1,t)));
 if(t<1){entryFrame=requestAnimationFrame(tick);return}
 stage.dataset.exhibitionEntry='matched';
 try{sessionStorage.setItem(ENTRY_KEY,JSON.stringify({path:dest.pathname,time:Date.now(),elapsed}))}catch{}
 location.assign(dest.href)}
 entryFrame=requestAnimationFrame(tick);
});
addEventListener('pageshow',e=>{if(e.persisted)resetEntry()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('WebGL context lost')});addEventListener('scroll',schedule,{passive:true});addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});for(const q of [reduced,compact])q.addEventListener('change',()=>{if(q.matches&&ready)fail('Static preference');else if(!reduced.matches&&!compact.matches&&!ready)location.reload()});init().catch(fail);
