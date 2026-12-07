import * as THREE from './vendor/three.module.js';
// C02 — final photographic studio polish. Preserve approved C01 art direction. The approved character is the only AI-generated scene asset.
const stage=document.getElementById('awakening-stage'),runway=stage.closest('.campaign-runway'),canvas=document.getElementById('campaign-canvas'),root=document.documentElement,copy=document.querySelector('.campaign-poster-copy'),link=copy.querySelector('a');
const crossingCopy=document.getElementById('crossing-copy'),crossingAnchor=document.getElementById('crossing-anchor'),legacySix=document.getElementById('six');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const points=[0,.18,.38,.57,.75,.86,1];function key(p,values){let i=0;while(i<points.length-2&&p>points[i+1])i++;return mix(values[i],values[i+1],smooth(points[i],points[i+1],p));}
let renderer,scene,camera,hero,back,floor,typ,foreground,threshold,thresholdCamera,thresholdLight,ready=false,frame=0,observer,visible=true,dirty=true,prior=-1;
const H=4.0,W=H*1086/1448,BASE=-H/2+.023;
// Measured pupil centre on the approved 1086×1448 asset (image origin top-left).
const pupil=new THREE.Vector3((454/1086-.5)*W,(.5-230/1448)*H,0);
const lighting={keyEdge:{value:.445},softness:{value:.075},fill:{value:.028},power:{value:1.12},side:{value:0}};
function fail(e){console.error('Studio initialization failed:',e);stage.dataset.renderer='static';stage.dataset.sceneError=String(e);root.classList.remove('campaign-motion','optical-crossing');crossingAnchor.id='crossing-anchor';legacySix.id='six';crossingCopy.inert=true;crossingCopy.setAttribute('aria-hidden','true');link.inert=false;link.removeAttribute('tabindex');ready=false;cancelAnimationFrame(frame);frame=0;observer?.disconnect();renderer?.dispose();}
const noise=`float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(.8,-.6,.6,.8)*p*2.13+7.;a*=.5;}return s;}`;
const lightGLSL=`float keyAt(vec2 uv){float edge=keyEdge+.16*(uv.y-.80)+side*.035;float k=1.-smoothstep(edge-softness,edge+softness,uv.x);return fill+power*k;}`;
function makeType(lines,near=false){const c=document.createElement('canvas');c.width=1800;c.height=near?680:1900;const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.font='italic 400 570px Georgia, "Times New Roman", serif';ctx.textBaseline='middle';ctx.textAlign='center';lines.forEach((line,i)=>{const w=ctx.measureText(line).width,scale=Math.min(1,1710/w);ctx.save();ctx.translate(900,near?340:390+i*550);ctx.scale(scale,1);const grad=ctx.createLinearGradient(-w/2,0,w/2,0);grad.addColorStop(0,'#677685');grad.addColorStop(.46,'#ebe7da');grad.addColorStop(1,'#86929b');ctx.fillStyle=grad;ctx.fillText(line,0,0);ctx.restore()});const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:.8,depthWrite:false,toneMapped:false});const plane=new THREE.Mesh(new THREE.PlaneGeometry(3.15,near?1.19:3.325),mat);plane.renderOrder=near?4:1;scene.add(plane);return plane;}
// D02: a deliberately restrained architectural threshold. This is NOT the D03 exhibition.
// Everything is actual geometry, lighting and a procedural environment; no concept raster.
function makeThreshold(){
 threshold=new THREE.Scene();threshold.background=new THREE.Color(0x090b0e);threshold.fog=new THREE.FogExp2(0x11161c,.045);
 thresholdCamera=new THREE.PerspectiveCamera(43,1,.04,120);
 const stone=new THREE.MeshStandardMaterial({color:0x959ba2,metalness:.29,roughness:.37});
 const dark=new THREE.MeshStandardMaterial({color:0x262d36,metalness:.52,roughness:.32});
 const trim=new THREE.MeshStandardMaterial({color:0xd3d9e0,metalness:.62,roughness:.24});
 const lum=new THREE.MeshBasicMaterial({color:0xdde7ef,toneMapped:false});
 const floorMat=new THREE.MeshStandardMaterial({color:0x323a44,metalness:.60,roughness:.26});
 const base=new THREE.Mesh(new THREE.PlaneGeometry(70,95),floorMat);base.rotation.x=-Math.PI/2;base.position.set(0,0,-26);threshold.add(base);
 const ceiling=new THREE.Mesh(new THREE.BoxGeometry(20,.48,64),dark);ceiling.position.set(0,13.3,-26);threshold.add(ceiling);
 function block(w,h,d,x,y,z,m){const a=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);a.position.set(x,y,z);threshold.add(a);return a;}
 // Nested openings, with actual perspective and arch thickness.
 for(let i=0;i<5;i++){
   const z=-2-i*8.6,w=7.6+i*.35,h=9.4+i*.35;
   const arch=new THREE.Group(),shape=new THREE.Shape(),r=w/2,outer=r+.68,cy=h-r;
   shape.moveTo(-outer,0);shape.lineTo(-outer,cy);shape.absarc(0,cy,outer,Math.PI,0,true);shape.lineTo(outer,0);shape.lineTo(r,0);shape.lineTo(r,cy);shape.absarc(0,cy,r,0,Math.PI,false);shape.lineTo(-r,0);shape.closePath();
   const frame=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.88,bevelEnabled:true,bevelThickness:.055,bevelSize:.055,bevelSegments:3,curveSegments:42}),i===0?dark:stone);arch.add(frame);
   const edge=new THREE.Mesh(new THREE.TorusGeometry(r+.045,.018,5,64,Math.PI),trim);edge.position.set(0,cy,.91);arch.add(edge);
   arch.position.z=z;threshold.add(arch);
   for(const s of [-1,1]){block(2.7,h+.9,1.1,s*(r+2.02),(h+.9)/2,z,stone);block(.045,cy,.06,s*(r+.045),cy/2,z+.93,lum);}
 }
 for(const s of [-1,1])block(.6,13,67,s*9.2,6.5,-25,dark);
 // Tall distant light well: the pupil's highlight becomes an architectural aperture.
 block(2.6,10,.08,0,5,-46,lum);block(.17,10.5,.16,-1.48,5.25,-45.9,trim);block(.17,10.5,.16,1.48,5.25,-45.9,trim);
 threshold.add(new THREE.HemisphereLight(0xc9d6e5,0x202730,1.0));
 thresholdLight=new THREE.DirectionalLight(0xf2f5ff,2.0);thresholdLight.position.set(-3,12,-17);threshold.add(thresholdLight);
 const bounce=new THREE.DirectionalLight(0x9eafc4,.9);bounce.position.set(8,4,9);threshold.add(bounce);
 const pool=new THREE.PointLight(0xe2e9f0,85,38,2);pool.position.set(0,8,-34);threshold.add(pool);
 // Physical seams on the floor emphasize distance without any decorative graphic.
 for(let i=0;i<8;i++)block(19,.012,.018,0,.012,3-i*6.2,trim);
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
typ=makeType(['HE','SEES','YOU.']);foreground=makeType(['SEES'],true);foreground.visible=false;makeThreshold();
stage.dataset.renderer='webgl';stage.dataset.environment='photographic-studio';legacySix.id='six-fallback';crossingAnchor.id='six';root.classList.add('campaign-motion','optical-crossing');ready=true;resize();render(true);stage.dataset.firstFrame='true';observer=new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)schedule();},{rootMargin:'100px'});observer.observe(runway);
}
function resize(){if(!ready)return;renderer.setSize(stage.clientWidth,stage.clientHeight,false);camera.aspect=stage.clientWidth/stage.clientHeight;camera.fov=stage.clientWidth<701?46:43;camera.updateProjectionMatrix();thresholdCamera.aspect=camera.aspect;thresholdCamera.fov=stage.clientWidth<701?52:47;thresholdCamera.updateProjectionMatrix();renderer.getDrawingBufferSize(back.material.uniforms.resolution.value);dirty=true;schedule();}
function schedule(){if(ready&&!frame&&!document.hidden&&visible)frame=requestAnimationFrame(()=>{frame=0;render();});}
function render(force=false){if(!ready)return;const journey=clamp(-runway.getBoundingClientRect().top/Math.max(1,runway.offsetHeight-stage.clientHeight));const p=clamp(journey/.72);if(!force&&!dirty&&Math.abs(prior-journey)<.0001)return;dirty=false;prior=journey;const mobile=stage.clientWidth<701;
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
stage.style.setProperty('--cross-dark',blackout.toFixed(4));stage.style.setProperty('--cross-arrival',hallArrival.toFixed(4));stage.style.setProperty('--cross-progress',(1-smooth(.758,.805,journey)).toFixed(4));
const arrived=hallArrival>.95;crossingCopy.inert=!arrived;crossingCopy.setAttribute('aria-hidden',String(!arrived));
stage.dataset.journey=journey.toFixed(4);stage.dataset.crossing=inHall?'threshold':journey>.758?'pupil':'studio';stage.dataset.eyeX=projected.x.toFixed(4);stage.dataset.eyeY=projected.y.toFixed(4);stage.dataset.blackout=blackout.toFixed(4);stage.dataset.hallArrival=hallArrival.toFixed(4);
if(inHall){thresholdCamera.position.set(mix(0,mobile?0:-.65,hallArrival),mix(5.2,mobile?3.6:3.15,hallArrival),mix(-.65,8.6,hallArrival));thresholdCamera.lookAt(0,4.65,-22);thresholdLight.intensity=.45+1.65*hallArrival;renderer.render(threshold,thresholdCamera);}else renderer.render(scene,camera);
stage.dataset.shot=p.toFixed(4);stage.dataset.cameraZ=camera.position.z.toFixed(3);stage.dataset.keyEdge=lighting.keyEdge.value.toFixed(3);stage.dataset.shadowFill=lighting.fill.value.toFixed(3);stage.dataset.types=String(Number(typ.visible)+Number(foreground.visible));stage.dataset.statement=statement.toFixed(3);stage.dataset.drawCalls=String(renderer.info.render.calls);
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('WebGL context lost')});addEventListener('scroll',schedule,{passive:true});addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});for(const q of [reduced,compact])q.addEventListener('change',()=>{if(q.matches&&ready)fail('Static preference');else if(!reduced.matches&&!compact.matches&&!ready)location.reload()});init().catch(fail);
