import * as T from 'three';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {samplePose,routeProgress} from './camera.mjs';
import {productionPose,scrollProgress} from './production-math.mjs';
import {createProduction} from './production.mjs';
import {ROUTES,END,worldPose,effect,gateState,nudge} from './routes.mjs';
import {buildRouteWorld} from './route-world.mjs';
const $=id=>document.getElementById(id),canvas=$('stage'),motion=matchMedia('(prefers-reduced-motion: reduce)');
export function mount(){
const scene=new T.Scene();scene.background=new T.Color(0x101417);scene.fog=new T.FogExp2(0x101417,.035);
const camera=new T.PerspectiveCamera(47,1,.055,100);
let renderer;
renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const mat=(color,metalness=.45,roughness=.4)=>new T.MeshStandardMaterial({color,metalness,roughness});
const steel=mat(0x8b9294,.82,.28),dark=mat(0x303537,.62,.39),black=mat(0x101417,.22,.55),orange=mat(0xc85d24,.28,.29),floor=mat(0x383e40,.28,.42),lightmat=new T.MeshStandardMaterial({color:0xe9e6df,emissive:0xe9e6df,emissiveIntensity:1});
const box=(w,h,d,m,p,x=0,y=0,z=0)=>{const radius=Math.min(.065,w*.12,h*.12,d*.12);const a=new T.Mesh(m===orange||m===steel?new RoundedBoxGeometry(w,h,d,2,radius):new T.BoxGeometry(w,h,d),m);a.position.set(x,y,z);a.castShadow=true;a.receiveShadow=true;p.add(a);return a;};
function cyl(r1,r2,h,m,p,x=0,y=0,z=0,n=48){const a=new T.Mesh(new T.CylinderGeometry(r1,r2,h,n),m);a.position.set(x,y,z);a.castShadow=true;a.receiveShadow=true;p.add(a);return a;}
function ring(r,t,m,p,x,y,z){const a=new T.Mesh(new T.TorusGeometry(r,t,12,64),m);a.position.set(x,y,z);p.add(a);return a;}
function cable(points,r,m,p){const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));const a=new T.Mesh(new T.TubeGeometry(curve,40,r,8,false),m);p.add(a);return a;}
function beam(a,b,w,d,m,p){const A=new T.Vector3(...a),B=new T.Vector3(...b);const mesh=box(w,A.distanceTo(B),d,m,p);mesh.position.copy(A).add(B).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return mesh;}
box(23,.35,42,floor,scene,0,-.2,-6);
for(const x of [-9,9]){box(.35,9,42,dark,scene,x,4.5,-6);for(let z=-24;z<=12;z+=6){box(.65,8,.65,steel,scene,x*.94,4,z);box(17,.35,.6,dark,scene,0,7.7,z);}}
box(18,.5,42,black,scene,0,8,-6);
const lane=mat(0xb88039,.15,.65),concrete=mat(0x252a2c,.1,.75);
for(const x of [-1.85,1.85]){box(.055,.012,24,lane,scene,x,.002,1);for(let z=-10;z<13;z+=1.1)box(.32,.015,.06,lane,scene,x,.004,z);}
for(let z=-24;z<=12;z+=3){box(17,.009,.027,concrete,scene,0,.005,z);}
for(const x of [-8.65,8.65])for(let z=-23;z<=11;z+=2){box(.12,5,.045,black,scene,x,3.1,z);box(.16,.17,1.8,steel,scene,x,5.5,z);}
for(const x of [-7.4,7.4])for(let z=-21;z<10;z+=6){box(.8,2.15,1.1,dark,scene,x,1.08,z);box(.86,.9,.06,steel,scene,x,1.5,z+.56);for(let j=0;j<6;j++)box(.54,.034,.045,black,scene,x,.6+j*.09,z+.58);}

