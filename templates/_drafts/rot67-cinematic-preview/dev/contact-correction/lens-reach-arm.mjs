import * as T from '../../vendor/three.module.js';
import {pose} from './hand-refinement-model.mjs';
import {buildHand} from './hand-refinement-mesh.mjs';
import {armAt,HAND_SCALE} from './lens-reach-motion.mjs';
// Same source-sampled texture and material as the approved hand study, isolated from scene lighting.
export function createFreeArm(renderer,im){
 const vec=p=>new T.Vector3(...p);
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

 const refTexture=texture(im),env=studioEnvironment();
 const mat=new T.MeshPhysicalMaterial({map:refTexture.map,bumpMap:refTexture.bump,bumpScale:.012,color:0xffffff,roughness:.34,metalness:0,clearcoat:.42,clearcoatRoughness:.24,envMap:env,envMapIntensity:.82,emissiveMap:refTexture.map,emissive:0xffffff,emissiveIntensity:.15});
 const nailMat=new T.MeshPhysicalMaterial({map:refTexture.map,color:0xe5cbb4,roughness:.31,metalness:0,clearcoat:.24,clearcoatRoughness:.23,envMap:env,envMapIntensity:.65,emissiveMap:refTexture.map,emissive:0xffffff,emissiveIntensity:.10});
 function makeNails(p,group){
 // Subtle polished wooden nail plates on dorsal side of each terminal phalanx, no pink or skin material.
 for(const d of p.fingers){const a=vec(d.points[2]),b=vec(d.points[3]),axis=b.clone().sub(a).normalize(),palm=new T.Vector3(0,0,1),back=palm.addScaledVector(axis,-palm.dot(axis)).normalize().negate();
  const length=d.lengths[2],width=d.radii[2]*.69,n=new T.Mesh(new T.SphereGeometry(1,18,12),nailMat);
  n.position.copy(b.clone().addScaledVector(axis,-length*.24).addScaledVector(back,d.radii[3]*.83));
  const x=axis.clone().cross(back).normalize();n.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,axis,back));n.scale.set(width,length*.34,.0075);group.add(n)}
}

 const group=new T.Group(),rest=pose('rest'),made=buildHand(rest),handGroup=new T.Group();
 if(made.audit.components!==1||!made.audit.finite)throw Error('Approved hand mesh failed integrity');
 const handMesh=new T.Mesh(made.geometry,mat);handGroup.add(handMesh);makeNails(rest,handGroup);group.add(handGroup);
 const pos=made.geometry.attributes.position,norm=made.geometry.attributes.normal,basePos=pos.array.slice(),baseNorm=norm.array.slice();
 pos.setUsage(T.DynamicDrawUsage);norm.setUsage(T.DynamicDrawUsage);
 const bones=rest.fingers.flatMap(d=>d.points.slice(0,3).map((a,k)=>({a:vec(a),b:vec(d.points[k+1]),d,k})));
 // Each digit has three rigid bones. Assign smooth localized weights on the approved continuous surface.
 const weights=new Array(pos.count);
 for(let i=0;i<pos.count;i++){
  const v=new T.Vector3().fromArray(basePos,i*3),scores=bones.map((b,id)=>{
   const axis=b.b.clone().sub(b.a),t=T.MathUtils.clamp(v.clone().sub(b.a).dot(axis)/axis.lengthSq(),0,1),near=b.a.clone().addScaledVector(axis,t);
   return {id,dist:v.distanceTo(near),t};
  }).sort((a,b)=>a.dist-b.dist);
  const first=scores[0],digit=Math.floor(first.id/3),related=scores.filter(s=>Math.floor(s.id/3)===digit).slice(0,2);
  const d=rest.fingers[digit],root=vec(d.points[0]),dir=vec(d.points[1]).sub(root).normalize();
  const extent=v.clone().sub(root).dot(dir),amount=T.MathUtils.smoothstep(extent,-.018,.105)*(1-T.MathUtils.smoothstep(first.dist,.085,.19));
  const raw=related.map(s=>Math.exp(-Math.pow(s.dist/.105,2)*3.2)),sum=raw.reduce((a,b)=>a+b,0)||1;
  weights[i]=related.map((s,j)=>[s.id,amount*raw[j]/sum]);
 }
 const nailBases=handGroup.children.slice(1).map(n=>({p:n.position.clone(),q:n.quaternion.clone()}));
 let last=-1;
 function articulate(p){
  const key=p.opening+2*(p.curl||0)+4*(p.fan||0);if(Math.abs(key-last)<.0002)return;last=key;
  const target=p.fingers.flatMap(d=>d.points.slice(0,3).map((a,k)=>({a:vec(a),b:vec(d.points[k+1])})));
  const transforms=bones.map((b,i)=>({q:new T.Quaternion().setFromUnitVectors(b.b.clone().sub(b.a).normalize(),target[i].b.clone().sub(target[i].a).normalize()),a:b.a,to:target[i].a}));
  const v=new T.Vector3(),n=new T.Vector3(),sum=new T.Vector3(),ns=new T.Vector3(),temp=new T.Vector3();
  for(let i=0;i<pos.count;i++){
   v.fromArray(basePos,i*3);n.fromArray(baseNorm,i*3);sum.copy(v);ns.copy(n);
   for(const [id,w] of weights[i]){if(w<.00001)continue;const t=transforms[id];temp.copy(v).sub(t.a).applyQuaternion(t.q).add(t.to).sub(v);sum.addScaledVector(temp,w);temp.copy(n).applyQuaternion(t.q).sub(n);ns.addScaledVector(temp,w)}
   pos.setXYZ(i,sum.x,sum.y,sum.z);ns.normalize();norm.setXYZ(i,ns.x,ns.y,ns.z);
  }
  pos.needsUpdate=norm.needsUpdate=true;made.geometry.computeBoundingSphere();made.geometry.computeBoundingBox();
  for(let i=0;i<nailBases.length;i++){const n=handGroup.children[i+1],b=nailBases[i],t=transforms[i*3+2];n.position.copy(b.p).sub(t.a).applyQuaternion(t.q).add(t.to);n.quaternion.copy(t.q).multiply(b.q)}
 }
 // Single swept surface follows shoulder and elbow with a short rounded joint transition.
 // Distal tube overlaps the approved hand's own forearm by .17 source-world units.
 const rings=50,sides=32,verts=new Float32Array((rings+1)*(sides+1)*3),uv=[],indices=[];
 for(let i=0;i<=rings;i++)for(let j=0;j<=sides;j++){uv.push(j/sides,i/rings);if(i<rings&&j<sides){const a=i*(sides+1)+j,b=a+sides+1;indices.push(a,b,a+1,b,b+1,a+1)}}
 const tube=new T.BufferGeometry();tube.setAttribute('position',new T.BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage));tube.setAttribute('uv',new T.Float32BufferAttribute(uv,2));tube.setIndex(indices);const armMesh=new T.Mesh(tube,mat);armMesh.frustumCulled=false;group.add(armMesh);
 const Y=new T.Vector3(),X=new T.Vector3(),Z=new T.Vector3(),P=new T.Vector3();
 function update(t){
  const p=armAt(t);group.visible=p.blend>0;mat.opacity=nailMat.opacity=p.blend;mat.transparent=nailMat.transparent=p.blend<.999;mat.depthWrite=nailMat.depthWrite=p.blend>=.999;
  if(!group.visible)return {...p,meshDepth:0};
  articulate(p);
  const S=vec(p.S),E=vec(p.E),W=vec(p.W),u=vec(p.upper),l=vec(p.lower);
  // Rest roll matches the original dorsal hand; after the inspection beat, rotate toward the viewer.
  Y.copy(vec(p.wrist));const roll=T.MathUtils.smoothstep(p.age,1.15,1.92);
  const restX=new T.Vector3(1,0,0).addScaledVector(Y,-Y.x).normalize();
  const aim=new T.Vector3(-.50,-.09,1).lerp(new T.Vector3(-.73,-.55,.25),p.reach||0).normalize();
  const frontZ=aim.clone().addScaledVector(Y,-aim.dot(Y)).normalize(),frontX=new T.Vector3().crossVectors(Y,frontZ).normalize();
  const restZ=new T.Vector3().crossVectors(restX,Y).normalize();
  const phi=Math.atan2(restZ.dot(frontX),restX.dot(frontX));X.copy(restX).multiplyScalar(Math.cos(phi*roll)).addScaledVector(restZ,Math.sin(phi*roll)).normalize();Z.crossVectors(X,Y).normalize();
  handGroup.position.copy(W);handGroup.scale.setScalar(HAND_SCALE);handGroup.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z));
  const end=W.clone().addScaledVector(Y,-.60*HAND_SCALE),start=S.clone().addScaledVector(u,-.39),a=E.clone().addScaledVector(u,-.20),b=E.clone().addScaledVector(l,.20);
  const len1=start.distanceTo(a),len2=.40,len3=b.distanceTo(end),total=len1+len2+len3;
  for(let i=0;i<=rings;i++){
   const d=total*i/rings;let tangent,radius;
   if(d<len1){const q=d/len1;P.copy(start).lerp(a,q);tangent=u.clone();radius=.235-.063*q;if(q<.23){const v=q/.23;radius*=Math.sqrt(Math.max(.002,1-Math.pow(1-v,2)))}}
   else if(d<len1+len2){const q=(d-len1)/len2;P.copy(a).multiplyScalar((1-q)**2).addScaledVector(E,2*q*(1-q)).addScaledVector(b,q*q);tangent=E.clone().sub(a).multiplyScalar(1-q).addScaledVector(b.clone().sub(E),q).normalize();radius=.172+.011*Math.sin(Math.PI*q)}
   else{const q=(d-len1-len2)/len3;P.copy(b).lerp(end,q);tangent=end.clone().sub(b).normalize();radius=.172+.033*q}
   const right=new T.Vector3(1,0,0).addScaledVector(tangent,-tangent.x).normalize(),forward=new T.Vector3().crossVectors(right,tangent).normalize();
   for(let j=0;j<=sides;j++){const th=j/sides*Math.PI*2,k=(i*(sides+1)+j)*3;const q=P.clone().addScaledVector(right,Math.cos(th)*radius).addScaledVector(forward,Math.sin(th)*radius*.90);verts.set(q.toArray(),k)}
  }
  tube.attributes.position.needsUpdate=true;tube.computeVertexNormals();tube.computeBoundingBox();
  group.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(group);
  return {...p,meshDepth:bounds.max.z,meshBounds:[bounds.min.toArray(),bounds.max.toArray()],handVertices:pos.count,components:made.audit.components,palmNormal:Z.toArray(),forwardPalm:Z.z,handScale:HAND_SCALE,handAxis:Y.toArray()};
 }
 return {group,update,audit:made.audit};
}
