"""Build an isolated optical alternative from R01 source, with no runtime edits.

The comparison retains the exact original package artwork, camera, scene
coordinates, simulation cache and floor palette. Only glass/ice/liquid/stream
optical functions change. This is a targeted approximate optical model,
not a physically based path tracer or a new fluid simulation.
"""
from pathlib import Path
import sys
root=Path(sys.argv[1])
def patch(s,a,b):
    assert s.count(a)==1,("expected unique source anchor",a[:80],s.count(a))
    return s.replace(a,b)

dry=(root/"dry-lift.cpp").read_text()
anchor="    V highball(float x,float y,V bg){"
dry=patch(dry,anchor,r"""    // Crystal highlights from rounded hull normals and Schlick-style
    // reflectance, rather than bright emissive-looking fracture streaks.
    V naturalIce(V p,V n,V ray,V behind,float wet,float path){
        float u=p.x+.64f*p.z,v=p.y-.83f*p.z;
        float fine=noise(78*u,72*v), cloud=noise(9*u,12*v)+.34f*noise(26*u,31*v);
        float grain=.018f*noise(19*u,17*v)+.008f*fine;
        V normal=unit(n+V{grain,.70f*grain,0});
        float cosine=sat(fabsf(dot(ray,normal)));
        float f0=mix(.018f,.00011f,wet);
        float fres=f0+(1-f0)*powf(1-cosine,5);
        // Preserve real scene color behind the ice; a subdued blue-neutral
        // internal scatter is thickness-dependent and weakens when wetted.
        float optical=1-expf(-1.45f*max(.0f,path));
        float haze=s(.08f,.55f,cloud)*optical*mix(.20f,.07f,wet);
        V c=mix(behind*V{.97f,.985f,.998f},V{172,181,184},haze);
        V ref=studio(mirror(ray,normal));
        c=mix(c,ref,min(.60f,fres)*mix(.76f,.28f,wet));
        float fracture=bell((u+.37f*v+.025f*noise(8*u,11*v))*77)*s(.12f,.54f,cloud);
        c=c+keyLight*(.055f*fracture*optical*mix(1.f,.25f,wet));
        // The first naturalIce pass made the cubes nearly disappear.
        // Reintroduce the source optical facet signal in a controlled
        // amount, rather than restoring the original uniformly bright ice.
        #ifndef R02_ICE_BLEND
        #define R02_ICE_BLEND .48f
        #endif
        V legacy=ice(p,n,ray,behind,wet);
        float facet=R02_ICE_BLEND*mix(1.f,.72f,wet);
        c=mix(c,legacy,facet);
        // A restrained directional key catches broad faces as well as
        // grazing edges. Internal scatter still follows hull thickness.
        float face=powf(sat(dot(normal,unit(V{-.52f,.58f,.63f}))),5.f);
        float glint=optical*face*mix(.095f,.038f,wet);
        c=c+keyLight*glint;
        return c;
    }
    V highball(float x,float y,V bg){""")
# Compute a rounded entry normal from adjacent calibrated planes.
dry=patch(dry,"depth=near;pt=o+ray*near-hull.center;n=entry;",r"""depth=near;pt=o+ray*near-hull.center;n=entry;
        V rounded{};V world=pt+hull.center;
        for(int i=0;i<hull.count;i++){
            const auto& p=hull.planes[i];V a={p[0],p[1],p[2]};
            rounded=rounded+a*bell((dot(a,world)+p[3])/.048f);
        }
        if(dot(rounded,rounded)>1e-6f)n=unit(entry*.43f+unit(rounded)*.57f);""")
dry=patch(dry,"if(which>=0)c=ice(p,n,unit(ray),c,0.f);","if(which>=0)c=naturalIce(p,n,unit(ray),c,0.f,.85f);")
# Restrained, non-emissive glass highlights, especially the opaque foot.
def glass_finish(s):
    for a,b in [
        ("float fres=.046f+.69f*powf(1-sat(z),3.1f);","float fres=.04f+.54f*powf(1-sat(z),4.f);"),
        ("float reflect=.37f*bell((x/outer+.85f)*34)+.28f*bell((x/outer-.83f)*51)+.14f*bell((x+.48f)*14);","float reflect=.22f*bell((x/outer+.85f)*41)+.17f*bell((x/outer-.83f)*54)+.065f*bell((x+.48f)*19);"),
        ("keyLight*(reflect+.24f*bell((ax/outer-.981f)*140))","keyLight*(reflect+.16f*bell((ax/outer-.981f)*140))"),
        ("V glassBase=bg*V{.61f,.56f,.58f}+keyLight*(.22f+.38f*bell((h-.11f)*35)+.34f*bell((h-.36f)*43)+.16f*cosf(29*h+2*a));","V glassBase=bg*V{.75f,.72f,.75f}+keyLight*(.10f+.24f*bell((h-.11f)*37)+.25f*bell((h-.36f)*47)+.075f*cosf(29*h+2*a));"),
        ("keyLight*(.35f*bell((h-.04f)*105)+.34f*bell((h-footH)*82))","keyLight*(.24f*bell((h-.04f)*105)+.23f*bell((h-footH)*82))"),
        ("(.70f+.22f*cosf(12*x))*bell((lip-.009f)*164)+.30f*bell(lip*105)","(.46f+.13f*cosf(12*x))*bell((lip-.009f)*164)+.19f*bell(lip*105)")
    ]:s=patch(s,a,b)
    return s
dry=glass_finish(dry)
(root/"r02-native-dry.generated.cpp").write_text(dry)
pour=(root/"integrated-pour.cpp").read_text()
pour=patch(pour,'#include "dry-lift.cpp"','#include "r02-native-dry.generated.cpp"')
start=pour.index("    V crystal(Hit")
end=pour.index("    V liquid(",start)
pour=pour[:start]+r"""    V crystal(Hit hit,V ray,V bg,float submerged){
        return naturalIce(hit.pt,hit.n,unit(ray),bg,submerged,max(0.f,hit.far-hit.near));
    }
"""+pour[end:]
pour=glass_finish(pour)
pour=patch(pour,"V tr={expf(-.74f*path),expf(-3.6f*path),expf(-6.4f*path)};","V tr={expf(-.55f*path),expf(-2.30f*path),expf(-4.8f*path)};")
pour=patch(pour,"V scatter={149+87*glow,16+42*glow,4+9*glow};","V scatter={143+75*glow,22+53*glow,5+12*glow};")
pour=patch(pour,"float glint=.44f*(1-expf(-grad*.72f))*s(.05f,.85f,m);","float glint=.30f*(1-expf(-grad*.72f))*s(.05f,.85f,m);")
(root/"r02-native-pour.generated.cpp").write_text(pour)
camera=(root/"r01-camera.cpp").read_text()
camera=patch(camera,'#include "integrated-pour.cpp"','#include "r02-native-pour.generated.cpp"')
# Preserve the opening exactly; render selected source frames only.
start=camera.index('    if(string(argv[4])!="frames")return 2;')
camera=camera[:start]+r"""    if(string(argv[4])!="frames")return 2;
    Dry baseline(w);CameraStudy scene(w);vector<unsigned char> pixels(w*w*3);
    for(int f:{0,84,216,444}){
        if(f==0)baseline.renderDry(0,pixels.data());
        else scene.renderFrame(f,states,pixels.data());
        fwrite(pixels.data(),1,pixels.size(),stdout);
    }
}
"""
(root/"r02-native-camera.generated.cpp").write_text(camera)
print("Created isolated optical comparison sources; original files unchanged.")
