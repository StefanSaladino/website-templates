import * as THREE from './vendor/three.module.js';
const stage=document.getElementById('awakening-stage'),runway=stage.closest('.hero-runway'),canvas=document.getElementById('awakening-canvas'),reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-height:550px) and (orientation:landscape)');
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
let renderer,scene,camera,subject,subjectShadow,rig,rigBase,frame=0,last=0,visible=true,ready=false,disposed=false,progress=0;const fogs=[],words=[],lights=[];
function fallback(reason){stage.dataset.renderer='fallback';stage.dataset.sceneError=String(reason);ready=false;cancelAnimationFrame(frame);frame=0;renderer?.dispose();}
function mat(color,roughness=.9,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
function box(w,h,d,x,y,z,material,parent=scene){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);parent.add(m);return m;}
function cylinder(top,bottom,h,x,y,z,material,parent=scene){const m=new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,h,12),material);m.position.set(x,y,z);parent.add(m);return m;}
function radialTexture(){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.26,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);}
function glow(tex,color,x,y,z,w,h,opacity){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));m.position.set(x,y,z);m.scale.set(w,h,1);scene.add(m);return m;}
function puddle(tex,x,z,w,h,color,opacity){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));m.rotation.x=-Math.PI/2;m.position.set(x,.012,z);scene.add(m);return m;}
function glyph(letter){const s=new THREE.Shape();const poly=p=>{s.moveTo(...p[0]);for(let i=1;i<p.length;i++)s.lineTo(...p[i]);s.closePath();};if(letter==='T')poly([[0,1],[.88,1],[.88,.79],[.55,.79],[.55,0],[.32,0],[.32,.79],[0,.79]]);else if(letter==='U'){s.moveTo(0,1);s.lineTo(.23,1);s.lineTo(.23,.34);s.quadraticCurveTo(.23,.18,.44,.18);s.quadraticCurveTo(.65,.18,.65,.34);s.lineTo(.65,1);s.lineTo(.88,1);s.lineTo(.88,.33);s.quadraticCurveTo(.88,-.02,.44,-.02);s.quadraticCurveTo(0,-.02,0,.33);s.closePath();}else if(letter==='N')poly([[0,0],[0,1],[.22,1],[.65,.37],[.65,1],[.88,1],[.88,0],[.66,0],[.23,.64],[.23,0]]);else {s.moveTo(.87,.76);s.lineTo(.65,.76);s.quadraticCurveTo(.59,.86,.43,.83);s.quadraticCurveTo(.23,.8,.23,.50);s.quadraticCurveTo(.23,.17,.45,.17);s.quadraticCurveTo(.60,.17,.65,.27);s.lineTo(.65,.4);s.lineTo(.44,.4);s.lineTo(.44,.59);s.lineTo(.88,.59);s.lineTo(.88,.22);s.quadraticCurveTo(.79,-.02,.45,-.02);s.quadraticCurveTo(0,-.02,0,.5);s.quadraticCurveTo(0,1.02,.45,1.02);s.quadraticCurveTo(.78,1.02,.87,.76);s.closePath();}return s;}
function monument(x,y,z,size,angle){const group=new THREE.Group(),material=new THREE.MeshStandardMaterial({color:0xa85d22,roughness:.55,metalness:.55,emissive:0xc56a21,emissiveIntensity:.04,transparent:true,opacity:0,depthWrite:false});for(const [i,ch] of [...'TUNG'].entries()){const geometry=new THREE.ExtrudeGeometry(glyph(ch),{depth:.075,bevelEnabled:true,bevelThickness:.013,bevelSize:.012,bevelSegments:2,steps:1,curveSegments:12});const mesh=new THREE.Mesh(geometry,material);mesh.position.x=i*.96-1.88;group.add(mesh);}group.position.set(x,y,z);group.scale.setScalar(size);group.rotation.y=angle;scene.add(group);words.push({group,material});}
async function init(){if(reduced.matches||compact.matches)return;
renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<701?1.25:1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;scene=new THREE.Scene();scene.background=new THREE.Color(0x100c09);scene.fog=new THREE.FogExp2(0x302219,.047);camera=new THREE.PerspectiveCamera(43,1,.045,90);
const stone=mat(0x312821,.97),wall=mat(0x312219),wood=mat(0x3c2617,.86),beam=mat(0x211913),roof=mat(0x35231c,.91),metal=mat(0x453a2a,.68,.6);
scene.add(new THREE.HemisphereLight(0xb8c0c7,0x342014,.24));scene.add(new THREE.AmbientLight(0xa58968,.11));
const tex=radialTexture();
// Ground is actual geometry. Analytic wet-asphalt material gives directional amber pools, fine aggregate and rough specular response.
const ground=new THREE.Mesh(new THREE.PlaneGeometry(34,95),new THREE.ShaderMaterial({uniforms:{lamp:{value:1},cameraWorld:{value:new THREE.Vector3()}},vertexShader:`varying vec3 vWorld;void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,fragmentShader:`varying vec3 vWorld;uniform float lamp;uniform vec3 cameraWorld;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){vec2 p=vWorld.xz;float n=hash(floor(p*140.));float grain=hash(floor(p*12.));float wet=smoothstep(.2,.8,hash(floor(p*2.2)));float a=exp(-dot((p-vec2(-2.9,1.8))/vec2(3.,5.4),(p-vec2(-2.9,1.8))/vec2(3.,5.4)));float b=exp(-dot((p-vec2(3.6,-13.))/vec2(3.5,5.),(p-vec2(3.6,-13.))/vec2(3.5,5.)));float reflection=exp(-pow((p.x+2.9)/(.22+.065*abs(p.y-1.8)),2.))*exp(-abs(p.y-1.8)*.14)*(.35+.65*wet);vec3 base=vec3(.025,.020,.015)*( .53+.95*n+.58*grain);vec3 amber=vec3(.57,.27,.077)*(a*.32+b*.13+reflection*.42)*lamp*(.68+.32*n);float fog=1.-exp(-.0015*dot(vWorld-cameraWorld,vWorld-cameraWorld));gl_FragColor=vec4(mix(base+amber,vec3(.08,.052,.032),fog),1.);#include <colorspace_fragment>}`.replace(';#include',';\n#include').replace('fragment>}','fragment>\n}') }));ground.rotation.x=-Math.PI/2;ground.position.z=-11;scene.add(ground);
// Art direction from the actual Tung meme: open village road, timber night-watch shelter on the right,
// exposed rafters, corrugated roofing, wooden bench and concrete apron. Original scene recreated as geometry,
// not generated or flattened background imagery. Asymmetric placement breaks the corridor repetition.
function texture(kind){const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');let seed=kind==='wood'?67:91;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);ctx.fillStyle=kind==='wood'?'#98714e':kind==='roof'?'#65524a':'#a19a89';ctx.fillRect(0,0,256,256);for(let i=0;i<1400;i++){const x=rand()*256,y=rand()*256;ctx.strokeStyle=kind==='wood'?'rgba(54,29,16,'+(.015+rand()*.11)+')':'rgba(43,35,28,'+(.015+rand()*.10)+')';ctx.lineWidth=.4+rand()*1.4;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(kind==='wood'?rand()*2-1:rand()*5),y+(kind==='wood'?24+rand()*110:rand()*4));ctx.stroke();}const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;return tex;}
const timber=new THREE.MeshStandardMaterial({color:0xab7849,map:texture('wood'),roughness:.86});
const oldWood=new THREE.MeshStandardMaterial({color:0x5d3c24,map:texture('wood'),roughness:.92});
const concrete=new THREE.MeshStandardMaterial({color:0x8f8067,map:texture('stone'),roughness:.93});
const sheet=new THREE.MeshStandardMaterial({color:0x6f4234,map:texture('roof'),roughness:.76,metalness:.15});
const darkMetal=mat(0x29231b,.8,.45),windowDark=mat(0x120e0b,.95);
function segment(a,b,width,material){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start),m=box(width,delta.length(),width,0,0,0,material);m.position.copy(start.clone().add(end).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return m;}
function roofSlope(x,z,w,d,base,rise){const length=Math.hypot(w,rise);const panel=box(length,.12,d,x,base+rise/2,z,sheet);panel.rotation.z=Math.atan2(rise,w);for(let i=0;i<Math.ceil(d/.24);i++){const zz=z-d/2+i*.24;segment([x-w/2,base+.10,zz],[x+w/2,base+rise+.10,zz],.075,sheet);}return panel;}
// Original-like open village houses across the road, with varied setbacks, heights and roof overhangs.
for(const h of [{x:-7.8,z:-9,w:5.8,d:6.5,y:2.6},{x:1.4,z:-15,w:6.8,d:5.0,y:2.8},{x:8.2,z:-12,w:4.9,d:6.0,y:2.4},{x:-11,z:3,w:4.8,d:6.2,y:2.7}]){
box(h.w,h.y,h.d,h.x,h.y/2,h.z,oldWood);
const roofW=h.w/2+.65;roofSlope(h.x-roofW/2,h.z,roofW,h.d+.95,h.y,.85);roofSlope(h.x+roofW/2,h.z,roofW,h.d+.95,h.y+.85,-.85);
const front=h.z+h.d/2+.035;
box(h.w,.17,.19,h.x,h.y-.16,front,timber);
for(let i=0;i<3;i++){const xx=h.x-h.w*.32+i*h.w*.32;box(.14,h.y,.18,xx,h.y/2,front,timber);}
box(.91,1.73,.06,h.x-.8,.87,front+.05,windowDark);box(1.45,.90,.06,h.x+1.0,1.45,front+.06,windowDark);for(let j=0;j<4;j++)box(.075,.9,.09,h.x+.43+j*.36,1.45,front+.1,timber);
}
// Concrete apron under the shelter, low curb against the open asphalt.
box(8.9,.11,8.6,2.0,.003,9.7,concrete);box(8.9,.12,.16,2.0,.015,5.43,concrete);
const postX=4.0,postZ=8.8,frontZ=12.1,backZ=5.7,h=4.45;
for(const z of [frontZ,backZ]){box(.25,h,.25,postX,h/2,z,timber);box(.20,h,.22,7.0,h/2,z,oldWood);}
// Side facade with wood plank wall, open watch window and railings.
for(let i=0;i<19;i++)box(.13,1.05,.32,7.0,.53,5.8+i*.32,oldWood);
for(let i=0;i<19;i++)box(.13,.68,.32,7.0,3.97,5.8+i*.32,timber);
for(let i=0;i<14;i++)box(.16,1.9,.09,6.96,2.05,5.9+i*.46,timber);
for(const yy of [1.12,2.98,3.62])box(.23,.19,6.6,6.92,yy,8.9,timber);
box(.27,.24,6.85,postX,4.29,8.9,timber);box(.25,.24,6.85,7.0,4.29,8.9,oldWood);
// Roof extends toward the lens with overhead perspective, only over the right-hand shelter.
roofSlope(5.1,8.9,4.6,7.45,4.42,.55);
for(let i=0;i<10;i++)segment([2.78,4.36,5.48+i*.76],[7.47,4.89,5.48+i*.76],.14,timber);
for(let i=0;i<3;i++)box(.14,.15,7.3,3.1+i*1.95,4.35+i*.23,8.9,oldWood);
// Bench aligned with right wall; seat slats, back slats, legs and armrests.
for(let i=0;i<5;i++)box(.14,.075,3.1,5.75+i*.16,.68,8.6,timber);
for(let i=0;i<11;i++){const slat=box(.075,.75,.19,6.43,1.16,7.20+i*.28,timber);slat.rotation.z=-.09;}
box(.13,.12,3.28,6.40,1.56,8.6,timber);box(.13,.13,3.28,6.40,.86,8.6,timber);
for(const zz of [7.12,10.08]){for(const xx of [5.78,6.38])box(.13,.68,.14,xx,.34,zz,oldWood);box(.72,.12,.17,6.08,1.01,zz,timber);box(.13,.36,.13,5.78,.83,zz,timber);}
// Hand-painted diegetic signage, as in the original guard-post image, not UI.
const signCanvas=document.createElement('canvas');signCanvas.width=768;signCanvas.height=256;const sc=signCanvas.getContext('2d');sc.fillStyle='#21180f';sc.fillRect(0,0,768,256);sc.strokeStyle='#a48654';sc.lineWidth=9;sc.strokeRect(12,12,744,232);sc.fillStyle='#efcd83';sc.font='bold 88px Arial';sc.textAlign='center';sc.textBaseline='middle';sc.fillText('POS RONDA',384,88);sc.font='bold 49px Arial';sc.fillText('PENTUNGAN',384,177);const signTex=new THREE.CanvasTexture(signCanvas);signTex.colorSpace=THREE.SRGBColorSpace;const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.8,.94),new THREE.MeshBasicMaterial({map:signTex,toneMapped:false,side:THREE.DoubleSide}));sign.position.set(5.57,3.60,12.25);scene.add(sign);
// Open roadside foliage silhouettes provide soft depth without blocking the path.
const leafMat=mat(0x20261b,1);for(let i=0;i<8;i++){const x=-8.1-i*.65,z=-3.7-i*2.0;segment([x,0,z],[x+.4,3.9+i*.19,z-.1],.14,oldWood);for(let j=0;j<4;j++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.8+j*.16,1),leafMat);crown.position.set(x+Math.sin(i+j*1.9)*.65,3.4+i*.19+j*.35,z+Math.cos(j*2.1)*.6);scene.add(crown);} }
stage.dataset.environment='night-watch-post';
function lamp(x,z,h,power){cylinder(.075,.12,h,x,h/2,z,metal);const arm=box(1.15,.08,.08,x+(x<0?.55:-.55),h,z,metal);arm.rotation.z=x<0?.12:-.12;const lx=x+(x<0?1.08:-1.08);const shade=cylinder(.14,.3,.13,lx,h-.07,z,metal);const emitter=new THREE.Mesh(new THREE.SphereGeometry(.15,16,8),new THREE.MeshBasicMaterial({color:0xffd09b}));emitter.position.set(lx,h-.15,z);scene.add(emitter);const point=new THREE.PointLight(0xffb36a,power,18,2);point.position.set(lx,h-.2,z);scene.add(point);lights.push({point,power});glow(tex,0xffaa55,lx,h-.15,z,2.8,2.8,.3);glow(tex,0xffddb1,lx,h-.15,z,.85,.85,.62);puddle(tex,lx,z,5,8,0xa36328,.3);}
lamp(-3.95,1.8,4.4,235);lamp(4.65,-13,4.2,65);lamp(-4.6,-27,4.6,40);const shelterLight=new THREE.PointLight(0xffc58a,68,12,2);shelterLight.position.set(4.4,4.05,9.6);scene.add(shelterLight);lights.push({point:shelterLight,power:68});glow(tex,0xffb566,4.4,4.05,9.6,1.8,1.8,.15);
const key=new THREE.SpotLight(0xffba74,120,17,.65,.75,2);key.position.set(-2.4,4.3,3.2);key.target.position.set(0,1.8,0);scene.add(key,key.target);lights.push({point:key,power:120});
// Atmospheric planes have world positions and are occluded by scene geometry.
for(let i=0;i<15;i++){const z=-24+i*2.85,x=Math.sin(i*2.63)*3.6,y=.25+(i%4)*.19;const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xae7746,transparent:true,opacity:.075,depthWrite:false}));m.position.set(x,y,z);m.scale.set(7.2,1.0+(i%3)*.36,1);scene.add(m);fogs.push({m,x,y,z,i});}
const particlePositions=[];for(let i=0;i<90;i++){particlePositions.push(Math.sin(i*53.71)*5, .25+((i*79)%100)/100*4.8,-21+((i*137)%100)/100*36);}const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(particlePositions,3));const particles=new THREE.Points(pg,new THREE.PointsMaterial({color:0xe5b477,size:.023,map:tex,transparent:true,opacity:.32,depthWrite:false,alphaTest:.015}));scene.add(particles);
// Real original cutout in a fixed world plane. Do not bill-board toward camera or invent side angles.
const image=await new THREE.TextureLoader().loadAsync('./assets/tung-cutout.webp');image.colorSpace=THREE.SRGBColorSpace;image.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const sm=new THREE.MeshBasicMaterial({map:image,transparent:true,alphaTest:.45,depthWrite:true,color:0xffffff,toneMapped:false});
const geom=new THREE.PlaneGeometry(3.85,3.883,92,96);rig=geom.attributes.position;rigBase=Float32Array.from(rig.array);
subject=new THREE.Group();const figure=new THREE.Mesh(geom,sm);figure.position.set(-.23,1.925,0);subject.add(figure);subject.userData.skin=sm;scene.add(subject);
subjectShadow=new THREE.Mesh(new THREE.PlaneGeometry(2.45,1.18),new THREE.MeshBasicMaterial({map:tex,color:0x030201,opacity:.78,transparent:true,depthWrite:false}));subjectShadow.rotation.x=-Math.PI/2;scene.add(subjectShadow);
// A limited 2.5D rig: move existing texels, never generate a second view. Source coordinates are normalized to the original 793x800 review.
// The stride uses alternating depth swings and lifts, with a weight transfer in the torso and a restrained bat drag.
function footPose(cycle,stride){const q=((cycle%1)+1)%1,stance=.57;if(q<stance)return{z:stride*(stance/2-q),lift:0,contact:1};const u=(q-stance)/(1-stance),s=u*u*(3-2*u);return{z:mix(-stride*stance/2,stride*stance/2,s),lift:.27*Math.sin(Math.PI*u),contact:0};}
function rigStride(cycles,amount,stride,bob){const a=rig.array,one=footPose(cycles,stride),two=footPose(cycles+.5,stride),phase=cycles*Math.PI*2;for(let j=0;j<a.length;j+=3){const x=rigBase[j],y=rigBase[j+1],px=(x/3.85+.5)*793,py=(.5-y/3.883)*800;
const lower=smooth(502,718,py),foot=smooth(689,742,py),split=mix(445,426,foot);
const legA=smooth(mix(378,301,foot),mix(392,319,foot),px)*(1-smooth(split-8,split+7,px));
const legB=smooth(split-8,split+7,px)*(1-smooth(515,530,px));
const batCentre=385-(py-480)*.55,bat=(1-smooth(21,34,Math.abs(px-batCentre)))*smooth(476,720,py);
const strideWeight=lower*amount,wa=legA*strideWeight,wb=legB*strideWeight,footWeight=Math.min(1,legA+legB)*lower;
const torso=smooth(755,510,py);const sway=.046*Math.sin(phase)*amount*torso;
a[j]=x+sway+.075*(legA-legB)*Math.sin(phase)*strideWeight+.055*bat*Math.sin(phase-.45)*amount;
a[j+1]=y+wa*one.lift+wb*two.lift-bob*footWeight+.038*bat*(1+Math.sin(phase-.65))*amount;
a[j+2]=wa*one.z+wb*two.z+bat*.15*Math.sin(phase-.55)*amount;
const body=smooth(345,375,px)*(1-smooth(505,525,px))*(1-smooth(480,515,py));const arc=Math.max(0,1-Math.pow((px-433)/88,2));a[j+2]+=.115*arc*body;
}rig.needsUpdate=true;return{one,two};}
subject.userData.stride=rigStride;
// Huge solid extruded lettering exists at separate z coordinates. Off-centre near monument passes the lens, not through the subject.
monument(.05,2.0,-10.5,3.1,0);monument(-.5,1.15,-6.8,2.32,-.045);monument(-4.7,1.25,1.0,1.55,.16);
stage.dataset.renderer='webgl';ready=true;resize();render(performance.now(),true);stage.dataset.firstFrame='true';stage.dataset.geometry=String(scene.children.filter(x=>x.isMesh||x.isGroup).length);const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)request();},{rootMargin:'80px'});observer.observe(runway);request();
}
function resize(){if(!ready)return;const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<701?49:43;camera.updateProjectionMatrix();request();}
function request(){if(ready&&!frame&&!disposed)frame=requestAnimationFrame(t=>{frame=0;render(t);if(visible&&!reduced.matches&&!compact.matches)request();});}
function render(t,force=false){if(!ready)return;const isStill=reduced.matches||compact.matches;const p=isStill?.40:clamp(-runway.getBoundingClientRect().top/Math.max(1,runway.offsetHeight-stage.clientHeight));if(!force&&t-last<32&&Math.abs(p-progress)<.0001)return;last=t;progress=p;const mobile=stage.clientWidth<701;
// Tung covers almost all the closing distance. The lens stays on a restrained, separate dolly.
// Separate arrival, planted pause and turn against a locked camera.
const approach=smooth(.015,.73,p),turn=smooth(.80,.92,p),walkEnvelope=smooth(.015,.09,p)*(1-smooth(.64,.73,p)),travel=mobile?15.15:16.05,stepCycles=approach*8,phase=stepCycles*Math.PI*2;
const subjectZ=-5.8+travel*approach,subjectX=mix(.64,-.08,approach)+.046*Math.sin(phase)*walkEnvelope;
const yaw=mix(-.43,.22,turn),bob=.042*(1-Math.cos(phase*2))*walkEnvelope;
subject.position.set(subjectX,bob,subjectZ);subject.rotation.set(0,yaw,.017*Math.sin(phase)*walkEnvelope);const gait=subject.userData.stride(stepCycles,walkEnvelope,travel/8,bob);
subjectShadow.position.set(subjectX+.20,.024,subjectZ+.07);subjectShadow.scale.set(1+.09*Math.sin(phase)*walkEnvelope,1+.08*Math.sin(phase)*walkEnvelope,1);
// Final yaw compensates for the original three-quarter-view artwork, not a novel frontal texture.
const localEye=new THREE.Vector3(-.23+(414/793-.5)*3.85,1.925+(.5-159/800)*3.883,.115);
const finalEye=localEye.clone().applyAxisAngle(new THREE.Vector3(0,1,0),.22).add(new THREE.Vector3(-.08,0,-5.8+travel));
const settle=smooth(.0,.76,p),raise=smooth(.43,.76,p),center=smooth(.28,.76,p);
const z=mix(mobile?14.7:16.1,mobile?12.0:12.75,settle),y=mix(1.47,finalEye.y-.12,raise);
const cx=mix(-.48,finalEye.x,center)+.06*Math.sin(p*Math.PI)*(1-center);
camera.position.set(cx,y,z);camera.lookAt(mix(.12,finalEye.x,center),mix(1.65,finalEye.y-.16,raise),mix(subjectZ,finalEye.z,center));camera.updateMatrixWorld();
subject.updateMatrixWorld(true);const eyes=subject.localToWorld(localEye.clone()),eyeNdc=eyes.clone().project(camera);
const declaration=smooth(.925,.955,p);stage.style.setProperty('--declaration',declaration.toFixed(4));stage.dataset.declaration=declaration.toFixed(3);stage.dataset.turn=turn.toFixed(3);stage.dataset.eyeX=eyeNdc.x.toFixed(3);stage.dataset.eyeY=eyeNdc.y.toFixed(3);stage.dataset.footA=gait.one.z.toFixed(3);stage.dataset.footB=gait.two.z.toFixed(3);stage.dataset.cameraPose=[cx,y,z,...camera.quaternion.toArray()].map(v=>v.toFixed(4)).join(',');
const light=smooth(.0,.34,p);subject.userData.skin.color.setRGB(mix(.22,.98,light),mix(.20,.92,light),mix(.16,.83,light));lights.forEach(({point,power})=>point.intensity=power*(.48+.52*light));scene.children.find(o=>o.material?.uniforms?.cameraWorld)?.material.uniforms.cameraWorld.value.copy(camera.position);
stage.dataset.subjectZ=subjectZ.toFixed(3);stage.dataset.subjectYaw=yaw.toFixed(3);stage.dataset.gait=walkEnvelope.toFixed(3);stage.dataset.distance=(z-subjectZ).toFixed(3);
words.forEach(({material,group},i)=>{const enter=smooth(.29+i*.045,.48+i*.055,p),leave=1-smooth(.69+i*.02,.94+i*.01,p);material.opacity=enter*leave*(i===2?.67:.96);material.emissiveIntensity=.22*enter;material.depthWrite=material.opacity>.97;group.visible=material.opacity>.005 && (i!==2||subjectZ<5.5);});
fogs.forEach(({m,x,y,z,i})=>{m.position.x=x+Math.sin(t*.00022+i)*.42;m.material.opacity=.045+.055*Math.sin(i*1.67+1)**2;});stage.style.setProperty('--shot-progress',p.toFixed(4));stage.style.setProperty('--hud',String(1-smooth(.73,.81,p)));renderer.render(scene,camera);stage.dataset.cameraZ=z.toFixed(3);stage.dataset.shot=p.toFixed(3);stage.dataset.monuments=String(words.filter(x=>x.group.visible).length);stage.dataset.drawCalls=String(renderer.info.render.calls);
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('WebGL context lost')});addEventListener('resize',resize,{passive:true});addEventListener('scroll',request,{passive:true});for(const media of [reduced,compact])media.addEventListener('change',()=>{if(media.matches&&ready){fallback('Static preference');}else if(!reduced.matches&&!compact.matches&&!ready)location.reload();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)request();});init().catch(fallback);
