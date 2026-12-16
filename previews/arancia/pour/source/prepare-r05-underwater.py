"""R05A optical candidate on the validated R04B crossing.
Only underwater transport, emergence and coastal water animation change.
R04C fallback integration remains a separate gate; do not reuse old films.
"""
from pathlib import Path
import json,sys
root,artifact,calibration=map(Path,sys.argv[1:])
g=json.loads(calibration.read_text())
def vec(c):return "vec3("+",".join(f"{float(v):.7f}" for v in c)+")"
s=(artifact/"sea-r04b.js").read_text()
a=s.index("    // Look up through the underside")
b=s.index("    void main(){",a)
s=s[:a]+r"""    // Image-calibrated underwater approximation: transport through a
    // continuous surface, restrained suspended light, optical attenuation.
    // The measured source colors are display-space photographic values.
    const vec3 waterDark=DARK_RGB;
    const vec3 waterMid=MID_RGB;
    const vec3 waterHighlight=HIGH_RGB;
    const float lightX=LIGHT_X;
    vec3 below(vec2 st){
      float aspect=size.x/size.y;
      vec2 p=(st-vec2(lightX,-.18))*vec2(aspect,1.);
      float rise=S(2.05,3.12,T);
      // Camera approaches the water surface; angular illumination and
      // distance vary smoothly instead of independently scrolling noise.
      float distance=length(vec2(p.x*.72,p.y+.20));
      float depth=mix(1.55,.27,rise)+.61*max(0.,st.y-.12);
      vec3 deep=waterDark*vec3(.42,.77,1.04);
      vec3 shallow=waterMid*vec3(.76,1.04,1.07);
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
      c+=waterHighlight*light*.065*exp(-depth*.64);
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

"""+s[b:]
s=s.replace("DARK_RGB",vec(g["dark_rgb"])).replace("MID_RGB",vec(g["mid_rgb"])).replace("HIGH_RGB",vec(g["highlight_rgb"])).replace("LIGHT_X",f'{g["highlight_centroid_x"]:.7f}')
def patch(a,b):
    global s
    assert s.count(a)==1,(a[:90],s.count(a))
    s=s.replace(a,b)
# Retain photograph geometry and reduce animated color boost.
patch("vec3 warm=c*vec3(1.12,1.035,.93)+vec3(.046,.004,.002);","vec3 warm=c*vec3(1.035,1.012,.985)+vec3(.010,.002,.001);")
patch("vec3 cool=c*vec3(.93,1.2,1.03)+vec3(.012,.029,.032);","vec3 cool=c*vec3(.985,1.035,1.025)+vec3(.002,.006,.006);")
patch("float settle=push*.015*sin(6.7*T+.4);","float settle=push*.005*sin(4.1*T+.4);")
patch(".004*sin(.31*clock)",".0015*sin(.31*clock)")
patch("float lift=mix(-.29,1.29,crossTime);","float lift=mix(-.29,1.29,crossTime);")
patch("float level=.055*sin(5.6*x+T*3.12)+.031*sin(12.2*x-2.8*T)+.014*sin(22.*x-4.04*T);","float level=.032*sin(5.6*x+T*3.12)+.012*sin(12.2*x-2.8*T)+.004*sin(22.*x-4.04*T);")
patch("float y=st.y-lift-level-.049*wave.x-.021*fine.y;","float y=st.y-lift-level-.014*wave.x-.005*fine.y;")
patch("c+=sun*(.12+.37*S(-.23,.42,wave.x+fine.x))*spot((y+.005)*191.);","c+=waterHighlight*(.045+.11*S(-.23,.42,wave.x+fine.x))*spot((y+.005)*108.);")
# Retain high-resolution source at initialization, but do not re-use fallback.
patch("if(ready||failed||reduced.matches||!shore.naturalWidth||!glass.naturalWidth)return","if(ready||failed||reduced.matches||!shore.naturalWidth||!glass.naturalWidth||!macro?.naturalWidth)return")
(root/"sea-r05a.js").write_text(s)
html=(artifact/"r04b.html").read_text().replace("r04b-controller","r05a-controller").replace("sea-r04b","sea-r05a").replace("R04B macro crossing study","R05A underwater lighting study").replace("r04b-surface-study-1","r05a-lighting-study-1")
(root/"r05a.html").write_text(html)
(root/"r05a-controller.js").write_text((artifact/"r04b-controller.js").read_text().replace("R04B","R05A"))
(root/"r04b-macro.webp").write_bytes((artifact/"r04b-macro.webp").read_bytes())
test=(root/"source/test-r04a-surface.mjs").read_text().replace("r04a.html","r05a.html").replace("R04A","R05A")
test=test.replace("await Promise.all([image.decode(),coast.querySelector('img').decode()])","await Promise.all([image.decode(),coast.querySelector('img').decode(),document.querySelector('#r04b-macro').decode()])")
test=test.replace("await p.goto(route+'?pour=1&frames=1&sea=live')","await p.goto(route+'?pour=1&frames=1&sea=live')\n  await p.locator('#r04b-macro').evaluate(img=>img.decode())")
(root/"source/test-r05a.generated.mjs").write_text(test)
print("R05A photo-calibrated underwater optical candidate prepared.")
