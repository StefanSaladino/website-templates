import * as T from '../../vendor/three.module.js';
import {pose,validate,POSES} from './hand-refinement-model.mjs';
import {buildHand} from './hand-refinement-mesh.mjs';
const $=id=>document.getElementById(id),stage=$('stage'),out=$('readout'),api={ready:false,error:null};window.handStudy=api;
let renderer,scene,camera,hand,guide,mat,nailMat,refTexture,angle=12,selected='rest',showBones=false,clean=false,visible=true;
const meshes=new Map(),vec=p=>new T.Vector3(...p),Y=new T.Vector3(0,1,0);
function texture(im){
 const c=document.createElement('canvas');c.width=512;c.height=1024;const x=c.getContext('2d',{willReadFrequently:true});
 x.drawImage(im,540,525,105,335,0,0,256,1024);x.save();x.translate(512,0);x.scale(-1,1);x.drawImage(c,0,0,256,1024,0,0,256,1024);x.restore();
 const img=x.getImageData(0,0,512,1024),data=img.data,grain=document.createElement('canvas');grain.width=512;grain.height=1024;const gx=grain.getContext('2d'),g=gx.createImageData(512,1024);
 const sample=document.createElement('canvas');sample.width=16;sample.height=36;const sx=sample.getContext('2d');sx.drawImage(im,715,706,16,36,0,0,16,36);const sd=sx.getImageData(0,0,16,36).data;
 let target=[0,0,0],samples=0;for(let i=0;i<sd.length;i+=4)if(sd[i+3]>240){for(let k=0;k<3;k++)target[k]+=sd[i+k];samples++}
 target=samples?target.map(v=>v/samples):[180,111,53];let mean=[0,0,0];for(let i=0;i<data.length;i+=4)for(let k=0;k<3;k++)mean[k]+=data[i+k];mean=mean.map(v=>v/(512*1024));
 const lum=i=>.299*data[i]+.587*data[i+1]+.114*data[i+2],row=new Float32Array(512*1024);
 for(let y=0;y<1024;y++)for(let i=0;i<512;i++){let sum=0;for(let j=-12;j<=12;j++)sum+=lum((y*512+((i+j+512)%512))*4);row[y*512+i]=lum((y*512+i)*4)-sum/25}
 for(let i=0;i<data.length;i+=4){const v=row[i/4];for(let k=0;k<3;k++)data[i+k]=Math.max(0,Math.min(255,(data[i+k]-mean[k])*.95+mean[k]*.38+target[k]*.62+v*.35));data[i+3]=255;const height=Math.round(Math.max(0,Math.min(255,128+v*3)));g.data[i]=g.data[i+1]=g.data[i+2]=height;g.data[i+3]=255}
 x.putImageData(img,0,0);gx.putImageData(g,0,0);
 const make=(source,color)=>{const t=new T.CanvasTexture(source);t.colorSpace=color;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t};
 return {map:make(c,T.SRGBColorSpace),bump:make(grain,T.NoColorSpace),sampleCount:samples};
}
function studioEnvironment(){
 const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle='#222a31';x.fillRect(0,0,512,256);
 for(const [cx,cy,w,h,col] of [[132,91,50,122,'#ffffff'],[389,101,28,94,'#b9cedd'],[248,34,120,20,'#d5dce0']]){
  const R=Math.max(w,h);x.save();x.translate(cx,cy);x.scale(w/R,h/R);const g=x.createRadialGradient(0,0,0,0,0,R);g.addColorStop(0,col);g.addColorStop(.33,'#a6a9ac');g.addColorStop(1,'rgba(34,42,49,0)');x.fillStyle=g;x.fillRect(-R,-R,R*2,R*2);x.restore();
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;const pm=new T.PMREMGenerator(renderer);pm.compileEquirectangularShader();const env=pm.fromEquirectangular(t);t.dispose();pm.dispose();return env.texture;
}
function fit(){const w=stage.clientWidth,h=stage.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);view(angle)}
function view(a){angle=a;const h=stage.clientHeight,w=stage.clientWidth,dist=Math.max(4.35,3.5/Math.min(1,w/h));const th=a*Math.PI/180;camera.position.set(Math.sin(th)*dist,.48,Math.cos(th)*dist);camera.lookAt(0,.15,0);camera.updateMatrixWorld();$('orbit').value=a;render()}
function render(){if(renderer&&scene&&camera)renderer.render(scene,camera)}
function guideLine(points,color){const geometry=new T.BufferGeometry().setFromPoints(points.map(vec));guide.add(new T.Line(geometry,new T.LineBasicMaterial({color,depthTest:false,transparent:true,opacity:.9})));for(const p of points){const dot=new T.Mesh(new T.SphereGeometry(.025,12,8),new T.MeshBasicMaterial({color,depthTest:false}));dot.position.set(...p);guide.add(dot)}}
function makeNails(p,group){
 // Subtle polished wooden nail plates on dorsal side of each terminal phalanx, no pink or skin material.
 for(const d of p.fingers){const a=vec(d.points[2]),b=vec(d.points[3]),axis=b.clone().sub(a).normalize(),palm=new T.Vector3(0,0,1),back=palm.addScaledVector(axis,-palm.dot(axis)).normalize().negate();
  const length=d.lengths[2],width=d.radii[2]*.69,n=new T.Mesh(new T.SphereGeometry(1,18,12),nailMat);
  n.position.copy(b.clone().addScaledVector(axis,-length*.24).addScaledVector(back,d.radii[3]*.83));
  const x=axis.clone().cross(back).normalize();n.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,axis,back));n.scale.set(width,length*.34,.0075);group.add(n)}
}
function select(name){
 if(!POSES[name])throw Error('Unknown hand pose');
 selected=name;if(hand)scene.remove(hand);if(guide){scene.remove(guide);guide.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
 let item=meshes.get(name);
 if(!item){const p=pose(name),made=buildHand(p),group=new T.Group();if(made.audit.components!==1||!made.audit.finite)throw Error('Hand surface integrity: '+JSON.stringify(made.audit));group.add(new T.Mesh(made.geometry,mat));makeNails(p,group);item={group,p,audit:made.audit};meshes.set(name,item)}
 hand=item.group;hand.visible=visible;scene.add(hand);guide=new T.Group();for(const d of item.p.fingers)guideLine(d.points,0x8fd7da);guide.visible=showBones&&visible;scene.add(guide);
 for(const id of ['rest','open','grip'])$(id).setAttribute('aria-pressed',String(id===name));out.textContent=name.toUpperCase()+' · polished original wood · refined anatomy · drag to rotate';render();
 return {...item.audit,pose:name,digits:item.p.fingers.map(d=>({id:d.id,points:d.points,lengths:d.lengths})),angle};
}
function hideUI(v){clean=!!v;document.body.classList.toggle('clean',clean);$('head').hidden=$('controls').hidden=$('reference').hidden=clean;fit()}
async function init(){try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor(0,0);stage.append(renderer.domElement);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();api.error='context lost';out.textContent=api.error});
 camera=new T.PerspectiveCamera(32,1,.05,40);scene=new T.Scene();
 const im=new Image();im.src='../../assets/tung-studio.webp';await im.decode();refTexture=texture(im);scene.environment=studioEnvironment();
 const ref=$('ref');ref.width=132;ref.height=180;const rx=ref.getContext('2d');rx.drawImage(im,645,758,132,180,0,0,132,180);
 mat=new T.MeshPhysicalMaterial({map:refTexture.map,bumpMap:refTexture.bump,bumpScale:.012,color:0xffffff,roughness:.34,metalness:0,clearcoat:.42,clearcoatRoughness:.24,envMapIntensity:.72});
 nailMat=new T.MeshPhysicalMaterial({map:refTexture.map,color:0xe5cbb4,roughness:.31,metalness:0,clearcoat:.24,clearcoatRoughness:.23,envMapIntensity:.55});
 scene.add(new T.HemisphereLight(0xfff6ec,0x665f59,1.12));const key=new T.DirectionalLight(0xfffaf3,2.10);key.position.set(-4,7,8);scene.add(key);const rim=new T.DirectionalLight(0xe0f0ff,.7);rim.position.set(4,2,-4);scene.add(rim);
 select('rest');fit();
 Object.assign(api,{pose:select,view,hideUI,hideHand(v){visible=!v;hand.visible=visible;guide.visible=visible&&showBones;render()},guides(v){showBones=!!v;guide.visible=showBones&&visible;$('guides').checked=showBones;render()},validate,materialInfo(){return {type:mat.type,roughness:mat.roughness,clearcoat:mat.clearcoat,bumpScale:mat.bumpScale,sampleCount:refTexture.sampleCount,environment:!!scene.environment}},info(){return {pose:selected,angle,...meshes.get(selected).audit,viewport:[stage.clientWidth,stage.clientHeight]}}});
 for(const id of ['rest','open','grip'])$(id).onclick=()=>{try{select(id)}catch(e){api.error=String(e);out.textContent=api.error;console.error(e)}};
 $('front').onclick=()=>view(0);$('back').onclick=()=>view(180);$('side').onclick=()=>view(90);$('orbit').oninput=e=>view(Number(e.target.value));$('guides').onchange=e=>api.guides(e.target.checked);$('hide').onclick=()=>hideUI(true);
 let drag=null;stage.addEventListener('pointerdown',e=>{stage.setPointerCapture(e.pointerId);drag={x:e.clientX,angle}});stage.addEventListener('pointermove',e=>{if(drag){let a=drag.angle+(e.clientX-drag.x)*.6;view(((a+180)%360+360)%360-180)}});for(const e of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(e,()=>drag=null);
 addEventListener('resize',fit);addEventListener('keydown',e=>{if(e.key==='Escape')hideUI(false)});api.ready=true;
 }catch(e){api.error=String(e?.message||e);out.textContent='Hand study unavailable: '+api.error;console.error(e)}}
init();
