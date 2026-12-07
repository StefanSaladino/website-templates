import * as THREE from './vendor/three.module.js';
// C02 — final photographic studio polish. Preserve approved C01 art direction. The approved Tung and exhibition assets are the two explicit image exceptions.
const stage=document.getElementById('awakening-stage'),runway=stage.closest('.campaign-runway'),canvas=document.getElementById('campaign-canvas'),root=document.documentElement,copy=document.querySelector('.campaign-poster-copy'),link=copy.querySelector('a');
const crossingCopy=document.getElementById('crossing-copy'),crossingAnchor=document.getElementById('crossing-anchor'),legacySix=document.getElementById('six');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const points=[0,.18,.38,.57,.75,.86,1];function key(p,values){let i=0;while(i<points.length-2&&p>points[i+1])i++;return mix(values[i],values[i+1],smooth(points[i],points[i+1],p));}
let renderer,scene,camera,hero,back,floor,typ,foreground,exhibitionScene,exhibitionCamera,exhibitionMaterial,hallStart=null,lastMotionFrame=0,ready=false,frame=0,observer,visible=true,dirty=true,prior=-1;
const H=4.0,W=H*1086/1448,BASE=-H/2+.023;
// Measured pupil centre on the approved 1086×1448 asset (image origin top-left).
const pupil=new THREE.Vector3((454/1086-.5)*W,(.5-230/1448)*H,0);
const lighting={keyEdge:{value:.445},softness:{value:.075},fill:{value:.028},power:{value:1.12},side:{value:0}};
function fail(e){console.error('Studio initialization failed:',e);stage.dataset.renderer='static';stage.dataset.sceneError=String(e);root.classList.remove('campaign-motion','optical-crossing');crossingAnchor.id='crossing-anchor';legacySix.id='six';crossingCopy.inert=true;crossingCopy.setAttribute('aria-hidden','true');link.inert=false;link.removeAttribute('tabindex');ready=false;cancelAnimationFrame(frame);frame=0;observer?.disconnect();renderer?.dispose();}
const noise=`float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(.8,-.6,.6,.8)*p*2.13+7.;a*=.5;}return s;}`;
const lightGLSL=`float keyAt(vec2 uv){float edge=keyEdge+.16*(uv.y-.80)+side*.035;float k=1.-smoothstep(edge-softness,edge+softness,uv.x);return fill+power*k;}`;
function makeType(lines,near=false){const c=document.createElement('canvas');c.width=1800;c.height=near?680:1900;const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.font='italic 400 570px Georgia, "Times New Roman", serif';ctx.textBaseline='middle';ctx.textAlign='center';lines.forEach((line,i)=>{const w=ctx.measureText(line).width,scale=Math.min(1,1710/w);ctx.save();ctx.translate(900,near?340:390+i*550);ctx.scale(scale,1);const grad=ctx.createLinearGradient(-w/2,0,w/2,0);grad.addColorStop(0,'#677685');grad.addColorStop(.46,'#ebe7da');grad.addColorStop(1,'#86929b');ctx.fillStyle=grad;ctx.fillText(line,0,0);ctx.restore()});const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:.8,depthWrite:false,toneMapped:false});const plane=new THREE.Mesh(new THREE.PlaneGeometry(3.15,near?1.19:3.325),mat);plane.renderOrder=near?4:1;scene.add(plane);return plane;}
// D04b — exact approved text-free photographic exhibition, animated in image space.
 // Two independent contour-calibrated displacement fields maintain the original composition at rest.
 // 6/7 motion is alternating up/down; no reconstructed geometry or replacement imagery.
