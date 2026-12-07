import {CAMERA,framing,wheelMesh} from './math.mjs';
import {GLAZES,validGlaze} from '../materials.mjs';
const vertex=`#version 300 es
precision highp float;
in vec3 position;in vec3 normal;
uniform vec2 halfSize;uniform float pitch;uniform float center;uniform float angle;
out vec3 n;out vec3 world;out vec3 local;
void main(){float ca=cos(angle),sa=sin(angle);mat3 r=mat3(ca,0.,-sa,0.,1.,0.,sa,0.,ca);world=r*position;local=position;n=r*normal;float c=cos(pitch),s=sin(pitch);vec3 p=world-vec3(0.,center,0.);gl_Position=vec4(p.x/halfSize.x,(p.y*c-p.z*s)/halfSize.y,-(p.y*s+p.z*c)/5.,1.);}
`;
const fragment=`#version 300 es
precision highp float;
in vec3 n;in vec3 world;in vec3 local;uniform int material;uniform vec3 glazeColor;uniform float glazeGloss;uniform float glazeTexture;out vec4 outColor;
void main(){vec3 N=normalize(n),L=normalize(vec3(-.65,.95,.8)),R=normalize(vec3(.7,.3,-.55)),V=normalize(vec3(0.,.29,1.));float d=max(dot(N,L),0.),rim=max(dot(N,R),0.),sp=pow(max(dot(N,normalize(L+V)),0.),28.);vec3 color;
if(material==0){float theta=atan(local.z,local.x);float rings=sin(local.y*165.+.6*sin(theta*5.));float grain=sin(theta*19.+local.y*11.)*sin(local.y*77.+theta*7.);vec3 clay=glazeColor*(1.+glazeTexture*(.025*rings+.018*grain));float gloss=pow(max(dot(N,normalize(L+V)),0.),mix(12.,64.,glazeGloss));color=clay*(.48+.64*d+.13*rim)+vec3(1.,.94,.86)*gloss*(.025+.48*glazeGloss);}
else{float r=length(local.xz);float grooves=.025*sin(r*88.);color=vec3(.37,.35,.31)*(.55+.6*d+.15*rim)+grooves+sp*.04;}
outColor=vec4(clamp(color,0.,1.),1.);}
`;
function compile(gl,type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw Error(msg);}return sh;}
export function createRenderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});if(!gl)throw Error('WebGL2 unavailable');
 const vs=compile(gl,gl.VERTEX_SHADER,vertex),fs=compile(gl,gl.FRAGMENT_SHADER,fragment),program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const attrs=['position','normal'].map(n=>gl.getAttribLocation(program,n)),u=Object.fromEntries(['halfSize','pitch','center','angle','material','glazeColor','glazeGloss','glazeTexture'].map(k=>[k,gl.getUniformLocation(program,k)]));
 function object(){const vao=gl.createVertexArray(),buffers=[gl.createBuffer(),gl.createBuffer(),gl.createBuffer()];gl.bindVertexArray(vao);for(let i=0;i<2;i++){gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i]);gl.enableVertexAttribArray(attrs[i]);gl.vertexAttribPointer(attrs[i],3,gl.FLOAT,false,0,0);}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers[2]);gl.bindVertexArray(null);return {vao,buffers,count:0};}
 const clay=object(),wheel=object();
 function upload(o,m,dynamic){gl.bindVertexArray(o.vao);for(let i=0;i<2;i++){gl.bindBuffer(gl.ARRAY_BUFFER,o.buffers[i]);gl.bufferData(gl.ARRAY_BUFFER,i===0?m.positions:m.normals,dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);}if(o.count!==m.indices.length){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.buffers[2]);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW);}o.count=m.indices.length;gl.bindVertexArray(null);}
 upload(wheel,wheelMesh(),false);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.clearColor(.88,.85,.79,1);
 return {upload(m){upload(clay,m,true);},draw(angle,glaze='clay'){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const dpr=Math.min(devicePixelRatio||1,1.75,Math.sqrt(1200000/(w*h)));const W=Math.max(1,Math.round(w*dpr)),H=Math.max(1,Math.round(h*dpr));if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);const {hx,hy}=framing(w,h);gl.uniform2f(u.halfSize,hx,hy);gl.uniform1f(u.pitch,CAMERA.pitch);gl.uniform1f(u.center,CAMERA.center);const finish=GLAZES[validGlaze(glaze)];gl.uniform3fv(u.glazeColor,finish.rgb);gl.uniform1f(u.glazeGloss,finish.gloss);gl.uniform1f(u.glazeTexture,finish.texture);for(const [o,mat] of [[wheel,1],[clay,0]]){gl.uniform1f(u.angle,angle);gl.uniform1i(u.material,mat);gl.bindVertexArray(o.vao);gl.drawElements(gl.TRIANGLES,o.count,gl.UNSIGNED_INT,0);}gl.bindVertexArray(null);},dispose(){for(const o of [clay,wheel]){for(const b of o.buffers)gl.deleteBuffer(b);gl.deleteVertexArray(o.vao);}gl.deleteProgram(program);}};
}
