
import * as T from '../../vendor/three.module.js';
import {state,support,CONTACT,IMPACT,RELEASE,EVENTS,TARGET,DURATION,BAT_PROFILE,cameraFor,UPPER,LOWER,HAND} from './three-strike-mechanics.mjs';
const $=id=>document.getElementById(id),stage=$('stage'),svg=$('overlay'),out=$('readout'),api={ready:false,error:null};window.threeStrikeStudy=api;
let renderer,scene,camera,body,shoulder,upper,elbow,lower,wrist,grip,bat,run=0,time=IMPACT,marks=false,side=false;
const vec=p=>new T.Vector3(...p),Y=new T.Vector3(0,1,0),ns='http://www.w3.org/2000/svg';
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function canvasTexture(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
function makeSourceTextures(im){
 const c=cv(1086,1448),x=c.getContext('2d');x.drawImage(im,0,0);
 // Remove only original bat-side limb and prop. Face, torso, free arm and legs use exact original pixels.
 x.globalCompositeOperation='destination-out';
 for(const d of ['M459 518 L470 528 L470 569 L474 622 L477 670 L475 695 L456 733 L439 775 L438 794 L390 794 L389 767 L404 708 L426 663 L438 623 L443 560 L448 535 Z','M0 790 H474 L477 817 L479 854 L474 890 L458 917 L425 982 L389 1054 L345 1141 L299 1235 L267 1310 L263 1448 H0 Z'])x.fill(new Path2D(d));
 const wood=cv(256,512),w=wood.getContext('2d');w.drawImage(im,540,525,105,335,0,0,256,512);
 const shaft=cv(256,512),s=shaft.getContext('2d');
 // Sample the broad lower painted bat, rotate its original diagonal grain to the cylinder's long axis.
 s.save();s.translate(128,256);s.rotate(-.48);s.drawImage(im,162,1204,74,160,-104,-256,208,512);s.restore();
 // Use the original torso wood for any uncovered texture pixels, not invented/generated artwork.
 s.globalCompositeOperation='destination-over';s.drawImage(wood,0,0);
 return {body:canvasTexture(c),wood:canvasTexture(wood),bat:canvasTexture(shaft)}
}
function lathe(profile,material){return new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),48),material)}
function ellipsoid(parent,material,center,scale){const m=new T.Mesh(new T.SphereGeometry(1,24,16),material);m.position.set(...center);m.scale.set(...scale);parent.add(m);return m}
function segment(parent,material,a,b,r){const A=vec(a),B=vec(b),d=B.clone().sub(A),m=new T.Mesh(new T.CapsuleGeometry(r,Math.max(.001,d.length()-2*r),6,12),material);m.position.copy(A.add(B).multiplyScalar(.5));m.quaternion.setFromUnitVectors(Y,d.normalize());parent.add(m);return m}
function setBone(m,a,b){const d=vec(b).sub(vec(a));m.position.set(...a);m.quaternion.setFromUnitVectors(Y,d.normalize())}
function basis(m,p){m.position.set(...p.G);m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(vec(p.X),vec(p.Y),vec(p.Z)))}
function screen(p){const q=vec(p).project(camera),r=renderer.domElement.getBoundingClientRect();return [(q.x+1)*r.width/2,(1-q.y)*r.height/2]}
function line(a,b,c,w=1.4){const e=document.createElementNS(ns,'line');for(const [k,v] of Object.entries({x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:c,'stroke-width':w}))e.setAttribute(k,v);svg.append(e)}
function circle(a,r,c){const e=document.createElementNS(ns,'circle');for(const [k,v] of Object.entries({cx:a[0],cy:a[1],r,stroke:c,'stroke-width':1.5,fill:'none'}))e.setAttribute(k,v);svg.append(e)}
function frame(){const w=stage.clientWidth,h=stage.clientHeight,c=cameraFor(w,h);camera.aspect=w/h;camera.fov=c.fov;camera.position.set(...c.position);camera.lookAt(c.position[0],c.position[1],0);camera.updateProjectionMatrix();camera.updateMatrixWorld();renderer.setSize(w,h,false);svg.setAttribute('viewBox','0 0 '+w+' '+h)}
function draw(t=IMPACT,options={}){
 if('marks'in options)marks=!!options.marks;if('side'in options)side=!!options.side;
 time=Math.max(0,Math.min(DURATION,Number(t)||0));const p=state(time),r=p.r;
 // Same rigid torso transformation as shoulder; the artwork is still a flat source plate.
 body.position.set(r[0],r[1]-1.94,0);body.rotation.z=r[2]*Math.PI/180;
 shoulder.position.set(...p.S);elbow.position.set(...p.E);wrist.position.set(...p.W);setBone(upper,p.S,p.E);setBone(lower,p.E,p.W);basis(grip,p);basis(bat,p);
 renderer.render(scene,camera);svg.replaceChildren();const tip=screen(support(p)),target=screen(CONTACT),points=[p.S,p.E,p.W,p.G].map(screen),err=Math.hypot(tip[0]-target[0],tip[1]-target[1]);
 if(marks){circle(target,13,'#71e5ad');circle(tip,5,'#f5ddb1');for(let i=0;i<points.length-1;i++)line(points[i],points[i+1],'#8cd2df');points.forEach(q=>circle(q,4,'#8cd2df'))}
 $('scrub').value=time;out.textContent='R02 · three-strike study · '+time.toFixed(3)+'s · '+(EVENTS.some(e=>time>=e.time&&time<=e.release)?EVENTS.find(e=>time>=e.time&&time<=e.release).id+' · CONTACT · '+err.toFixed(2)+' px':'windup / recoil / inspection');
 return {time,target,tip,error:err,depth:support(p)[2],contactDepth:CONTACT[2],upper:p.upper,lower:p.lower,clamped:p.clamped,grip:points[3],joints:points,viewport:[stage.clientWidth,stage.clientHeight],camera:{position:camera.position.toArray(),fov:camera.fov}}
}
function stop(){run++;$('play').textContent='Play study'}
function play(){stop();const id=run,start=performance.now(),rate=Number($('speed').value);$('play').textContent='Playing';function tick(now){if(id!==run)return;const t=(now-start)/1000*rate;draw(Math.min(DURATION,t));if(t<DURATION)requestAnimationFrame(tick);else stop()}requestAnimationFrame(tick)}
async function init(){
 try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor(0,0);stage.prepend(renderer.domElement);renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();out.textContent='WebGL context lost; reload study';api.error='context lost'});
 scene=new T.Scene();camera=new T.PerspectiveCamera(45,1,.05,80);
 const im=new Image();im.src='../../assets/tung-studio.webp';await im.decode();const tex=makeSourceTextures(im);
 body=new T.Group();const plate=new T.Mesh(new T.PlaneGeometry(10.86,14.48),new T.MeshBasicMaterial({map:tex.body,transparent:false,alphaTest:.35,toneMapped:false}));plate.position.set(-.07,1.90,0);body.add(plate);scene.add(body);
 const wood=new T.MeshStandardMaterial({map:tex.wood,color:0xe9ba8a,roughness:.61,metalness:0});const prop=new T.MeshStandardMaterial({map:tex.bat,color:0xffd2a3,roughness:.52,metalness:0});
 const hemi=new T.HemisphereLight(0xfce1c0,0x5c4031,1.55);scene.add(hemi);const key=new T.DirectionalLight(0xffe0bd,2.2);key.position.set(-4,7,8);scene.add(key);const rim=new T.DirectionalLight(0xe0f0ff,.7);rim.position.set(4,2,-4);scene.add(rim);
 shoulder=ellipsoid(scene,wood,[0,0,0],[.235,.275,.235]);elbow=ellipsoid(scene,wood,[0,0,0],[.185,.185,.185]);wrist=ellipsoid(scene,wood,[0,0,0],[.13,.13,.13]);
 upper=lathe([[0,-.10],[.15,-.06],[.22,.04],[.225,.24],[.208,.51],[.187,.86],[.178,1.15],[.168,UPPER],[0,UPPER+.10]],wood);scene.add(upper);
 lower=lathe([[0,-.085],[.14,-.04],[.188,.045],[.193,.24],[.177,.49],[.155,.76],[.13,1.02],[.13,LOWER],[0,LOWER+.07]],wood);scene.add(lower);
 grip=new T.Group();scene.add(grip);ellipsoid(grip,wood,[0,0,-.19],[.185,.235,.14]);ellipsoid(grip,wood,[0,0,-.305],[.126,.128,.12]);
 for(let i=0;i<4;i++){const y=-.145+i*.098,a=[.125,y,-.19],b=[.166,y,-.07],c=[.115,y,.095],d=[-.004,y,.135];segment(grip,wood,a,b,.060);segment(grip,wood,b,c,.059);segment(grip,wood,c,d,.055);ellipsoid(grip,wood,d,[.055,.055,.055])}
 segment(grip,wood,[-.13,-.15,-.19],[-.18,-.09,-.035],.073);segment(grip,wood,[-.18,-.09,-.035],[-.09,-.015,.11],.066);
 bat=lathe(BAT_PROFILE,prop);scene.add(bat);frame();api.ready=true;Object.assign(api,{draw(t,o){stop();return draw(t,o)},hideProp(v){bat.visible=!v;renderer.render(scene,camera)},hideUI(v){$('controls').hidden=v;out.hidden=v}});draw(0);
 $('play').onclick=play;for(const [i,e] of EVENTS.entries())$('hit'+(i+1)).onclick=()=>api.draw(e.time);$('marks').onchange=e=>api.draw(time,{marks:e.target.checked});$('scrub').oninput=e=>api.draw(e.target.value);$('hide').onclick=()=>api.hideUI(true);addEventListener('keydown',e=>{if(e.key==='Escape'){stop();api.hideUI(false)}});addEventListener('resize',()=>{frame();draw(time)});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 }catch(e){api.error=String(e?.message||e);out.textContent='Depth study unavailable: '+api.error;console.error(e)}
}
init();
