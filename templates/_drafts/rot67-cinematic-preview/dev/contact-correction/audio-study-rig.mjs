
import * as T from '../../vendor/three.module.js';
import {sceneAudio,sceneMuted} from '../../scene-audio.mjs?v=audio2';
import {renderScore,verifySound,score,markers} from './audio-score.mjs';
import {sourceAt,playbackAt,END as PLAY_END,stanceVertex,verifyStance} from './stance-pacing-motion.mjs';
import {state,support,CONTACT,IMPACT,RELEASE,EVENTS,TARGET,DURATION,BAT_PROFILE,cameraFor,UPPER,LOWER,HAND} from './three-strike-mechanics.mjs';
import {breachAt as fractureAt,BREAK_TIME} from './shatter-final-model.mjs';
import {createFreeArm} from './pull-arm.mjs';
import {START,END,LOCKED_END,CHARGE_END,PREGRAB_END,CONTACT_TIME,CAUGHT_END,verify,transform,PIVOT,lensAt} from './pull-motion.mjs';
import {boundary as openingBoundary} from './shatter-final-model.mjs';
const $=id=>document.getElementById(id),stage=$('stage'),svg=$('overlay'),out=$('readout'),api={ready:false,error:null};window.fractureStudy=api;
let baseCamera,paneMagnification=1,lensProgress=0,panePassed=false,playbackTime=0,stanceRest=null;
let runningLegs,runTorso,freeArm,basePlate,cleanPlate,armBlend={value:0},frontCanvas,frontContext,frontVisible=false,armInfo=null;
const rearClip=new T.Plane(new T.Vector3(0,0,-1),CONTACT[2]),frontClip=new T.Plane(new T.Vector3(0,0,1),-CONTACT[2]);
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
 const original=cv(1086,1448),ox=original.getContext('2d');ox.drawImage(im,0,0);
 const protectedRects=[[380,0,767,500],[500,520,665,895],[500,940,700,1260]];
 // Canvas mask round-tripping can change low-alpha RGB by rounding. Restore exact reference bytes
 // in the protected source rectangles, then verify the actual post-restore canvas.
 for(const [x0,y0,x1,y1] of protectedRects){x.save();x.beginPath();x.rect(x0,y0,x1-x0,y1-y0);x.clip();x.clearRect(x0,y0,x1-x0,y1-y0);x.drawImage(im,0,0);x.restore()}
 const bodyPixels=x.getImageData(0,0,1086,1448).data;
 const reference=ox.getImageData(0,0,1086,1448).data;
 // Compare protected face and torso regions pixel-for-pixel; changes must stay outside.
 let protectedChanges=0;for(const [x0,y0,x1,y1] of protectedRects)for(let y=y0;y<y1;y++)for(let xx=x0;xx<x1;xx++){const p=(y*1086+xx)*4;{if(bodyPixels[p+3]!==reference[p+3])protectedChanges++;if(reference[p+3]===255)for(let i=0;i<3;i++)if(bodyPixels[p+i]!==reference[p+i])protectedChanges++}}
 if(protectedChanges)throw Error('Protected source art changed: '+protectedChanges);
 api.matte={...removed,protectedChanges};

 // Use an opaque interior patch from the original lower bat, backed by torso grain.
 const shaft=seamlessGrain(im,179,1301,26,84),s=shaft.getContext('2d');s.globalCompositeOperation='destination-over';s.drawImage(wood,0,0);
 const woodTex=canvasTexture(wood),batTex=canvasTexture(shaft);woodTex.wrapS=batTex.wrapS=T.RepeatWrapping;
 return {body:canvasTexture(c),wood:woodTex,bat:batTex}

}
// The original plate remains byte-identical until the approved 7.15s endpoint.
// Remove the photographed free arm only for the added motion; reconstruct covered torso
// from adjacent original wood pixels, not a generated replacement image.
function freeArmPlates(source){
 const original=source.image,clean=cv(1086,1448),cx=clean.getContext('2d',{willReadFrequently:true});cx.drawImage(original,0,0);
 const w=1086,h=1448,ref=cx.getImageData(0,0,w,h),out=cx.createImageData(w,h);out.data.set(ref.data);
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 // One continuous seam curve and continuous source coordinates over the full reconstruction.
 // No hard horizontal change in patch width, texture origin or color at the wrist height.
 const seam=y=>661-27*smooth((y-705)/115)+53*smooth((y-878)/48);
 const outer=y=>737.2-2.5*smooth((y-500)/320)-31*smooth((y-842)/68);
 const sample=(x,y,k)=>{x=Math.max(0,Math.min(w-2,x));const l=Math.floor(x),f=x-l,i=(y*w+l)*4;return ref.data[i+k]*(1-f)+ref.data[i+4+k]*f};
 let changed=0;
 for(let y=487;y<=940;y++){
  const left=seam(y),ed=outer(y),top=smooth((y-487)/20),bottom=1-smooth((y-924)/16),row=y*w;
  // Match a broad nearby undamaged strip by row; this keeps vertical grain and natural hem shading.
  const anchor=Math.min(648,left-8),baseX=anchor-16;
  for(let x=Math.max(632,Math.floor(left));x<=790;x++){
   const i=(row+x)*4,blend=smooth((x-left)/25)*top*bottom;if(blend<=0)continue;
   let rgba=[0,0,0,0];
   if(x<=ed+1&&y<913){
    const q=smooth((x-left)/Math.max(1,ed-left)),sx=baseX-((x-left)*.64);
    // Sample adjacent grain continuously, with low-frequency color matching at the seam.
    // This correction vanishes toward the edge rather than introducing a rectangular tone band.
    const shading=1-.17*q;
    for(let k=0;k<3;k++){
     const src=sample(sx,y,k),join=sample(baseX,y,k);
     let near=0,far=0;for(let d=-5;d<=5;d++){near+=sample(anchor+d,y,k);far+=sample(baseX+d,y,k)}
     rgba[k]=Math.max(0,Math.min(255,(src+(near-far)/11*(1-.55*q))*shading));
    }
    const sourceAlpha=sample(sx,y,3)/255,hem=1-smooth((y-906)/7);
    rgba[3]=255*Math.max(0,Math.min(1,ed+.6-x))*sourceAlpha*hem;
   }
   // The seam moves smoothly rightward below the hem to preserve the existing right leg.
   const oldA=ref.data[i+3]/255,newA=rgba[3]/255,alpha=oldA*(1-blend)+newA*blend;
   for(let k=0;k<3;k++)out.data[i+k]=alpha>0?(ref.data[i+k]*oldA*(1-blend)+rgba[k]*newA*blend)/alpha:0;
   out.data[i+3]=alpha*255;
   if(out.data[i+3]!==ref.data[i+3]||out.data[i]!==ref.data[i])changed++;
  }
 }
 cx.putImageData(out,0,0);
 let protectedChanges=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(y>=487&&y<=940&&x>=632&&x<=790)continue;const i=(y*w+x)*4;for(let k=0;k<4;k++)if(out.data[i+k]!==ref.data[i+k])protectedChanges++}
 if(protectedChanges)throw Error('Unexpected arm reconstruction changes');
 api.armMatte={changed,protectedChanges,continuousSeam:true};
 return {clean:canvasTexture(clean)};
}
// Source artwork is split only after the locked pose. Preserve original upper-body and
// leg texels, animate separate depth-deformed leg strips with stationary stance feet.
function createRunningLegs(texture){
 const group=new T.Group(),material=new T.MeshBasicMaterial({map:texture,alphaTest:.35,toneMapped:false,side:T.DoubleSide});
 const strips=[],px=(x,y)=>[(x-543)*.01-.07,(724-y)*.01-.04,0];
 for(let side=0;side<2;side++){
  const x0=side?590:300,x1=side?793:590,cols=32,rows=84,coords=[],uv=[],idx=[],P=[];
  for(let j=0;j<=rows;j++){const y=908+(1448-908)*j/rows;for(let i=0;i<=cols;i++){const x=x0+(x1-x0)*i/cols;coords.push([x,y]);P.push(...px(x,y));uv.push(x/1086,1-y/1448);if(j<rows&&i<cols){const a=j*(cols+1)+i,b=a+cols+1;idx.push(a,a+1,b,a+1,b+1,b)}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;group.add(mesh);strips.push({mesh,coords,side});
 }
 function update(p){
  group.visible=p.gaitMix>0;if(!group.visible)return;
  for(const {mesh,coords,side} of strips){
   const f=p.feet[side],pos=mesh.geometry.attributes.position,hip=px(side?644:527,908),knee=px(side?646:526,1035),ankle=px(side?654:545,1262);
   const H=transform(hip,p.root,p.lean),A=[ankle[0]+p.root[0],ankle[1]+f.lift,f.z];
   const K=[knee[0]+p.root[0],knee[1]+p.root[1]*.45+f.lift*.55,H[2]*.52+A[2]*.48+f.lift*.78];
   for(let i=0;i<coords.length;i++){
    const [x,y]=coords[i],q=px(x,y);let z;
    if(y<=1035){const t=(y-908)/127;z=H.map((v,k)=>v+(K[k]-v)*t);z[0]+=q[0]-(hip[0]+(knee[0]-hip[0])*t)}
    else if(y<=1262){const t=(y-1035)/227;z=K.map((v,k)=>v+(A[k]-v)*t);z[0]+=q[0]-(knee[0]+(ankle[0]-knee[0])*t)}
    else{z=[q[0]+p.root[0],q[1]+f.lift,f.z];z[2]+=(y-1262)*.0008*f.lift}
    const base=transform(q,p.root,p.lean);pos.setXYZ(i,...base.map((v,k)=>v+(z[k]-v)*p.gaitMix));
   }
   pos.needsUpdate=true;mesh.geometry.computeBoundingBox();
  }
 }
 return {group,update};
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
// Pane is a fixed plane at the verified bat surface support depth. Its optical pass
// is camera-facing and samples the already rendered rear scene. No fracture, flex or impact flash.
let rearTarget,glassScene,glassCamera,glassMaterial,glassOn=true,rigVisible=true,offsetCanvas,offsetCtx,offsetTex,offsetKey='',opticsOn=true,apertureCanvas,apertureCtx,apertureTex,apertureKey='',shardCanvas,shardCtx,shardTex,shardKey='',fragmentProjection=[],fragmentStats={visible:0,near:0,culled:0,maxMagnification:1,peakGlint:0};
const paneUniforms={lensBlend:{value:0},originalHalfExtent:{value:new T.Vector2(1,1)},originalCenter:{value:new T.Vector2(0,0)},shardField:{value:null},thirdAge:{value:-1},shardActive:{value:0},rimActive:{value:0},aperture:{value:null},distortion:{value:null},damageEnabled:{value:0},pulse:{value:0},impactUV:{value:new T.Vector2(.55,.52)},rear:{value:null},resolution:{value:new T.Vector2(1,1)},enabled:{value:1},strength:{value:1},paneDepth:{value:CONTACT[2]},cameraDepth:{value:19},halfExtent:{value:new T.Vector2(1,1)},center:{value:new T.Vector2(0,0)}};
function initGlass(){
 shardCanvas=cv(1,1);shardCtx=shardCanvas.getContext('2d');shardTex=new T.CanvasTexture(shardCanvas);shardTex.colorSpace=T.NoColorSpace;shardTex.minFilter=T.LinearFilter;shardTex.magFilter=T.LinearFilter;shardTex.generateMipmaps=false;paneUniforms.shardField.value=shardTex;
 apertureCanvas=cv(1,1);apertureCtx=apertureCanvas.getContext('2d');apertureTex=new T.CanvasTexture(apertureCanvas);apertureTex.colorSpace=T.NoColorSpace;apertureTex.minFilter=T.LinearFilter;apertureTex.magFilter=T.LinearFilter;apertureTex.generateMipmaps=false;paneUniforms.aperture.value=apertureTex;
 offsetCanvas=cv(1,1);offsetCtx=offsetCanvas.getContext('2d');offsetTex=new T.CanvasTexture(offsetCanvas);offsetTex.colorSpace=T.NoColorSpace;offsetTex.minFilter=T.LinearFilter;offsetTex.magFilter=T.LinearFilter;offsetTex.generateMipmaps=false;paneUniforms.distortion.value=offsetTex;
 rearTarget=new T.WebGLRenderTarget(1,1,{depthBuffer:true,stencilBuffer:false,samples:4});
 rearTarget.texture.colorSpace=T.LinearSRGBColorSpace;paneUniforms.rear.value=rearTarget.texture;
 glassScene=new T.Scene();glassCamera=new T.OrthographicCamera(-1,1,1,-1,0,2);glassCamera.position.z=1;
 glassMaterial=new T.ShaderMaterial({uniforms:paneUniforms,depthTest:false,depthWrite:false,transparent:false,toneMapped:false,
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,
 fragmentShader:`
 uniform float lensBlend;uniform vec2 originalHalfExtent;uniform vec2 originalCenter;uniform sampler2D rear;uniform sampler2D shardField;uniform float shardActive;uniform float thirdAge;uniform float rimActive;uniform sampler2D aperture;uniform sampler2D distortion;uniform float damageEnabled;uniform float pulse;uniform vec2 impactUV;uniform vec2 resolution;uniform float enabled;uniform float strength;uniform float paneDepth;uniform float cameraDepth;uniform vec2 halfExtent;uniform vec2 center;varying vec2 vUv;
 float band(float x,float mid,float width){float d=(x-mid)/width;return exp(-d*d);}
 void main(){
  vec2 uv=vUv,px=1.0/resolution;
  // Plane UV is the projected world-plane coordinate, held still throughout all strikes.
  vec2 world=center+(uv*2.0-1.0)*halfExtent;
  vec2 paneUV=(world-center)/(2.0*halfExtent)+0.5;if(lensBlend>0.0)paneUV=(world-originalCenter)/(2.0*originalHalfExtent)+0.5;
  float left=uv.x,right=1.0-uv.x,top=1.0-uv.y,bottom=uv.y;
  float shortPx=min(resolution.x,resolution.y);
  float edgePx=min(min(left,right)*resolution.x,min(top,bottom)*resolution.y);
  // Clear central pane, with a narrow bevel and thickness at the perimeter.
  float bevel=band(edgePx,2.2,1.0),inner=band(edgePx,5.2,.85);
  float broadEdge=exp(-edgePx/(shortPx*.012));
  vec2 edgeDirection=vec2(exp(-left*40.0)-exp(-right*40.0),exp(-bottom*40.0)-exp(-top*40.0));
  // The aperture mask removes glass transmission, reflections and refraction, not just the crack paint.
  float uncovered=texture2D(aperture,uv).r;
  float coverage=1.0-uncovered;
  float glassAmount=enabled*strength*coverage;
  vec3 optical=texture2D(distortion,uv).rgb;
  vec2 displacement=(optical.rg-vec2(128.0/255.0))*2.0;
  vec2 radial=(uv-impactUV)*resolution/shortPx;
  float distanceFromHit=length(radial);
  vec2 pulseOffset=radial/max(distanceFromHit,.001)*exp(-distanceFromHit*18.0)*pulse*2.8;
  // Screen-aligned facet normals offset sampling of actual rear scene, not a painted blur.
  // Suppress displacement at the precise collision seed so the painted bat remains readable.
  float contactMask=smoothstep(3.5,10.0,distanceFromHit*shortPx)*coverage;
  // A short traveling optical strain wave, launched only at actual third impact.
  float waveAge=max(0.0,thirdAge);float waveOn=step(0.0,thirdAge)*(1.0-smoothstep(.065,.115,waveAge));
  float strain=band(distanceFromHit,.035+waveAge*3.8,.028)*waveOn;
  vec2 strainOffset=radial/max(distanceFromHit,.001)*strain*3.6;
  // Aperture gradient identifies the material immediately OUTSIDE the genuine opening.
  vec2 rimStep=px*3.5;float rx=texture2D(aperture,uv+vec2(rimStep.x,0.0)).r-texture2D(aperture,uv-vec2(rimStep.x,0.0)).r;
  float ry=texture2D(aperture,uv+vec2(0.0,rimStep.y)).r-texture2D(aperture,uv-vec2(0.0,rimStep.y)).r;
  vec2 rimNormal=vec2(rx,ry);float rim=min(1.0,length(rimNormal))*coverage*rimActive;
  vec2 refractUV=clamp(uv+edgeDirection*px*1.6*glassAmount+((displacement*10.0+pulseOffset+strainOffset)*damageEnabled*contactMask+rimNormal*3.3*rim)*px,px*.5,1.0-px*.5);
  vec4 src=texture2D(rear,refractUV);
  // Match the old dark studio gradient behind the transparent source plate.
  float rr=length((uv-vec2(.54,.70))*vec2(1.05,.86));
  vec3 bg=mix(vec3(.023,.033,.043),vec3(.002,.003,.004),smoothstep(.04,.72,rr));
  bg+=vec3(.006,.008,.010)*exp(-rr*rr*22.0);
  vec3 base=src.rgb+bg*(1.0-src.a);
  // Large soft rectangular environment reflections, with soft vertical falloff.
  // Nothing is attached to the character, and there is no time-dependent noise.
  float diagonal=paneUV.x+.31*paneUV.y;
  float narrowA=band(diagonal,.20,.009)*smoothstep(.24,.39,paneUV.y)*(1.0-smoothstep(.82,.98,paneUV.y));
  float narrowB=band(diagonal,1.08,.006)*smoothstep(.16,.28,paneUV.y)*(1.0-smoothstep(.73,.89,paneUV.y));
  float shoulderA=band(diagonal,.20,.023)*smoothstep(.24,.39,paneUV.y)*.007;
  float reflectance=(narrowA*.048+narrowB*.036+shoulderA+broadEdge*.013+bevel*.18+inner*.068)*glassAmount;
  vec3 reflection=vec3(.52,.69,.78);
  vec3 transmission=base*mix(vec3(1.0),vec3(.990,.997,1.0),glassAmount);
  vec3 col=mix(transmission,reflection,clamp(reflectance,0.0,.25));
  col*=1.0+(optical.b-128.0/255.0)*.31*damageEnabled*contactMask;
  col+=vec3(.13,.19,.23)*pulse*exp(-distanceFromHit*32.0)*damageEnabled*.35*coverage;
  // A real optical edge: differential refraction plus orientation-dependent reflection.
  float rimLight=clamp(dot(normalize(rimNormal+vec2(.00001)),normalize(vec2(-.48,.87))),0.0,1.0);
  col=mix(col,vec3(.45,.66,.74),rim*(.065+.13*rimLight));
  col+=vec3(.09,.14,.18)*strain*coverage*damageEnabled*.35;
  // Nearest flying fragments carry a rasterized projected normal and narrow specular response.
  // Sample the actual scene through each moving facet instead of painting transparent triangles.
  if(shardActive>.5){
   vec4 field=texture2D(shardField,uv);float weight=field.a;
   if(weight>.002){
    vec2 bend=(field.rg-vec2(128.0/255.0))*2.0;
    vec2 sp=clamp(uv+bend*px*14.0,px*.5,1.0-px*.5);
    vec4 through=texture2D(rear,sp);vec3 transmitted=through.rgb+bg*(1.0-through.a);
    float glint=field.b;vec3 facet=transmitted*.95+vec3(.025,.039,.045)+vec3(1.0,.98,.91)*glint*1.12;
    col=mix(col,facet,weight*.83);
   }
  }
  gl_FragColor=vec4(col,1.0);
  #include <colorspace_fragment>
 }`});
 glassScene.add(new T.Mesh(new T.PlaneGeometry(2,2),glassMaterial));
}
function updateOptics(){
 const f=fractureAt(time),w=stage.clientWidth,h=stage.clientHeight,scale=Math.min(w,h)*paneMagnification,target=screen(CONTACT);
 paneUniforms.impactUV.value.set(target[0]/w,1-target[1]/h);
 paneUniforms.damageEnabled.value=glassOn&&fractureOn&&opticsOn&&f.stage?1:0;
 paneUniforms.pulse.value=f.pulse;
 paneUniforms.thirdAge.value=glassOn&&fractureOn&&opticsOn?f.age:-1;
 paneUniforms.rimActive.value=glassOn&&fractureOn&&opticsOn&&f.hole?1:0;
 const open=glassOn&&fractureOn&&f.hole, apertureState=[w,h,open?f.removed.length:0,paneMagnification,target.join(',')].join('/');
 if(apertureState!==apertureKey){apertureKey=apertureState;const ratio=Math.min(2,renderer.getPixelRatio());apertureCanvas.width=Math.round(w*ratio);apertureCanvas.height=Math.round(h*ratio);const c=apertureCtx;c.setTransform(ratio,0,0,ratio,0,0);c.fillStyle='#000';c.fillRect(0,0,w,h);if(open){c.beginPath();for(const piece of f.removed){piece.points.forEach((p,i)=>{const x=target[0]+p[0]*scale,y=target[1]+p[1]*scale;i?c.lineTo(x,y):c.moveTo(x,y)});c.closePath()}c.fillStyle='#fff';c.fill('nonzero')}apertureTex.needsUpdate=true;}
 const key=[w,h,paneMagnification,target.join(','),f.faces.length,f.visible.map(p=>p.points.map(q=>q.join(',')).join(';')).join('|')].join('/');
 if(key===offsetKey)return;offsetKey=key;
 const factor=Math.min(1,1024/Math.max(w,h));offsetCanvas.width=Math.max(1,Math.round(w*factor));offsetCanvas.height=Math.max(1,Math.round(h*factor));
 const c=offsetCtx,point=p=>[target[0]+p[0]*scale,target[1]+p[1]*scale];
 c.setTransform(factor,0,0,factor,0,0);c.fillStyle='rgb(128,128,128)';c.fillRect(0,0,w,h);
 const trace=p=>{c.beginPath();p.forEach((q,i)=>{const v=point(q);i?c.lineTo(...v):c.moveTo(...v)})};
 const rgb=(x,y,z)=>'rgb('+[x,y,z].map(v=>Math.round(Math.max(0,Math.min(255,v)))).join(',')+')';
 for(const face of f.faces){trace(face.p);c.closePath();c.fillStyle=rgb(128+face.shift[0]*100,128-face.shift[1]*100,128+face.shade*46);c.fill()}
 // narrow optical ribbons adjoining cracks. opposite sides bend light in opposing directions.
 c.lineJoin='round';c.lineCap='round';for(const q of f.visible){for(let i=1;i<q.points.length;i++){const a=q.points[i-1],b=q.points[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,n=[-dy/len,dx/len];for(const side of [-1,1]){const shift=side*1.9/scale;trace([a.map((v,k)=>v+n[k]*shift),b.map((v,k)=>v+n[k]*shift)]);c.lineWidth=q.kind==='fine'?1.3:2.8;c.strokeStyle=rgb(128+n[0]*side*72,128-n[1]*side*72,128+side*22);c.stroke()}}}
 offsetTex.needsUpdate=true;
}
function renderPane(){
 // Once the open aperture fills the view, the camera sees the entire scene from its rear side.
 // No optical plane, detached fragments or foreground clip may follow the viewer through.
 if(panePassed){
  frontVisible=false;frontCanvas.style.visibility='hidden';frontContext.clearRect(0,0,frontCanvas.width,frontCanvas.height);
  fragmentProjection=[];fragmentStats={visible:0,near:0,culled:0,maxMagnification:1,peakGlint:0};
  renderer.clippingPlanes=[];renderer.setRenderTarget(rearTarget);renderer.clear();if(rigVisible)renderer.render(scene,camera);
  renderer.setRenderTarget(null);
  for(const k of ['enabled','damageEnabled','pulse','rimActive','shardActive'])paneUniforms[k].value=0;
  paneUniforms.thirdAge.value=-1;
  renderer.render(glassScene,glassCamera);
  return;
 }
 updateOptics();updateShardField();
 const crossing=rigVisible&&time>LOCKED_END&&armInfo&&armInfo.meshDepth>CONTACT[2];
 // Use the same renderer and material/environment for both halves. Snapshot the near half
 // into an alpha canvas above the glass rim; the original compositor sees only the rear half.
 renderer.setRenderTarget(null);renderer.clippingPlanes=[];
 if(crossing){
  const saved=scene.children.map(o=>[o,o.visible]);
  for(const [o] of saved)if(o!==freeArm.group&&!o.isLight)o.visible=false;
  renderer.clippingPlanes=[frontClip];renderer.clear();renderer.render(scene,camera);
  frontContext.clearRect(0,0,frontCanvas.width,frontCanvas.height);
  frontContext.drawImage(renderer.domElement,0,0,frontCanvas.width,frontCanvas.height);
  for(const [o,visible] of saved)o.visible=visible;
  frontVisible=true;frontCanvas.style.visibility='visible';
 }else if(frontVisible){frontVisible=false;frontCanvas.style.visibility='hidden';frontContext.clearRect(0,0,frontCanvas.width,frontCanvas.height)}
 renderer.clippingPlanes=crossing?[rearClip]:[];
 renderer.setRenderTarget(rearTarget);renderer.clear();if(rigVisible)renderer.render(scene,camera);
 renderer.clippingPlanes=[];renderer.setRenderTarget(null);paneUniforms.enabled.value=glassOn?1:0;renderer.render(glassScene,glassCamera);
}
// Inspect actual mesh/plane intersection (not a bounding box). Used by browser evidence.
function crossingAudit(){
 const short=Math.min(stage.clientWidth,stage.clientHeight)*paneMagnification,target=screen(CONTACT);
 const toPane=p=>{const s=screen(p.toArray());return [(s[0]-target[0])/short,(s[1]-target[1])/short]};
 function margin(p){let inside=false,d=Infinity;for(let i=0,j=openingBoundary.length-1;i<openingBoundary.length;j=i++){
  const a=openingBoundary[j],b=openingBoundary[i],dx=b[0]-a[0],dy=b[1]-a[1],u=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));
  d=Math.min(d,Math.hypot(p[0]-a[0]-dx*u,p[1]-a[1]-dy*u));if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }return (inside?1:-1)*d*short}
 let samples=0,minMargin=Infinity,maxZ=-Infinity,frontVertices=0;
 if(!armInfo||armInfo.blend===0)return {samples:0,minMargin:null,maxZ:null,frontVertices:0};
 freeArm.group.updateMatrixWorld(true);
 freeArm.group.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position,ind=o.geometry.index;if(!pos)return;const vertices=new Array(pos.count);
  for(let i=0;i<pos.count;i++){const p=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);vertices[i]=p;maxZ=Math.max(maxZ,p.z);if(p.z>CONTACT[2])frontVertices++}
  const count=ind?ind.count:pos.count;
  for(let i=0;i<count;i+=3){const tri=[0,1,2].map(j=>vertices[ind?ind.getX(i+j):i+j]);if(tri.every(v=>v.z<CONTACT[2])||tri.every(v=>v.z>CONTACT[2]))continue;
   for(let j=0;j<3;j++){const a=tri[j],b=tri[(j+1)%3];if((a.z-CONTACT[2])*(b.z-CONTACT[2])>0||Math.abs(b.z-a.z)<1e-10)continue;const p=a.clone().lerp(b,(CONTACT[2]-a.z)/(b.z-a.z));minMargin=Math.min(minMargin,margin(toPane(p)));samples++}
  }
 });
 return {samples,minMargin:samples?minMargin:null,maxZ,frontVertices};
}
function frame(){const w=stage.clientWidth,h=stage.clientHeight,c=cameraFor(w,h);baseCamera=c;camera.aspect=w/h;camera.fov=c.fov;camera.position.set(...c.position);camera.lookAt(c.position[0],c.position[1],0);camera.updateProjectionMatrix();camera.updateMatrixWorld();renderer.setSize(w,h,false);const size=renderer.getDrawingBufferSize(new T.Vector2());rearTarget.setSize(size.x,size.y);frontCanvas.width=size.x;frontCanvas.height=size.y;paneUniforms.resolution.value.copy(size);const distance=c.position[2]-CONTACT[2];paneUniforms.cameraDepth.value=c.position[2];paneUniforms.halfExtent.value.set(c.k*c.aspect*distance,c.k*distance);paneUniforms.center.value.set(c.position[0],c.position[1]);paneUniforms.originalHalfExtent.value.copy(paneUniforms.halfExtent.value);paneUniforms.originalCenter.value.copy(paneUniforms.center.value);svg.setAttribute('viewBox','0 0 '+w+' '+h)}
function positionLens(){
 const c=baseCamera,p=lensAt(time,c);panePassed=!!p.through;if(p.q===0&&lensProgress===0)return;
 lensProgress=p.q;paneMagnification=p.scale;paneUniforms.lensBlend.value=p.q;camera.position.set(...p.position);camera.fov=p.fov;camera.updateProjectionMatrix();camera.lookAt(p.position[0],p.position[1],0);if(p.roll)camera.rotateZ(p.roll);camera.updateMatrixWorld();
 const distance=Math.max(.085,p.position[2]-CONTACT[2]);paneUniforms.cameraDepth.value=p.position[2];paneUniforms.halfExtent.value.set(p.k*c.aspect*distance,p.k*distance);paneUniforms.center.value.set(p.position[0],p.position[1]);
}
// Fracture traces are a separate pane-space layer, never parented to Tung or the bat.
let fractureOn=true;
let damageCacheKey='',damageCache=null;
function drawDamage(t,target){
 const f=fractureAt(t),scale=Math.min(stage.clientWidth,stage.clientHeight)*paneMagnification;
 const result={stage:f.stage,count:f.visible.length,facets:f.faces.length,center:target,hole:f.hole,area:f.area,shards:f.shards.length,released:f.removed.length,complete:f.complete,boundary:f.boundary,ids:f.visible.map(p=>p.id),pulse:f.pulse};
 if(!glassOn||!fractureOn||!f.stage)return result;
 const key=[stage.clientWidth,stage.clientHeight,paneMagnification,target.join(','),f.core,f.hole,f.removed.length,f.faces.length,f.visible.map(q=>q.points.map(p=>p.join(',')).join(';')).join('|')].join('/');
 if(key===damageCacheKey&&damageCache){svg.append(damageCache);return result}
 const damage=document.createElementNS(ns,'g');damage.setAttribute('id','paneDamage');damage.setAttribute('fill','none');damage.setAttribute('stroke-linecap','round');damage.setAttribute('stroke-linejoin','round');
 const point=p=>[target[0]+p[0]*scale,target[1]+p[1]*scale];
 const make=(name,attrs,parent=damage)=>{const e=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e};
 const dFor=pts=>pts.map((p,i)=>(i?'L':'M')+p.map(v=>v.toFixed(3)).join(' ')).join(' ');
 const defs=make('defs',{}),mask=make('mask',{id:'contactTransmission',maskUnits:'userSpaceOnUse',x:0,y:0,width:stage.clientWidth,height:stage.clientHeight},defs);
 make('rect',{x:0,y:0,width:stage.clientWidth,height:stage.clientHeight,fill:'white'},mask);
 const grad=make('radialGradient',{id:'contactFeather'},defs);for(const [offset,color] of [['0%','#111'],['42%','#444'],['100%','#fff']])make('stop',{offset,'stop-color':color},grad);
 make('circle',{cx:target[0],cy:target[1],r:9,fill:'url(#contactFeather)'},mask);
 if(f.hole)make('path',{d:f.removed.map(p=>dFor(p.points.map(point))+' Z').join(' '),fill:'#000','fill-rule':'nonzero'},mask);
 const ink=make('g',{mask:'url(#contactTransmission)'});
 for(const face of f.faces){
  const pts=face.p.map(point),crush=face.id.startsWith('crush'),bright=face.shade>0;
  make('path',{d:dFor(pts)+' Z',fill:bright?'#d9f4ff':'#14252e',opacity:crush?.12+Math.abs(face.shade)*.19:.045+Math.abs(face.shade)*.09},ink);
  if(crush){for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],dx=b[0]-a[0],dy=b[1]-a[1],lit=(dx-dy)*face.shade>0;make('path',{d:dFor([a,b]),stroke:lit?'#dff4ff':'#0a1820','stroke-width':lit?.58+Math.abs(face.shade)*.44:.70,opacity:lit?.45+Math.abs(face.shade)*.34:.43},ink)}}
 }
 for(const q of f.visible){
  const pts=q.points.map(point),fine=q.kind==='fine';
  const widths=pts.map((p,i)=>q.width*(1-.65*i/Math.max(1,pts.length-1))*(.64+((i*13+q.id.length*7)%9)*.075));
  const normals=pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return [-dy/l,dx/l]});
  const side=(sign)=>pts.map((p,i)=>p.map((v,k)=>v+normals[i][k]*widths[i]*.48*sign));
  make('path',{d:dFor([...side(1),...side(-1).reverse()])+' Z',fill:'#08151e',opacity:fine?.48:.69},ink);
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],lit=(dx-dy)>0?1:-1,w=widths[i],p1=[a[0]+normals[i-1][0]*lit*w*.35,a[1]+normals[i-1][1]*lit*w*.35],p2=[b[0]+normals[i][0]*lit*w*.35,b[1]+normals[i][1]*lit*w*.35];const v=(i*7+q.id.charCodeAt(q.id.length-1))%9;
   make('path',{d:dFor([p1,p2]),stroke:'#e6f6fc','stroke-width':Math.max(.34,w*.48),opacity:fine?.30+v*.055:.45+v*.06},ink);
   if(!fine&&v>5)make('path',{d:dFor([a,b]),stroke:'#8facb7','stroke-width':.35,opacity:.48},ink);
  }
 }
 for(let i=0;i<65;i++){const a=i*2.39996323,r=scale*.043*Math.sqrt((i+.8)/65),x=target[0]+Math.cos(a)*r*(.76+(i%7)*.041),y=target[1]+Math.sin(a)*r*(.72+(i%5)*.08),l=.35+(i%6)*.24;make('path',{d:dFor([[x,y],[x+Math.cos(a+.8)*l,y+Math.sin(a+.8)*l]]),stroke:i%5?'#e9f7ff':'#10242f','stroke-width':.35+(i%4)*.18,opacity:(.27+(i%4)*.13)*f.core},ink)}
 if(f.hole){
  // Draw only exposed material edges of the removed-cell union. No cartoon outline.
  for(let i=0;i<f.edges.length;i++){
   const e=f.edges[i],a=point(e.a),b=point(e.b),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,n=[dy/l,-dx/l];
   const hash=Math.abs(Math.sin(e.a[0]*189.42+e.a[1]*312.71+e.b[1]*97.3)),lit=(dx-dy)>0,th=.85+hash*2.5;
   const q=[a,b].map(p=>[p[0]+n[0]*th,p[1]+n[1]*th]);
   make('path',{d:dFor([a,b,q[1],q[0]])+' Z',fill:lit?'#b7d7df':'#172d38',opacity:lit?.33+hash*.37:.30+hash*.29});
   make('path',{d:dFor([a,b]),stroke:'#14232b','stroke-width':.55+hash*.62,opacity:.48+hash*.28});
   if(lit||hash>.56){const s=.035+hash*.12,finish=.72+hash*.24,u=[a[0]+dx*s,a[1]+dy*s],v=[a[0]+dx*finish,a[1]+dy*finish];make('path',{d:dFor([u,v]),stroke:'#d5edf4','stroke-width':.58+hash*1.15,opacity:.43+hash*.54})}
  }
 }
 svg.append(damage);damageCache=damage;damageCacheKey=key;return result;
}
// Fragments start on the pane at the collision and rotate independently in camera-facing 3D.
// Each vertex is projected through the same perspective camera as Tung and the bat.
// View-space fragment optics. The same 3-D projection feeds the optical texture and
// sparse edge accents. Near-plane guards prevent mirrored or exploding geometry.
function updateShardField(){
 const f=fractureAt(time),w=stage.clientWidth,h=stage.clientHeight,short=Math.min(w,h),unit=2*paneUniforms.halfExtent.value.y*short/h;
 const enabled=glassOn&&fractureOn&&f.hole&&f.shards.length>0;
 const key=[w,h,time,enabled,opticsOn].join('/');
 if(key===shardKey)return;shardKey=key;
 fragmentProjection=[];fragmentStats={visible:0,near:0,culled:0,maxMagnification:1,peakGlint:0};
 paneUniforms.shardActive.value=enabled&&opticsOn?1:0;
 if(!enabled)return;
 const factor=Math.min(1.5,1280/Math.max(w,h)),cw=Math.max(1,Math.round(w*factor)),ch=Math.max(1,Math.round(h*factor));
 if(shardCanvas.width!==cw||shardCanvas.height!==ch){shardCanvas.width=cw;shardCanvas.height=ch}
 const c=shardCtx;c.setTransform(factor,0,0,factor,0,0);c.clearRect(0,0,w,h);
 const gap=camera.position.z-CONTACT[2],project=p=>screen([CONTACT[0]+p[0]*unit,CONTACT[1]-p[1]*unit,CONTACT[2]+p[2]*unit]);
 const rgb=v=>Math.round(Math.max(0,Math.min(255,v)));
 for(const s of [...f.shards].sort((a,b)=>a.position[2]-b.position[2])){
  if(s.opacity<=.008)continue;
  const z=s.vertices.map(p=>p[2]*unit),nearest=Math.max(...z);
  if(nearest>=gap*.84){fragmentStats.culled++;continue;}
  const p=s.vertices.map(project);if(p.some(q=>q.some(x=>!Number.isFinite(x)))){fragmentStats.culled++;continue;}
  if(Math.max(...p.map(q=>q[0]))<0||Math.min(...p.map(q=>q[0]))>w||Math.max(...p.map(q=>q[1]))<0||Math.min(...p.map(q=>q[1]))>h){fragmentStats.culled++;continue;}
  const mag=gap/(gap-s.position[2]*unit),normal=new T.Vector3(s.normal[0],-s.normal[1],s.normal[2]).normalize();
  const pos=new T.Vector3(CONTACT[0]+s.position[0]*unit,CONTACT[1]-s.position[1]*unit,CONTACT[2]+s.position[2]*unit);
  const view=camera.position.clone().sub(pos).normalize();if(normal.dot(view)<0)normal.negate();
  const half=new T.Vector3(-.48,.78,.49).normalize().add(view).normalize(),half2=new T.Vector3(.79,.14,.60).normalize().add(view).normalize();
  const facing=Math.abs(normal.dot(view)),fresnel=.045+.68*Math.pow(1-facing,4);
  const glint=Math.min(1,Math.pow(Math.max(0,normal.dot(half)),36)*1.35+Math.pow(Math.max(0,normal.dot(half2)),68)*.85);
  const alpha=s.opacity*Math.min(.97,.43+fresnel*.35+glint*.48);
  // Encode optical normal and specular energy in RGB; rasterize only visible triangles,
  // with nearest surfaces replacing further ones where they overlap.
  c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.closePath();
  c.fillStyle='rgba('+[rgb(128+normal.x*118),rgb(128+normal.y*118),rgb(glint*235+fresnel*23)].join(',')+','+alpha+')';
  c.fill();
  const thickness=s.vertices.map(v=>project(v.map((x,i)=>x-s.normal[i]*s.thickness)));
  fragmentProjection.push({s,p,thickness,mag,glint,fresnel,facing});
  fragmentStats.visible++;fragmentStats.near+=mag>1.55?1:0;fragmentStats.maxMagnification=Math.max(fragmentStats.maxMagnification,mag);fragmentStats.peakGlint=Math.max(fragmentStats.peakGlint,glint);
 }
 shardTex.needsUpdate=true;
}
function drawShards(t){
 if(!fragmentProjection.length)return;
 const g=document.createElementNS(ns,'g');g.id='detachedShards';g.setAttribute('pointer-events','none');
 const dFor=p=>p.map((v,i)=>(i?'L':'M')+v.map(x=>x.toFixed(2)).join(' ')).join(' ');
 const put=(name,attrs)=>{const e=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);g.append(e)};
 for(const {s,p,thickness,mag,glint,fresnel,facing} of fragmentProjection){
  // No polygon outlines. One short edge highlight and a restrained thickness facet.
  let best=-1,value=-Infinity;
  for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,v=(dx-dy)/l;if(v>value){value=v;best=i}}
  if(best<0)continue;
  const a=p[best],b=p[(best+1)%p.length],q=thickness[best],v=thickness[(best+1)%p.length];
  if(s.glint>.72||glint>.19){
   put('path',{d:dFor([a,b,v,q])+' Z',fill:'#abd0dc',opacity:s.opacity*(.12+glint*.46)});
   const from=.13+s.glint*.19,to=.60+s.glint*.32,lerp=t=>a.map((x,i)=>x+(b[i]-x)*t);
   put('path',{d:dFor([lerp(from),lerp(to)]),fill:'none',stroke:'#eff9ff','stroke-width':Math.min(2.2,.38+glint*1.25+Math.max(0,mag-1)*.19),opacity:s.opacity*(.16+glint*.78+fresnel*.10)});
  }
 }
 svg.append(g);
}
// R06c: begin darkness during the pull, before the lens enters the pane.
// Deterministic timeline; replay, seek and resize all reset the same opacity.
function blackoutAt(t){
 const q=Math.max(0,Math.min(1,(t-13.48)/(13.86-13.48)));
 return q*q*(3-2*q);
}
function draw(t=IMPACT,options={}){
 playbackTime=Math.max(0,Math.min(PLAY_END,Number(t)||0));t=sourceAt(playbackTime);
 if('marks'in options)marks=!!options.marks;if('side'in options)side=!!options.side;
 time=Math.max(0,Math.min(END,Number(t)||0));const darkness=blackoutAt(time);$('blackout').style.opacity=String(darkness);const p=state(Math.min(DURATION,time)),r=p.r;
 // Same rigid torso transformation as shoulder; the artwork is still a flat source plate.
 body.position.set(r[0],r[1]-1.94,0);body.rotation.set(0,0,r[2]*Math.PI/180);
 const stance=basePlate.geometry.attributes.position;
 if(time<=START){for(let i=0;i<stance.count;i++)stance.setXYZ(i,...stanceVertex(stanceRest[i*3],stanceRest[i*3+1],r));}
 else{stance.array.set(stanceRest);}
 stance.needsUpdate=true;
 elbow.position.set(...p.E);wrist.position.set(...p.W);setBone(upper,p.S,p.E);setBone(lower,p.E,p.W);basis(grip,p);basis(bat,p);
 const arm=freeArm.update(time);armInfo=arm;
 if(time>LOCKED_END){
  const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),arm.lean);
  body.position.set(...transform(body.position.toArray(),arm.root,arm.lean));body.quaternion.premultiply(rot);
  for(const o of [elbow,wrist,upper,lower,grip,bat]){o.position.set(...transform(o.position.toArray(),arm.root,arm.lean));o.quaternion.premultiply(rot)}
 }
 runningLegs.update(arm);runTorso.visible=time>LOCKED_END&&arm.gaitMix>0;
 basePlate.visible=arm.blend===0;cleanPlate.visible=arm.blend>0&&!runTorso.visible;armBlend.value=arm.blend;
 positionLens();renderPane();svg.replaceChildren();const tip=screen(support(p)),target=screen(CONTACT),points=[p.S,p.E,p.W,p.G].map(screen),err=Math.hypot(tip[0]-target[0],tip[1]-target[1]);
 const damage=panePassed?{stage:3,hole:true,behindPane:true,shards:0}:drawDamage(time,target);if(!panePassed)drawShards(time);damage.fragmentOptics={...fragmentStats};
 if(time>CHARGE_END){arm.palmScreen=screen(arm.palmCenter);arm.tipScreens=arm.digitTips.map(screen);arm.eyeScreen=[[440,226],[618,218]].map(([x,y])=>screen(transform([(x-543)*.01-.07,(724-y)*.01-.04,0],arm.root,arm.lean)));}
 if(arm.blend>0){const s=screen(arm.S),e=screen(arm.E),w=screen(arm.W),edge=screen([1.88,arm.E[1],0]);arm.projected={shoulder:s,elbow:e,wrist:w,elbowOutside:e[0]-edge[0],wristInward:e[0]-w[0],upperLength:Math.hypot(e[0]-s[0],e[1]-s[1]),lowerLength:Math.hypot(w[0]-e[0],w[1]-e[1])}}
 if(marks&&time>START){const a=[arm.S,arm.E,arm.W].map(screen);for(let i=0;i<2;i++)line(a[i],a[i+1],'#eabf85');a.forEach(q=>circle(q,4,'#eabf85'))}
 if(marks&&!panePassed){circle(target,13,'#71e5ad');circle(tip,5,'#f5ddb1');for(let i=0;i<points.length-1;i++)line(points[i],points[i+1],'#8cd2df');points.forEach(q=>circle(q,4,'#8cd2df'))}
 $('scrub').value=playbackTime;out.textContent='R07 · synchronized audio · '+playbackTime.toFixed(3)+'s · '+(time>CAUGHT_END?(panePassed?'THROUGH GLASS · ':'PULL · ')+Math.round((arm.pull||0)*100)+'%':EVENTS.some(e=>time>=e.time&&time<=e.release)?EVENTS.find(e=>time>=e.time&&time<=e.release).id+' · CONTACT · '+err.toFixed(2)+' px':time>PREGRAB_END?(time>=CONTACT_TIME?'CONTACT · CAUGHT':'GRAB · '+Math.round(arm.grab*100)+'%'):time>CHARGE_END?'LENS APPROACH · '+Math.round(lensProgress*100)+'%':time>LOCKED_END?'CHARGE · '+(frontVisible?'THROUGH PANE':'RUN-IN'):time>START?'FREE ARM · '+Math.round(arm.opening*100)+'% pre-grab':time>=BREAK_TIME?'BREACH OPEN · '+damage.shards+' fragments':'windup / recoil / inspection');
 return {time:playbackTime,sourceTime:time,darkness,target,tip,error:err,depth:support(p)[2],contactDepth:CONTACT[2],upper:p.upper,lower:p.lower,clamped:p.clamped,grip:points[3],joints:points,viewport:[stage.clientWidth,stage.clientHeight],matte:api.matte,armMatte:api.armMatte,damage,arm,frontVisible,lensProgress,paneMagnification,pane:{depth:CONTACT[2],enabled:glassOn,center:paneUniforms.center.value.toArray(),halfExtent:paneUniforms.halfExtent.value.toArray(),strength:paneUniforms.strength.value},camera:{position:camera.position.toArray(),fov:camera.fov,behindPane:panePassed}}
}
let audioCtx=null,audioNode=null,audioGain=null,pcm=null,buffer=null,bufferContext=null,frameId=0,running=false;
const audioStatus=s=>{$('audio-status').textContent=s};
function stop(){
 run++;running=false;cancelAnimationFrame(frameId);frameId=0;
 if(audioNode){try{audioNode.stop()}catch{}try{audioNode.disconnect()}catch{}audioNode=null}
 if(audioGain){try{audioGain.disconnect()}catch{}audioGain=null}
 audioCtx=null;$('play').textContent='Play study';
}

