"""R03B: contact-aware optical reconstruction using existing D2b parcel
positions, velocities, volumes and wet/contact flags. No new physics.
Run in a scratch checkout. R03A and earlier assets remain untouched.
"""
from pathlib import Path
import subprocess,sys
root=Path(sys.argv[1]);s=root/"source"
subprocess.run([sys.executable,str(s/"prepare-r03-motion.py"),str(root)],check=True)
def patch(t,a,b):
    assert t.count(a)==1,(a[:100],t.count(a))
    return t.replace(a,b)
pack=(s/"pack-pour-cache.py").read_text()
pack=patch(pack,"0x41324332","0x41324333")
pack=patch(pack,'            w=a["w"]','            w=a["w"]\n            wet=np.asarray(a["wet"],dtype=np.float32)\n            assert wet.shape==w.shape and np.all((wet==0)|(wet==1))')
pack=patch(pack,"np.column_stack([x,v,w])","np.column_stack([x,v,w,wet])")
(s/"pack-r03b-cache.generated.py").write_text(pack)
pour=(s/"r03-pour.generated.cpp").read_text()
pour=patch(pour,"#include \"r03-dry.generated.cpp\"","#include \"r03-dry.generated.cpp\"")
pour=patch(pour,"float volume;};","float volume,wet;};")
pour=patch(pour,"0x41324332","0x41324333")
pour=patch(pour,"float a[7];readExact(f,a,7);p={{a[0],a[1],a[2]},{a[3],a[4],a[5]},a[6]};","float a[8];readExact(f,a,8);p={{a[0],a[1],a[2]},{a[3],a[4],a[5]},a[6],a[7]};if(a[7]!=0&&a[7]!=1)throw runtime_error(\"Invalid contact flag\");")
pour=patch(pour,"vector<float> mass,depthMass;","vector<float> mass,depthMass,wetMass;")
pour=patch(pour,"mass(w*w),depthMass(w*w){}","mass(w*w),depthMass(w*w),wetMass(w*w){}")
pour=patch(pour,"fill(depthMass.begin(),depthMass.end(),0);","fill(depthMass.begin(),depthMass.end(),0);fill(wetMass.begin(),wetMass.end(),0);")
pour=patch(pour,"if(parcel.p.y<rimH+.6f&&parcel.p.y>st->level-.12f){","if(st->ml>.05f&&parcel.wet>.5f&&fabsf(parcel.p.y-st->level)<.32f){")
pour=patch(pour,"float factor=parcel.volume/(3.f*mmPerPixel*mmPerPixel*tau*sigma*sigma);\n            for(int tap=-1;tap<=1;tap++){\n                V p=parcel.p+parcel.v*(tap*.0034f);","""float factor=parcel.volume/(16.f*mmPerPixel*mmPerPixel*tau*sigma*sigma);
            // Exposure integration along the actual cached velocity.
            // Binomial tap weights sum to sixteen; wet contact parcels
            // use a shorter shutter to avoid dragging them through ice.
            constexpr float weights[]={1,4,6,4,1};
            for(int tap=-2;tap<=2;tap++){
                V p=parcel.p+parcel.v*(tap*mix(.0017f,.00085f,parcel.wet));""")
pour=patch(pour,"float a=factor*expf(-.5f*(sq(i-cx)+sq(j-cy))/sq(sigma));\n                    int id=j*w+i;mass[id]+=a;depthMass[id]+=a*p.z;","""float a=factor*weights[tap+2]*expf(-.5f*(sq(i-cx)+sq(j-cy))/sq(sigma));
                    int id=j*w+i;mass[id]+=a;depthMass[id]+=a*p.z;wetMass[id]+=a*parcel.wet;""")
pour=patch(pour,"float glint=.30f*(1-expf(-grad*.72f))*s(.05f,.85f,m);\n        float core=s(.25f,2.7f,m);\n        c=c+keyLight*(glint*(.54f+.46f*s(0,.75f,right-left)))+warm*(.10f*core);","""float contacted=sat(wetMass[id]/max(.00001f,mass[id]));
        float glint=mix(.23f,.37f,contacted)*(1-expf(-grad*.72f))*s(.05f,.85f,m);
        float core=s(.25f,2.7f,m);
        // Fresh flow has a softer transmitted core, while contact-driven
        // fragments have small brighter edge highlights. No drawn ribbon.
        c=c+keyLight*(glint*(.52f+.48f*s(0,.75f,right-left)))+warm*(mix(.12f,.065f,contacted)*core);""")
pour=patch(pour,"c=crystal(hit,ray,c,submerged);","""c=crystal(hit,ray,c,submerged);
            // Local sheen only where cached parcels have contacted ice
            // or glass; preserve the ice silhouette and depth ordering.
            float film=1-expf(-.22f*wetMass[id]);
            float facing=powf(1-sat(fabsf(dot(unit(ray),hit.n))),3);
            c=c+keyLight*(.10f*film*facing*(1-.7f*submerged));""")
(s/"r03b-pour.generated.cpp").write_text(pour)
camera=(s/"r03-camera.generated.cpp").read_text()
camera=patch(camera,'#include "r03-pour.generated.cpp"','#include "r03b-pour.generated.cpp"')
(s/"r03b-camera.generated.cpp").write_text(camera)
build=(s/"build-r03-motion.generated.sh").read_text().replace("r03-serving","r03b-serving").replace("r03-last","r03b-last").replace("pack-pour-cache.py","pack-r03b-cache.generated.py").replace("r03-camera.generated.cpp","r03b-camera.generated.cpp")
(s/"build-r03b-motion.generated.sh").write_text(build)
for name in ["r03.html","r03-controller.js"]:
    text=(root/name).read_text().replace("r03","r03b").replace("R03 serving choreography study","R03B contact-aware fluid study").replace("R03 intentionally","R03B intentionally")
    (root/name.replace("r03","r03b")).write_text(text)
(s/"test-r03b-motion.generated.mjs").write_text((s/"test-r03-motion.generated.mjs").read_text().replace("r03.html","r03b.html"))
print("R03B contact-aware optical candidate prepared.")