const rows=[];for(let z=10;z>=-22;z-=5){for(const x of [-4,4]){const strip=box(3.8,.09,.18,lightmat.clone(),scene,x,7.35,z);const l=(z===5||z===-5||z===-15)&&x===4?new T.PointLight(0xffe8ca,0,18,2):null;if(l){l.position.set(x,6.9,z);scene.add(l);}rows.push({strip,l,z});}}
const ambient=new T.HemisphereLight(0xc2d3e4,0x4a3326,1.1);scene.add(ambient);
const key=new T.SpotLight(0xffe1bb,180,24,.62,.6,1.5);key.position.set(3.3,7.1,5);key.target.position.set(2.5,2.5,-1);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key,key.target);
const rim=new T.PointLight(0x9dbddd,80,14,2);rim.position.set(-4,4,-1);scene.add(rim);
const warning=new T.PointLight(0xff7e2c,12,5,2);warning.position.set(0,2.7,-4.4);scene.add(warning);
function robot(x,z,scale=1){const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(scale);scene.add(g);cyl(.75,.91,.25,dark,g,0,.125);cyl(.56,.65,.25,steel,g,0,.38);const turn=new T.Group();turn.position.y=.5;g.add(turn);box(.8,.48,.92,orange,turn,0,.22,0);const shoulder=new T.Group();shoulder.position.set(0,.65,0);turn.add(shoulder);const joint=(p,x,y,z,r)=>{const j=cyl(r,r,.65,steel,p,x,y,z);j.rotation.z=Math.PI/2;for(const s of [-1,1]){const cap=cyl(r*.81,r*.81,.11,dark,p,x+s*.36,y,z,48);cap.rotation.z=Math.PI/2;const plate=cyl(r*.57,r*.57,.12,steel,p,x+s*.43,y,z,48);plate.rotation.z=Math.PI/2;const seal=cyl(r*.30,r*.30,.035,black,p,x+s*.50,y,z,32);seal.rotation.z=Math.PI/2;}for(let i=0;i<8;i++){const a=i*Math.PI/4;const bolt=cyl(.05,.05,.08,dark,p,x+.36,y+Math.cos(a)*r*.75,z+Math.sin(a)*r*.75,8);bolt.rotation.z=Math.PI/2;}};
joint(shoulder,0,0,0,.48);beam([0,.05,0],[0,2.3,0],.58,.72,orange,shoulder);for(const s of [-1,1]){beam([s*.34,.26,-.19],[s*.28,2.06,-.19],.11,.24,dark,shoulder);for(let j=0;j<6;j++){const lug=cyl(.046,.046,.045,steel,shoulder,s*.405,.46+j*.24,-.19,8);lug.rotation.z=Math.PI/2;}}box(.68,1.05,.78,orange,shoulder,0,.72,0);box(.055,.7,.45,dark,shoulder,.36,.74,0);for(let k=0;k<5;k++)box(.065,.036,.29,steel,shoulder,.4,.49+k*.09,0);beam([-.39,.25,0],[-.39,1.95,0],.1,.13,steel,shoulder);const elbow=new T.Group();elbow.position.y=2.3;shoulder.add(elbow);joint(elbow,0,0,0,.38);beam([0,0,0],[0,1.75,0],.46,.6,orange,elbow);box(.54,.78,.67,orange,elbow,0,.52,0);box(.043,.5,.4,steel,elbow,.29,.55,0);box(.57,.5,.52,dark,elbow,0,1.65,0);cyl(.2,.21,.44,steel,elbow,0,2,0);box(.38,.21,.45,black,elbow,0,2.28,0);for(const dx of [-.15,.15])box(.12,.4,.12,steel,elbow,dx,2.51,0);for(const d of [-.11,0,.11])cable([[.41,.1,.12+d],[.65,.8,.19+d],[.53,1.8,.18+d],[.37,2.25,.12+d]],.045,black,shoulder);for(let j=0;j<5;j++)box(.16,.07,.36,dark,shoulder,.55,.48+j*.29,.17);cable([[.35,.1,.1],[.43,.8,.15],[.3,1.6,.1]],.055,black,elbow);return {turn,shoulder,elbow};}
const main=robot(2.7,-.8,1.15);const second=robot(-5,-5,.82),third=robot(5,-13,.8);
for(const [x,z] of [[-4,1],[5,-6],[-5,-13]]){box(2.8,.78,1.7,dark,scene,x,.39,z);box(2.9,.09,1.8,steel,scene,x,.82,z);for(let i=0;i<6;i++)box(.05,.11,1.65,black,scene,x-1.2+i*.48,.9,z);}
const enclosure=new T.Group();enclosure.position.set(0,2.4,-4.7);scene.add(enclosure);
for(const x of [-3.2,3.2])box(3.1,4.9,.65,dark,enclosure,x,0,0);
box(3.3,1.1,.65,steel,enclosure,0,2,0);box(3.3,.8,.65,steel,enclosure,0,-2,0);ring(1.47,.14,steel,enclosure,0,0,.4);
const left=box(1.48,2.9,.32,dark,enclosure,-.74,0,.16),right=box(1.48,2.9,.32,dark,enclosure,.74,0,.16);
// Original machined iris collar; six steel segments rotate outward with the shutter travel.
const iris=[];for(let i=0;i<6;i++){const a=i*Math.PI/3,g=new T.Group();g.position.set(1.34*Math.cos(a),1.34*Math.sin(a),.64);g.rotation.z=a+Math.PI/2;enclosure.add(g);
 const s=new T.Shape();s.moveTo(-.30,-.34);s.lineTo(.55,-.34);s.lineTo(.86,.18);s.lineTo(.36,.38);s.lineTo(-.30,.20);s.closePath();
 const plate=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.085,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2,steps:1}),steel);plate.castShadow=true;g.add(plate);iris.push({g,a});}