async function play(){
 if(running){stop();audioStatus('Stopped');return}
 stop();const id=run,rate=Number($('speed').value);running=true;$('play').textContent='Stop';
 const wantsAudio=$('sound').checked;let clock=null;
 // Call inside the trusted Play gesture before the first await (iOS unlock).
 if(wantsAudio){
  try{
   audioCtx=sceneAudio();if(!audioCtx)throw Error('Web Audio unavailable');
   if(audioCtx.state!=='running'){
    await Promise.race([audioCtx.resume(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Audio unlock timed out')),800))]);
   }
   if(id!==run)return;
   if(audioCtx.state!=='running')throw Error('Audio not unlocked');
   pcm??=renderScore();
   if(!buffer||bufferContext!==audioCtx){buffer=audioCtx.createBuffer(1,pcm.length,score.sampleRate);buffer.getChannelData(0).set(pcm);bufferContext=audioCtx}
   audioNode=audioCtx.createBufferSource();audioNode.buffer=buffer;audioNode.playbackRate.value=rate;
   audioGain=audioCtx.createGain();audioGain.gain.value=.72;audioNode.connect(audioGain);audioGain.connect(audioCtx.destination);
   const start=audioCtx.currentTime+.10;audioNode.start(start);clock={ctx:audioCtx,start};audioStatus('Sound on · synchronized');
  }catch(e){
   if(id!==run)return;
   if(audioNode){try{audioNode.disconnect()}catch{}audioNode=null}
   if(audioGain){try{audioGain.disconnect()}catch{}audioGain=null}
   audioCtx=null;audioStatus('Sound unavailable · tap Stop, then Play to retry');
  }
 }else audioStatus('Muted preview');
 if(id!==run)return;
 draw(0);const start=performance.now()+100;
 function tick(now){
  if(id!==run)return;
  if(clock&&clock.ctx.state!=='running'){stop();audioStatus('Audio interrupted · replay to resume');return}
  const t=Math.max(0,(clock?clock.ctx.currentTime-clock.start:(now-start)/1000)*rate);
  draw(Math.min(PLAY_END,t));
  if(t<PLAY_END)frameId=requestAnimationFrame(tick);else{stop();audioStatus(wantsAudio&&clock?'Finished · sound synchronized':'Finished · silent')}
 }
 frameId=requestAnimationFrame(tick);
}
async function init(){
 try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor(0,0);stage.prepend(renderer.domElement);frontCanvas=cv(1,1);frontCanvas.id='foregroundReach';frontCanvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;visibility:hidden';frontContext=frontCanvas.getContext('2d');stage.append(frontCanvas);renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();out.textContent='WebGL context lost; reload study';api.error='context lost'});
 scene=new T.Scene();camera=new T.PerspectiveCamera(45,1,.05,80);
 const im=new Image();im.src='../../assets/tung-studio.webp';await im.decode();const tex=makeSourceTextures(im);
 body=new T.Group();const stanceGeo=new T.PlaneGeometry(10.86,14.48,40,112);stanceRest=stanceGeo.attributes.position.array.slice();const plate=new T.Mesh(stanceGeo,new T.MeshBasicMaterial({map:tex.body,transparent:false,alphaTest:.35,toneMapped:false}));plate.position.set(-.07,1.90,0);body.add(plate);basePlate=plate;plate.frustumCulled=false;scene.add(body);
 const split=freeArmPlates(tex.body);
 const transitionMaterial=new T.MeshBasicMaterial({map:split.clean,alphaTest:.35,toneMapped:false});
 transitionMaterial.onBeforeCompile=shader=>{
  shader.uniforms.oldPlate={value:tex.body};shader.uniforms.armBlend=armBlend;
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D oldPlate;uniform float armBlend;').replace('#include <map_fragment>',`
   vec4 oldPx=texture2D(oldPlate,vMapUv),newPx=texture2D(map,vMapUv);
   float a=mix(oldPx.a,newPx.a,armBlend);
   vec3 rgb=mix(oldPx.rgb*oldPx.a,newPx.rgb*newPx.a,armBlend)/max(a,.000001);
   diffuseColor*=vec4(rgb,a);
  `);
 };
 transitionMaterial.customProgramCacheKey=()=> 'rot67-arm-plate-handoff-v3';
 cleanPlate=new T.Mesh(new T.PlaneGeometry(10.86,14.48),transitionMaterial);cleanPlate.position.copy(plate.position);cleanPlate.visible=false;body.add(cleanPlate);
 const torsoGeo=new T.PlaneGeometry(10.86,9.08);const uv=torsoGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,1-9.08/14.48+uv.getY(i)*9.08/14.48);
 runTorso=new T.Mesh(torsoGeo,new T.MeshBasicMaterial({map:split.clean,alphaTest:.35,toneMapped:false}));runTorso.position.copy(plate.position);runTorso.position.y+=(14.48-9.08)/2;runTorso.visible=false;body.add(runTorso);
 runningLegs=createRunningLegs(split.clean);runningLegs.group.visible=false;scene.add(runningLegs.group);
 freeArm=createFreeArm(renderer,im);freeArm.group.visible=false;scene.add(freeArm.group);
 const wood=new T.MeshStandardMaterial({map:tex.wood,color:0xffffff,roughness:.61,metalness:0});const prop=new T.MeshStandardMaterial({map:tex.bat,color:0xffffff,roughness:.52,metalness:0});
 capMapping(prop);const hemi=new T.HemisphereLight(0xfff6ec,0x665f59,1.48);scene.add(hemi);const key=new T.DirectionalLight(0xfffaf3,2.35);key.position.set(-4,7,8);scene.add(key);const rim=new T.DirectionalLight(0xe0f0ff,.7);rim.position.set(4,2,-4);scene.add(rim);
 elbow=ellipsoid(scene,wood,[0,0,0],[.185,.185,.185]);wrist=ellipsoid(scene,wood,[0,0,0],[.13,.13,.13]);
 // One continuous tapered shoulder/upper-arm surface, extended into the existing body plate.
 upper=lathe([[0,-.31],[.12,-.27],[.205,-.20],[.237,-.10],[.25,.01],[.242,.13],[.225,.30],[.208,.51],[.187,.86],[.178,1.15],[.168,UPPER],[0,UPPER+.10]],wood);scene.add(upper);
 lower=lathe([[0,-.085],[.14,-.04],[.188,.045],[.193,.24],[.177,.49],[.155,.76],[.13,1.02],[.13,LOWER],[0,LOWER+.07]],wood);scene.add(lower);
 grip=new T.Group();scene.add(grip);ellipsoid(grip,wood,[0,0,-.19],[.185,.235,.14]);ellipsoid(grip,wood,[0,0,-.305],[.126,.128,.12]);
 for(let i=0;i<4;i++){const y=-.145+i*.098,a=[.125,y,-.19],b=[.166,y,-.07],c=[.115,y,.095],d=[-.004,y,.135];segment(grip,wood,a,b,.060);segment(grip,wood,b,c,.059);segment(grip,wood,c,d,.055);ellipsoid(grip,wood,d,[.055,.055,.055])}
 segment(grip,wood,[-.13,-.15,-.19],[-.18,-.09,-.035],.073);segment(grip,wood,[-.18,-.09,-.035],[-.09,-.015,.11],.066);
 bat=lathe(BAT_PROFILE,prop);scene.add(bat);initGlass();frame();Object.assign(api,{verifyArm:verify,verifyStance,verifySound,audioMarkers:markers,crossingAudit,foregroundStats(){const w=frontCanvas.width,h=frontCanvas.height,d=frontContext.getImageData(0,0,w,h).data,eyes=armInfo?.eyeScreen||[],sx=w/stage.clientWidth,sy=h/stage.clientHeight;let n=0,x0=w,y0=h,x1=0,y1=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>32){n++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}const blocked=eyes.map(([x,y])=>{let a=0,k=0;const rx=Math.max(2,Math.round(5*sx)),ry=Math.max(2,Math.round(5*sy));for(let j=Math.max(0,Math.round(y*sy)-ry);j<Math.min(h,Math.round(y*sy)+ry+1);j++)for(let i=Math.max(0,Math.round(x*sx)-rx);i<Math.min(w,Math.round(x*sx)+rx+1);i++){k++;if(d[(j*w+i)*4+3]>64)a++}return a/Math.max(1,k)});return {pixels:n,coverage:n/(w*h),bbox:n?[x0/sx,y0/sy,x1/sx,y1/sy]:null,eyeOcclusion:blocked}},frontPixels(){const d=frontContext.getImageData(0,0,frontCanvas.width,frontCanvas.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>32)n++;return n},draw(t,o){stop();return draw(t,o)},hideProp(v){bat.visible=!v;renderPane()},setGlass(v){glassOn=!!v;$('glass').checked=glassOn;draw(playbackTime)},setDamage(v){fractureOn=!!v;$('damage').checked=fractureOn;draw(playbackTime)},setOptics(v){opticsOn=!!v;$('optics').checked=opticsOn;draw(playbackTime)},hideRig(v){rigVisible=!v;draw(playbackTime)},hideUI(v){$('controls').hidden=v;out.hidden=v}});draw(0);api.ready=true;
 $('glass').onchange=e=>api.setGlass(e.target.checked);$('damage').onchange=e=>api.setDamage(e.target.checked);$('optics').onchange=e=>api.setOptics(e.target.checked);$('play').onclick=play;$('sound').checked=!sceneMuted();$('sound').onchange=()=>{stop();audioStatus($('sound').checked?'Sound enabled · press Play':'Muted preview')};$('speed').onchange=()=>{stop();audioStatus('Speed changed · press Play')};$('raise').onclick=()=>api.draw(playbackAt(LOCKED_END));$('reach').onclick=()=>api.draw(playbackAt(CHARGE_END));$('lens').onclick=()=>api.draw(playbackAt(PREGRAB_END));$('grab').onclick=()=>api.draw(playbackAt(CAUGHT_END));$('pull').onclick=()=>api.draw(playbackAt(13.70));$('cross').onclick=()=>api.draw(playbackAt(13.92));$('end').onclick=()=>api.draw(playbackAt(END));for(const [i,e] of EVENTS.entries())$('hit'+(i+1)).onclick=()=>api.draw(i===2?e.time+.17:e.time);$('marks').onchange=e=>api.draw(playbackTime,{marks:e.target.checked});$('scrub').oninput=e=>api.draw(e.target.value);$('hide').onclick=()=>api.hideUI(true);addEventListener('keydown',e=>{if(e.key==='Escape'){stop();api.hideUI(false)}});addEventListener('resize',()=>{frame();draw(playbackTime)});document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();audioStatus('Paused · replay to resume')}});addEventListener('pagehide',stop);
 }catch(e){api.error=String(e?.message||e);out.textContent='Depth study unavailable: '+api.error;console.error(e)}
}
init();
