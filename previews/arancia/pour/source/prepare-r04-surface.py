"""Generate an isolated R04A optical crossing prototype from actual R03B.
The product plate is a 2.5D source; the analytic water interface is an
optical study, not an exact 3D reconstruction of the glass interior.
No production media or old fallback films are reused for this crossing.
"""
from pathlib import Path
import json,sys
root,meta=map(Path,sys.argv[1:])
g=json.loads(meta.read_text());fx,fy=g["foot_uv"];mx,my=g["meniscus_center_uv"]
assert g["source_frame"]==444 and g["plate_size"]==[512,512]
def patch(t,a,b):
    assert t.count(a)==1,(a[:100],t.count(a))
    return t.replace(a,b)
src=(root/"sea.js").read_text()
# Preserve original responsive opening texture construction and late coastal
# shot. Remove the exploding crown and its independent particle layer.
a=src.index("    // Let the rim and ice")
b=src.index("  const quad=",a)
src=src[:a]+r"""    // One continuous optical camera gate. The first sample is exactly the
    // viewport-resampled held plate. Approach the registered mean meniscus
    // with a gradually enlarging focal plane.
    const vec2 footUV=vec2(FOOT_X,FOOT_Y);
    const vec2 levelUV=vec2(LEVEL_X,LEVEL_Y);
    vec3 approach(vec2 st){
      float zoom=exp(1.76*S(.08,1.40,T));
      vec2 aim=gate.xy+(levelUV-footUV)*gate.z*vec2(size.y/size.x,1.);
      vec2 focal=mix(aim,vec2(.5,.50),S(.08,1.40,T));
      vec2 q=aim+(st-focal)/zoom;
      if(T<=.08)return texture(opening,st).rgb;
      return texture(opening,clamp(q,vec2(0.),vec2(1.))).rgb;
    }
  `
"""+src[b:]
src=src.replace("FOOT_X",f"{fx:.9f}").replace("FOOT_Y",f"{fy:.9f}").replace("LEVEL_X",f"{mx:.9f}").replace("LEVEL_Y",f"{my:.9f}")
a=src.index("      if(T<1.39){")
b=src.index("      if(T>=3.12)",a)
src=src[:a]+r"""      // Continuous near-plane crossing of a smooth travelling height field.
      // The signed interface is evaluated once per camera ray. No overlapping
      // crown mesh, opaque fragments, full-frame dissolve or independent cut.
      if(T<2.29){
        if(T<=.08){pixel=vec4(texture(opening,st).rgb,1.);return;}
        float aspect=size.x/size.y;
        float x=(st.x-.5)*aspect;
        float advance=S(.84,1.91,T);
        float lensHeight=mix(1.16,-.23,advance);
        float wave=.028*sin(5.6*x-3.1*T)+.013*sin(11.*x+2.5*T)+.004*sin(19.*x-1.8*T);
        float slope=.028*5.6*cos(5.6*x-3.1*T)+.013*11.*cos(11.*x+2.5*T)+.004*19.*cos(19.*x-1.8*T);
        // In this prototype, the heightfield is expressed in projected
        // near-plane units. Normal and path length share that same field.
        float signedDepth=st.y-lensHeight-wave;
        float wet=S(-.022,.022,signedDepth);
        float band=exp(-sq(signedDepth/.049));
        vec3 n=normalize(vec3(-slope,-1.,.38));
        vec3 incoming=normalize(vec3(x*.43,(st.y-.5)*.43,-1.));
        vec3 transmitted=refract(incoming,n,1./1.333);
        vec2 bend=vec2(transmitted.x-incoming.x,transmitted.y-incoming.y)*vec2(1./aspect,1.);
        vec3 air=approach(st+.06*bend*band);
        vec3 sea=below(st+.055*bend*band);
        float path=max(0.,signedDepth)*1.55;
        // Warm absorption/scattering recedes continuously with depth and
        // camera advance. The final underwater sample is the original R05
        // provisional optical environment, not another unrelated video.
        float amber=exp(-2.1*path)*(1.-S(1.83,2.24,T));
        vec3 attenuation=exp(-vec3(.24,1.65,2.8)*path);
        vec3 liquid=mix(sea,sea*attenuation+vec3(.28,.058,.012)*(1.-attenuation),amber);
        float fres=.020+.98*pow(1.-abs(dot(-incoming,n)),5.);
        liquid=mix(liquid,air,.20*fres*band);
        vec3 c=mix(air,liquid,wet);
        // restrained continuous highlight at the actual crossing contour
        c+=sun*.09*band*S(.84,1.02,T)*(1.-S(1.75,1.92,T));
        pixel=vec4(c,1.);
        return;
      }
"""+src[b:]
a=src.index("  // The footprint stays")
b=src.index("  // Software-only GPUs",a)
src=src[:a]+src[b:]
src=patch(src,"  const film=coast.querySelector('video')","  const film=null // R04A diagnostic: no mismatched D3 video fallback")
src=patch(src,"      splash=compile(geometry+sheet,water)\n      particles=compile(geometry+spray,'#define DROPS\\n'+water)\n","")
a=src.index("      vao=gl.createVertexArray()")
b=src.index("      ready=true",a)
src=src[:a]+src[b:]
src=patch(src,"gate.x-.705882353*gate.size","gate.x-"+f"{fx:.9f}"+"*gate.size")
src=patch(src,"gate.y-.834558824*gate.size","gate.y-"+f"{fy:.9f}"+"*gate.size")
src=patch(src,"    const x=mix(gate.x/coast.clientWidth,.5,k)\n    const y=mix(gate.y/coast.clientHeight,.824,k)\n    const s=mix(gate.size/coast.clientHeight,Math.min(.896,w/h*1.79),k)","    const x=gate.x/coast.clientWidth\n    const y=gate.y/coast.clientHeight\n    const s=gate.size/coast.clientHeight")
a=src.index("    if(seconds>.21&&seconds<1.53)")
b=src.index("  function begin(box)",a)
src=src[:a]+"  }\n"+src[b:]
(root/"sea-r04a.js").write_text(src)
html=(root/"r03b.html").read_text()
html=patch(html,'src="sea.js?v=d3-final-1215"','src="sea-r04a.js?v=1"')
html=patch(html,'src="r03b-controller.js?v=1"','src="r04a-controller.js?v=1"')
html=html.replace("R03B contact-aware fluid study","R04A surface-crossing study").replace("r03b-fluid-review-1216","r04a-surface-study-1")
(root/"r04a.html").write_text(html)
ctl=(root/"r03b-controller.js").read_text()
ctl=patch(ctl,"const stops=[0,1,2]","const stops=[0,1,2,3]")
ctl=patch(ctl,"travel.onclick=()=>jump(phase==='glass'?1:2)","travel.onclick=()=>jump(phase==='glass'?3:2)")
ctl=patch(ctl,"filled?(it?'Torna alla lattina':'Back to the can')","filled?(it?'Portami al mare':'Take me to the coast')")
ctl=patch(ctl,"b.width*.705882353","b.width*"+f"{fx:.9f}")
ctl=patch(ctl,"b.width*.834558824","b.width*"+f"{fy:.9f}")
ctl=patch(ctl,"  // R03B intentionally stops at the new glass, pending R04 registration.","  // R04A waits for a new gesture at the glass before crossing the interface.")
(root/"r04a-controller.js").write_text(ctl)
print("Prepared R04A surface crossing from",g["source_frame"],"foot",g["foot_uv"],"level",g["meniscus_center_uv"])
