// Cefalù. Coordinates are in screen heights, +Y down, +Z towards the lens.
// The glass sheet, beads and distant surface share one camera and light.
function makeSea(coast,reduced,render=false){
  const canvas=coast.querySelector('canvas'), shore=coast.querySelector('img')
  const can=document.querySelector('.cold'), header=document.querySelector('.screen header')
  const glsl=`
    precision highp float;
    uniform vec2 size;
    uniform float T, clock;
    uniform vec3 gate;
    uniform sampler2D landscape, product, grains;
    const float tau=6.28318531;
    const vec3 sun=vec3(1.,.855,.624);
    const vec3 paper=vec3(1.,.98,.88);
    float S(float a,float b,float x){float f=clamp((x-a)/(b-a),0.,1.);return f*f*(3.-2.*f);}
    float sq(float x){return x*x;}
    float spot(float x){return exp(-x*x);}
    float hash(float x){return fract(sin(x*73.12+1.721)*16759.431);}
    vec4 field(vec2 p){return texture(grains,p/256.)-.5;}
    vec3 label(vec2 st){
      vec2 uv=(st-gate.xy)*vec2(size.x/size.y,1.)/gate.z+vec2(.5,.83456);
      vec3 red=vec3(.38,.055,.075);
      return mix(red,texture(product,uv).rgb,S(.5,.44,max(abs(uv.x-.5),abs(uv.y-.5))));
    }
    vec2 project(vec3 p){
      float zoom=1./max(.16,1.-p.z*.92);
      return gate.xy+vec2(p.x*size.y/size.x,p.y+p.z*.185)*zoom;
    }
  `
  const quad=`
    void main(){
      vec2 a=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));
      gl_Position=vec4(2.*a-1.,0.,1.);
    }`
  const ocean=`
    out vec4 pixel;
    // Ray direction through the water plane determines the scale and speed
    // of the capillary waves. Projected texture detail fades at the horizon.
    vec3 coastView(vec2 st){
      float travel=S(2.26,5.18,T);
      float aspect=size.x/size.y;
      float focal=max(1.018,aspect*.668)*mix(1.28,1.,travel);
      float tide=.506-.29*(1.-travel)+.0018*sin(clock*1.44);
      vec2 uv=vec2(.5+.044*S(1.56,.49,aspect),.618)
        +vec2((st.x-.5)*aspect*.6525,st.y-tide)/focal;
      uv.x+=.004*sin(.31*clock)+.033*(1.-travel);
      vec3 town=texture(landscape,vec2(clamp(uv.x,.008,.989),max(uv.y,.005))).rgb;
      float d=uv.y-.616;
      vec3 c=town;
      if(d>0.){
        float z=1./(.115+d);
        vec2 p=vec2((uv.x-.5)*z,-z);
        float t=clock;
        vec4 a=field(p*vec2(4.,8.)+vec2(.23,.83)*t);
        vec4 b=field(p*vec2(9.,19.)+vec2(-.67,1.42)*t+.48*a.xy);
        vec4 r=field(p*vec2(21.,44.)+vec2(.45,1.34)*t+.6*b.xy);
        float h1=dot(a,vec4(1.,.63,.44,.48))+.37*sin(p.y*18.+p.x*4.+2.3*t+2.*a.x);
        float h2=b.x+.75*b.y+.24*sin(38.*p.y-8.*p.x+3.1*t+b.z*3.);
        float slope=h1+.54*h2+.39*r.z;
        float surf=S(.019,.097,d);
        vec2 shift=vec2(.0045*(a.w+b.z+.3*r.x),.014*slope)*surf;
        float v=uv.y-.118*S(.74,1.155,uv.y);
        vec2 seaUV=vec2(uv.x,min(.974,v))+shift;
        vec3 filmed=texture(landscape,seaUV).rgb;
        // Sample sky and the actual sunlit facades along the reflection ray.
        float reflection=.57-.51*abs(slope-.085);
        vec3 bounced=texture(landscape,vec2(uv.x+.041*(a.y+b.w),max(.035,reflection))).rgb;
        vec3 deep=vec3(.002,.17,.22);
        vec3 sea=mix(deep,bounced*vec3(.78,.87,1.02),.18+.36*S(-.65,.8,slope));
        sea=mix(filmed,sea,.33+.41*S(.072,.46,d));
        float spark=spot((slope+.13*r.w-.97)*6.)*S(-.18,.48,b.z+r.y)*S(.025,.09,d);
        sea+=spark*sun*(.08+.86*spot((uv.x-.45)*5.1));
        c=mix(town,sea,surf);
      }
      vec3 warm=c*vec3(1.12,1.035,.93)+vec3(.046,.004,.002);
      vec3 cool=c*vec3(.93,1.2,1.03)+vec3(.012,.029,.032);
      c=mix(cool,warm,S(.04,.5,c.r+.15*(c.r-c.b)));
      c*=1.-.18*dot(st-.5,st-.5);
      return c;
    }
    vec3 below(vec2 st){
      vec2 p=(st-vec2(.37,-.39))*vec2(size.x/size.y,1.);
      float a=atan(p.x,p.y);
      float depth=length(p);
      vec4 silk=field(vec2(8.*a+T*.4,depth*.43-T*.91));
      vec4 fine=field(vec2(33.*a+T*.66,depth*.71+T*.4));
      float rays=.36+silk.x*.32+fine.y*.19+.14*field(vec2(a*93.+T*.66,T*.39)).x;
      vec4 mist=field(vec2(p.x*3.,p.y*4.-T*.65));
      rays+=mist.z*.19+.08*field(14.*p+mist.xy+T*.23).g;
      float gleam=spot(a*1.7)*exp(-1.75*(depth-.4));
      vec3 c=mix(vec3(.003,.097,.162),vec3(.045,.50,.60),rays*.86+gleam*.78);
      c+=sun*gleam*(.27+.73*rays);
      vec2 q=p*vec2(6.,15.);
      vec4 top=field(q+vec2(.15,T)*1.11);
      vec4 caustic=field(q*1.9+top.xy+T*.55);
      c+=S(.41,.0,st.y)*(.6+top.w)*(.14+.39*spot((caustic.z+top.g)*7.))*paper;
      // Air shaken loose just below the crest.
      for(int i=0;i<3;i++){
        float layer=float(i);
        vec2 h=p*(6.+layer*8.);
        h.y+=T*(2.7+layer*.83);
        h.x+=.19*sin(T*6.+h.y*.69);
        vec2 cell=floor(h);
        vec4 jitter=field(cell+.5);
        float size=(.012+.086*pow(jitter.w+.5,3.));
        vec2 offset=(fract(h)-.5-.66*jitter.xy)/size;
        float radius=length(offset);
        float wet=S(1.15,.88,radius)*S(-.14,.3,jitter.z);
        c=mix(c,c*.64+.38*paper*spot((radius-.78)*6.)+paper*spot(length(offset-vec2(.39,-.51))*3.),wet);
      }
      return c;
    }
    void main(){
      vec2 st=vec2(gl_FragCoord.x/size.x,1.-gl_FragCoord.y/size.y);
      if(T<1.9){
        vec3 c=label(st);
        vec2 p=(st-gate.xy)*vec2(size.x/size.y,4.9);
        float d=length(p);
        float ripple=d-.135-.54*max(0.,T-.04);
        float k=S(.02,.29,T)*S(1.13,.58,T)*S(.14,.19,d)*S(.82,.4,d);
        if(p.y>0.||abs(p.x)>.14){
          float r=spot(ripple*12.)*sin(ripple*93.+p.x*6.);
          c=mix(c,label(st+vec2(0.,.02*r)),k);
          c+=sun*k*.32*(spot((ripple-.008)*187.)+.34*spot((ripple+.052)*126.));
        }
        if(T>1.1)c=mix(c,below(st),S(1.1,1.28,T));
        pixel=vec4(c,1.);
        return;
      }
      if(T>4.13){pixel=vec4(coastView(st),1.);return;}
      float t=S(2.28,4.14,T);
      float wave=T*2.08;
      float x=(st.x-.5)*size.x/size.y;
      float crest=.073*sin(5.4*x+wave)+.037*sin(11.*x-wave)+.021*cos(19.*x+wave);
      vec4 foam=field(vec2(x*15.+T,T*2.1));
      float y=st.y-mix(-.29,1.31,t)-crest-.025*foam.x-.012*foam.w-.009*field(vec2(47.*x,T*4.)).x;
      vec3 c;
      if(y<-.066)c=coastView(st);
      else{
        vec3 water=below(vec2(st.x,max(-.13,y)));
        float caustics=spot((y-.015)*17.);
        c=water+sun*caustics*(.2+.38*foam.z);
        if(y<.14){
          float rim=spot((y+.002)*83.);
          vec2 offset=vec2(foam.y*.08,-.061+.064*foam.w)*spot(y*14.);
          vec3 view=coastView(st+offset);
          c=mix(c,view,S(.097,-.056,y));
          c+=paper*(rim*(.33+foam.z)+.27*spot((y+.025)*135.));
        }
      }
      pixel=vec4(c,1.);
    }
  `
  // The footprint stays on the metal seam. The leading rim banks towards
  // the camera before crossing the lens. Both sides use the same surface.
  const geometry=`
    vec3 crown(float a,float v,float t){
      float spread=S(.22,1.69,t),launch=S(.19,1.27,t);
      float skirt=max(0.,-v);
      v=max(v,0.);
      float surge=S(.86,1.85,t),hit=S(.38,1.8,t);
      float phase=a-.47*t;
      float finger=pow(.5+.5*sin(19.*phase+1.33*sin(7.*phase+1.7*t)+.64*cos(11.*a)),5.);
      float ripples=.029*sin(8.*phase+7.*v)+.016*sin(18.*phase-4.*v+sin(11.*a+4.*v))
                 +.007*cos(32.*phase+12.*v+sin(16.*a-14.*v))+.003*sin(58.*a+26.*v+t*7.);
      float wall=.47+.195*sin(3.*phase+.9)+.072*sin(7.*phase+2.*t)+.102*cos(5.*a+t*1.52)
        +.039*cos(10.*phase)+.105*finger;
      float face=S(.55,.99,cos(a));
      float height=(.53*launch*wall+surge*1.32)*v;
      height+=.031*launch*sin(v*4.+a*5.+t)*v;
      height+=launch*v*v*(.022*cos(24.*a-t*5.)+.013*sin(34.*a+t*4.)+.025*finger);
      height+=surge*face*.16*v;
      height+=launch*(v*(ripples+.011*sin(26.*a+5.*v))+.024*sin(3.14*v));
      float r=.128+.069*launch+.16*spread+.44*surge;
      r+=spread*(.167*pow(v,3.)-.079*sin(3.14*v)+ripples+.025*finger*v*v+.04*cos(a*5.+v*4.+t)*v);
      r+=launch*.026*sin(9.*a+t+v*6.)*v;
      r+=launch*(.051*sin(5.*a-1.4*t)*v+.012*cos(21.*a-t+v*4.1)*v);
      r+=skirt*(.34*launch+1.54*spread);
      height+=.009*launch*sin(skirt*59.+ripples*14.)*S(0.,.065,skirt);
      r+=.36*surge*v;
      a+=launch*.17*sin(3.14*v)+v*.16*hit;
      return vec3(sin(a)*r*(1.+.82*spread+.64*surge),-height+.094*surge*(1.-v),cos(a)*r);
    }
  `
  const sheet=`
    layout(location=0) in vec2 uv;
    out vec3 pos;
    out vec2 flow;
    out vec3 tilt;
    void main(){
      float a=uv.x*tau,v=uv.y;
      pos=crown(a,v,T);
      vec3 along=crown(a+.003,v,T)-crown(a-.003,v,T);
      vec3 up=crown(a,v+.001,T)-crown(a,v-.001,T);
      tilt=normalize(cross(along,up));
      flow=uv;
      vec2 p=project(pos);
      gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,clamp(-.55*pos.z,-.99,.99),1.);
    }`
  const spray=`
    out vec3 pos;
    out vec2 flow;
    out vec3 tilt;
    void main(){
      tilt=vec3(0.);
      float i=float(gl_VertexID)+.1;
      float u=hash(i),a=u*tau;
      float dt=T-(.26+.8*hash(i+7.));
      float release=T-max(dt,0.);
      vec3 origin=crown(a,1.,release);
      vec3 vel=(origin-crown(a,1.,release-.014))*(.31/.014);
      float thrust=.11+.44*hash(i+11.);
      vel+=vec3(sin(a)*thrust,-.53*hash(i+5.)-.12,cos(a)*thrust);
      pos=origin+vel*dt+vec3(0.,1.17*sq(dt),0.);
      vec2 p=project(pos);
      gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,clamp(-.55*pos.z,-.99,.99),1.);
      float r=.0028+.021*pow(hash(i+9.),3.);
      float live=S(.0,.053,dt)*S(.98,.59,dt)*S(1.76,1.31,T);
      if(i<1360.){
        float j=floor(i/10.)+.5;
        a=tau*hash(j+31.77);
        float u=mod(floor(i),10.)/9.;
        float len=.012+.073*pow(hash(j+88.1),3.);
        vec3 tip=crown(a,1.,T);
        vec3 axis=normalize(tip-crown(a,.985,T)+vec3(.003*sin(a),-.004,.002*cos(a)));
        pos=tip+axis*(u*len*S(.24,.92,T));
        pos.y+=u*u*.013*S(.36,1.,T);
        live=S(.31,.68,T)*S(1.38,1.11,T);
        float end=spot((1.-u)*9.);
        r=(.0039+.007*hash(j+2.13))*(.72+.41*cos(tau*u)+.57*end);
        p=project(pos);
        gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,clamp(-.55*pos.z,-.99,.99),1.);
      }
      gl_PointSize=live*r*size.y/max(.24,1.-pos.z);
      flow=vec2(live,1.);
    }`
  const water=`
    in vec3 pos;
    in vec2 flow;
    in vec3 tilt;
    out vec4 pixel;
    void main(){
      vec2 st=vec2(gl_FragCoord.x/size.x,1.-gl_FragCoord.y/size.y);
      if(pos.z<0.&&abs(st.x-gate.x)*size.x/size.y<.135*gate.z&&st.y>gate.y-.749*gate.z)discard;
      vec3 n;
      float density;
      #ifdef DROPS
        vec2 p=(gl_PointCoord-.5)*2.;
        if(flow.x<.001||dot(p,p)>1.)discard;
        n=vec3(p,sqrt(max(0.,1.-dot(p,p))));
        density=.42;
      #else
        vec3 geo=normalize(tilt);
        float skirt=max(0.,-flow.y);
        if(skirt>.2)discard;
        vec2 uv=vec2(flow.x*51.+flow.y*4.-T,flow.y*9.+T*1.36);
        vec4 a=field(uv);
        vec4 b=field(uv*3.2+a.xy*.58);
        vec4 rim=field(uv*7.4+b.zw+.7*a.yz);
        n=normalize(geo+.27*a.xyz+.13*b.xyz+.05*rim.xyz);
        density=.55+.23*sin(uv.x+uv.y*2.5+a.z)+.24*a.w+.09*b.z;
      #endif
      if(n.z<0.)n=-n;
      vec3 r=reflect(vec3(0.,0.,-1.),n);
      float fr=.04+.96*pow(1.-n.z,3.8);
      float dye=S(.69,1.56,T+.19*pos.x+.18*pos.y+.23*density);
      vec2 q=st-n.xy*vec2(size.y/size.x,1.)*(.025+.126*density);
      vec3 light=textureLod(landscape,vec2(.5,.39)+vec2(.47,.39)*r.xy,3.5).rgb;
      vec3 wine=mix(label(q),vec3(.024,.33,.407),S(1.035,1.324,T));
      vec3 sea=mix(vec3(.001,.092,.17),vec3(.036,.786,.85),.54+.47*r.y);
      vec3 transmission=mix(wine*vec3(1.08,.84,.79),sea,.78*dye+.19);
      vec3 c=mix(transmission,light*vec3(1.12,1.04,1.),.12+.12*dye+.37*fr);
      c=mix(c,wine*vec3(1.,.91,.8),.43*(1.-dye));
      c+=mix(vec3(.64,.16,.023),vec3(.035,.25,.24),dye)*density*.52;
      c*=1.-.46*spot((r.y-.38)*4.);
      float strip=spot((r.x+.74)*24.)+spot((r.x-.86)*34.);
      float key=spot((r.y+.62+r.x*.16)*29.)+.46*spot((r.y-.24)*42.);
      float glint=pow(max(0.,dot(r,normalize(vec3(-.43,-.67,.57)))),66.);
      c+=paper*(.44*strip+.75*key+1.5*glint+.27*fr);
      c+=sun*.25*spot((r.y+.85)*7.);
      #ifndef DROPS
        c=mix(c,light*sun,.12);
        c+=.35*paper*spot((flow.y-.996)*136.);
        c+=.31*paper*S(.64,.87,a.z+b.y)*S(.077,.4,flow.y);
      #endif
      float through=S(1.27,1.65,T+.028*pos.x+.076*(density-.5));
      float fade=S(.21,.42,T)*(1.-through);
      #ifndef DROPS
        fade*=S(-.19,-.035,flow.y);
      #endif
      pixel=vec4(c,fade);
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
    for(const [i,n] of ['landscape','product','grains'].entries())gl.uniform1i(loc(n),i)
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
    if(ready||failed||reduced.matches||!shore.naturalWidth||!can.naturalWidth)return
    try{
      if(mode==='film'&&!render){failed=true;return}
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
      splash=compile(geometry+sheet,water)
      particles=compile(geometry+spray,'#define DROPS\n'+water)
      texture(0,shore)
      texture(1,can)
      const random=new Uint8Array(256*256*4)
      let seed=1107
      for(let n=0;n<random.length;n++){
        seed=(Math.imul(1664525,seed)+1013904223)>>>0
        random[n]=seed>>>24
      }
      texture(2,random,true)
      vao=gl.createVertexArray()
      gl.bindVertexArray(vao)
      const cols=400,rows=94,uv=[],ix=[]
      for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++){
        uv.push(i/cols,1.2*j/rows-.2)
        if(i<cols&&j<rows){
          const k=i*(rows+1)+j,l=k+rows+1
          ix.push(k,l,k+1,k+1,l,l+1)
        }
      }
      count=ix.length
      const buffer=(target,data)=>{
        gl.bindBuffer(target,gl.createBuffer())
        gl.bufferData(target,data,gl.STATIC_DRAW)
      }
      buffer(gl.ARRAY_BUFFER,new Float32Array(uv))
      gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
      gl.enableVertexAttribArray(0)
      buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix))
      gl.bindVertexArray(null)
      ready=true
    }catch(e){
      failed=true
      console.warn('Cefalù • photographic fallback',e.message)
    }
  }
  function preload(){
    if(ready||render||reduced.matches||!film)return
    const portrait=innerWidth<innerHeight*.88
    const src=portrait?'swell-tall.mp4?v=400':'swell-wide.mp4?v=400'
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
    const aspect=tall?.5:1.6
    const fill=Math.max(h,w/aspect)
    const k=ease(.31,1.17,seconds)
    const filmHeight=mix(gate.size/(tall?.47:.88),fill,k)
    const filmWidth=filmHeight*aspect
    const x=mix(gate.x,w*.5,k)-filmWidth*mix(tall?.5:.72,.5,k)
    const y=mix(gate.y,h*.5,k)-filmHeight*mix(tall?.44:.7944,.5,k)
    film.style.width=aspect*h+'px'
    film.style.height=h+'px'
    film.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+filmHeight/h+')'
  }
  function playFilm(){
    if(!film||bad)return
    try{film.play()?.catch(e=>{if(e.name!=='AbortError'&&recorded)bad=true})}catch{bad=true}
  }
  if(film)film.addEventListener('error',()=>{bad=true})
  function resize(box){
    gate=box
    if(!ongoing)return
    if(recorded){placeFilm();return}
    const w=coast.clientWidth,h=coast.clientHeight
    const d=Math.min(1.85,devicePixelRatio,Math.sqrt(1950000/(w*h)))*quality
    canvas.width=Math.round(w*d)
    canvas.height=Math.round(h*d)
    if(ready)gl.viewport(0,0,canvas.width,canvas.height)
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
    const x=mix(gate.x/coast.clientWidth,.5,k)
    const y=mix(gate.y/coast.clientHeight,.824,k)
    const s=mix(gate.size/coast.clientHeight,Math.min(.896,w/h*1.79),k)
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
    if(seconds>.21&&seconds<1.87){
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.DEPTH_TEST)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
      use(splash)
      gl.bindVertexArray(vao)
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
      gl.bindVertexArray(null)
      use(particles)
      gl.drawArrays(gl.POINTS,0,2060)
    }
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
      held=shown>seconds?0:held+dt
      if(film.ended||shown>=5.34){
        ending+=dt
        time=5.375+ending
      }else if(bad||held>1.65){
        film.pause()
        film.hidden=true
        shore.style.visibility=''
        recorded=false
        time=0
        previous+=.01
      }else time=shown
      seconds=time
      if(recorded&&seconds<1.27)placeFilm()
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
    const start=motion?ease(0,.31,time):ease(.18,1.82,time)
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
