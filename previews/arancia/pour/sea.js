// Cefalù. Coordinates are in screen heights, +Y down, +Z towards the lens.
// The glass sheet, beads and distant surface share one camera and light.
function makeSea(coast,reduced,render=false){
  const canvas=coast.querySelector('canvas'), shore=coast.querySelector('img')
  const glass=document.querySelector('.served')||document.querySelector('.glass'), header=document.querySelector('.screen header')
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
    // Let the rim and ice break into refracting rivulets. The field travels
    // down the glass and meets the expanding crown at the contact line.
    float melt(vec2 p,vec4 m){
      float crest=.54-.65*S(.15,1.21,T)+.068*m.y+.041*sin(19.*p.x-3.4*T)+.023*m.w;
      return S(-.074,.113,-p.y-crest)*S(.07,.26,T);
    }
    vec3 movingLabel(vec2 st){
      vec2 uv=(st-gate.xy)*vec2(size.x/size.y,1.)/gate.z+vec2(.705882353,.834558824);
      vec3 red=vec3(97.,14.,19.)/255.;
      vec2 p=uv-vec2(.705882353,.834558824);
      float frame=S(.5,.44,abs(uv.x-.5))*S(.5,.44,abs(uv.y-.5));
      if(frame==0.)return red;
      if(T<.07||abs(p.x)>.39||p.y>.13)return mix(red,texture(product,uv).rgb,frame);
      vec4 a=field(p*vec2(29.,12.)-vec2(1.1,5.6)*T);
      vec4 b=field(p*vec2(86.,39.)+1.05*a.xy-vec2(.7,18.)*T);
      vec4 n=a+.44*b;
      float phase=melt(p,n);
      float edge=4.*phase*(1.-phase);
      float radius=.104-.009*clamp(p.y,-.54,0.);
      float u=abs(p.x)/radius;
      float affected=S(1.6,1.,u)*S(.122,.066,p.y);
      vec2 warp=vec2(.048,.084)*n.xz*affected*phase;
      warp.y-=.073*affected*phase*phase;
      vec3 c=texture(product,uv+warp).rgb;
      vec3 pool=textureLod(landscape,vec2(.43,.842)+.21*p+vec2(.061,.054)*n.xz,1.7).rgb;
      float rim=S(1.06,.9,u+.13*n.x)*S(.086,.045,p.y)*S(-.56,-.51,p.y-.032*n.z);
      vec3 clear=vec3(.054,.16,.179)+pool*vec3(.68,.6,.52);
      vec3 glint=sun*(spot((n.x-.34)*14.)+.62*spot((n.y+.27)*36.));
      vec3 water=mix(vec3(.47,.077,.053),clear,S(.21,.88,T+.27*n.z));
      water+=.37*glint+.13*n.z;
      float drain=S(.65,1.36,T-.56*p.y+.12*n.x);
      vec3 setColor=red+vec3(.16,.012,.005)*spot(p.x*3.2)*spot((p.y+.25)*2.5);
      c=mix(c,mix(setColor,water,rim*(1.-drain)),phase*affected);
      c+=.45*glint*rim*edge;
      return mix(red,c,frame);
    }
    // Start from the exact viewport-resampled plate, not a different GPU
    // mipmap approximation. Transfer to the moving optical scene gradually.
    vec3 label(vec2 st){
      float m=S(.07,.28,T);
      if(m==0.)return texture(opening,st).rgb;
      if(m==1.)return movingLabel(st);
      return mix(texture(opening,st).rgb,movingLabel(st),m);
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
    // Surface first, then tilt up. During the crossing the entire lens
    // looks down into the water in the photograph, below the harbour wall.
    vec3 coastView(vec2 st){
      float rise=S(2.58,5.18,T);
      float push=1.-rise;
      float aspect=size.x/size.y;
      float scale=mix(.258,1./max(1.018,aspect*.668),rise);
      float settle=push*.015*sin(6.7*T+.4);
      vec2 uv=vec2(.5+.044*S(1.56,.49,aspect)+.004*sin(.31*clock)-.064*push,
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
      vec3 warm=c*vec3(1.12,1.035,.93)+vec3(.046,.004,.002);
      vec3 cool=c*vec3(.93,1.2,1.03)+vec3(.012,.029,.032);
      c=mix(cool,warm,S(.04,.50,c.r+.15*(c.r-c.b)));
      return c*(1.-.18*dot(st-.5,st-.5));
    }
    // Look up through the underside of the same water. The changing
    // grazing angle compresses the real sunset reflections into the swell.
    vec3 below(vec2 st){
      float lift=S(1.38,2.99,T);
      vec2 p=(st-vec2(.38,-.34))*vec2(size.x/size.y,1.);
      float a=atan(p.x,p.y);
      float depth=length(p);
      vec4 silk=field(vec2(9.*a+T*.4,depth*.62-T*.59));
      vec4 fine=field(vec2(32.*a+T*.46,depth*.8-T*.44));
      float rays=.34+silk.x*.29+fine.y*.15+.098*field(vec2(a*91.+T*.66,T*.39)).x;
      vec4 mist=field(vec2(p.x*3.,p.y*4.-T*.65));
      float gleam=spot((a+.08)*1.72)*exp(-1.88*(depth-.34));
      vec3 c=mix(vec3(.009,.059,.091),vec3(.072,.328,.37),rays+.49*gleam);
      c+=vec3(.69,.73,.58)*gleam*rays*.84;
      c+=.028*mist.x+.008*field(18.*p+mist.xy+T*.31).y;
      float slope=1./max(.54,1.64-st.y*.81);
      vec2 panel=vec2(p.x*slope,st.y*slope);
      vec4 n=field(panel*vec2(5.,14.)+vec2(.41,-1.03)*T);
      vec4 n2=field(panel*vec2(11.,27.)-.56*n.zy+vec2(-.27,-1.35)*T);
      float ripple=n.x+.46*n2.y+.28*sin(44.*panel.y+3.7*panel.x-4.3*T+2.2*n.w);
      vec2 reflected=vec2(.48+.39*panel.x+.019*n.y,.714+.22*panel.y+.024*ripple);
      reflected+=.008*field(4.3*panel*vec2(5.,11.)+2.1*n.zw+T*1.3).xy;
      vec3 glints=textureLod(landscape,clamp(reflected,vec2(.011,.644),vec2(.982,.973)),2.8).rgb;
      float surface=S(.58+.31*lift,-.14,st.y+.09*ripple);
      c+=glints*vec3(.49,.55,.45)*surface*(.58+.62*lift);
      vec4 facets=field(panel*vec2(35.,62.)+n.xy+n2.zw+vec2(.77,-2.04)*T);
      float sunlit=S(.06,.52,n.y+.56*n2.w+.14*facets.z);
      float sparkle=spot((ripple+.23*n2.w+.135*facets.y)*5.7);
      c+=vec3(1.,.88,.59)*sunlit*(.15+.39*sparkle)*surface*gleam;
      c+=vec3(.12,.22,.21)*gleam*(.36*silk.z+.42*fine.w);
      float nearing=S(2.05,2.74,T);
      vec2 at=clamp(vec2(.416,.824)+vec2((st.x-.5)*size.x/size.y*.169,(st.y-.51)*.258)
                 +vec2(.013*n.z,.021*ripple),vec2(.018,.651),vec2(.98,.98));
      vec3 through=textureLod(landscape,at,3.2).rgb;
      c=mix(c,through*vec3(.93,1.11,1.16),nearing*(.22+.47*surface));
      c+=sun*surface*gleam*.11*spot((ripple-.146)*9.);
      c*=1.-.35*dot(st-.5,st-.5);
      // Air shaken loose just below the crest.
      for(int i=0;i<3;i++){
        float layer=float(i);
        vec2 h=p*(6.+layer*8.);
        h.y+=T*(2.7+layer*.83);
        h.x+=.19*sin(T*6.+h.y*.69);
        vec2 cell=floor(h);
        vec4 jitter=field(cell+.5);
        float size=(.014+.083*pow(jitter.w+.5,3.));
        size*=1.+.55*S(1.96,1.25,T);
        vec2 offset=(fract(h)-.5-.66*jitter.xy)/size;
        float radius=length(offset);
        float wet=S(1.15,.88,radius)*S(-.24,.3,jitter.z)*S(3.02,2.45,T);
        c=mix(c,c*.64+.38*paper*spot((radius-.78)*6.)+paper*spot(length(offset-vec2(.39,-.51))*3.),wet);
      }
      return c;
    }
    void main(){
      vec2 st=vec2(gl_FragCoord.x/size.x,1.-gl_FragCoord.y/size.y);
      if(T<1.39){
        vec3 c=label(st);
        vec2 p=(st-gate.xy)*vec2(size.x/size.y,4.9);
        float d=length(p);
        vec4 floorNoise=field(p*vec2(8.,12.)-vec2(0.,1.87)*T);
        float ripple=d-.135-.54*max(0.,T-.04)+.011*floorNoise.x+.006*sin(23.*p.x+7.*p.y);
        float k=S(.02,.29,T)*S(1.13,.58,T)*S(.14,.19,d)*S(.82,.4,d);
        if(p.y>0.||abs(p.x)>.14){
          float r=spot(ripple*12.)*sin(ripple*93.+p.x*6.);
          c=mix(c,label(st+vec2(0.,.02*r)),k);
          if(p.y>0.){
            vec2 mirror=vec2(st.x,2.*gate.y-st.y)+.021*floorNoise.xy+vec2(.009*r,.013*floorNoise.z);
            float wet=S(.015,.19,p.y)*S(.67,.29,p.y)*S(.17,.091,abs(p.x));
            c=mix(c,label(mirror)*vec3(.89,.56,.38),k*.44*wet);
          }
          c+=sun*k*(.14+.14*floorNoise.z)*(spot((ripple-.008)*129.)+.29*spot((ripple+.052)*92.));
        }
        if(T>1.093)c=mix(c,below(st),S(1.093,1.285,T));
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
      float level=.055*sin(5.6*x+T*3.12)+.031*sin(12.2*x-2.8*T)+.014*sin(22.*x-4.04*T);
      float y=st.y-lift-level-.049*wave.x-.021*fine.y;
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
        c+=sun*(.12+.37*S(-.23,.42,wave.x+fine.x))*spot((y+.005)*191.);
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
      float r=mix(.110*gate.z,.128,launch)+.069*launch+.16*spread+.44*surge;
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
      if(pos.z<0.){
        vec2 occluder=(st-gate.xy)*vec2(size.x/size.y,1.)/gate.z;
        float glassRadius=.104-.009*clamp(occluder.y,-.54,0.);
        if(abs(occluder.x)<glassRadius&&occluder.y>-.54&&occluder.y<.066&&T<.83)discard;
      }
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
        vec4 detail=field(uv*18.+1.47*b.zw+rim.xy);
        n=normalize(geo+.28*a.xyz+.14*b.xyz+.065*rim.xyz+.032*detail.xyz);
        density=.55+.23*sin(uv.x+uv.y*2.5+a.z)+.24*a.w+.09*b.z;
      #endif
      if(n.z<0.)n=-n;
      vec3 r=reflect(vec3(0.,0.,-1.),n);
      float fr=.04+.96*pow(1.-n.z,3.8);
      float dye=S(.69,1.56,T+.19*pos.x+.18*pos.y+.23*density);
      vec2 q=st-n.xy*vec2(size.y/size.x,1.)*(.025+.126*density);
      vec3 light=textureLod(landscape,vec2(.5,.39)+vec2(.47,.39)*r.xy,3.5).rgb;
      vec3 wine=mix(label(q),vec3(.041,.168,.176),S(.99,1.225,T));
      vec3 sea=mix(vec3(.008,.054,.087),vec3(.12,.295,.32),.53+.47*r.y);
      vec2 sampleUV=vec2(.48+.166*(q.x-.5),.824+.176*(q.y-.5))+.042*r.xy;
      vec3 gold=textureLod(landscape,clamp(sampleUV,vec2(.01,.648),vec2(.98,.975)),1.8).rgb;
      sea+=gold*vec3(.54,.52,.39);
      vec3 transmission=mix(wine*vec3(1.07,.92,.91),sea,.76*dye+.137);
      vec3 c=mix(transmission,light*vec3(1.12,1.04,1.),.12+.12*dye+.37*fr);
      c=mix(c,wine*vec3(1.,.91,.8),.43*(1.-dye));
      c+=mix(vec3(.64,.16,.023),vec3(.035,.088,.067),dye)*density*.52;
      c*=1.-.46*spot((r.y-.38)*4.);
      float strip=spot((r.x+.74)*24.)+spot((r.x-.86)*34.);
      float key=spot((r.y+.62+r.x*.16)*29.)+.46*spot((r.y-.24)*42.);
      float glint=pow(max(0.,dot(r,normalize(vec3(-.43,-.67,.57)))),66.);
      c+=paper*(.20*strip+.37*key+1.37*glint+.16*fr)*(1.-.68*S(.98,1.35,T));
      c+=sun*.12*spot((r.y+.85)*7.);
      #ifndef DROPS
        c=mix(c,light*sun,.12);
        c+=.22*paper*spot((flow.y-.996)*136.);
        c+=.19*paper*S(.62,.88,a.z+b.y)*S(.077,.4,flow.y);
        c+=paper*.37*S(.59,1.15,detail.w+rim.x+b.y)*S(.52,1.,flow.y);
      #endif
      float through=S(1.157,1.463,T+.028*pos.x+.055*(density-.5));
      float fade=S(.21,.42,T)*(1.-through);
      // The far wall clears the seam as we enter the front of the wave.
      // It must never project the product silhouette onto the seabed.
      if(pos.z<0.)fade*=S(1.195,1.012,T);
      fade*=1.-S(1.12,1.44,T)*S(.32,-.02,pos.z);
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
    if(ready||failed||reduced.matches||!shore.naturalWidth||!glass.naturalWidth)return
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
      texture(1,glass)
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
    const src=portrait?'swell-tall-d3.mp4?v=1':'swell-wide-d3.mp4?v=1'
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
    const x=mix(gate.x,w*.5,k)-filmWidth*mix(tall?.693529412:.833235294,.5,k)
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
  let openingTexture;
  const openingPlate=document.createElement('canvas'),openingLayer=document.createElement('canvas');
  function registerOpening(){
    if(!ready)return;
    const w=canvas.width,h=canvas.height,sx=w/coast.clientWidth,sy=h/coast.clientHeight;
    openingPlate.width=openingLayer.width=w;
    openingPlate.height=openingLayer.height=h;
    const ctx=openingPlate.getContext('2d'),layer=openingLayer.getContext('2d');
    const left=(gate.x-.705882353*gate.size)*sx,top=(gate.y-.834558824*gate.size)*sy;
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
    if(seconds>.21&&seconds<1.53){
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.DEPTH_TEST)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
      use(splash)
      gl.bindVertexArray(vao)
      // During the dive the lens is inside overlapping folds of the sheet.
      // Take only the nearest face into the dissolve, once per pixel.
      if(seconds>1.12){
        gl.colorMask(false,false,false,false)
        gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
        gl.colorMask(true,true,true,true)
        gl.depthFunc(gl.LEQUAL)
      }
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
      gl.depthFunc(gl.LESS)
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
