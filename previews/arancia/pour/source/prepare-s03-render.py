"""Generate a read-only S03 renderer from the approved blocking and D2 optics.
No changes to S02B, old cache format, original renderer or public gallery.
The output uses actual saved parcels, six moving rigid bodies, and waterline.
Optical splats are provisional; S04 must improve the reconstructed surfaces.
"""
from pathlib import Path
import sys
p=Path(sys.argv[1])
def patch(s,a,b):
    assert s.count(a)==1,(a[:100],s.count(a));return s.replace(a,b)
s=(p/'integrated-pour.cpp').read_text()
s=patch(s,'count!=361','count!=517')
(p/'s03-optics.generated.cpp').write_text(s)
s=(p/'s02-blocking.cpp').read_text()
s=patch(s,'#define ARANCIA_DRY_LIBRARY\n#include "dry-lift.cpp"','#define ARANCIA_POUR_LIBRARY\n#include "s03-optics.generated.cpp"')
s=patch(s,'struct Blocking:Dry{','struct Blocking:Pour{')
s=patch(s,'Blocking(int w,float a):Dry(w),aspect(a){}','Blocking(int w,float a):Pour(w),aspect(a){}')
s=patch(s,'    void render(float t,unsigned char*out){',r'''    void projectParcels(){
        // Adapt D2 optical mass splat to the actual S02B camera gate.
        // Density depends on world-space pixel size, not zoom-dependent mass.
        fill(mass.begin(),mass.end(),0);
        fill(depthMass.begin(),depthMass.end(),0);
        float mmPerPixel=33.f*pix/(GR*q.g.z);
        impactEnergy=impactX=0;
        float energyWeight=0;
        for(const auto& parcel:st->parcels){
            if(parcel.p.y<rimH+.6f&&parcel.p.y>st->level-.12f){
                float e=parcel.volume*sqrtf(dot(parcel.v,parcel.v));
                impactX+=parcel.p.x*e;energyWeight+=e;
            }
            float sigmaMM=max(.56f,.78f*cbrtf(3.f*parcel.volume/(4*pi)));
            float sigma=max(.65f,sigmaMM/mmPerPixel);
            int r=max(2,int(ceilf(2.65f*sigma)));
            float factor=parcel.volume/(3.f*mmPerPixel*mmPerPixel*tau*sigma*sigma);
            for(int tap=-1;tap<=1;tap++){
                V p=parcel.p+parcel.v*(tap*.0034f);
                // Exact center-plane aperture anchor (no arbitrary .018 offset);
                // depth pitch matches the optical ray inside the glass.
                V projected=world({GX+p.x*GR,FLOOR-(p.y-.12f*p.z)*GR,0});
                float cx=projected.x*scale+w*.5f-.5f,cy=projected.y*scale+w*.5f-.5f;
                int i0=int(floorf(cx)),j0=int(floorf(cy));
                for(int j=max(0,j0-r);j<=min(w-1,j0+r);j++)for(int i=max(0,i0-r);i<=min(w-1,i0+r);i++){
                    float a=factor*expf(-.5f*(sq(i-cx)+sq(j-cy))/sq(sigma));
                    int id=j*w+i;mass[id]+=a;depthMass[id]+=a*p.z;
                }
            }
        }
        impactX=energyWeight>0?impactX/energyWeight:0;
        impactEnergy=sat(energyWeight/90000.f);
    }
    void renderStateS03(const State& state,int f,unsigned char*out){
        st=&state;stateIndex=f;elapsed=max(0.f,f/60.f-FLOW);
        render(f/60.f,out);
    }
    void render(float t,unsigned char*out){''')
s=patch(s,'pose(t);fill(solid.begin(),solid.end(),-2);fill(wet.begin(),wet.end(),Ray{});','pose(t);q.fill=st->level;projectParcels();fill(solid.begin(),solid.end(),-2);fill(wet.begin(),wet.end(),Ray{});')
s=patch(s,'            if(fabsf(p.x-GX)<1.045f*GR)c=glass(c,p);','            if(fabsf(p.x-GX)<1.045f*GR)c=glassPixel((p.x-GX)/GR,(FLOOR-p.y)/GR,c,k);\n            else if(z<-1)c=stream(c,k);')
s=patch(s,'        lid();jet();','        lid(); // No analytic proxy jet: only the registered cache supplies liquid.')
# Project parcel depth consistently with the physical glass. No change to
# the frozen camera, can path, aperture or destination.
s=patch(s,'if(argc!=7)return 2;','if(argc!=8)return 2;')
s=patch(s,'    can.load(dir+"/rossa.rgba",1024,1536);atlas.load(dir+"/splash.rgba",1254,1254);','    auto states=loadCache(argv[7]);\n    if(fabsf(fps-60)>1.e-5f||start<0||round(start*60)+n>states.size())return 2;\n    can.load(dir+"/rossa.rgba",1024,1536);atlas.load(dir+"/splash.rgba",1254,1254);')
s=patch(s,'        b.render(start+i/fps,rgb.data());','        int f=int(round(start*60))+i;\n        b.renderStateS03(states[f],f,rgb.data());')
(p/'s03-render.generated.cpp').write_text(s)
print('S03: generated cache-driven native renderer, locked S02 camera and provisional optics')
