// D06.7 — source-image motion restricted to open sea and cloud areas.
// One GPU renderer serves all coastal scenes and the transition snapshot.
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const vertex=`
attribute vec2 a; varying vec2 uv;
void main(){uv=vec2((a.x+1.0)*0.5,(1.0-a.y)*0.5);gl_Position=vec4(a,0.0,1.0);}`;
const fragment=`
precision mediump float;
varying vec2 uv; uniform sampler2D photo; uniform float t;
float band(float a,float b,float v,float edge){return smoothstep(a,a+edge,v)*(1.0-smoothstep(b-edge,b,v));}
void main(){
 vec2 q=uv;
 // Photograph-specific sky boundary, excluding sun, cliff silhouette and palms.
 float skyFloor=mix(.52,.32,smoothstep(.48,.86,q.x));
 float palm=1.0-smoothstep(.49,.55,q.x)*(1.0-smoothstep(.20,.32,q.y));
 float sun=1.0-(1.0-smoothstep(.02,.095,length((q-vec2(.093,.495))*vec2(1.0,.56))));
 float sky=(1.0-smoothstep(skyFloor-.055,skyFloor,q.y))*palm*sun*smoothstep(.01,.045,q.x)*(1.0-smoothstep(.79,.88,q.x));
 // The previous amplitude and rate gave almost imperceptible motion on phones.
 float skyDrift=sin(t*.19)*.026;
 q.x-=sky*skyDrift;
 // Translate the cloud texture horizontally rather than wobbling it vertically.
 // Shoreward transport: the foam texture is carried forward in two
 // overlapping advection phases. Crossfade only at the phase reset, never
 // reverse the wave. The original land and distant horizon stay untouched.
 vec3 base=texture2D(photo,clamp(q,vec2(.001),vec2(.999))).rgb;
 float upper=.573+.008*smoothstep(.40,.72,uv.x);
 float lower=mix(.827,.634,smoothstep(.08,.78,uv.x));
 float water=band(upper,lower,uv.y,.018)*(1.0-smoothstep(.73,.79,uv.x));
 water*=1.0-(1.0-smoothstep(.01,.08,uv.x))*smoothstep(.73,.79,uv.y);
 float depth=clamp((uv.y-upper)/max(.03,lower-upper),0.0,1.0);
 float speed=mix(.019,.042,depth);
 float cycle=t*.205;
 float a=fract(cycle),b=fract(cycle+.5);
 vec2 direction=vec2(.27,1.0);
 vec2 sa=uv-direction*speed*a, sb=uv-direction*speed*b;
 sa.y=max(upper+.003,sa.y);sb.y=max(upper+.003,sb.y);
 float wa=sin(3.14159265*a);wa*=wa;
 float wb=sin(3.14159265*b);wb*=wb;
 vec3 transported=(texture2D(photo,sa).rgb*wa+texture2D(photo,sb).rgb*wb)/max(.01,wa+wb);
 // Breaking surf has a narrow bright leading edge and a dissipating wake.
 // Build the irregular foam from the photograph's real white-water texture.
 float front=fract(depth*2.45-t*.205+.085*sin(uv.x*23.0)+.037*sin(uv.x*67.0));
 float crest=exp(-pow((front-.65)/.055,2.0));
 float wake=exp(-pow((front-.51)/.14,2.0));
 vec3 foamSample=texture2D(photo,vec2(clamp(uv.x+.018*sin(uv.x*18.0),.015,.68),.622+.014*sin(uv.x*31.0)+.009*sin(uv.x*73.0))).rgb;
 float detail=smoothstep(.44,.83,dot(foamSample,vec3(.299,.587,.114)));
 float foam=(crest*.16+wake*.055)*(.34+.66*detail)*smoothstep(.035,.22,depth)*(1.0-smoothstep(.84,.99,depth));
 vec3 ocean=mix(transported,vec3(.89,.86,.80),foam);
 gl_FragColor=vec4(mix(base,ocean,water*.96),1.0);

}`;
let renderer=null,started=false,frame=0,last=0;
const targets=new Map();
function init(){
 const source=document.querySelector('.coast-scene img.coast-art');
 if(!source||reduce.matches||started)return;
 started=true;
 const image=new Image();image.decoding='async';image.src=source.currentSrc||source.src;
 image.decode().then(()=>{
  const canvas=document.createElement('canvas');
  canvas.width=Math.min(1440,image.naturalWidth);canvas.height=Math.round(canvas.width*image.naturalHeight/image.naturalWidth);
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power',preserveDrawingBuffer:true});
  if(!gl)return;
  function shader(type,code){const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.uniform1i(gl.getUniformLocation(program,'photo'),0);
  const time=gl.getUniformLocation(program,'t');gl.viewport(0,0,canvas.width,canvas.height);
  renderer={canvas,gl,time};
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=null;for(const [img,target] of targets){target.canvas.remove();delete img.closest('.coast-scene')?.dataset.coastAnimated}targets.clear();started=false});
  canvas.addEventListener('webglcontextrestored',()=>{started=false;start()},{once:true});
  wake();
 }).catch(()=>{started=false});
}
function visible(img){
 const scene=img.closest('.coast-scene');if(!scene||scene.closest('.huss-hijack[data-active=false]'))return false;
 const box=scene.getBoundingClientRect();return box.width>1&&box.height>1&&box.bottom>0&&box.top<innerHeight&&getComputedStyle(scene).visibility!=='hidden'&&Number(getComputedStyle(scene).opacity)>.01;
}
function draw(ms){
 frame=0;if(!renderer||reduce.matches||document.hidden)return;
 if(ms-last<42){wake();return}last=ms;
 for(const [img,target] of targets)if(!img.isConnected){target.canvas.remove();targets.delete(img)}
 const images=[...document.querySelectorAll('.coast-scene img.coast-art')].filter(visible);
 if(!images.length)return;
 const {canvas,gl,time}=renderer;gl.uniform1f(time,(ms*.001)%1200);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 for(const img of images){
  let target=targets.get(img);
  if(!target){
   const output=document.createElement('canvas');output.className='coast-live-art';output.width=canvas.width;output.height=canvas.height;output.setAttribute('aria-hidden','true');
   const ctx=output.getContext('2d',{alpha:false});if(!ctx)continue;
   // Remove an inert cloned canvas from the signal snapshot, if present.
   img.nextElementSibling?.matches('.coast-live-art')&&img.nextElementSibling.remove();
   img.after(output);target={canvas:output,ctx};targets.set(img,target);
  }
  const style=getComputedStyle(img);target.canvas.style.objectPosition=style.objectPosition;target.canvas.style.transform=style.transform;target.canvas.style.transformOrigin=style.transformOrigin;
  target.ctx.drawImage(canvas,0,0);img.closest('.coast-scene').dataset.coastAnimated='true';
 }
 wake();
}
function wake(){if(renderer&&!frame&&!reduce.matches&&!document.hidden)frame=requestAnimationFrame(draw)}
function start(){if(!renderer)init();else wake()}
reduce.addEventListener('change',()=>{if(reduce.matches){for(const [img,target] of targets){target.canvas.remove();delete img.closest('.coast-scene')?.dataset.coastAnimated}targets.clear()}else start()});
// A newly visible sticky stage must wake even when its transition ends without scrolling.
const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))wake()}):null;
for(const scene of document.querySelectorAll('.coast-scene'))observer?.observe(scene);
addEventListener('scroll',wake,{passive:true});addEventListener('resize',wake,{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)start()});addEventListener('pageshow',start);
start();
