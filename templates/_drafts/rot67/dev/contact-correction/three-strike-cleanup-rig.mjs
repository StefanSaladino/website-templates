
import * as T from '../../vendor/three.module.js';
import {state,support,CONTACT,IMPACT,RELEASE,EVENTS,TARGET,DURATION,BAT_PROFILE,cameraFor,UPPER,LOWER,HAND} from './three-strike-mechanics.mjs';
const $=id=>document.getElementById(id),stage=$('stage'),svg=$('overlay'),out=$('readout'),api={ready:false,error:null};window.threeStrikeStudy=api;
let renderer,scene,camera,body,shoulder,upper,elbow,lower,wrist,grip,bat,run=0,time=IMPACT,marks=false,side=false;
const vec=p=>new T.Vector3(...p),Y=new T.Vector3(0,1,0),ns='http://www.w3.org/2000/svg';
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function canvasTexture(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
function matteCut(x){
 // The retired prop extends farther right than the original hand mask near the lower shaft.
 // Keep the foot silhouette (source x>=313 at the bottom) outside this cleanup polygon.
 x.fill(new Path2D('M0 920 H455 L430 1020 L385 1120 L340 1220 L299 1320 L299 1448 H0 Z'));
}
function scrubDetached(x){
 const w=1086,h=1448,im=x.getImageData(0,0,w,h),a=im.data,seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let count=0,removed=0;
 // Only remove small isolated components wholly in the former prop's lower-left source region.
 for(let y=900;y<h;y++)for(let i=0;i<490;i++){const start=y*w+i;if(seen[start]||a[start*4+3]<32)continue;
  let read=0,n=1,eligible=true;queue[0]=start;seen[start]=1;
  while(read<n){const p=queue[read++],px=p%w,py=(p/w)|0;if(px>=490||py<900)eligible=false;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const xx=px+dx,yy=py+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;const q=yy*w+xx;if(!seen[q]&&a[q*4+3]>=32){seen[q]=1;queue[n++]=q}}
  }
  if(eligible&&n<=3000){count++;removed+=n;for(let j=0;j<n;j++){const p=queue[j],px=p%w,py=(p/w)|0;a[p*4+3]=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=px+dx,yy=py+dy;if(xx>=0&&xx<490&&yy>=900&&yy<h){const q=yy*w+xx;if(a[q*4+3]<32)a[q*4+3]=0}}}}
 }
 x.putImageData(im,0,0);return {count,removed};
}
function seamlessGrain(im,sx,sy,sw,sh){
 const c=cv(256,512),x=c.getContext('2d');x.drawImage(im,sx,sy,sw,sh,0,0,128,512);x.save();x.translate(256,0);x.scale(-1,1);x.drawImage(c,0,0,128,512,0,0,128,512);x.restore();return c;
}
function makeSourceTextures(im){
 const c=cv(1086,1448),x=c.getContext('2d');x.drawImage(im,0,0);
 // Remove only original bat-side limb and prop. Face, torso, free arm and legs use exact original pixels.
 x.globalCompositeOperation='destination-out';
 for(const d of ['M459 518 L470 528 L470 569 L474 622 L477 670 L475 695 L456 733 L439 775 L438 794 L390 794 L389 767 L404 708 L426 663 L438 623 L443 560 L448 535 Z','M0 790 H474 L477 817 L479 854 L474 890 L458 917 L425 982 L389 1054 L345 1141 L299 1235 L267 1310 L263 1448 H0 Z'])x.fill(new Path2D(d));
 matteCut(x);x.globalCompositeOperation='source-over';const removed=scrubDetached(x);
 const wood=seamlessGrain(im,540,525,105,335);
 const bodyPixels=x.getImageData(0,0,1086,1448).data,original=cv(1086,1448),ox=original.getContext('2d');ox.drawImage(im,0,0);
 const reference=ox.getImageData(0,0,1086,1448).data;
 // Compare protected face and torso regions pixel-for-pixel; changes must stay outside.
 let protectedChanges=0;for(const [x0,y0,x1,y1] of [[380,0,767,500],[500,520,665,895],[500,940,700,1260]])for(let y=y0;y<y1;y++)for(let xx=x0;xx<x1;xx++){const p=(y*1086+xx)*4;for(let i=0;i<4;i++)if(bodyPixels[p+i]!==reference[p+i])protectedChanges++}
 if(protectedChanges)throw Error('Protected source art changed: '+protectedChanges);
 api.matte={...removed,protectedChanges};

 // Use an opaque interior patch from the original lower bat, backed by torso grain.
 const shaft=seamlessGrain(im,179,1301,26,84),s=shaft.getContext('2d');s.globalCompositeOperation='destination-over';s.drawImage(wood,0,0);
 const woodTex=canvasTexture(wood),batTex=canvasTexture(shaft);woodTex.wrapS=batTex.wrapS=T.RepeatWrapping;
 return {body:canvasTexture(c),wood:woodTex,bat:batTex}

}
function capMapping(material){
 // Same lathe vertices, normals and collision support. Replace only the cap's cylindrical UV sampling
 // with a continuous planar grain projection, blended before the rounded end.
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBatLocal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBatLocal=position;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vBatLocal;').replace('#include <map_fragment>',`
   #ifdef USE_MAP
    vec4 sideGrain=texture2D(map,vMapUv);
    vec2 capUV=vec2(0.5)+vBatLocal.xz/1.08;
    vec4 capGrain=texture2D(map,capUV);
    diffuseColor*=mix(sideGrain,capGrain,smoothstep(5.36,6.04,vBatLocal.y));
   #endif
  `);
 };
 material.customProgramCacheKey=()=> 'rot67-planar-cap-v1';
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
 elbow.position.set(...p.E);wrist.position.set(...p.W);setBone(upper,p.S,p.E);setBone(lower,p.E,p.W);basis(grip,p);basis(bat,p);
 renderer.render(scene,camera);svg.replaceChildren();const tip=screen(support(p)),target=screen(CONTACT),points=[p.S,p.E,p.W,p.G].map(screen),err=Math.hypot(tip[0]-target[0],tip[1]-target[1]);
 if(marks){circle(target,13,'#71e5ad');circle(tip,5,'#f5ddb1');for(let i=0;i<points.length-1;i++)line(points[i],points[i+1],'#8cd2df');points.forEach(q=>circle(q,4,'#8cd2df'))}
 $('scrub').value=time;out.textContent='R02 · visual cleanup · '+time.toFixed(3)+'s · '+(EVENTS.some(e=>time>=e.time&&time<=e.release)?EVENTS.find(e=>time>=e.time&&time<=e.release).id+' · CONTACT · '+err.toFixed(2)+' px':'windup / recoil / inspection');
 return {time,target,tip,error:err,depth:support(p)[2],contactDepth:CONTACT[2],upper:p.upper,lower:p.lower,clamped:p.clamped,grip:points[3],joints:points,viewport:[stage.clientWidth,stage.clientHeight],matte:api.matte,camera:{position:camera.position.toArray(),fov:camera.fov}}
}
function stop(){run++;$('play').textContent='Play study'}
function play(){stop();const id=run,start=performance.now(),rate=Number($('speed').value);$('play').textContent='Playing';function tick(now){if(id!==run)return;const t=(now-start)/1000*rate;draw(Math.min(DURATION,t));if(t<DURATION)requestAnimationFrame(tick);else stop()}requestAnimationFrame(tick)}
async function init(){
 try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor(0,0);stage.prepend(renderer.domElement);renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();out.textContent='WebGL context lost; reload study';api.error='context lost'});
 scene=new T.Scene();camera=new T.PerspectiveCamera(45,1,.05,80);
 const im=new Image();im.src='../../assets/tung-studio.webp';await im.decode();const tex=makeSourceTextures(im);
 body=new T.Group();const plate=new T.Mesh(new T.PlaneGeometry(10.86,14.48),new T.MeshBasicMaterial({map:tex.body,transparent:false,alphaTest:.35,toneMapped:false}));plate.position.set(-.07,1.90,0);body.add(plate);scene.add(body);
 const wood=new T.MeshStandardMaterial({map:tex.wood,color:0xffffff,roughness:.61,metalness:0});const prop=new T.MeshStandardMaterial({map:tex.bat,color:0xffffff,roughness:.52,metalness:0});
 capMapping(prop);const hemi=new T.HemisphereLight(0xfff6ec,0x665f59,1.48);scene.add(hemi);const key=new T.DirectionalLight(0xfffaf3,2.35);key.position.set(-4,7,8);scene.add(key);const rim=new T.DirectionalLight(0xe0f0ff,.7);rim.position.set(4,2,-4);scene.add(rim);
 elbow=ellipsoid(scene,wood,[0,0,0],[.185,.185,.185]);wrist=ellipsoid(scene,wood,[0,0,0],[.13,.13,.13]);
 // One continuous tapered shoulder/upper-arm surface, extended into the existing body plate.
 upper=lathe([[0,-.31],[.12,-.27],[.205,-.20],[.237,-.10],[.25,.01],[.242,.13],[.225,.30],[.208,.51],[.187,.86],[.178,1.15],[.168,UPPER],[0,UPPER+.10]],wood);scene.add(upper);
 lower=lathe([[0,-.085],[.14,-.04],[.188,.045],[.193,.24],[.177,.49],[.155,.76],[.13,1.02],[.13,LOWER],[0,LOWER+.07]],wood);scene.add(lower);
 grip=new T.Group();scene.add(grip);ellipsoid(grip,wood,[0,0,-.19],[.185,.235,.14]);ellipsoid(grip,wood,[0,0,-.305],[.126,.128,.12]);
 for(let i=0;i<4;i++){const y=-.145+i*.098,a=[.125,y,-.19],b=[.166,y,-.07],c=[.115,y,.095],d=[-.004,y,.135];segment(grip,wood,a,b,.060);segment(grip,wood,b,c,.059);segment(grip,wood,c,d,.055);ellipsoid(grip,wood,d,[.055,.055,.055])}
 segment(grip,wood,[-.13,-.15,-.19],[-.18,-.09,-.035],.073);segment(grip,wood,[-.18,-.09,-.035],[-.09,-.015,.11],.066);
 bat=lathe(BAT_PROFILE,prop);scene.add(bat);frame();api.ready=true;Object.assign(api,{draw(t,o){stop();return draw(t,o)},hideProp(v){bat.visible=!v;renderer.render(scene,camera)},hideUI(v){$('controls').hidden=v;out.hidden=v}});draw(0);
 $('play').onclick=play;for(const [i,e] of EVENTS.entries())$('hit'+(i+1)).onclick=()=>api.draw(e.time);$('marks').onchange=e=>api.draw(time,{marks:e.target.checked});$('scrub').oninput=e=>api.draw(e.target.value);$('hide').onclick=()=>api.hideUI(true);addEventListener('keydown',e=>{if(e.key==='Escape'){stop();api.hideUI(false)}});addEventListener('resize',()=>{frame();draw(time)});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 }catch(e){api.error=String(e?.message||e);out.textContent='Depth study unavailable: '+api.error;console.error(e)}
}
init();
