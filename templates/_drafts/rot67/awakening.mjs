import * as THREE from './vendor/three.module.js';
// B02: genuine spatial choreography in a single photographic studio, original art only.
const stage=document.getElementById('awakening-stage'),runway=stage.closest('.campaign-runway'),canvas=document.getElementById('campaign-canvas'),root=document.documentElement;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
let renderer,scene,camera,hero,back,reflection,shadow,types=[],blade,ready=false,frame=0,observer,visible=true,prior=-1,resizeDirty=true;
const light={exposure:{value:.8},edge:{value:.545},soft:{value:.025},fill:{value:.055},fadeOut:{value:0},temperature:{value:0}};
function fail(e){console.error('Campaign initialization failed:',e);stage.dataset.renderer='static';stage.dataset.sceneError=String(e);root.classList.remove('campaign-motion');ready=false;cancelAnimationFrame(frame);frame=0;observer?.disconnect();renderer?.dispose();}
function key(p,values){const points=[0,.12,.28,.50,.72,.88,1];let i=0;while(i<points.length-2&&p>points[i+1])i++;const t=smooth(points[i],points[i+1],p);return mix(values[i],values[i+1],t);}
function typography(word){const c=document.createElement('canvas');c.width=2048;c.height=640;const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.font='400 490px Georgia, "Times New Roman", serif';x.textBaseline='middle';x.textAlign='center';const w=x.measureText(word).width;const scale=Math.min(1,1950/w);x.save();x.translate(1024,330);x.scale(scale,1);x.fillStyle='#f0efe9';x.fillText(word,0,0);x.restore();const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;const material=new THREE.MeshBasicMaterial({map:tex,color:0xf0f1ef,transparent:true,opacity:0,depthWrite:false,toneMapped:false});const plane=new THREE.Mesh(new THREE.PlaneGeometry(3.2,1),material);scene.add(plane);types.push({plane,material});}
function radial(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.35,'rgba(0,0,0,.64)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);}
async function init(){if(reduced.matches||compact.matches)return;
renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<701?1.55:1.85));renderer.outputColorSpace=THREE.SRGBColorSpace;scene=new THREE.Scene();scene.background=new THREE.Color(0x060912);camera=new THREE.PerspectiveCamera(43,1,.035,60);
back=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{op:{value:0},resolution:{value:new THREE.Vector2(1,1)}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}`,fragmentShader:`varying vec2 vUv;uniform float op;uniform vec2 resolution;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 q=vUv-.5;q.x*=min(resolution.x/resolution.y,1.7);float g=exp(-pow((q.x-.10+op*.08)*2.7,2.)-pow((q.y-.04)*2.15,2.));float wash=exp(-pow((q.x+q.y*.62+.15-op*.16)*6.0,2.))*exp(-abs(q.y)*2.);float vign=1.-smoothstep(.18,.81,length(q));vec3 ink=vec3(.0018,.003,.007);vec3 slate=vec3(.035,.066,.11);vec3 col=ink+slate*g*(.30+.70*sin(op*3.14159))+vec3(.020,.037,.071)*wash*.75;col*=.45+.55*vign;col+=(hash(gl_FragCoord.xy)-.5)*.0025;gl_FragColor=vec4(max(col,0.),1.);
#include <colorspace_fragment>
}`}));back.frustumCulled=false;back.renderOrder=-1000;scene.add(back);
// The actual source pixels are lit with a moving soft-edged key and cool shadow fill.
// A single alpha image, never a substituted generated face.
const art=await new THREE.TextureLoader().loadAsync('./assets/tung-cutout.webp');art.colorSpace=THREE.SRGBColorSpace;art.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const skin=new THREE.MeshBasicMaterial({map:art,transparent:true,alphaTest:.035,depthWrite:true,toneMapped:false});
skin.onBeforeCompile=sh=>{Object.assign(sh.uniforms,light);sh.fragmentShader='uniform float exposure;uniform float edge;uniform float soft;uniform float fill;uniform float fadeOut;uniform float temperature;\n'+sh.fragmentShader;sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
float keyLight=smoothstep(edge-soft,edge+soft,vMapUv.x+.095*(vMapUv.y-.80));float lit=fill+exposure*keyLight;float luminance=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));vec3 base=mix(vec3(luminance),diffuseColor.rgb,.77);vec3 shade=base*vec3(.56,.75,1.)*fill;vec3 keyColor=base*mix(vec3(.93,.97,1.06),vec3(.79,.89,1.15),temperature)*exposure*keyLight;
float rim=max(0.,diffuseColor.a-min(texture2D(map,vMapUv+vec2(.0018,0.)).a,texture2D(map,vMapUv+vec2(0.,.0018)).a));diffuseColor.rgb=shade+keyColor+rim*vec3(.07,.11,.19)*(.45+.55*keyLight);
diffuseColor.a*=1.-fadeOut;`);};
hero=new THREE.Mesh(new THREE.PlaneGeometry(3.85,3.883),skin);hero.position.set(-.07,0,0);hero.renderOrder=2;scene.add(hero);
// Restrained contact and optical reflection tie the artwork to the studio's depth.
// The mirrored image is deliberately dim and fades below the baseline.
const rm=new THREE.MeshBasicMaterial({map:art,transparent:true,opacity:.16,depthWrite:false,color:0x94a4bd,toneMapped:false});
rm.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
diffuseColor.a*=pow(1.-vMapUv.y,4.0)*.55;`);};
reflection=new THREE.Mesh(new THREE.PlaneGeometry(3.85,3.883),rm);reflection.scale.y=-1;reflection.position.set(-.07,-3.82,-.09);reflection.renderOrder=0;scene.add(reflection);
shadow=new THREE.Mesh(new THREE.PlaneGeometry(1.75,.38),new THREE.MeshBasicMaterial({map:radial(),transparent:true,depthWrite:false,opacity:.70}));shadow.rotation.x=-Math.PI/2;shadow.position.set(.13,-1.93,.07);scene.add(shadow);
typography('TUNG');typography('SAHUR');
// Black negative-fill flag is an actual foreground plane. It brushes past the lens during the
// initial pullback, rather than switching pages or obscuring the entire composition.
blade=new THREE.Mesh(new THREE.PlaneGeometry(1.8,7),new THREE.MeshBasicMaterial({color:0x04060a,transparent:true,opacity:0,depthWrite:false,toneMapped:false}));blade.position.set(-1.5,.2,.85);blade.rotation.z=-.10;blade.renderOrder=5;scene.add(blade);
stage.dataset.renderer='webgl';stage.dataset.environment='single-studio';root.classList.add('campaign-motion');ready=true;resize();render(true);stage.dataset.firstFrame='true';observer=new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)schedule();},{rootMargin:'100px'});observer.observe(runway);
}
function resize(){if(!ready)return;renderer.setSize(stage.clientWidth,stage.clientHeight,false);camera.aspect=stage.clientWidth/stage.clientHeight;camera.fov=stage.clientWidth<701?46:43;camera.updateProjectionMatrix();back.material.uniforms.resolution.value.set(stage.clientWidth,stage.clientHeight);resizeDirty=true;schedule();}
function schedule(){if(ready&&!frame&&!document.hidden&&visible)frame=requestAnimationFrame(()=>{frame=0;render();});}
function render(force=false){if(!ready)return;const p=clamp(-runway.getBoundingClientRect().top/Math.max(1,runway.offsetHeight-stage.clientHeight));if(!force&&!resizeDirty&&Math.abs(prior-p)<.0001)return;prior=p;resizeDirty=false;const mobile=stage.clientWidth<701,ar=camera.aspect;
const depth=key(p,mobile?[2.3,2.65,5.65,6.0,4.3,2.05,1.87]:[1.52,2.1,5.65,6.0,3.8,1.52,1.20]);
const y=key(p,[1.27,1.14,.08,.00,.48,1.13,1.20]),x=key(p,mobile?[.14,.10,.12,.07,.16,.21,.20]:[-.09,-.24,-.12,.30,-.23,-.36,-.43]);
const drift=key(p,[.07,-.18,-.25,.24,.08,.02,0]);
camera.position.set(x+drift,y+.035,depth);camera.lookAt(x,y,0);camera.updateMatrixWorld();
hero.rotation.y=key(p,[.02,-.09,-.04,.08,-.045,0,0]);hero.position.x=-.07;reflection.rotation.y=hero.rotation.y;back.material.uniforms.op.value=p;
light.edge.value=key(p,[.553,.535,.31,.23,.38,.49,.51]);light.soft.value=key(p,[.021,.038,.10,.14,.10,.072,.060]);light.fill.value=key(p,[.055,.12,.48,.58,.37,.16,.12]);light.exposure.value=key(p,[1.10,1.06,.75,.65,.85,1.05,1.06]);light.temperature.value=key(p,[.8,.7,.40,.35,.48,.65,.70]);
const inType=smooth(.17,.31,p),outType=1-smooth(.56,.77,p),typeAlpha=inType*outType;
const span=2*6*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*ar;
for(let k=0;k<types.length;k++){const {plane,material}=types[k];const near=k===1;const z=near?.65:-1.65;const width=mobile?span*(near?.88:1.17):span*(near?.54:.76);plane.scale.set(width/3.2,width/3.2,1);
plane.position.set(mobile?(near?.15:-.08):(near?span*.21:-span*.17),mobile?(near?-1.48:1.34):(near?-.84:.37),z);
plane.position.x+=key(p,near?[.8,.6,.16,0,.22,.9,1.3]:[-.8,-.6,-.18,0,-.3,-.9,-1.3])*(mobile?.55:1);
plane.rotation.y=near?-.075:.065;plane.renderOrder=near?4:1;material.opacity=typeAlpha*(near?.84:.93);plane.visible=typeAlpha>.004;}
const flag=1-smooth(.02,.21,p);blade.position.x=key(p,[-1.25,-1.68,-3.8,-5,-5,-5,-5]);blade.position.y=.4;blade.material.opacity=flag*.92;blade.visible=flag>.002;
reflection.material.opacity=.13*smooth(.16,.30,p)*(1-smooth(.60,.75,p));reflection.visible=reflection.material.opacity>.003;shadow.material.opacity=.58*smooth(.18,.32,p)*(1-smooth(.58,.76,p));shadow.visible=shadow.material.opacity>.003;
const statement=smooth(.82,.93,p);stage.style.setProperty('--shot',p.toFixed(4));stage.style.setProperty('--statement',statement.toFixed(4));stage.style.setProperty('--meta',(1-smooth(.70,.87,p)).toFixed(4));
renderer.render(scene,camera);stage.dataset.shot=p.toFixed(4);stage.dataset.cameraZ=depth.toFixed(3);stage.dataset.keyEdge=light.edge.value.toFixed(3);stage.dataset.shadowFill=light.fill.value.toFixed(3);stage.dataset.types=String(types.filter(o=>o.plane.visible).length);stage.dataset.statement=statement.toFixed(3);stage.dataset.drawCalls=String(renderer.info.render.calls);
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('WebGL context lost')});addEventListener('scroll',schedule,{passive:true});addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});for(const q of [reduced,compact])q.addEventListener('change',()=>{if(q.matches&&ready)fail('Static preference');else if(!reduced.matches&&!compact.matches&&!ready)location.reload()});init().catch(fail);
