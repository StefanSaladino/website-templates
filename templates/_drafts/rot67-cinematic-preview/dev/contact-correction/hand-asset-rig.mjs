import * as T from '../../vendor/three.module.js';
import {pose,validate,POSES} from './hand-asset-model.mjs';
import {buildHand} from './hand-asset-mesh.mjs';
const $=id=>document.getElementById(id),stage=$('stage'),out=$('readout'),api={ready:false,error:null};window.handStudy=api;
let renderer,scene,camera,hand,guide,mat,nailMat,refTexture,angle=12,selected='rest',showBones=false,clean=false,visible=true;
const meshes=new Map(),vec=p=>new T.Vector3(...p),Y=new T.Vector3(0,1,0);
function texture(im){
 // Original free-side forearm grain, small crop entirely inside its silhouette; no generated art.
 const c=document.createElement('canvas');c.width=256;c.height=512;const x=c.getContext('2d');x.drawImage(im,722,687,16,68,0,0,128,512);x.save();x.translate(256,0);x.scale(-1,1);x.drawImage(c,0,0,128,512,0,0,128,512);x.restore();
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
function fit(){const w=stage.clientWidth,h=stage.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);view(angle)}
function view(a){angle=a;const h=stage.clientHeight,w=stage.clientWidth,dist=Math.max(4.35,3.5/Math.min(1,w/h));const th=a*Math.PI/180;camera.position.set(Math.sin(th)*dist,.48,Math.cos(th)*dist);camera.lookAt(0,.15,0);camera.updateMatrixWorld();$('orbit').value=a;render()}
function render(){if(renderer&&scene&&camera)renderer.render(scene,camera)}
function guideLine(points,color){const geometry=new T.BufferGeometry().setFromPoints(points.map(vec));guide.add(new T.Line(geometry,new T.LineBasicMaterial({color,depthTest:false,transparent:true,opacity:.9})));for(const p of points){const dot=new T.Mesh(new T.SphereGeometry(.025,12,8),new T.MeshBasicMaterial({color,depthTest:false}));dot.position.set(...p);guide.add(dot)}}
function makeNails(p,group){
 // Subtle polished wooden nail plates on dorsal side of each terminal phalanx, no pink or skin material.
 for(const d of p.fingers){const a=vec(d.points[2]),b=vec(d.points[3]),axis=b.clone().sub(a).normalize(),palm=new T.Vector3(0,0,1),back=palm.addScaledVector(axis,-palm.dot(axis)).normalize().negate();
  const length=d.lengths[2],width=d.radii[2]*.69,n=new T.Mesh(new T.SphereGeometry(1,18,12),nailMat);
  n.position.copy(b.clone().addScaledVector(axis,-length*.24).addScaledVector(back,d.radii[3]*.89));
  const x=axis.clone().cross(back).normalize();n.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,axis,back));n.scale.set(width,length*.32,.0105);group.add(n)}
}
function select(name){
 if(!POSES[name])throw Error('Unknown hand pose');
 selected=name;if(hand)scene.remove(hand);if(guide){scene.remove(guide);guide.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
 let item=meshes.get(name);
 if(!item){const p=pose(name),made=buildHand(p),group=new T.Group();if(made.audit.components!==1||!made.audit.finite)throw Error('Hand surface integrity: '+JSON.stringify(made.audit));group.add(new T.Mesh(made.geometry,mat));makeNails(p,group);item={group,p,audit:made.audit};meshes.set(name,item)}
 hand=item.group;hand.visible=visible;scene.add(hand);guide=new T.Group();for(const d of item.p.fingers)guideLine(d.points,0x8fd7da);guide.visible=showBones&&visible;scene.add(guide);
 for(const id of ['rest','open','grip'])$(id).setAttribute('aria-pressed',String(id===name));out.textContent=name.toUpperCase()+' · original wood grain · 5 digits · drag to rotate';render();
 return {...item.audit,pose:name,digits:item.p.fingers.map(d=>({id:d.id,points:d.points,lengths:d.lengths})),angle};
}
function hideUI(v){clean=!!v;document.body.classList.toggle('clean',clean);$('head').hidden=$('controls').hidden=$('reference').hidden=clean;fit()}
async function init(){try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor(0,0);stage.append(renderer.domElement);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();api.error='context lost';out.textContent=api.error});
 camera=new T.PerspectiveCamera(32,1,.05,40);scene=new T.Scene();
 const im=new Image();im.src='../../assets/tung-studio.webp';await im.decode();refTexture=texture(im);
 const ref=$('ref');ref.width=132;ref.height=180;const rx=ref.getContext('2d');rx.drawImage(im,645,758,132,180,0,0,132,180);
 mat=new T.MeshStandardMaterial({map:refTexture,color:0xffffff,roughness:.55,metalness:0});
 nailMat=new T.MeshStandardMaterial({map:refTexture,color:0xe7d9cc,roughness:.43,metalness:0});
 scene.add(new T.HemisphereLight(0xfff6ec,0x665f59,1.48));const key=new T.DirectionalLight(0xfffaf3,2.35);key.position.set(-4,7,8);scene.add(key);const rim=new T.DirectionalLight(0xe0f0ff,.7);rim.position.set(4,2,-4);scene.add(rim);
 select('rest');fit();
 Object.assign(api,{pose:select,view,hideUI,hideHand(v){visible=!v;hand.visible=visible;guide.visible=visible&&showBones;render()},guides(v){showBones=!!v;guide.visible=showBones&&visible;$('guides').checked=showBones;render()},validate,info(){return {pose:selected,angle,...meshes.get(selected).audit,viewport:[stage.clientWidth,stage.clientHeight]}}});
 for(const id of ['rest','open','grip'])$(id).onclick=()=>{try{select(id)}catch(e){api.error=String(e);out.textContent=api.error;console.error(e)}};
 $('front').onclick=()=>view(0);$('back').onclick=()=>view(180);$('side').onclick=()=>view(90);$('orbit').oninput=e=>view(Number(e.target.value));$('guides').onchange=e=>api.guides(e.target.checked);$('hide').onclick=()=>hideUI(true);
 let drag=null;stage.addEventListener('pointerdown',e=>{stage.setPointerCapture(e.pointerId);drag={x:e.clientX,angle}});stage.addEventListener('pointermove',e=>{if(drag){let a=drag.angle+(e.clientX-drag.x)*.6;view(((a+180)%360+360)%360-180)}});for(const e of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(e,()=>drag=null);
 addEventListener('resize',fit);addEventListener('keydown',e=>{if(e.key==='Escape')hideUI(false)});api.ready=true;
 }catch(e){api.error=String(e?.message||e);out.textContent='Hand study unavailable: '+api.error;console.error(e)}}
init();
