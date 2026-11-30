import {lens,focusForCrop} from './road-lens.mjs?v=C06b';
// A single textured triangle renders the original photograph, never synthetic scenery.
const VERT=`#version 300 es
out vec2 uv;
void main(){vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(q*2.-1.,0.,1.);uv=vec2(q.x,1.-q.y);}
`;
const FRAG=`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
uniform sampler2D photo;uniform vec2 crop,origin,focus;uniform float zoom,smear;
void main(){
 vec2 ray=clamp(uv,vec2(0.),vec2(1.))-focus;
 // A narrow forward shutter samples only real pixels. The image remains rigid.
 vec2 a=origin+(focus+ray/zoom)*crop;
 vec2 b=origin+(focus+ray/(zoom+smear*.5))*crop;
 vec2 c=origin+(focus+ray/(zoom+smear))*crop;
 color=texture(photo,a)*.64+texture(photo,b)*.24+texture(photo,c)*.12;
}
`;
function compile(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
export function createSpeedRenderer(canvas,img,stage){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'default'});
 if(!gl)throw Error('WebGL2 unavailable');
 const v=compile(gl,gl.VERTEX_SHADER,VERT),f=compile(gl,gl.FRAGMENT_SHADER,FRAG),program=gl.createProgram();
 gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.deleteShader(v);gl.deleteShader(f);gl.useProgram(program);
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 const u=Object.fromEntries(['photo','crop','origin','focus','zoom','smear'].map(k=>[k,gl.getUniformLocation(program,k)]));gl.uniform1i(u.photo,0);
 let allocations=0,draws=0;const touch=matchMedia('(pointer:coarse)').matches||innerWidth<=760;
 function prepare(){
  const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight),limit=touch?600000:1000000;
  const dpr=Math.min(devicePixelRatio||1,touch?1:1.15,Math.sqrt(limit/(w*h)));
  const cw=Math.max(1,Math.round(w*dpr)),ch=Math.max(1,Math.round(h*dpr));
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;allocations++}
  gl.viewport(0,0,cw,ch);gl.useProgram(program);
  const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight),cx=w/(img.naturalWidth*scale),cy=h/(img.naturalHeight*scale);
  // Match the DOM photograph's object-fit:cover and object-position:50% 65%.
  const ox=(1-cx)*.5,oy=(1-cy)*.65;
  gl.uniform2f(u.crop,cx,cy);gl.uniform2f(u.origin,ox,oy);
  // Source-photo road/rider focal point, mapped to the cover crop.
  const focus=focusForCrop(cx,cy,ox,oy);gl.uniform2f(u.focus,focus.x,focus.y);
  img.style.transformOrigin=(focus.x*100)+'% '+(focus.y*100)+'%';
 }
 function draw(p){if(gl.isContextLost())return false;const q=lens(p);gl.uniform1f(u.zoom,q.zoom);gl.uniform1f(u.smear,q.blur);gl.drawArrays(gl.TRIANGLES,0,3);draws++;return true}
 async function warm(){
  prepare();if(!draw(.5))return false;
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();if(!fence)return false;
  const start=performance.now();
  try{while(!gl.isContextLost()){const s=gl.clientWaitSync(fence,0,0);if(s===gl.ALREADY_SIGNALED||s===gl.CONDITION_SATISFIED)return true;if(s===gl.WAIT_FAILED||performance.now()-start>2500)return false;await new Promise(r=>setTimeout(r,16))}return false}finally{if(!gl.isContextLost())gl.deleteSync(fence)}
 }
 return {prepare,draw,warm,stats:()=>({allocations,draws}),dispose(){if(!gl.isContextLost()){gl.deleteTexture(tex);gl.deleteVertexArray(vao);gl.deleteProgram(program)}}}
}
