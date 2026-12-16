"""R04B: registered macro approach and depth-dependent optical transition.

Use the exact R03B held frame at t=0, a higher resolution rendering of that
same camera gate during the approach, and an analytic near-plane liquid
surface. This remains an optical prototype, not a full 3D liquid solver.
"""
from pathlib import Path
import sys,subprocess
root,meta=map(Path,sys.argv[1:])
subprocess.run([sys.executable,str(root/"source/prepare-r04-surface.py"),str(root),str(meta)],check=True)
def patch(t,a,b):
    assert t.count(a)==1,(a[:100],t.count(a))
    return t.replace(a,b)
s=(root/"sea-r04a.js").read_text()
s=patch(s,"  const glass=document.querySelector('.served')||document.querySelector('.glass'), header=document.querySelector('.screen header')","  const glass=document.querySelector('.served')||document.querySelector('.glass'), header=document.querySelector('.screen header')\n  const macro=document.querySelector('#r04b-macro')")
a=s.index("    vec3 approach(vec2 st){")
b=s.index("  `",a)
s=s[:a]+r"""    vec3 approach(vec2 st){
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
      vec3 detail=mix(vec3(97.,14.,19.)/255.,texture(product,clamp(uv,0.,1.)).rgb,S(0.,.06,margin));
      // Same scene and coordinates, differing only in sample resolution.
      // The held image remains authoritative until the lens starts moving.
      return mix(texture(opening,clamp(q,0.,1.)).rgb,detail,S(.08,.44,T));
    }
"""+s[b:]
a=s.index("      // Continuous near-plane crossing")
b=s.index("      if(T>=3.12)",a)
s=s[:a]+r"""      // Approach into the filled glass first. The optical interface is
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
"""+s[b:]
s=patch(s,"      texture(1,glass)","      texture(1,macro&&macro.naturalWidth?macro:glass)")
s=s.replace("R04A diagnostic","R04B diagnostic")
(root/"sea-r04b.js").write_text(s)
html=(root/"r04a.html").read_text().replace("r04a","r04b").replace("R04A surface-crossing study","R04B macro crossing study")
html=patch(html,'<script src="sea-r04b.js?v=1"></script>','<img id="r04b-macro" src="r04b-macro.webp?v=1" alt="" hidden fetchpriority="low" decoding="async">\n<script src="sea-r04b.js?v=1"></script>')
(root/"r04b.html").write_text(html)
(root/"r04b-controller.js").write_text((root/"r04a-controller.js").read_text().replace("R04A","R04B"))
test=(root/"source/test-r04a-surface.mjs").read_text().replace("r04a.html","r04b.html").replace("R04A","R04B")
test=patch(test,"await Promise.all([image.decode(),coast.querySelector('img').decode()])","await Promise.all([image.decode(),coast.querySelector('img').decode(),document.querySelector('#r04b-macro').decode()])\n      if(document.querySelector('#r04b-macro').naturalWidth!==2048)throw Error('Missing high-resolution detail plate')")
test=patch(test,"await p.goto(route+'?pour=1&frames=1&sea=live')","await p.goto(route+'?pour=1&frames=1&sea=live')\n  await p.locator('#r04b-macro').evaluate(img=>img.decode())")
(root/"source/test-r04b-surface.generated.mjs").write_text(test)
print("R04B detail approach and warm optical crossing prepared.")
