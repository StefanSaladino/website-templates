import * as T from 'three';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
const $=id=>document.getElementById(id),canvas=$('stage'),motion=matchMedia('(prefers-reduced-motion: reduce)');
const scene=new T.Scene();scene.background=new T.Color(0x15181a);scene.fog=new T.FogExp2(0x15181a,.025);
const camera=new T.PerspectiveCamera(47,1,.055,100);
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('status').textContent='WebGL unavailable; storyboard remains accessible.';$('overlay').hidden=true;throw e;}
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const mat=(color,metalness=.45,roughness=.4)=>new T.MeshStandardMaterial({color,metalness,roughness});
const steel=mat(0x8b9294,.82,.28),dark=mat(0x303537,.62,.39),black=mat(0x101417,.22,.55),orange=mat(0xd56d31,.37,.31),floor=mat(0x45494a,.32,.32),lightmat=new T.MeshStandardMaterial({color:0xe9e6df,emissive:0xe9e6df,emissiveIntensity:1});
const box=(w,h,d,m,p,x=0,y=0,z=0)=>{const a=new T.Mesh(new T.BoxGeometry(w,h,d),m);a.position.set(x,y,z);a.castShadow=true;a.receiveShadow=true;p.add(a);return a;};
function cyl(r1,r2,h,m,p,x=0,y=0,z=0,n=48){const a=new T.Mesh(new T.CylinderGeometry(r1,r2,h,n),m);a.position.set(x,y,z);a.castShadow=true;a.receiveShadow=true;p.add(a);return a;}
function ring(r,t,m,p,x,y,z){const a=new T.Mesh(new T.TorusGeometry(r,t,12,64),m);a.position.set(x,y,z);p.add(a);return a;}
function cable(points,r,m,p){const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));const a=new T.Mesh(new T.TubeGeometry(curve,40,r,8,false),m);p.add(a);return a;}
function beam(a,b,w,d,m,p){const A=new T.Vector3(...a),B=new T.Vector3(...b);const mesh=box(w,A.distanceTo(B),d,m,p);mesh.position.copy(A).add(B).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return mesh;}
box(23,.35,42,floor,scene,0,-.2,-6);
for(const x of [-9,9]){box(.35,9,42,dark,scene,x,4.5,-6);for(let z=-24;z<=12;z+=6){box(.65,8,.65,steel,scene,x*.94,4,z);box(17,.35,.6,dark,scene,0,7.7,z);}}
box(18,.5,42,black,scene,0,8,-6);
const rows=[];for(let z=10;z>=-22;z-=5){for(const x of [-4,4]){const strip=box(3.8,.09,.18,lightmat.clone(),scene,x,7.35,z);const l=new T.PointLight(0xffe8ca,0,15,2);l.position.set(x,6.9,z);scene.add(l);rows.push({strip,l,z});}}
const ambient=new T.HemisphereLight(0xc2d3e4,0x4a3326,1.1);scene.add(ambient);
const key=new T.SpotLight(0xffe1bb,180,24,.62,.6,1.5);key.position.set(3.3,7.1,5);key.target.position.set(2.5,2.5,-1);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key,key.target);
const rim=new T.PointLight(0x9dbddd,80,14,2);rim.position.set(-4,4,-1);scene.add(rim);
const warning=new T.PointLight(0xff7e2c,12,5,2);warning.position.set(0,2.7,-4.4);scene.add(warning);
function robot(x,z,scale=1){const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(scale);scene.add(g);cyl(.75,.91,.25,dark,g,0,.125);cyl(.56,.65,.25,steel,g,0,.38);const turn=new T.Group();turn.position.y=.5;g.add(turn);box(.8,.48,.92,orange,turn,0,.22,0);const shoulder=new T.Group();shoulder.position.set(0,.65,0);turn.add(shoulder);const joint=(p,x,y,z,r)=>{const j=cyl(r,r,.65,steel,p,x,y,z);j.rotation.z=Math.PI/2;for(let i=0;i<8;i++){const a=i*Math.PI/4;const bolt=cyl(.05,.05,.08,dark,p,x+.36,y+Math.cos(a)*r*.75,z+Math.sin(a)*r*.75,8);bolt.rotation.z=Math.PI/2;}};
joint(shoulder,0,0,0,.48);beam([0,.05,0],[0,2.3,0],.58,.72,orange,shoulder);beam([-.39,.25,0],[-.39,1.95,0],.1,.13,steel,shoulder);const elbow=new T.Group();elbow.position.y=2.3;shoulder.add(elbow);joint(elbow,0,0,0,.38);beam([0,0,0],[0,1.75,0],.46,.6,orange,elbow);box(.57,.5,.52,dark,elbow,0,1.65,0);cyl(.2,.21,.44,steel,elbow,0,2,0);box(.38,.21,.45,black,elbow,0,2.28,0);for(const dx of [-.15,.15])box(.12,.4,.12,steel,elbow,dx,2.51,0);cable([[.41,.1,.12],[.59,.8,.19],[.48,1.8,.18],[.37,2.25,.12]],.07,black,shoulder);cable([[.35,.1,.1],[.43,.8,.15],[.3,1.6,.1]],.055,black,elbow);return {turn,shoulder,elbow};}
const main=robot(2.7,-.8);const second=robot(-5,-5,.82),third=robot(5,-13,.8);
for(const [x,z] of [[-4,1],[5,-6],[-5,-13]]){box(2.8,.78,1.7,dark,scene,x,.39,z);box(2.9,.09,1.8,steel,scene,x,.82,z);for(let i=0;i<6;i++)box(.05,.11,1.65,black,scene,x-1.2+i*.48,.9,z);}
const enclosure=new T.Group();enclosure.position.set(0,2.4,-4.7);scene.add(enclosure);
for(const x of [-3.2,3.2])box(3.1,4.9,.65,dark,enclosure,x,0,0);
box(3.3,1.1,.65,steel,enclosure,0,2,0);box(3.3,.8,.65,steel,enclosure,0,-2,0);ring(1.47,.14,steel,enclosure,0,0,.4);
const left=box(1.48,2.9,.32,steel,enclosure,-.74,0,.16),right=box(1.48,2.9,.32,steel,enclosure,.74,0,.16);
for(const [d,s] of [[left,-1],[right,1]])for(let i=0;i<4;i++)box(.09,2.6,.055,dark,d,s*(.19+i*.26),0,.18);
for(let z=-6.1;z>=-11.3;z-=1.3){ring(1.44,.11,dark,scene,0,2.4,z);for(const x of [-1.25,1.25])box(.16,.18,1.4,steel,scene,x,1.8,z);}
for(const x of [-1.5,1.5])box(.17,.18,6,orange,scene,x,2.8,-8.8);
const part=new T.Group();part.position.set(0,2.4,-12.4);scene.add(part);const prof=[[.38,-.5],[.78,-.5],[.84,-.43],[.84,-.24],[.59,-.16],[.59,.33],[.52,.5],[.38,.5],[.38,-.5]].map(v=>new T.Vector2(...v));const body=new T.Mesh(new T.LatheGeometry(prof,96),steel);body.rotation.x=Math.PI/2;part.add(body);for(let i=0;i<8;i++){const a=i*Math.PI/4;const b=cyl(.075,.075,.065,black,part,Math.cos(a)*.69,Math.sin(a)*.69,.43,12);b.rotation.x=Math.PI/2;}ring(.52,.025,steel,part,0,0,.49);
const inspection=new T.PointLight(0xffedce,35,7,2);inspection.position.set(-1.6,4,-10.8);scene.add(inspection);
let envReady=false;new RGBELoader().load('media-review/foundry.hdr',tex=>{tex.mapping=T.EquirectangularReflectionMapping;scene.environment=tex;scene.environmentIntensity=.55;envReady=true;canvas.dataset.environment='loaded';request();},undefined,()=>{canvas.dataset.environment='unavailable';request();});
const shots=[{t:0,p:[5.5,2.8,11],v:[1.2,2.5,-2.4],m:[3.3,2.5,12],mv:[1.2,3,-1.4]},{t:.24,p:[4.2,2.5,6.8],v:[1.8,2.9,-2.6],m:[2.6,2.65,7.8],mv:[1.2,3,-2]},{t:.48,p:[.6,2.4,-.1],v:[0,2.4,-5.1],m:[.25,2.4,.55],mv:[0,2.4,-5.1]},{t:.69,p:[0,2.4,-4.9],v:[0,2.4,-10.5],m:[0,2.4,-4.9],mv:[0,2.4,-10.5]},{t:.85,p:[0,2.4,-8.5],v:[0,2.4,-12.4],m:[0,2.4,-8.05],mv:[0,2.4,-12.4]},{t:1,p:[.1,2.55,-10.3],v:[0,2.4,-12.4],m:[0,2.4,-9.8],mv:[0,2.4,-12.4]}];
const lerp=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
function pose(t){const i=Math.min(shots.length-2,shots.findIndex((s,i)=>i<shots.length-1&&t>=s.t&&t<=shots[i+1].t)<0?shots.length-2:shots.findIndex((s,i)=>i<shots.length-1&&t>=s.t&&t<=shots[i+1].t));const a=shots[i],b=shots[i+1],f=smooth((t-a.t)/(b.t-a.t)),mobile=canvas.clientWidth<700;const k=mobile?'m':'p',v=mobile?'mv':'v';return {p:a[k].map((x,j)=>lerp(x,b[k][j],f)),v:a[v].map((x,j)=>lerp(x,b[v][j],f))};}
let t=0,playing=false,raf=0,last=0;const duration=12;
function draw(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const dpr=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1500000/(w*h)));renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<700?52:46;camera.updateProjectionMatrix();const q=pose(t);camera.position.set(...q.p);camera.lookAt(...q.v);
 const on=smooth(t/.23);key.intensity=lerp(80,185,on);ambient.intensity=lerp(.65,1.1,on);rows.forEach(({strip,l,z},i)=>{const a=smooth((t*1.6-(10-z)*.012)/.18);l.intensity=lerp(4,45,a);strip.material.emissiveIntensity=lerp(.15,2.5,a);});
 main.turn.rotation.y=-.45+smooth(t/.35)*.5;main.shoulder.rotation.x=-.36-smooth(t/.36)*.35;main.elbow.rotation.x=-1.33+smooth(t/.36)*.38;second.shoulder.rotation.x=-.7;second.elbow.rotation.x=-1.2;third.shoulder.rotation.x=.2;third.elbow.rotation.x=-1.2;
 const open=smooth((t-.32)/.19);left.position.x=-.74-open*1.53;right.position.x=.74+open*1.53;part.rotation.z=.35*smooth((t-.8)/.2);
 renderer.render(scene,camera);canvas.dataset.progress=t.toFixed(3);canvas.dataset.frames=String(Number(canvas.dataset.frames||0)+1);$('seek').value=t;$('time').value=(t*duration).toFixed(1)+' s';
 const idx=t<.28?0:t<.53?1:t<.82?2:3;const words=[['01 / Activation','Built to move.','Industrial robotics and automation.'],['02 / Approach','Inside the machine.','The camera follows the machinery.'],['03 / Traversal','',''],['04 / Inspection','Precision, in view.','One component. One production journey.']][idx];$('shot').textContent=words[0];$('headline').textContent=words[1];$('subline').textContent=words[2];$('overlay').style.opacity=idx===2?'0':'1';
}
function request(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame);}
function frame(now){raf=0;if(playing&&!motion.matches){if(last)t=clamp(t+Math.min(.05,(now-last)/1000)/duration);last=now;}else last=0;draw();if(t>=1){playing=false;$('play').textContent='Replay camera study';}if(playing)request();}
function stop(){playing=false;last=0;$('play').textContent='Play camera study';}
$('play').addEventListener('click',()=>{if(playing){stop();return;}if(motion.matches)return;if(t>=1)t=0;playing=true;last=0;$('play').textContent='Pause camera study';request();});
$('seek').addEventListener('input',()=>{stop();t=Number($('seek').value);request();});
$('reset').addEventListener('click',()=>{stop();t=0;request();});
function pref(){if(motion.matches)stop();$('play').disabled=motion.matches;request();}motion.addEventListener('change',pref);document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if(raf)cancelAnimationFrame(raf);raf=0;}else request();});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();canvas.hidden=true;$('fallback').hidden=false;$('overlay').hidden=true;$('transport').hidden=true;$('status').textContent='Graphics context lost. Storyboard remains available.';});
canvas.hidden=false;$('fallback').hidden=true;$('transport').hidden=false;canvas.dataset.ready='webgl';$('status').textContent='Camera blocking study — scrub or play the 12-second sequence.';new ResizeObserver(request).observe(canvas);pref();