const collar=ring(1.68,.085,dark,enclosure,0,0,.53);ring(1.77,.025,steel,enclosure,0,0,.54);

for(const [d,s] of [[left,-1],[right,1]])for(let i=0;i<4;i++)box(.045,2.6,.055,steel,d,s*(.19+i*.26),0,.18);
for(let z=-6.1;z>=-11.3;z-=1.3){ring(1.44,.11,dark,scene,0,2.4,z);for(const x of [-1.25,1.25])box(.16,.18,1.4,steel,scene,x,1.8,z);}
for(const x of [-1.5,1.5])box(.17,.18,6,orange,scene,x,2.8,-8.8);
const part=new T.Group();part.position.set(0,2.4,-12.4);scene.add(part);const prof=[[.38,-.5],[.78,-.5],[.84,-.43],[.84,-.24],[.59,-.16],[.59,.33],[.52,.5],[.38,.5],[.38,-.5]].map(v=>new T.Vector2(...v));const body=new T.Mesh(new T.LatheGeometry(prof,96),steel);body.rotation.x=-Math.PI/2;part.add(body);for(let i=0;i<8;i++){const a=i*Math.PI/4;const b=cyl(.075,.075,.065,black,part,Math.cos(a)*.69,Math.sin(a)*.69,.53,12);b.rotation.x=Math.PI/2;}ring(.405,.018,steel,part,0,0,.515);const groove=mat(0x50575a,.90,.26);for(let i=0;i<9;i++)ring(.82-i*.012,.0025,groove,part,0,0,-.501);
// Architectural layers provide actual occlusion and parallax along the traversal.
for(let i=0;i<12;i++){const a=i*Math.PI/6;const bolt=cyl(.095,.095,.12,dark,enclosure,1.65*Math.cos(a),1.65*Math.sin(a),.45,6);bolt.rotation.x=Math.PI/2;}
for(let z=-6.3;z>=-11.5;z-=1.3){for(const x of [-1.1,1.1])box(.08,.08,1.25,lightmat,scene,x,3.27,z);ring(1.51,.035,steel,scene,0,2.4,z+.12);}
for(const x of [-2.9,2.9]){box(.13,3.5,.16,lane,enclosure,x,0,.39);box(.42,.65,.13,black,enclosure,x,.65,.42);}
// Closed service tunnel: real inside surfaces, not disconnected floating hoops.
const liner=new T.MeshStandardMaterial({color:0x293033,metalness:.68,roughness:.44,side:T.BackSide});
const tube=new T.Mesh(new T.CylinderGeometry(1.58,1.58,6.45,64,1,true),liner);tube.rotation.x=Math.PI/2;tube.position.set(0,2.4,-8.35);scene.add(tube);
for(let z=-5.55;z>-11.45;z-=.65){const r=ring(1.53,.025,steel,scene,0,2.4,z);r.material=steel;}
// Longitudinal light sources, circumferential ribs and real depth create an optical fly-through.
const chase=[];for(let j=0;j<9;j++){const z=-5.65-j*.64;const m=lightmat.clone();m.emissive.setHex(0xeab47e);m.color.setHex(0x6c5440);m.emissiveIntensity=.12;
 for(const side of [-1,1]){const strip=box(.075,.075,.48,m,scene,side*1.19,3.30,z);strip.castShadow=false;strip.receiveShadow=false;}chase.push({m,z});}
