// Cefalù. Coordinates are in screen heights, +Y down, +Z towards the lens.
// The glass sheet, beads and distant surface share one camera and light.
function makeSea(coast,reduced,render=false){
  const canvas=coast.querySelector('canvas'), shore=coast.querySelector('img')
  const glass=document.querySelector('.served')||document.querySelector('.glass'), header=document.querySelector('.screen header')
  const macro=document.querySelector('#r04b-macro')
  const glsl=`
    precision highp float;
    uniform vec2 size;
    uniform float T, clock;
    uniform vec3 gate;
    uniform sampler2D landscape, product, grains, opening;
    const float tau=6.28318531;
    const vec3 sun=vec3(1.,.855,.624);
    const vec3 paper=vec3(1.,.98,.88);
    float S(float a,float b,float x){float f=clamp((x-a)/(b-a),0.,1.);return f*f*(3.-2.*f);}
    float sq(float x){return x*x;}
    float spot(float x){return exp(-x*x);}
    float hash(float x){return fract(sin(x*73.12+1.721)*16759.431);}
    vec4 field(vec2 p){return texture(grains,p/256.)-.5;}
    // One continuous optical camera gate. The first sample is exactly the
    // viewport-resampled held plate. Approach the registered mean meniscus
    // with a gradually enlarging focal plane.
    const vec2 footUV=vec2(0.500000000,0.881801490);
    const vec2 levelUV=vec2(0.500000000,0.263290917);
    vec3 approach(vec2 st){
      float travel=S(.08,1.28,T);
      float zoom=exp(2.62*travel);
      // The focus moves slightly below the mean meniscus, into the
      // orange liquid rather than directly toward the protruding ice.
      vec2 aimUV=levelUV+vec2(0.,.064*travel);
      vec2 aim=gate.xy+(aimUV-footUV)*gate.z*vec2(size.y/size.x,1.);
      vec2 focal=mix(aim,vec2(.5,.50),travel);
      vec2 q=aim+(st-focal)/zoom;
      if(T<=.08)return texture(opening,st).rgb;
      vec2 uv=footUV+(q-gate.xy)*vec2(size.x/size.y,1.)/gate.z;
      float margin=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
      vec3 detail=mix(vec3(97.,14.,19.)/255.,texture(product,clamp(uv,0.,1.)).rgb,S(0.,mix(.06,.18,S(.08,.55,T)),margin));
      // Same scene and coordinates, differing only in sample resolution.
      // The held image remains authoritative until the lens starts moving.
      return mix(texture(opening,clamp(q,0.,1.)).rgb,detail,S(.08,.44,T));
    }
  `
  const quad=`
    void main(){
      vec2 a=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));
      gl_Position=vec4(2.*a-1.,0.,1.);
    }`
  const ocean=`
    out vec4 pixel;
    // Surface first, then tilt up. During the crossing the entire lens
    // looks down into the water in the photograph, below the harbour wall.
    vec3 coastView(vec2 st){
      float rise=S(2.58,5.18,T);
      float push=1.-rise;
      float aspect=size.x/size.y;
      float scale=mix(.258,1./max(1.018,aspect*.668),rise);
      float settle=push*.005*sin(4.1*T+.4);
      vec2 uv=vec2(.5+.044*S(1.56,.49,aspect)+.0015*sin(.31*clock)-.064*push,
                   mix(.826,.618,rise)+settle)
           +vec2((st.x-.5)*aspect*.6525,st.y-.506-.0011*sin(clock*1.44))*scale;
      // Hold the original coastline and the swimmers steady. Advance
      // through progressively larger ripples towards the camera.
      float d=uv.y-.616;
      float depth=S(.018,.134,d);
      uv.y-=.141*S(.733,1.125,uv.y)*rise;
      uv=clamp(uv,vec2(.008,.005),vec2(.989,.981));
      vec3 c;
      if(d>.018){
        float t=clock;
        float z=1./(.079+d);
        vec2 p=vec2((uv.x-.5)*z,-z);
        vec4 a=field(p*vec2(3.4,8.2)+vec2(-.23,-.8)*t);
        vec4 b=field(p*vec2(7.7,18.)+vec2(.37,-1.14)*t+a.xy*.73);
        vec4 h=field(p*vec2(14.,36.)+vec2(-.64,.73)*t+.48*b.wz);
        float swell=.57*sin(11.*p.y+1.54*t+1.58*p.x+1.81*a.y)
                   +.32*sin(23.*p.y+1.9*t-4.*p.x+2.6*b.w);
        float capillary=b.y+.37*h.y+.27*sin(36.*p.y-3.2*t+6.45*p.x+2.3*a.w);
        float pulse=depth*(.47+.56*S(.04,.32,d))*(1.+.79*push);
        vec2 delta=vec2(.0028*(a.z+b.x+.45*h.x),.0038*(swell+.53*a.x+.39*capillary))*pulse;
        vec2 q=uv+delta;
        // Retain the scanned silver and amber highlights. Shift them by
        // the local slope instead of covering them with a second ocean.
        c=texture(landscape,q).rgb;
        vec3 reflected=texture(landscape,q+vec2(.0008,.0018)*capillary*pulse).rgb;
        c=mix(c,reflected,.29*depth);
        float bright=S(.17,.61,dot(c,vec3(.34,.52,.14)));
        c*=1.+pulse*(.13*capillary+.098*a.x+.05*swell);
        c+=sun*bright*pulse*(.13*S(.39,.89,capillary+.42*a.y)+.095*spot((swell-.51)*6.));
        c+=vec3(.002,.021,.025)*depth*(1.-bright);
      }else c=texture(landscape,uv).rgb;
      vec3 warm=c*vec3(1.035,1.012,.985)+vec3(.010,.002,.001);
      vec3 cool=c*vec3(.985,1.035,1.025)+vec3(.002,.006,.006);
      c=mix(cool,warm,S(.04,.50,c.r+.15*(c.r-c.b)));
      return c*(1.-.18*dot(st-.5,st-.5));
    }
    // Image-calibrated underwater approximation: transport through a
    // continuous surface, restrained suspended light, optical attenuation.
    // The measured source colors are display-space photographic values.
    const vec3 waterDark=vec3(0.0431373,0.0901961,0.1137255);
    const vec3 waterMid=vec3(0.1019608,0.1176471,0.1372549);
    const vec3 waterHighlight=vec3(0.3843137,0.3450980,0.2705882);
    const float lightX=0.4440590;
    vec3 below(vec2 st){
      float aspect=size.x/size.y;
      vec2 p=(st-vec2(lightX,-.18))*vec2(aspect,1.);
      float rise=S(2.05,3.12,T);
      // Camera approaches the water surface; angular illumination and
      // distance vary smoothly instead of independently scrolling noise.
      float distance=length(vec2(p.x*.72,p.y+.20));
      float depth=mix(1.55,.27,rise)+.61*max(0.,st.y-.12);
      vec3 deep=waterDark*vec3(.58,.90,1.10);
      vec3 shallow=waterMid*vec3(.88,1.12,1.15);
      float light=exp(-1.8*distance*distance);
      vec2 plane=vec2((st.x-.5)*aspect,st.y)*mix(1.12,2.25,rise);
      float w1=sin(15.*plane.x+18.*plane.y-2.4*T);
      float w2=sin(-13.*plane.x+24.*plane.y-1.7*T);
      float w3=sin(32.*plane.x+11.*plane.y+2.2*T);
      float ripple=.52*w1+.31*w2+.17*w3;
      vec2 grad=vec2(7.8*cos(15.*plane.x+18.*plane.y-2.4*T)-4.03*cos(-13.*plane.x+24.*plane.y-1.7*T)+5.44*cos(32.*plane.x+11.*plane.y+2.2*T),
          9.36*cos(15.*plane.x+18.*plane.y-2.4*T)+7.44*cos(-13.*plane.x+24.*plane.y-1.7*T)+1.87*cos(32.*plane.x+11.*plane.y+2.2*T));
      vec3 n=normalize(vec3(-.013*grad.x,-.013*grad.y,1.));
      vec3 ray=normalize(vec3(p.x*.53,p.y*.53,-1.));
      vec3 rr=refract(ray,n,1.333);
      float fres=.020+.98*pow(1.-abs(dot(-ray,n)),5.);
      // Sample the real water reflections, not a second unrelated image.
      vec2 uv=vec2(lightX+.27*plane.x,.805+.12*plane.y)+.027*rr.xy;
      vec3 through=textureLod(landscape,clamp(uv,vec2(.04,.66),vec2(.96,.97)),mix(3.2,1.6,rise)).rgb;
      float trans=exp(-depth*(.58+.21*distance));
      vec3 c=mix(deep,shallow,.33+.43*light);
      c=mix(c,through*vec3(.79,1.04,1.10),trans*(.56+.26*(1.-fres)));
      float caustic=pow(max(0.,.5+.5*(w1*w2)),6.);
      c+=waterHighlight*caustic*light*trans*.10;
      c+=waterHighlight*light*.095*exp(-depth*.64);
      c*=1.-.15*dot(st-.5,st-.5);
      // A few coherent buoyant bubbles, not tiled luminous particles.
      for(int i=0;i<9;i++){
        float j=float(i)+1.;
        float birth=1.68+.055*j;
        float age=T-birth;
        vec2 pos=vec2(.5+(hash(j*9.2)-.5)*.82,.95-age*(.37+.14*hash(j*3.7)));
        pos.x+=.013*sin(age*4.+j);
        float r=.004+.009*hash(j*6.1);
        vec2 q=(st-pos)*vec2(aspect,1.)/r;
        float d=length(q);
        float life=S(0.,.12,age)*(1.-S(2.72,3.08,T));
        float ring=spot((d-.83)*8.)*.18;
        c+=waterHighlight*(ring+spot(length(q-vec2(-.30,-.38))*6.)*.29)*life*S(1.2,.87,d);
      }
      return c;
    }

    void main(){
      vec2 st=vec2(gl_FragCoord.x/size.x,1.-gl_FragCoord.y/size.y);
      // Approach into the filled glass first. The optical interface is
      // warm on both sides at contact, so the liquid does not act as a
      // blue screen wipe. A signed near-plane distance controls refraction
      // and subsequent optical depth, rather than a detached crown mesh.
      if(T<2.29){
        if(T<=.08){pixel=vec4(texture(opening,st).rgb,1.);return;}
        float aspect=size.x/size.y;
        float x=(st.x-.5)*aspect;
        float advance=S(1.10,1.92,T);
        float lensHeight=mix(1.18,-.25,advance);
        float wave=.016*sin(5.6*x-3.1*T)+.008*sin(11.*x+2.5*T)+.003*sin(19.*x-1.8*T);
        float slope=.016*5.6*cos(5.6*x-3.1*T)+.008*11.*cos(11.*x+2.5*T)+.003*19.*cos(19.*x-1.8*T);
        float signedDepth=st.y-lensHeight-wave;
        float wet=S(-.018,.018,signedDepth);
        float band=exp(-sq(signedDepth/.043));
        vec3 n=normalize(vec3(-slope,-1.,.38));
        vec3 incoming=normalize(vec3(x*.43,(st.y-.5)*.43,-1.));
        vec3 transmitted=refract(incoming,n,1./1.333);
        vec2 bend=(transmitted.xy-incoming.xy)*vec2(1./aspect,1.);
        vec3 air=approach(st+.038*bend*band);
        vec3 sea=below(st+.055*bend*band);
        float depth=max(0.,signedDepth);
        float submerged=S(1.87,2.28,T);
        // Light from the original glass is refracted into the liquid;
        // its spatial detail attenuates as the optical path length grows.
        vec3 behind=approach(st+.08*bend*(.25+.75*band));
        float path=depth*2.2+8.*submerged;
        float trans=exp(-1.75*path)*(1.-submerged);
        vec3 amberSea=sea*vec3(1.68,.62,.22)+vec3(.115,.036,.006);
        vec3 volume=mix(amberSea,sea,submerged);
        vec3 liquid=behind*trans+volume*(1.-trans);
        float fres=.020+.98*pow(1.-abs(dot(-incoming,n)),5.);
        liquid=mix(liquid,air,.10*fres*band*(1.-submerged));
        vec3 c=mix(air,liquid,wet);
        c+=sun*.045*band*S(1.10,1.30,T)*(1.-S(1.77,1.92,T));
        pixel=vec4(c,1.);
        return;
      }
      if(T>=3.12){pixel=vec4(coastView(st),1.);return;}
      if(T<=2.29){pixel=vec4(below(st),1.);return;}
      // The lens crosses a shallow, choppy surface. Refract over just
      // the wet edge and lose the waterline before land enters frame.
      float x=(st.x-.5)*size.x/size.y;
      float crossTime=S(2.29,3.12,T);
      float lift=mix(-.29,1.29,crossTime);
      vec4 wave=field(vec2(6.5*x-1.12*T,3.17*T));
      vec4 fine=field(vec2(29.*x+2.41*T,5.3*T)+wave.xy*.85);
      float level=.032*sin(5.6*x+T*3.12)+.012*sin(12.2*x-2.8*T)+.004*sin(22.*x-4.04*T);
      float y=st.y-lift-level-.014*wave.x-.005*fine.y;
      vec3 c;
      if(y<-.078)c=coastView(st);
      else if(y>.16)c=below(st);
      else{
        float bend=spot((y-.011)*22.);
        vec2 lens=st+vec2(.048*wave.y+.012*fine.x,.035+.038*wave.w-.033*sin(54.*y+wave.z))*bend;
        vec3 air=coastView(lens);
        vec3 wet=below(st+vec2(.021*wave.x,.13)*bend);
        c=mix(air,wet,S(-.009,.092,y+.012*wave.y));
        c*=1.-.34*spot((y-.008)*102.);
        c+=air*(.29+.28*fine.w)*spot((y+.016)*83.);
        c+=waterHighlight*(.045+.11*S(-.23,.42,wave.x+fine.x))*spot((y+.005)*108.);
      }
      pixel=vec4(c,1.);
    }
  `
  // Software-only GPUs use a fixed-step render of this very same shot.
  // A photographic view remains available if neither decoder is usable.
  const mode=new URLSearchParams(location.search).get('sea')
  const film=coast.querySelector('video')
  let recorded=false,bad=false,tall=false,track='',previous=0,held=0,ending=0
  let gl,ready=false,failed=false,ongoing=false,live=0,raf=0,last=0,gate,seconds=0
  let bg,splash,particles,vao,count,quality=1,slow=0
  const theme=document.querySelector('meta[name="theme-color"]')
  function compile(v,f){
    const program=gl.createProgram()
    for(const [type,text] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,'#version 300 es\n'+glsl+text)
      gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program,shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const loc=name=>gl.getUniformLocation(program,name)
    for(const [i,n] of ['landscape','product','grains','opening'].entries())gl.uniform1i(loc(n),i)
    return {program,t:loc('T'),clock:loc('clock'),gate:loc('gate'),size:loc('size')}
  }
  function texture(slot,input,repeat=false){
    const target=gl.TEXTURE_2D
    gl.activeTexture(gl.TEXTURE0+slot)
    gl.bindTexture(target,gl.createTexture())
    for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(target,param,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE)
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,repeat?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR)
    if(repeat)gl.texImage2D(target,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,input)
    else{
      gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,input)
      gl.generateMipmap(target)
    }
  }
  function init(){
    if(ready||failed||reduced.matches)return
    if(mode==='film'&&!render){failed=true;return}
    if(!shore.naturalWidth||!glass.naturalWidth||!macro?.naturalWidth)return
    try{
      gl=canvas.getContext('webgl2',{alpha:false,antialias:false,stencil:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:!render&&mode!=='live'})
      if(!gl){failed=true;return}
      if(!render&&mode!=='live'){
        const info=gl.getExtension('WEBGL_debug_renderer_info')
        if(info&&/SwiftShader|llvmpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))){
          failed=true
          return
        }
      }
      bg=compile(quad,ocean)
      texture(0,shore)
      texture(1,macro&&macro.naturalWidth?macro:glass)
      const random=new Uint8Array(256*256*4)
      let seed=1107
      for(let n=0;n<random.length;n++){
        seed=(Math.imul(1664525,seed)+1013904223)>>>0
        random[n]=seed>>>24
      }
      texture(2,random,true)
      ready=true
    }catch(e){
      failed=true
      console.warn('Cefalù • photographic fallback',e.message)
    }
  }
  function preload(){
    if(ready||render||reduced.matches||!film)return
    const portrait=innerWidth<innerHeight*.88
    const base=portrait?'swell-tall-r05b':'swell-wide-r05b'
    const h264=film.canPlayType('video/mp4; codecs="avc1.640028"')
    const vp9=film.canPlayType('video/webm; codecs="vp9"')
    const codec=h264?'mp4':vp9?'webm':null
    if(!codec){bad=true;return}
    const src=base+'.'+codec+'?v=2'
    if(track===src)return
    tall=portrait
    track=src
    bad=false
    film.muted=film.defaultMuted=film.playsInline=true
    film.src=track
    film.preload='auto'
    film.load()
  }
  function warm(){
    if(reduced.matches||ready||ongoing)return
    const prepare=()=>{
      if(ongoing)return
      init()
      if(failed)preload()
    }
    if('requestIdleCallback' in window)requestIdleCallback(prepare,{timeout:950})
    else setTimeout(prepare,120)
  }
  function placeFilm(){
    const w=coast.clientWidth,h=coast.clientHeight
    const q=window.ARANCIA_R05B_FILM_GATES?.[tall?'tall':'wide']
    if(!q)return
    const aspect=q.width/q.height
    const fill=Math.max(h,w/aspect)
    // At t=0 exactly align source plate scale and foot; by full
    // submersion, the film fills the viewport and is centered.
    const k=ease(.68,1.89,seconds)
    const startHeight=gate.size/q.size*q.height
    const filmHeight=mix(startHeight,fill,k)
    const filmWidth=filmHeight*aspect
    const x=mix(gate.x-q.x/q.width*filmWidth,(w-filmWidth)*.5,k)
    const y=mix(gate.y-q.y/q.height*filmHeight,(h-filmHeight)*.5,k)
    film.style.width=aspect*h+'px'
    film.style.height=h+'px'
    film.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+filmHeight/h+')'
  }
  function playFilm(){
    if(!film||bad)return
    try{film.play()?.catch(e=>{if(e.name!=='AbortError'&&recorded){console.warn('Sea film play failed',e.name,e.message);bad=true}})}catch(e){console.warn('Sea film play failed',e.message);bad=true}
  }
  if(film)film.addEventListener('error',()=>{console.warn('Sea film decode failed',film.error?.code,film.error?.message,film.currentSrc);bad=true})
  let openingTexture;
  const openingPlate=document.createElement('canvas'),openingLayer=document.createElement('canvas');
  function registerOpening(){
    if(!ready)return;
    const w=canvas.width,h=canvas.height,sx=w/coast.clientWidth,sy=h/coast.clientHeight;
    openingPlate.width=openingLayer.width=w;
    openingPlate.height=openingLayer.height=h;
    const ctx=openingPlate.getContext('2d'),layer=openingLayer.getContext('2d');
    const left=(gate.x-0.500000000*gate.size)*sx,top=(gate.y-0.881801490*gate.size)*sy;
    const width=gate.size*sx,height=gate.size*sy;
    layer.drawImage(glass,left,top,width,height);
    layer.globalCompositeOperation='destination-in';
    for(const horizontal of [true,false]){
      const grad=horizontal?layer.createLinearGradient(left,0,left+width,0):layer.createLinearGradient(0,top,0,top+height);
      grad.addColorStop(0,'transparent');grad.addColorStop(.06,'black');grad.addColorStop(.94,'black');grad.addColorStop(1,'transparent');
      layer.fillStyle=grad;layer.fillRect(0,0,w,h);
    }
    ctx.fillStyle='#610e13';ctx.fillRect(0,0,w,h);ctx.drawImage(openingLayer,0,0);
    gl.activeTexture(gl.TEXTURE3);
    if(!openingTexture)openingTexture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,openingTexture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,openingPlate);
  }
  function resize(box){
    gate=box
    if(!ongoing)return
    if(recorded){placeFilm();return}
    const w=coast.clientWidth,h=coast.clientHeight
    const d=Math.min(1.85,devicePixelRatio,Math.sqrt(1950000/(w*h)))*quality
    canvas.width=Math.round(w*d)
    canvas.height=Math.round(h*d)
    if(ready){gl.viewport(0,0,canvas.width,canvas.height);registerOpening()}
    paint()
  }
  function ease(a,b,t){
    const k=Math.min(1,Math.max(0,(t-a)/(b-a)))
    return k*k*(3-2*k)
  }
  const mix=(a,b,t)=>a+(b-a)*t
  function paint(){
    if(!ready||!ongoing||reduced.matches)return
    const {width:w,height:h}=canvas
    const k=ease(.31,1.17,seconds)
    const x=gate.x/coast.clientWidth
    const y=gate.y/coast.clientHeight
    const s=gate.size/coast.clientHeight
    const use=p=>{
      gl.useProgram(p.program)
      gl.uniform1f(p.t,seconds)
      gl.uniform1f(p.clock,live)
      gl.uniform2f(p.size,w,h)
      gl.uniform3f(p.gate,x,y,s)
    }
    gl.disable(gl.BLEND)
    gl.disable(gl.DEPTH_TEST)
    use(bg)
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  }
  function begin(box){
    cancelAnimationFrame(raf)
    ongoing=true
    last=live=seconds=0
    init()
    previous=held=ending=slow=0
    recorded=false
    if(!ready&&film&&!reduced.matches){
      preload()
      if(!bad){
        recorded=true
        film.hidden=false
        if(film.readyState>0)film.currentTime=0
        playFilm()
      }
    }
    if(film)film.hidden=!recorded
    if(!render)shore.style.visibility=recorded?'hidden':''
    coast.style.opacity=0
    coast.style.setProperty('--text',0)
    canvas.hidden=!ready||reduced.matches
    resize(box)
  }
  const duration=6.46
  function frame(time){
    if(recorded){
      const dt=time-previous
      previous=time
      const shown=film.currentTime
      held=shown>seconds?0:held+Math.max(0,dt)
      if(film.ended||shown>=5.34){
        ending+=dt
        time=5.375+ending
      }else if(bad||held>8){
        film.pause()
        film.hidden=true
        shore.style.visibility=''
        recorded=false
        time=0
        previous+=.01
      }else time=shown
      seconds=time
      if(recorded&&seconds<1.90)placeFilm()
    }
    if(!ready&&!recorded&&previous>0)time=Math.max(0,time-previous)
    // If several draws run long, reduce the pixel load once during the
    // underwater shot. Keep the type in the DOM at full resolution.
    let adjust=false
    if(ready&&!render&&quality===1&&time>.3&&time<3.8){
      slow=time-seconds>.038?slow+1:Math.max(0,slow-1)
      if(slow>=6){quality=.74;adjust=true}
    }
    seconds=live=time
    const motion=ready||recorded
    const start=motion?ease(0,.20,time):ease(.18,1.82,time)
    coast.style.opacity=start
    // Leave a beat after the camera has cleared the sea before the type.
    const show=ease(motion?5.38:1.96,motion?6.41:2.91,time)
    header.style.opacity=Math.max(1-ease(.03,.6,time),show)
    header.inert=time>.4
    coast.style.setProperty('--text',show)
    if(time>=1.55)theme.content='#103647'
    if(adjust)resize(gate)
    else paint()
    return time>=(motion?duration:2.96)
  }
  function stillMoving(now){
    if(!ready||!ongoing||reduced.matches||document.hidden)return
    if(!last||now-last>=32){
      if(last)live+=Math.min(.125,(now-last)/1000)
      last=now
      paint()
    }
    raf=requestAnimationFrame(stillMoving)
  }
  function restore(){
    header.style.opacity=''
    header.inert=false
  }
  function complete(){
    restore()
    if(reduced.matches&&film){
      recorded=false
      film.pause()
      film.hidden=true
      shore.style.visibility=''
    }
    seconds=live=duration
    coast.style.opacity=1
    coast.style.setProperty('--text',1)
    canvas.hidden=!ready||reduced.matches
    cancelAnimationFrame(raf)
    stillMoving(performance.now())
  }
  function stop(){
    restore()
    cancelAnimationFrame(raf)
    ongoing=false
    if(film)film.pause()
    recorded=false
    last=0
  }
  document.addEventListener('visibilitychange',()=>{
    if(recorded&&ongoing&&seconds<5.34){
      if(document.hidden)film.pause()
      else playFilm()
    }
    if(!document.hidden&&seconds>=duration&&ongoing){
      cancelAnimationFrame(raf)
      last=0
      stillMoving(performance.now())
    }
  })
  canvas.addEventListener('webglcontextlost',()=>{
    ready=false
    failed=true
    canvas.hidden=true
    if(!render)shore.style.visibility=''
  })
  return {warm,begin,frame,complete,stop,resize}
}
