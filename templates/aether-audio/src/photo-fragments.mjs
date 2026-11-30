// Textured fragments of the real photograph. No generated product geometry.
import {seed} from './clock.mjs?v=A05b';
const VERT=`#version 300 es
precision highp float;
layout(location=0) in vec2 aCorner;
layout(location=1) in vec4 aTile;
layout(location=2) in vec3 aSeed;
uniform vec2 uViewport,uCenter,uSize;
uniform float uAngle,uProgress;
out vec2 vUV;
out float vAlpha;
out float vRelease;
void main(){
 vec2 c=(aTile.xy+aTile.zw)*.5;
 vec2 span=aTile.zw-aTile.xy;
 float rank=.06+.20*c.x+.10*aSeed.x;
 float release=smoothstep(rank,rank+.20,uProgress);
 float wind=smoothstep(.63+.07*aSeed.y,.96,uProgress);
 float drift=smoothstep(.24,.68,uProgress);
 float driftX=(aSeed.x-.35)*(.22*release+.13*drift);
 float driftY=(aSeed.y-.5)*(.33*release+.12*drift);
 float curl=sin(release*3.14159265)*(.04+.055*aSeed.z);
 float shrink=1.-.18*release;
 vec2 local=(c-.5)*uSize+aCorner*span*uSize*shrink;
 float cs=cos(uAngle),sn=sin(uAngle);
 vec2 rotated=vec2(cs*local.x-sn*local.y,sn*local.x+cs*local.y);
 vec2 pos=uCenter+rotated+vec2((driftX+curl)*uSize.x,(driftY+curl*sin(aSeed.z*23.))*uSize.y);
 pos.x+=wind*(uViewport.x+uSize.x)*(1.15+.38*aSeed.z);
 pos.y+=wind*(aSeed.y-.5)*uSize.y*.55;
 gl_Position=vec4(pos.x/uViewport.x*2.-1.,1.-pos.y/uViewport.y*2.,0.,1.);
 vUV=mix(aTile.xy,aTile.zw,aCorner+.5);
 vAlpha=1.-smoothstep(.88,.99,uProgress);vRelease=release;
}`;
const FRAG=`#version 300 es
precision highp float;
in vec2 vUV;
in float vAlpha;
in float vRelease;
uniform sampler2D uPhoto;
out vec4 color;
void main(){vec4 tex=texture(uPhoto,vUV);float a=tex.a*vAlpha;color=vec4(tex.rgb*mix(1.,.71,vRelease)*a,a);}`;
function shader(gl,type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
export function createRenderer(canvas,img){
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'default'});
 if(!gl)throw Error('WebGL2 unavailable');
 const vs=shader(gl,gl.VERTEX_SHADER,VERT),fs=shader(gl,gl.FRAGMENT_SHADER,FRAG),program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.deleteShader(vs);gl.deleteShader(fs);gl.useProgram(program);
 const w=img.naturalWidth,h=img.naturalHeight;
 // Fixed source grid across resize/orientation: never reseed during animation.
 // A 6px desktop / 8px touch tile preserves real image texture within each fragment.
 const mobile=innerWidth<=760||matchMedia('(pointer:coarse)').matches;
 const step=mobile?8:6,cols=Math.ceil(w/step),rows=Math.ceil(h/step);
 const sample=document.createElement('canvas');sample.width=cols;sample.height=rows;
 const ctx=sample.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,cols,rows);const pixels=ctx.getImageData(0,0,cols,rows).data;
 const data=[];for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=y*cols+x;if(pixels[i*4+3]===0)continue;data.push(x/cols,y/rows,(x+1)/cols,(y+1)/rows,seed(i),seed(i+9271),seed(i+3821))}
 const count=data.length/7;if(count<100)throw Error('Photo sampling failed');
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const corners=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,corners);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-.5,-.5,.5,-.5,-.5,.5,-.5,.5,.5,-.5,.5,.5]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const tiles=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,tiles);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,0);gl.vertexAttribDivisor(1,1);
 gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,3,gl.FLOAT,false,28,16);gl.vertexAttribDivisor(2,1);
 const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 const u=Object.fromEntries(['uViewport','uCenter','uSize','uAngle','uProgress','uPhoto'].map(n=>[n,gl.getUniformLocation(program,n)]));gl.uniform1i(u.uPhoto,0);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
 let vw=0,vh=0,allocations=0,draws=0;
 function prepare(){
  const width=innerWidth,height=innerHeight;
  const limit=mobile?650000:1100000,dpr=Math.min(devicePixelRatio||1,mobile?1.15:1.25,Math.sqrt(limit/Math.max(1,width*height)));
  const cw=Math.max(1,Math.round(width*dpr)),ch=Math.max(1,Math.round(height*dpr));
  vw=width;vh=height;
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;allocations++}
  gl.viewport(0,0,cw,ch);
 }
 function clear(){if(!gl.isContextLost())gl.clear(gl.COLOR_BUFFER_BIT)}
 function draw(pose,progress){
  if(gl.isContextLost())return false;
  clear();gl.useProgram(program);gl.bindVertexArray(vao);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.uniform2f(u.uViewport,vw,vh);gl.uniform2f(u.uCenter,pose.x,pose.y);gl.uniform2f(u.uSize,pose.w,pose.w*h/w);gl.uniform1f(u.uAngle,pose.angle*Math.PI/180);gl.uniform1f(u.uProgress,progress);gl.drawArraysInstanced(gl.TRIANGLES,0,6,count);draws++;return true;
 }
 // Exercise the exact shader, texture, blend and default framebuffer before the trigger.
 // Poll the GPU fence asynchronously, never gl.finish or readPixels on the live path.
 async function warm(pose){
  prepare();if(!draw(pose,.38))return false;
  clear();
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
  if(!fence)return false;
  const start=performance.now();
  try{while(!gl.isContextLost()){
   const status=gl.clientWaitSync(fence,0,0);
   if(status===gl.ALREADY_SIGNALED||status===gl.CONDITION_SATISFIED)return true;
   if(status===gl.WAIT_FAILED||performance.now()-start>2500)return false;
   await new Promise(resolve=>setTimeout(resolve,16));
  }return false}finally{if(!gl.isContextLost())gl.deleteSync(fence)}
 }
 prepare();
 return {draw,prepare,clear,warm,count,stats:()=>({allocations,draws,width:canvas.width,height:canvas.height}),dispose(){if(!gl.isContextLost()){gl.deleteBuffer(corners);gl.deleteBuffer(tiles);gl.deleteVertexArray(vao);gl.deleteTexture(texture);gl.deleteProgram(program)}}};
}
