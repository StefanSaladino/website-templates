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
// D03 is an independently constructed architectural installation, not a raster of the concept.
let hallFloor,hallMirror,hallTarget,hallMatrix,hallReflection,hallAim,hallNumerals,hallShafts;
function sculptureOutline(n){
 const s=new THREE.Shape();
 if(n===6){
   s.moveTo(.97,1.98);s.bezierCurveTo(.70,2.02,.27,1.83,.02,1.43);s.bezierCurveTo(-.26,.98,-.28,.47,-.05,.17);s.bezierCurveTo(.18,-.14,.68,-.12,.91,.12);s.bezierCurveTo(1.16,.38,1.13,.84,.87,1.02);s.bezierCurveTo(.62,1.19,.32,1.11,.18,.92);s.bezierCurveTo(.26,1.43,.57,1.77,.97,1.91);s.lineTo(.97,1.98);s.closePath();
   const hole=new THREE.Path();hole.moveTo(.40,.88);hole.bezierCurveTo(.20,.80,.15,.53,.22,.31);hole.bezierCurveTo(.30,.07,.53,.04,.68,.21);hole.bezierCurveTo(.82,.38,.84,.65,.73,.80);hole.bezierCurveTo(.65,.93,.52,.96,.40,.88);hole.closePath();s.holes.push(hole);
 }else{
   s.moveTo(.02,1.96);s.lineTo(1.34,1.96);s.lineTo(1.34,1.79);s.bezierCurveTo(.95,1.32,.67,.72,.48,.01);s.lineTo(.08,.01);s.bezierCurveTo(.33,.65,.74,1.28,1.05,1.65);s.lineTo(.30,1.65);s.bezierCurveTo(.15,1.65,.12,1.57,.06,1.43);s.lineTo(-.03,1.43);s.lineTo(.02,1.96);s.closePath();
 }
 return s;
}
function makeThreshold(){
 threshold=new THREE.Scene();threshold.background=new THREE.Color(0x252a30);threshold.fog=new THREE.FogExp2(0x535c64,.018);
 thresholdCamera=new THREE.PerspectiveCamera(43,camera.aspect,.045,160);thresholdCamera.fov=stage.clientWidth<701?49:43;thresholdCamera.updateProjectionMatrix();
 // A procedural studio radiance map: multiple bright architectural windows with dark negative fill.
 const studio=new THREE.Scene();studio.background=new THREE.Color(0x242a31);
 const window=(w,h,x,y,z,k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(0xeaf0fa).multiplyScalar(k),side:THREE.DoubleSide,toneMapped:false}));m.position.set(x,y,z);m.lookAt(0,0,0);studio.add(m)};
 window(7,13,-8,5,3,3.7);window(4,16,8,5,-4,2.5);window(10,10,0,10,0,4.2);window(9,3,0,1,-10,2.8);window(2,9,4,2,10,1.3);
 const pmrem=new THREE.PMREMGenerator(renderer);const env=pmrem.fromScene(studio,.04,.1,40);threshold.environment=env.texture;threshold.environmentIntensity=.85;pmrem.dispose();studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
 const stone=new THREE.MeshStandardMaterial({color:0xaeb3b7,metalness:.11,roughness:.53});
 const charcoal=new THREE.MeshStandardMaterial({color:0x424950,metalness:.33,roughness:.43});
 const trim=new THREE.MeshPhysicalMaterial({color:0xc1c8ce,metalness:.96,roughness:.17,clearcoat:.35});
 const porcelain=new THREE.MeshPhysicalMaterial({color:0xe2e1dd,metalness:.48,roughness:.23,clearcoat:.52,clearcoatRoughness:.17});
 // Subtle procedural mineral striations on the broad sculpture faces; polished chrome sides.
 porcelain.onBeforeCompile=sh=>{sh.vertexShader='varying vec3 vMineral;\n'+sh.vertexShader;sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMineral=position;');sh.fragmentShader='varying vec3 vMineral;\n'+noise+'\n'+sh.fragmentShader;sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float grain=fbm(vMineral.xy*vec2(20.,37.));float vein=pow(.5+.5*sin(vMineral.x*24.+vMineral.y*12.+grain*8.),21.);diffuseColor.rgb*=1.-.105*vein-.035*grain;`);};
 const lum=new THREE.MeshBasicMaterial({color:0xe6edf4,toneMapped:false});
 function add(geometry,material,x,y,z){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);threshold.add(m);return m;}
 function block(w,h,d,x,y,z,m){return add(new THREE.BoxGeometry(w,h,d),m,x,y,z);}
 // Deep architectural chamber: tall side walls, fluted pilasters, repeated vaults behind sculptures.
 for(const side of [-1,1]){
  block(.65,20,79,side*15.8,10,-18,stone);
  for(let i=0;i<9;i++){const z=10-i*7.4;block(1.4,19,1.8,side*14.9,9.5,z,charcoal);block(.20,18.5,.12,side*14.1,9.25,z+.96,trim);}
 }
 block(33,20,.6,0,10,-52,stone);
 // Monumental portal frames with genuine curved arches and architectural thickness.
 function arch(r,cy,z,mat,depth){const outer=r+1.05,s=new THREE.Shape();s.moveTo(-outer,0);s.lineTo(-outer,cy);s.absarc(0,cy,outer,Math.PI,0,true);s.lineTo(outer,0);s.lineTo(r,0);s.lineTo(r,cy);s.absarc(0,cy,r,0,Math.PI,false);s.lineTo(-r,0);s.closePath();return add(new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:3,curveSegments:48}),mat,0,0,z);}
 for(let i=0;i<4;i++)arch(4.3,7.4,-19-i*8.4,i===0?charcoal:stone,1.05);
 // Side vaults frame the central opening without blocking the installation.
 arch(14.2,4.8,-15.5,stone,1.8);arch(14.2,4.8,13.5,charcoal,1.6);
 // Circular skylight: an annular ceiling, polished inner reveal and luminous open aperture.
 const ceiling=add(new THREE.RingGeometry(6.7,24,96),stone,0,19.2,-8);ceiling.rotation.x=Math.PI/2;ceiling.material=stone.clone();ceiling.material.side=THREE.DoubleSide;
 const rim=add(new THREE.TorusGeometry(6.72,.31,12,96),trim,0,19.05,-8);rim.rotation.x=Math.PI/2;
 const sky=add(new THREE.CircleGeometry(6.62,96),lum,0,21.1,-8);sky.rotation.x=Math.PI/2;sky.material=lum.clone();sky.material.side=THREE.DoubleSide;
 for(let i=0;i<17;i++){const x=-6+i*.75,span=Math.sqrt(Math.max(0,6.55*6.55-x*x))*2;block(.095,1.6,span,x,20.1,-8,charcoal);}
 // Sculptures are the only spectacle: custom serif-inspired curves, thick extrusions and beveled silver edges.
 hallNumerals=new THREE.Group();threshold.add(hallNumerals);
 for(const n of [6,7]){
  const shape=sculptureOutline(n),geo=new THREE.ExtrudeGeometry(shape,{depth:.27,bevelEnabled:true,bevelThickness:.065,bevelSize:.045,bevelSegments:6,curveSegments:64,steps:1});geo.computeBoundingBox();
  const center=(geo.boundingBox.min.x+geo.boundingBox.max.x)/2;
  geo.translate(-center,-geo.boundingBox.min.y,-.135);
  const digit=new THREE.Mesh(geo,[porcelain,trim]);digit.scale.setScalar(4.75);digit.position.set(n===6?-3.55:3.25,.58,-7.4+(n===6?0:.20));digit.rotation.y=n===6?-.20:.17;hallNumerals.add(digit);
 }
 hallNumerals.position.x=1.45;
 // Low circular installation plinth, with a fine polished edge rather than ornamental effects.
 const plinth=add(new THREE.CylinderGeometry(10.2,10.25,.42,96),charcoal,1.45,.21,-7.7);
 add(new THREE.CylinderGeometry(10.16,10.16,.055,96),trim,1.45,.445,-7.7);
 add(new THREE.CylinderGeometry(10.10,10.10,.075,96),stone,1.45,.51,-7.7);
 // Distant aperture and subdued grazing light for a layered view through the sculpture.
 block(2.15,10,.09,0,5,-51.65,lum);block(.14,10.3,.22,-1.19,5.15,-51.45,trim);block(.14,10.3,.22,1.19,5.15,-51.45,trim);
 threshold.add(new THREE.HemisphereLight(0xe5edf7,0x555b65,1.45));
 thresholdLight=new THREE.DirectionalLight(0xfff8ed,2.7);thresholdLight.position.set(-4,15,3);threshold.add(thresholdLight);
 const fill=new THREE.DirectionalLight(0xc5d5ec,1.25);fill.position.set(12,6,-12);threshold.add(fill);
 const overhead=new THREE.PointLight(0xf4f7ff,260,50,2);overhead.position.set(0,17,-8);threshold.add(overhead);
 // Atmospheric light shafts: low-density tapered volumes with soft angular falloff, no hard cones.
 hallShafts=new THREE.Group();threshold.add(hallShafts);
 const shaftMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{strength:{value:.12}},vertexShader:`varying vec3 vLocal;varying vec3 vNormal;varying vec3 vEye;void main(){vLocal=position;vec4 view=modelViewMatrix*vec4(position,1.);vNormal=normalize(normalMatrix*normal);vEye=normalize(-view.xyz);gl_Position=projectionMatrix*view;}`,fragmentShader:`varying vec3 vLocal;varying vec3 vNormal;varying vec3 vEye;uniform float strength;void main(){float t=clamp((vLocal.y+8.5)/17.,0.,1.);float edge=pow(abs(dot(normalize(vNormal),normalize(vEye))),1.65);float fade=smoothstep(0.,.35,t)*(1.-smoothstep(.93,1.,t));gl_FragColor=vec4(.73,.80,.89,strength*edge*fade);}`});
 for(const [x,z,r] of [[-3.7,-7,2.0],[-.4,-9,1.4],[2.9,-8,2.2]]){const cone=new THREE.Mesh(new THREE.CylinderGeometry(.30,r,17,40,1,true),shaftMat);cone.position.set(x,10.4,z);cone.rotation.z=-.07;cone.renderOrder=6;hallShafts.add(cone);}
 // Planar reflection: render the actual architecture and sculptures from the reflected camera
 // into a capped offscreen target. The floor blends the reflected view with its stone surface.
 hallTarget=new THREE.WebGLRenderTarget(512,512,{depthBuffer:true,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
 hallMirror=new THREE.PerspectiveCamera();hallMatrix=new THREE.Matrix4();hallAim=new THREE.Vector3();
 const floorMat=new THREE.MeshPhysicalMaterial({color:0x343b43,metalness:.33,roughness:.33,clearcoat:.28});
 floorMat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{hallReflect:{value:hallTarget.texture},hallProject:{value:hallMatrix}});sh.vertexShader='uniform mat4 hallProject;varying vec4 vHallClip;varying vec3 vHallPos;\n'+sh.vertexShader;sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 hallWorld=modelMatrix*vec4(transformed,1.);vHallClip=hallProject*hallWorld;vHallPos=hallWorld.xyz;');sh.fragmentShader='uniform sampler2D hallReflect;varying vec4 vHallClip;varying vec3 vHallPos;\n'+noise+'\n'+sh.fragmentShader;sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`vec2 ruv=vHallClip.xy/vHallClip.w*.5+.5;float grain=fbm(vHallPos.xz*vec2(12.,18.));vec2 tap=vec2(.002,.006)*(1.+grain);vec3 reflected=texture2D(hallReflect,clamp(ruv,0.,1.)).rgb*.50+texture2D(hallReflect,clamp(ruv+tap,0.,1.)).rgb*.25+texture2D(hallReflect,clamp(ruv-tap,0.,1.)).rgb*.25;
 float fresnel=pow(1.-max(0.,dot(normalize(cameraPosition-vHallPos),vec3(0.,1.,0.))),1.7);float valid=step(0.,ruv.x)*step(ruv.x,1.)*step(0.,ruv.y)*step(ruv.y,1.)*step(0.,vHallClip.w);
 outgoingLight=mix(outgoingLight*(.83+.22*grain),reflected,valid*(.20+.56*fresnel)); 
 #include <opaque_fragment>`);};
 hallFloor=add(new THREE.PlaneGeometry(110,130),floorMat,0,0,-24);hallFloor.rotation.x=-Math.PI/2;
 for(let i=0;i<10;i++)block(31,.006,.014,0,.005,14-i*7.0,trim);
 hallReflection=true;
}
function renderExhibition(t,mobile){
 if(!threshold)makeThreshold();
 thresholdCamera.aspect=camera.aspect;thresholdCamera.fov=mobile?49:43;thresholdCamera.updateProjectionMatrix();
 // Pull out from a close, elevated glimpse into the complete low-angle exhibition composition.
 const reveal=smooth(0,1,t);
 const finalZ=mobile?29:17.8,finalX=mobile?1.15:-3.6;
 thresholdCamera.position.set(mix(.2,finalX,reveal),mix(7.1,mobile?4.4:3.9,reveal),mix(1.0,finalZ,reveal));
 hallAim.set(mix(1.45,mobile?1.45:-2.65,reveal),mix(7.2,mobile?2.0:4.6,reveal),-7.4);
 thresholdCamera.lookAt(hallAim);thresholdCamera.updateMatrixWorld();
 thresholdLight.intensity=1.25+1.45*reveal;
 hallShafts.children[0].material.uniforms.strength.value=.085+.055*reveal;
 // Match the offscreen aspect to the actual camera; cap at 640 pixels on the longest side.
 const rw=Math.round(Math.min(640,640*thresholdCamera.aspect)),rh=Math.round(Math.min(640,640/thresholdCamera.aspect));
 if(hallTarget.width!==rw||hallTarget.height!==rh)hallTarget.setSize(rw,rh);
 hallMirror.copy(thresholdCamera);hallMirror.position.y=-thresholdCamera.position.y;hallMirror.up.set(0,-1,0);hallMirror.lookAt(hallAim.x,-hallAim.y,hallAim.z);hallMirror.updateMatrixWorld();hallMatrix.multiplyMatrices(hallMirror.projectionMatrix,hallMirror.matrixWorldInverse);
 hallFloor.visible=false;renderer.setRenderTarget(hallTarget);renderer.render(threshold,hallMirror);renderer.setRenderTarget(null);hallFloor.visible=true;renderer.render(threshold,thresholdCamera);
 stage.dataset.exhibitionNumerals=String(hallNumerals.children.length);stage.dataset.exhibitionReflection=String(hallReflection);stage.dataset.exhibitionCameraZ=thresholdCamera.position.z.toFixed(3);stage.dataset.exhibitionScale=reveal.toFixed(3);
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
typ=makeType(['HE','SEES','YOU.']);foreground=makeType(['SEES'],true);foreground.visible=false;
stage.dataset.renderer='webgl';stage.dataset.environment='photographic-studio';legacySix.id='six-fallback';crossingAnchor.id='six';root.classList.add('campaign-motion','optical-crossing');ready=true;resize();render(true);stage.dataset.firstFrame='true';observer=new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)schedule();},{rootMargin:'100px'});observer.observe(runway);
}
function resize(){if(!ready)return;renderer.setSize(stage.clientWidth,stage.clientHeight,false);camera.aspect=stage.clientWidth/stage.clientHeight;camera.fov=stage.clientWidth<701?46:43;camera.updateProjectionMatrix();if(thresholdCamera){thresholdCamera.aspect=camera.aspect;thresholdCamera.updateProjectionMatrix();}renderer.getDrawingBufferSize(back.material.uniforms.resolution.value);dirty=true;schedule();}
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
stage.style.setProperty('--cross-dark',blackout.toFixed(4));stage.style.setProperty('--cross-arrival',smooth(.75,.98,hallArrival).toFixed(4));stage.style.setProperty('--cross-progress',(1-smooth(.758,.805,journey)).toFixed(4));
const arrived=hallArrival>.95;crossingCopy.inert=!arrived;crossingCopy.setAttribute('aria-hidden',String(!arrived));
stage.dataset.journey=journey.toFixed(4);stage.dataset.crossing=inHall?'exhibition':journey>.758?'pupil':'studio';stage.dataset.eyeX=projected.x.toFixed(4);stage.dataset.eyeY=projected.y.toFixed(4);stage.dataset.blackout=blackout.toFixed(4);stage.dataset.hallArrival=hallArrival.toFixed(4);
if(inHall)renderExhibition(hallArrival,mobile);else renderer.render(scene,camera);
stage.dataset.shot=p.toFixed(4);stage.dataset.cameraZ=camera.position.z.toFixed(3);stage.dataset.keyEdge=lighting.keyEdge.value.toFixed(3);stage.dataset.shadowFill=lighting.fill.value.toFixed(3);stage.dataset.types=String(Number(typ.visible)+Number(foreground.visible));stage.dataset.statement=statement.toFixed(3);stage.dataset.drawCalls=String(renderer.info.render.calls);
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('WebGL context lost')});addEventListener('scroll',schedule,{passive:true});addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});for(const q of [reduced,compact])q.addEventListener('change',()=>{if(q.matches&&ready)fail('Static preference');else if(!reduced.matches&&!compact.matches&&!ready)location.reload()});init().catch(fail);
