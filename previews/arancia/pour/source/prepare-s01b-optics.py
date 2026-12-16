"""Isolated S01B native asset-driven A/B study.
Requires the actual two generated material maps. Do not substitute procedural
noise or original splash imagery for missing files and report a pass.
Geometry/camera remain identical for all five modes; dry ice only.
"""
from pathlib import Path
import sys
p=Path(sys.argv[1])
def patch(s,a,b):
    assert s.count(a)==1,(a[:100],s.count(a))
    return s.replace(a,b)
dry=(p/"dry-lift.cpp").read_text()
dry=patch(dry,'#include "dry-ice.hpp"','#include "dry-ice.hpp"\nImage s01bIceDetail,s01bStreamDetail;')
dry=patch(dry,"    float lift,enterGlass,tip,camera,glassX,glassRadius,footX,footY,air;","    bool imageIce=false;\n    float lift,enterGlass,tip,camera,glassX,glassRadius,footX,footY,air;")
dry=patch(dry,"    V highball(float x,float y,V bg){",r"""    // Generated neutral interior detail is a signed optical modulator,
    // not an opacity sprite or measured height/normal map.
    V assetIce(V p,V n,V ray,V behind,int body){
        float u=sat(.5f+.70f*(p.x+.35f*p.z));
        float v=sat(.5f+.70f*(p.y-.35f*p.z));
        if(body&1)u=1-u;
        if(body&2)v=1-v;
        float detail=(s01bIceDetail.sample(1+509*u,1+509*v).x-128.f)/128.f;
        V normal=unit(n);
        float facing=sat(fabsf(dot(ray,normal)));
        float fres=.018f+.982f*powf(1-facing,5);
        V ref=studio(mirror(ray,normal));
        // Preserve underlying transmission; add neutral detail only where
        // light interacts with this local hull. No bright procedural cracks.
        V c=mix(behind*V{.93f,.97f,1.0f},V{172,181,185},.16f+.05f*detail);
        c=mix(c,ref,min(.58f,fres)*.75f);
        float keyFace=powf(sat(dot(normal,unit(V{-.52f,.58f,.63f}))),3.f);
        c=c+keyLight*(.065f*keyFace+.12f*max(0.f,detail)*(.30f+.70f*keyFace));
        c=c*(1-.19f*max(0.f,-detail));
        return c;
    }
    V highball(float x,float y,V bg){""")
dry=patch(dry,"if(which>=0)c=ice(p,n,unit(ray),c,0.f);","if(which>=0)c=imageIce?assetIce(p,n,unit(ray),c,which):ice(p,n,unit(ray),c,0.f);")
(p/"s01b-dry.generated.cpp").write_text(dry)
s=(p/"s01-native-stream-proof.cpp").read_text()
s=patch(s,'#include "dry-lift.cpp"','#include "s01b-dry.generated.cpp"')
s=patch(s,"V shade(int i,int j,bool withAtlas)","V shade(int i,int j,int mode)")
s=patch(s,"        if(withAtlas){\n            c=mix(c,tex,.22f*alpha);\n            c=mix(c,white,.29f*s(172,235,tex.y)*alpha);\n        }",r"""        if(mode==1||mode==3){
            c=mix(c,tex,.22f*alpha);
            c=mix(c,white,.29f*s(172,235,tex.y)*alpha);
        }else if(mode==2||mode==4){
            // Remapped cross-section and longitudinal texture coordinates.
            // The geometric silhouette, normal, refraction and thickness
            // are still computed by the native surface renderer.
            V tangent=unit(center(min(1.f,u+.001f))-center(max(0.f,u-.001f)));
            V across=unit(V{-tangent.y,tangent.x,0});
            float a=sat(.5f+.46f*dot(n,across));
            float b=sat(.12f+.76f*u-.48f*stamp);
            V detail=s01bStreamDetail.sample(1+509*a,1+1021*b);
            c=mix(c,detail,.27f);
            c=mix(c,white,.13f*s(172,245,detail.y));
        }""")
s=patch(s,"void proof(float time,bool withAtlas,unsigned char* out)","void proof(float time,int mode,unsigned char* out)")
s=patch(s,"        stamp=time;\n        renderDry","        stamp=time;imageIce=(mode==3||mode==4);\n        renderDry")
s=patch(s,"shade(i,j,withAtlas)","shade(i,j,mode)")
s=patch(s,"withAtlas,time,origin.x","mode,time,origin.x")
s=patch(s,"bool texture=atoi(argv[2]);","int texture=atoi(argv[2]);")
s=patch(s,"    if(w<128||w>2048)return 2;","    if(w<128||w>2048||texture<0||texture>4)return 2;")
s=patch(s,'    atlas.load(dir+"splash.rgba",1254,1254);','    atlas.load(dir+"splash.rgba",1254,1254);\n    s01bStreamDetail.load(dir+"stream-uv.rgba",512,1024);\n    s01bIceDetail.load(dir+"ice-detail.rgba",512,512);')
(p/"s01b-native.generated.cpp").write_text(s)
print("Prepared 5-mode native material comparison (no physical or camera change).")
