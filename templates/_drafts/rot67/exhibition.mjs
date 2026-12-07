import * as THREE from './vendor/three.module.js';
// Shared approved D04b photographic exhibition; D05.1 adds an optical zoom only.
export async function createExhibition(renderer,{layered=false}={}){
 const loader=new THREE.TextureLoader();
 const [art,weights]=await Promise.all([loader.loadAsync(new URL('./assets/exhibition-67.webp',import.meta.url).href),loader.loadAsync(new URL('./assets/exhibition-motion.png',import.meta.url).href)]);
 art.colorSpace=THREE.SRGBColorSpace;art.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 weights.colorSpace=THREE.NoColorSpace;weights.minFilter=THREE.LinearFilter;weights.magFilter=THREE.LinearFilter;weights.generateMipmaps=false;
 const extra=layered?await Promise.all(['exhibition-layer-mask.png','exhibition-arm-mask.png','exhibition-clean.webp'].map(n=>loader.loadAsync(new URL('./assets/'+n,import.meta.url).href))):[];
 if(layered){for(const tex of extra.slice(0,2)){tex.colorSpace=THREE.NoColorSpace;tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false}extra[2].colorSpace=THREE.SRGBColorSpace}
 const exhibitionScene=new THREE.Scene(),exhibitionCamera=new THREE.Camera();
 const exhibitionMaterial=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{
   art:{value:art},weights:{value:weights},aspect:{value:1},mobile:{value:0},arrival:{value:0},lift6:{value:0},lift7:{value:0},push:{value:0},studyZoom:{value:1},studyFocus:{value:new THREE.Vector2(.637,.49)},studyLight:{value:0},studySweep:{value:0},portraitFit:{value:0},layerMask:{value:extra[0]||weights},armMask:{value:extra[1]||weights},cleanPlate:{value:extra[2]||art},layerMix:{value:0},light6:{value:1},light7:{value:1},ambient:{value:1},parallax:{value:0},arm6:{value:0},arm7:{value:0},figureLight:{value:1}
 },vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
 varying vec2 vUv;uniform sampler2D art,weights;uniform float aspect,mobile,arrival,lift6,lift7,push,studyZoom,studyLight,studySweep,portraitFit;uniform vec2 studyFocus;
 uniform sampler2D layerMask,armMask,cleanPlate;
 uniform float layerMix,light6,light7,ambient,parallax,arm6,arm7,figureLight;
 vec2 uvOf(vec2 p){return vec2(p.x,1.-p.y);}
 vec2 armSource(vec2 p,vec2 pivot,float angle){
   vec2 v=(p-pivot)*vec2(1672.,941.);
   float cs=cos(angle),sn=sin(angle);
   return pivot+vec2(cs*v.x+sn*v.y,-sn*v.x+cs*v.y)/vec2(1672.,941.);
 }
 vec3 overlay(vec3 base,vec2 source,float alpha,float exposure){
   return mix(base,texture2D(art,uvOf(source)).rgb*exposure,clamp(alpha,0.,1.));
 }
 void main(){
   const float imageAR=1672./941.;
   vec2 s=vec2(vUv.x,1.-vUv.y),q;
   // Desktop preserves proportions and the approved asymmetric negative space.
   // Portrait crops only the architectural margins, extends the floor below the figure,
   // and keeps both sculptures in view rather than using a destructive full-screen cover.
   if(mobile>.5){
     float span=.665,cx=.631;float top=.103;float height=clamp(aspect/(imageAR*span)*1.25,.47,.62);float bottom=top+height*.86;
     q.x=cx+(s.x-.5)*span;
     if(s.y<top)q.y=mix(0.,.05,s.y/top);
     else if(s.y<bottom)q.y=.05+(s.y-top)/height;
     else q.y=mix(.91,1.,(s.y-bottom)/(1.-bottom));
   }else{
     float sx=min(1.,aspect/imageAR),sy=min(1.,imageAR/aspect);
     float cx=clamp(.55,sx*.5,1.-sx*.5);
     q=vec2(cx,.5)+(s-.5)*vec2(sx,sy);
   }
   // Continuous optical pullback after the pupil match cut; exact neutral crop when settled.
   float zoom=mix(1.23,1.,arrival)*mix(1.,1.55,push);vec2 centre=vec2(.637,.49);
   q=centre+(q-centre)/zoom;
   q=mix(studyFocus,q,1./max(1.,studyZoom));
   // Dedicated portrait studies use a single aspect-correct optical projection.
   // Source pixels have identical horizontal/vertical scale; empty margins are matte,
   // not stretched architectural pixels. Original D04b home framing remains unchanged.
   vec2 studyQ=q;float matte=1.;
   if(mobile>.5 && portraitFit>0.){
     float span=.64/max(1.,studyZoom);
     vec2 frameCentre=vec2(.5,mix(.375,.44,smoothstep(1.,1.8,studyZoom)));
     vec2 optical=studyFocus+(s-frameCentre)*vec2(span,span*imageAR/max(aspect,.1));
     studyQ=mix(q,optical,portraitFit);
     float edge=min(min(optical.x,1.-optical.x),min(optical.y,1.-optical.y));
     matte=mix(1.,smoothstep(-.015,.035,edge),portraitFit);
   }
   q=clamp(studyQ,vec2(.001),vec2(.999));
   vec2 w=texture2D(weights,vec2(q.x,1.-q.y)).rg;
   // Inverse displacement: positive lift samples farther down the source, moving the
   // visible numeral upward. Feathered contours protect the surrounding architecture.
   float shift=dot(w,vec2(lift6,lift7));
   float floorMask=smoothstep(.77,.84,q.y)*(1.-smoothstep(.93,1.,q.y));
   float reflected6=exp(-pow((q.x-.47)/.13,4.));
   float reflected7=exp(-pow((q.x-.78)/.115,4.));
   float protect=1.-exp(-pow((q.x-.62)/.055,4.));
   shift-=floorMask*protect*(reflected6*lift6+reflected7*lift7)*.28;
   vec2 warped=clamp(vec2(q.x,q.y+shift),vec2(.001),vec2(.999));
   gl_FragColor=texture2D(art,vec2(warped.x,1.-warped.y));
   // Bounded photographic exposure adjustment, not physical relighting.
   float beam=exp(-pow((s.x+.27*s.y-studySweep)/.23,2.));
   float edge=1.-smoothstep(.2,.82,length((s-.5)*vec2(.9,1.)));
   gl_FragColor.rgb*=mix(1.,.69+.39*beam+.13*edge,studyLight);
   if(layerMix>.001){
     // Distinct depth planes, with the original geometry kept intact in each cutout.
     vec2 bg=q+vec2(parallax*.28,0.);
     vec3 plate=texture2D(cleanPlate,uvOf(bg)).rgb*ambient;
     vec2 a6=q+vec2(parallax*.75,lift6),a7=q+vec2(parallax*.92,lift7);
     float m6=texture2D(layerMask,uvOf(a6)).r,m7=texture2D(layerMask,uvOf(a7)).g;
     plate=overlay(plate,a6,m6,light6);
     plate=overlay(plate,a7,m7,light7);
     // Rigid photographed arm segments rotate at their measured shoulder pivots.
     vec2 actor=q+vec2(parallax*1.45,0.);
     vec2 l=armSource(actor,vec2(1019./1672.,679./941.),arm6);
     vec2 r=armSource(actor,vec2(1051./1672.,679./941.),-arm7);
     plate=overlay(plate,l,texture2D(armMask,uvOf(l)).r,figureLight);
     plate=overlay(plate,r,texture2D(armMask,uvOf(r)).g,figureLight);
     plate=overlay(plate,actor,texture2D(layerMask,uvOf(actor)).b,figureLight);
     gl_FragColor.rgb=mix(gl_FragColor.rgb,plate,layerMix);
   }
   gl_FragColor.rgb=mix(vec3(.006,.009,.013),gl_FragColor.rgb,matte);
   #include <colorspace_fragment>
 }`});
 const plane=new THREE.Mesh(new THREE.PlaneGeometry(2,2),exhibitionMaterial);plane.frustumCulled=false;exhibitionScene.add(plane);
 return {scene:exhibitionScene,camera:exhibitionCamera,material:exhibitionMaterial,dispose(){art.dispose();weights.dispose();extra.forEach(x=>x.dispose());plane.geometry.dispose();exhibitionMaterial.dispose();}};
}

export const clamp=x=>Math.max(0,Math.min(1,x));
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const ENTRY_KEY='rot67-exhibition-entry';
export function drawExhibition(renderer,ex,{aspect,mobile,arrival=1,push=0,elapsed=0,studyZoom=1,studyFocus=[.637,.49],studyLight=0,studySweep=0,motionScale=1,portraitFit=0,layerMix=0,light6=1,light7=1,ambient=1,parallax=0,arm6=0,arm7=0,figureLight=1,lifts=null}){const u=ex.material.uniforms,beat=Math.sin(elapsed*Math.PI*2/2.15),ramp=smooth(0,.28,elapsed),six=lifts?lifts[0]:Math.max(0,beat)*.046*ramp*motionScale,seven=lifts?lifts[1]:Math.max(0,-beat)*.046*ramp*motionScale;u.aspect.value=aspect;u.mobile.value=mobile?1:0;u.arrival.value=arrival;u.push.value=push;u.lift6.value=six;u.lift7.value=seven;u.studyZoom.value=studyZoom;u.studyFocus.value.set(...studyFocus);u.studyLight.value=studyLight;u.studySweep.value=studySweep;u.portraitFit.value=portraitFit;Object.assign(u.layerMix,{value:layerMix});u.light6.value=light6;u.light7.value=light7;u.ambient.value=ambient;u.parallax.value=parallax;u.arm6.value=arm6;u.arm7.value=arm7;u.figureLight.value=figureLight;renderer.render(ex.scene,ex.camera);return [six,seven]}
export function readEntry(){try{const v=JSON.parse(sessionStorage.getItem(ENTRY_KEY)||'null');sessionStorage.removeItem(ENTRY_KEY);if(v&&v.path===location.pathname&&Number.isFinite(v.elapsed)&&v.elapsed>=0&&Date.now()-v.time>=0&&Date.now()-v.time<15000)return v}catch{}return null}