async function makeExhibition(){
 const loader=new THREE.TextureLoader();
 const [art,weights]=await Promise.all([loader.loadAsync('./assets/exhibition-67.webp'),loader.loadAsync('./assets/exhibition-motion.png')]);
 art.colorSpace=THREE.SRGBColorSpace;art.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 weights.colorSpace=THREE.NoColorSpace;weights.minFilter=THREE.LinearFilter;weights.magFilter=THREE.LinearFilter;weights.generateMipmaps=false;
 exhibitionScene=new THREE.Scene();exhibitionCamera=new THREE.Camera();
 exhibitionMaterial=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{
   art:{value:art},weights:{value:weights},aspect:{value:1},mobile:{value:0},arrival:{value:0},lift6:{value:0},lift7:{value:0}
 },vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
 varying vec2 vUv;uniform sampler2D art,weights;uniform float aspect,mobile,arrival,lift6,lift7;
 void main(){
   const float imageAR=1672./941.;
   vec2 s=vec2(vUv.x,1.-vUv.y),q;
   // Desktop preserves proportions and the approved asymmetric negative space.
   // Portrait crops only the architectural margins, extends the floor below the figure,
   // and keeps both sculptures in view rather than using a destructive full-screen cover.
   if(mobile>.5){
     float span=.665,cx=.631;float top=.103;float height=clamp(aspect/(imageAR*span)*1.25,.47,.62);float bottom=top+height*.86;
     q.x=cx+(s.x-.5)*span;
     if(s.y<top)q.y=mix(0.,.05,s.y/top);
     else if(s.y<bottom)q.y=.05+(s.y-top)/height;
     else q.y=mix(.91,1.,(s.y-bottom)/(1.-bottom));
   }else{
     float sx=min(1.,aspect/imageAR),sy=min(1.,imageAR/aspect);
     float cx=clamp(.55,sx*.5,1.-sx*.5);
     q=vec2(cx,.5)+(s-.5)*vec2(sx,sy);
   }
   // Continuous optical pullback after the pupil match cut; exact neutral crop when settled.
   float zoom=mix(1.23,1.,arrival);vec2 centre=vec2(.637,.49);
   q=centre+(q-centre)/zoom;
   q=clamp(q,vec2(.001),vec2(.999));
   vec2 w=texture2D(weights,vec2(q.x,1.-q.y)).rg;
   // Inverse displacement: positive lift samples farther down the source, moving the
   // visible numeral upward. Feathered contours protect the surrounding architecture.
   float shift=dot(w,vec2(lift6,lift7));
   float floorMask=smoothstep(.77,.84,q.y)*(1.-smoothstep(.93,1.,q.y));
   float reflected6=exp(-pow((q.x-.47)/.13,4.));
   float reflected7=exp(-pow((q.x-.78)/.115,4.));
   float protect=1.-exp(-pow((q.x-.62)/.055,4.));
   shift-=floorMask*protect*(reflected6*lift6+reflected7*lift7)*.28;
   vec2 warped=clamp(vec2(q.x,q.y+shift),vec2(.001),vec2(.999));
   gl_FragColor=texture2D(art,vec2(warped.x,1.-warped.y));
   #include <colorspace_fragment>
 }`});
 const plane=new THREE.Mesh(new THREE.PlaneGeometry(2,2),exhibitionMaterial);plane.frustumCulled=false;exhibitionScene.add(plane);
}
function renderExhibition(t,mobile,now){
 const reveal=smooth(0,1,t);const u=exhibitionMaterial.uniforms;
 u.aspect.value=camera.aspect;u.mobile.value=mobile?1:0;u.arrival.value=reveal;
 let six=0,seven=0;
 if(t>.97){
   if(hallStart===null)hallStart=now;
   const elapsed=(now-hallStart)/1000,beat=Math.sin(elapsed*Math.PI*2/2.15),ramp=smooth(0,.28,elapsed);
   // Alternating palm-up 6/7 rhythm: each sculpture rises and settles in opposition.
   six=Math.max(0,beat)*.046*ramp;seven=Math.max(0,-beat)*.046*ramp;
 }else hallStart=null;
 u.lift6.value=six;u.lift7.value=seven;
 renderer.render(exhibitionScene,exhibitionCamera);
 stage.dataset.exhibitionQuality='D04b';
 stage.dataset.exhibitionSource='approved-image';
 stage.dataset.exhibitionMotion='alternating-6-7';
 stage.dataset.exhibitionNumerals='2';
 stage.dataset.exhibitionScale=reveal.toFixed(3);
 stage.dataset.lift6=six.toFixed(4);stage.dataset.lift7=seven.toFixed(4);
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
typ=makeType(['HE','SEES','YOU.']);foreground=makeType(['SEES'],true);foreground.visible=false;await makeExhibition();
stage.dataset.renderer='webgl';stage.dataset.environment='photographic-studio';legacySix.id='six-fallback';crossingAnchor.id='six';root.classList.add('campaign-motion','optical-crossing');ready=true;resize();render(true);stage.dataset.firstFrame='true';observer=new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)schedule();},{rootMargin:'100px'});observer.observe(runway);
}
function resize(){if(!ready)return;renderer.setSize(stage.clientWidth,stage.clientHeight,false);camera.aspect=stage.clientWidth/stage.clientHeight;camera.fov=stage.clientWidth<701?46:43;camera.updateProjectionMatrix();renderer.getDrawingBufferSize(back.material.uniforms.resolution.value);dirty=true;schedule();}
function schedule(){if(ready&&!frame&&!document.hidden&&visible)frame=requestAnimationFrame(()=>{frame=0;render();});}
function render(force=false){if(!ready)return;const journey=clamp(-runway.getBoundingClientRect().top/Math.max(1,runway.offsetHeight-stage.clientHeight));const p=clamp(journey/.72);const now=performance.now(),animating=journey>=.985&&visible&&!document.hidden;if(!force&&!dirty&&Math.abs(prior-journey)<.0001){if(!animating)return;if(now-lastMotionFrame<30){schedule();return;}}lastMotionFrame=now;dirty=false;prior=journey;const mobile=stage.clientWidth<701;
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
stage.style.setProperty('--cross-dark',blackout.toFixed(4));stage.style.setProperty('--cross-arrival',smooth(.75,.98,hallArrival).toFixed(4));stage.style.setProperty('--cross-progress',(1-smooth(.758,.805,journey)).toFixed(4));
const arrived=hallArrival>.95;crossingCopy.inert=!arrived;crossingCopy.setAttribute('aria-hidden',String(!arrived));
stage.dataset.journey=journey.toFixed(4);stage.dataset.crossing=inHall?'exhibition':journey>.758?'pupil':'studio';stage.dataset.eyeX=projected.x.toFixed(4);stage.dataset.eyeY=projected.y.toFixed(4);stage.dataset.blackout=blackout.toFixed(4);stage.dataset.hallArrival=hallArrival.toFixed(4);
if(inHall)renderExhibition(hallArrival,mobile,now);else{hallStart=null;renderer.render(scene,camera);}
stage.dataset.shot=p.toFixed(4);stage.dataset.cameraZ=camera.position.z.toFixed(3);stage.dataset.keyEdge=lighting.keyEdge.value.toFixed(3);stage.dataset.shadowFill=lighting.fill.value.toFixed(3);stage.dataset.types=String(Number(typ.visible)+Number(foreground.visible));stage.dataset.statement=statement.toFixed(3);stage.dataset.drawCalls=String(renderer.info.render.calls);if(animating)schedule();
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('WebGL context lost')});addEventListener('scroll',schedule,{passive:true});addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});for(const q of [reduced,compact])q.addEventListener('change',()=>{if(q.matches&&ready)fail('Static preference');else if(!reduced.matches&&!compact.matches&&!ready)location.reload()});init().catch(fail);
