"""S04B optical balance: retain real S03 motion and S04A reconstructed jet.
No camera or dynamics edits; optional material maps remain optical detail.
"""
from pathlib import Path
import sys
p=Path(sys.argv[1])
def patch(s,a,b):
    assert s.count(a)==1,(a[:100],s.count(a));return s.replace(a,b)
s=(p/'s04-optics.generated.cpp').read_text()
s=patch(s,'V w={fabsf(n.x),fabsf(n.y),fabsf(n.z)};float total=w.x+w.y+w.z;', 'V ln=st->rotations[hit.which].inverse(n);V w={fabsf(ln.x),fabsf(ln.y),fabsf(ln.z)};float total=w.x+w.y+w.z;')
s=patch(s,'detail=(d-.5f)*2;crack=s(.61f,.88f,d);','detail=(d-.5f)*2;crack=s(.55f,.77f,d);')
s=patch(s,'V c=mix(refr,reflected,sat(fres+.08f*core));\n        c=c*(1-.14f*max(0.f,-detail)*core);\n        float glint=.24f*bell((n.x+.48f)*6)*s(.05f,.8f,ndv)+.14f*crack*core;\n        c=c+keyLight*((.06f*max(0.f,detail)+glint)*(1-.60f*submerged));', '''// Facet-oriented studio fill and subsurface scattering are optical
        // approximations, not emissive white ice. Keep dry cubes readable.
        V c=mix(refr,reflected,sat(fres+.18f*core));
        float fillLight=.40f+.35f*sat(n.z)+.18f*bell((n.x+.32f)*2.8f);
        V neutral=V{175,184,190}*fillLight;
        c=mix(c,neutral,(.39f+.13f*max(0.f,detail))*core*(1-.50f*submerged));
        c=c*(1-.24f*max(0.f,-detail)*core);
        float glint=.29f*bell((n.x+.48f)*6)*s(.05f,.8f,ndv)+.27f*crack*core;
        float edge=.17f*powf(1-ndv,2.2f);
        c=c+keyLight*((.13f*max(0.f,detail)*core+glint+edge)*(1-.48f*submerged));''')
s=patch(s,'V scatter={103+72*glow,11+29*glow,3+6*glow};','V scatter={130+82*glow,17+36*glow,4+8*glow};')
s=patch(s,'V tr={expf(-.43f*path),expf(-2.35f*path),expf(-4.9f*path)};','V tr={expf(-.37f*path),expf(-1.98f*path),expf(-4.1f*path)};')
s=patch(s,'float reflect=.25f*bell((x/outer+.85f)*34)+.20f*bell((x/outer-.83f)*51)+.075f*bell((x+.48f)*14);','float reflect=.30f*bell((x/outer+.85f)*30)+.23f*bell((x/outer-.83f)*46)+.10f*bell((x+.48f)*13);')
s=patch(s,'V glassBase=bg*V{.69f,.62f,.62f}+keyLight*(.10f+.26f*bell((h-.09f)*46)+.23f*bell((h-.36f)*55)+.09f*cosf(38*h+2*a));','V glassBase=bg*V{.60f,.55f,.55f}+keyLight*(.14f+.36f*bell((h-.09f)*44)+.30f*bell((h-.36f)*52)+.10f*cosf(38*h+2*a));')
(p/'s04b-optics.generated.cpp').write_text(s)
s=(p/'s04-render.generated.cpp').read_text()
s=patch(s,'#include "s04-optics.generated.cpp"','#include "s04b-optics.generated.cpp"')
s=patch(s,'v-=floorf(v);tex=streamDetail.sample(1+sat(u)*509,1+v*1021,&alpha);','v-=floorf(v);float mapAlpha=0;V map=streamDetail.sample(1+sat(u)*509,1+v*1021,&mapAlpha);\n                tex=mix(tex,map,.18f*mapAlpha);')
s=patch(s,'float detail=.025f*sin(650*p.x+21*sin(31*p.y))+.014f*sin(930*p.y);','float detail=.013f*sin(650*p.x+21*sin(31*p.y))+.007f*sin(930*p.y);')
s=patch(s,'detail=(metalDetail.sample(1+u*509,1+v*509).x/255.f-.5f)*.24f;','detail=(metalDetail.sample(1+u*509,1+v*509).x/255.f-.5f)*.13f;')
s=patch(s,'S04A materials=%s','S04B materials=%s')
(p/'s04b-render.generated.cpp').write_text(s)
