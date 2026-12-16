"""R03A choreography-only study. Preserve the validated R02 optics and D2b
simulation exactly. Change pre-emission and post-emission can poses only.
Generated sources are CI scratch files, never replacements for the originals.
"""
from pathlib import Path
import subprocess,sys
root=Path(sys.argv[1]);s=root/"source"
subprocess.run([sys.executable,str(s/"prepare-r02-native-optics.py"),str(s)],check=True)
def patch(text,a,b):
    assert text.count(a)==1,(a,text.count(a))
    return text.replace(a,b)
dry=(s/"r02-native-dry.generated.cpp").read_text()
a=dry.index("    virtual void poseDry(float t){")
b=dry.index("    V lighting(",a)
dry=dry[:a]+r"""    // Quintic ease has zero endpoint velocity and acceleration.
    static float q5(float a,float b,float t){
        float x=sat((t-a)/(b-a));
        return x*x*x*(10+x*(-15+6*x));
    }
    virtual void poseDry(float t){
        time=t;
        lift=q5(.31f,.98f,t);
        tip=q5(.81f,1.60f,t);
        // Preserve the established glass entrance and optical scale.
        enterGlass=k(.58f,1.36f);
        camera=1-.30f*k(.42f,1.17f);
        cs=camera;
        angle=1.70f*tip;rot=Rotation(angle);rev=Rotation(-angle);
        glassRadius=glassR*camera/.70f;
        glassX=.28f+1.13f*(1-enterGlass);
        V lipOffset=rot({.096f,-.49f,0})*cs;
        V pivot={.20f,-.315f,0};
        // A slower weighted release, slight leftward arc and delayed
        // mouth alignment; exact original registered pose by 1.60 s.
        float align=q5(.94f,1.60f,t);
        float arc=.025f*sin(pi*lift);
        ex=mix(-.225f*lift-arc,pivot.x-lipOffset.x,align);
        ey=mix(mix(-.056f,-.335f,lift)-.018f*sin(pi*lift),
               pivot.y-lipOffset.y,align);
        V foot=V{ex,ey,0}+rot({0,.511f,0})*cs;
        footX=foot.x;footY=foot.y;air=max(0.f,ground-footY);
    }
"""+dry[b:]
(s/"r03-dry.generated.cpp").write_text(dry)
pour=(s/"r02-native-pour.generated.cpp").read_text()
pour=patch(pour,'#include "r02-native-dry.generated.cpp"','#include "r03-dry.generated.cpp"')
pour=patch(pour,r"""        float leave=s(5.18f,6.55f,t);
        angle=1.70f*(1-.88f*leave);rot=Rotation(angle);rev=Rotation(-angle);
        ex-=1.13f*leave;ey-=.26f*leave;""",r"""        // First separate from the glass; then return toward upright.
        // All cached emission is finished before either movement begins.
        // Retain the exact old final off-stage pose.
        float separate=q5(5.18f,5.74f,t);
        float depart=q5(5.48f,6.70f,t);
        float returnTip=q5(5.48f,6.60f,t);
        angle=1.70f*(1-.88f*returnTip);rot=Rotation(angle);rev=Rotation(-angle);
        ex-=.30f*separate+.83f*depart;
        ey-=.11f*separate+.15f*depart;""")
# Smooth dry-to-wet shading only after the dry frame. At cache zero the
# exact dry renderer remains authoritative. No physical state interpolation.
(s/"r03-pour.generated.cpp").write_text(pour)
camera=(s/"r01-camera.cpp").read_text()
camera=patch(camera,'#include "integrated-pour.cpp"','#include "r03-pour.generated.cpp"')
(s/"r03-camera.generated.cpp").write_text(camera)
build=(s/"build-r01-camera.sh").read_text().replace("r01-serving","r03-serving").replace("r01-last","r03-last")
build=patch(build,' -I "$tmp" "$here/r01-camera.cpp"',' -DR02_ICE_BLEND=0.72f -I "$tmp" "$here/r03-camera.generated.cpp"')
# Retain legacy dry as the opening comparison.
(s/"build-r03-motion.generated.sh").write_text(build)
for name in ["r02.html","r02-controller.js"]:
    text=(root/name).read_text().replace("r02","r03").replace("R02 material motion study","R03 serving choreography study").replace("R02 intentionally","R03 intentionally")
    (root/name.replace("r02","r03")).write_text(text)
test=(s/"test-r01-camera.mjs").read_text().replace("r01.html","r03.html")
(s/"test-r03-motion.generated.mjs").write_text(test)
print("R03A pre-flow and post-cutoff choreography prepared.")