const tunnelLight=new T.PointLight(0xffc392,18,6,2);scene.add(tunnelLight);
const fixture=new T.Group();fixture.position.set(0,0,-12.4);scene.add(fixture);
box(1.9,.25,1.8,dark,fixture,0,.125,0);box(.66,1.52,.82,dark,fixture,0,.98,.13);box(1.35,.18,.82,steel,fixture,0,1.58,.1);
for(const side of [-1,1]){box(.16,.45,.35,dark,fixture,side*.62,1.85,.13);box(.21,.19,.32,steel,fixture,side*.54,2.02,.13);}
const inspection=new T.PointLight(0xffedce,35,7,2);inspection.position.set(-1.6,4,-10.8);scene.add(inspection);
const production=createProduction(T,scene,part);
const routeWorld=buildRouteWorld(T,scene,camera);
let envReady=false;new RGBELoader().load(new URL('../media-review/foundry.hdr',import.meta.url).href,tex=>{tex.mapping=T.EquirectangularReflectionMapping;scene.environment=tex;scene.environmentIntensity=.23;envReady=true;canvas.dataset.environment='loaded';request();},undefined,()=>{canvas.dataset.environment='unavailable';request();});
const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const root=new URL('./',import.meta.url),dest=Object.fromEntries(ROUTES.map(r=>[r,r==='home'?root.href:new URL(r+'/',root).href]));
const routeFor=()=>ROUTES.find(r=>location.pathname.replace(/index\.html$/,'').replace(/\/$/,'')===new URL(dest[r]).pathname.replace(/\/$/,''))||'home';
let route=routeFor(),t=route==='home'?0:END[route],target=t,from=t,started=0,duration=0,raf=0,busy=false,visible=true,lastW=0,lastH=0,lastDpr=0,failed=false,fabricating=false,returning=false,scrollQueued=false,gate=null,cover=0,lastPose=null,transitionKind='traversal';const runway=$('runway');
const ready=$('status'),mainContent=$('content'),nav=[...document.querySelectorAll('[data-route]')];
function layout(){runway.classList.toggle('enabled',route==='home'&&!motion.matches&&!failed);}
function content(r){route=r;layout();document.documentElement.dataset.route=r;document.title=r==='home'?'MECCANICA — Industrial automation':r[0].toUpperCase()+r.slice(1)+' — MECCANICA';for(const k of ROUTES){$(k+'-copy').hidden=r!==k;$(k+'-detail').hidden=r!==k;}$('consultation').hidden=r!=='contact';$('next-step').hidden=r==='contact';nav.forEach(a=>{if(a.dataset.route===r)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});}
function draw(){if(failed)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const dpr=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1250000/(w*h)));if(w!==lastW||h!==lastH||dpr!==lastDpr){renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();lastW=w;lastH=h;lastDpr=dpr;}
 const state=gate?gateState(gate.progress,gate.initial):{cover:0,swap:false};cover=state.cover;const q=gate?(state.swap?nudge(worldPose(target,w<700),-.48*state.cover):nudge(gate.start,.48*Math.max(0,state.cover-gate.initial))):worldPose(t,w<700);lastPose=q;routeWorld.renderGate(state,w/h,q.fov,transitionKind);camera.fov=q.fov;camera.updateProjectionMatrix();camera.position.set(...q.p);camera.lookAt(...q.v);
 const on=smooth(t/.22);key.intensity=mix(45,205,on);ambient.intensity=mix(.16,.37,on);rim.intensity=mix(38,115,on);rows.forEach(({strip,l,z})=>{const a=smooth((t*1.7-(10-z)*.012)/.18);if(l)l.intensity=mix(8,75,a);strip.material.emissiveIntensity=mix(.12,2.7,a);});
 main.turn.rotation.y=-1.28+smooth(t/.24)*.28;main.shoulder.rotation.x=-.48-smooth(t/.24)*.19;main.elbow.rotation.x=-1.12+smooth(t/.24)*.28;second.shoulder.rotation.x=-.7;second.elbow.rotation.x=-1.2;third.shoulder.rotation.x=.2;third.elbow.rotation.x=-1.2;
 const open=smooth((t-.29)/.22);left.position.x=-.74-open*1.53;right.position.x=.74+open*1.53;iris.forEach(({g,a})=>{g.position.x=(1.34+.35*open)*Math.cos(a);g.position.y=(1.34+.35*open)*Math.sin(a);g.rotation.z=a+Math.PI/2-open*.55;});chase.forEach(({m,z})=>{const pulse=Math.exp(-Math.pow((q.p[2]-z-1.25)/1.8,2));m.emissiveIntensity=.25+3.3*pulse;});tunnelLight.position.set(0,2.8,Math.max(-11.2,Math.min(-5.7,q.p[2]-1.4)));tunnelLight.intensity=12+26*smooth((t-.48)/.17)*(1-smooth((t-.83)/.17));const process=production.render(fabricating?clamp(t-1):1);const isChapter=fabricating&&route==='home'&&t>.29;document.documentElement.dataset.chapter=isChapter?'active':'idle';$('process-copy').hidden=!isChapter;if(isChapter){const words=t<1?['Inside the line','A continuous path from cell to cell.']:({blank:['The blank','Raw steel enters the workcell.'],machining:['Material becomes form','The cutter follows the rotating housing.'],grasp:['Ready for transfer','The tool retracts and the arm moves into place.'],transfer:['Motion in concert','The same component moves to inspection.'],inspection:['Precision in view','The completed housing arrives at the inspection fixture.']})[process.stage];$('process-title').textContent=words[0];$('process-description').textContent=words[1];}canvas.dataset.production=JSON.stringify({stage:process.stage,shape:process.shape,work:process.work,gripped:process.gripped,cut:process.cut});
 renderer.render(scene,camera);canvas.dataset.progress=t.toFixed(4);canvas.dataset.frames=String(Number(canvas.dataset.frames||0)+1);canvas.dataset.drawCalls=String(renderer.info.render.calls);canvas.dataset.triangles=String(renderer.info.render.triangles);canvas.dataset.camera=JSON.stringify(q.p);canvas.dataset.aperture=open.toFixed(4);canvas.dataset.cover=cover.toFixed(4);canvas.dataset.effect=transitionKind;
}
function request(){if(!raf&&!document.hidden&&visible&&!failed)raf=requestAnimationFrame(frame);}
function settle(){if(returning){returning=false;fabricating=false;if(route!=='home')t=target=END[route];}gate=null;cover=0;document.documentElement.dataset.transition='idle';$('skip-motion').hidden=true;ready.textContent='';}
function frame(now){raf=0;if(busy){if(!started)started=now;const p=clamp((now-started)/duration);if(gate){gate.progress=p;const state=gateState(p,gate.initial);if(state.swap){t=target;fabricating=false;}}else t=routeProgress(from,target,p);if(p>=1){busy=false;settle();}}draw();if(busy)request();}
function finish(){busy=false;t=target;if(gate)fabricating=false;settle();request();}
function animate(to,ms,kind='route'){document.documentElement.dataset.motionKind=kind;from=t;target=to;started=0;duration=ms;if(motion.matches||document.hidden||!visible){finish();return;}busy=true;document.documentElement.dataset.transition='moving';$('skip-motion').hidden=false;request();}
function navigate(r,push=true){if(failed){location.href=dest[r];return;}if(r===route&&!busy&&!fabricating)return;if(push&&location.href!==dest[r])history.pushState({route:r},'',dest[r]);const prev=route,extra=!!gate||t>2||END[r]>2;transitionKind=effect(prev,r,extra);returning=fabricating;const end=r==='technology'&&fabricating&&!extra?2:END[r];if(transitionKind!=='traversal'){gate={start:lastPose||worldPose(t,canvas.clientWidth<700),progress:0,initial:cover};returning=false;}else gate=null;content(r);window.scrollTo(0,0);$('content').focus({preventScroll:true});ready.textContent='';animate(end,transitionKind==='traversal'?(fabricating?3200:2400):1800);}
function scrollScene(){scrollQueued=false;if(route!=='home'||motion.matches||failed||returning||busy&&document.documentElement.dataset.motionKind==='route')return;const travel=runway.offsetHeight-runway.querySelector('.cinema').offsetHeight;if(travel<1)return;const p=clamp(-runway.getBoundingClientRect().top/travel);if(p>.002||fabricating){busy=false;document.documentElement.dataset.transition='idle';$('skip-motion').hidden=true;fabricating=p>.002;t=target=scrollProgress(p);request();}}
addEventListener('scroll',()=>{if(!scrollQueued){scrollQueued=true;requestAnimationFrame(scrollScene);}},{passive:true});
nav.forEach(a=>{a.href=dest[a.dataset.route];a.addEventListener('click',e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.defaultPrevented)return;e.preventDefault();navigate(a.dataset.route);});});
if('scrollRestoration' in history)history.scrollRestoration='manual';
addEventListener('popstate',()=>navigate(routeFor(),false));$('skip-motion').addEventListener('click',finish);
$('replay').addEventListener('click',()=>{if(route!=='home')navigate('home');gate=null;transitionKind='traversal';returning=false;fabricating=false;window.scrollTo(0,0);t=0;animate(.24,2500,'activation');});
motion.addEventListener('change',()=>{if(motion.matches){fabricating=false;returning=false;target=END[route];finish();}layout();$('replay').disabled=motion.matches;});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;if(busy)finish();}else request();});
new ResizeObserver(request).observe(canvas);if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(!visible&&busy)finish();else request();}).observe(canvas);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;busy=false;gate=null;fabricating=false;layout();$('process-copy').hidden=true;document.documentElement.dataset.chapter='idle';if(raf)cancelAnimationFrame(raf);raf=0;canvas.hidden=true;$('fallback').hidden=false;document.documentElement.dataset.transition='idle';$('skip-motion').hidden=true;$('replay').hidden=true;ready.textContent='3D unavailable; navigation and page content remain available.';canvas.dataset.ready='fallback';});
canvas.hidden=false;$('fallback').hidden=true;canvas.dataset.ready='webgl';content(route);$('replay').disabled=motion.matches;document.documentElement.dataset.transition='idle';if(route==='home'&&!motion.matches){try{if(!sessionStorage.getItem('meccanica-activation-v1')){sessionStorage.setItem('meccanica-activation-v1','1');animate(.24,2500);}else t=target=.24;}catch{t=target=.24;}}else if(route==='home')t=target=.24;request();
}
