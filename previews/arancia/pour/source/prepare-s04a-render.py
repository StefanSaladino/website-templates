"""S04A in-shot optical proof. Generate from the unchanged S03 renderer.
Primary jet: reconstructed 3D cross sections from UNWETTED simulated parcels.
Runoff: retained S03 volume splats. Pool: actual cached waterline. Optional
isolated image maps supplied as RGBA, never used as object silhouettes.
"""
from pathlib import Path
import subprocess,sys
p=Path(sys.argv[1])
subprocess.run([sys.executable,str(p/'prepare-s03-render.py'),str(p)],check=True)
def patch(s,a,b):
    assert s.count(a)==1,(a[:100],s.count(a));return s.replace(a,b)
s=(p/'s03-optics.generated.cpp').read_text()
s=patch(s,'struct Parcel {V p,v;float volume;};','struct Parcel {V p,v;float volume;bool contacted;};')
s=patch(s,'float a[7];readExact(f,a,7);p={{a[0],a[1],a[2]},{a[3],a[4],a[5]},a[6]};','float a[8];readExact(f,a,8);p={{a[0],a[1],a[2]},{a[3],a[4],a[5]},a[6],a[7]>.5f};')
s=patch(s,'magic!=0x41324332','magic!=0x41324334')
s=patch(s,'struct Hit {','Image iceDetail,streamDetail,metalDetail;bool useS04Maps=false;\nstruct Hit {')
# Keep geometry/collision unchanged, replace angular diffuse frost with
# local, body-registered neutral detail and controlled transmission.
start=s.index('    V crystal(Hit hit,')
end=s.index('    V liquid(',start)
s=s[:start]+r'''    V crystal(Hit hit,V ray,V bg,float submerged){
        V n=unit(hit.n);V view=unit(ray)*(-1);
        float ndv=sat(dot(n,view)),thick=max(0.f,hit.far-hit.near);
        float fres=.021f+.82f*powf(1-ndv,5);
        V p=hit.pt;
        // Body-local tri-planar microstructure; never use photo alpha as
        // geometry. Different offsets per rigid body, fixed over time.
        float detail=0,crack=0;
        if(useS04Maps){
            auto tex=[&](float a,float b){
                float u=a*.73f+hit.which*.173f,v=b*.73f+hit.which*.117f;
                u-=floorf(u);v-=floorf(v);
                return iceDetail.sample(1+u*509,1+v*509).x/255.f;
            };
            V w={fabsf(n.x),fabsf(n.y),fabsf(n.z)};float total=w.x+w.y+w.z;
            float d=(w.x*tex(p.z,p.y)+w.y*tex(p.x,p.z)+w.z*tex(p.x,p.y))/max(.001f,total);
            detail=(d-.5f)*2;crack=s(.61f,.88f,d);
        }else{
            detail=.26f*noise(23*p.x+17*p.z,25*p.y)+.16f*noise(67*p.x,61*p.y+19*p.z);
            crack=bell((p.x+.38f*p.y+.03f*noise(9*p.x,13*p.y))*135);
        }
        V refr=bg*V{.95f,.96f,.98f};
        // A low-scattering interior, broad reflections and thin bright
        // fracture lines rather than emissive frosted rocks.
        V reflected=studio(mirror(ray,n));
        float core=(1-expf(-1.2f*thick));
        V c=mix(refr,reflected,sat(fres+.08f*core));
        c=c*(1-.14f*max(0.f,-detail)*core);
        float glint=.24f*bell((n.x+.48f)*6)*s(.05f,.8f,ndv)+.14f*crack*core;
        c=c+keyLight*((.06f*max(0.f,detail)+glint)*(1-.60f*submerged));
        return c;
    }
'''+s[end:]
s=patch(s,'V tr={expf(-.74f*path),expf(-3.6f*path),expf(-6.4f*path)};','V tr={expf(-.43f*path),expf(-2.35f*path),expf(-4.9f*path)};')
s=patch(s,'V scatter={149+87*glow,16+42*glow,4+9*glow};','V scatter={103+72*glow,11+29*glow,3+6*glow};')
s=patch(s,'float sparkle=.32f*bubbles(x,h,17,.29f,31)+.16f*bubbles(x,h,29,.47f,55);','float sparkle=.17f*bubbles(x,h,17,.29f,31)+.12f*bubbles(x,h,29,.47f,55);')
s=patch(s,'float reflect=.37f*bell((x/outer+.85f)*34)+.28f*bell((x/outer-.83f)*51)+.14f*bell((x+.48f)*14);','float reflect=.25f*bell((x/outer+.85f)*34)+.20f*bell((x/outer-.83f)*51)+.075f*bell((x+.48f)*14);')
s=patch(s,'V glassBase=bg*V{.61f,.56f,.58f}+keyLight*(.22f+.38f*bell((h-.11f)*35)+.34f*bell((h-.36f)*43)+.16f*cosf(29*h+2*a));','V glassBase=bg*V{.69f,.62f,.62f}+keyLight*(.10f+.26f*bell((h-.09f)*46)+.23f*bell((h-.36f)*55)+.09f*cosf(38*h+2*a));')
(p/'s04-optics.generated.cpp').write_text(s)
s=(p/'s03-render.generated.cpp').read_text()
s=patch(s,'#include "s03-optics.generated.cpp"','#include "s04-optics.generated.cpp"')
# Do not splat primary jet twice. Independent contact/runoff still uses
# cached parcels, including the original volume and wet/depth masks.
s=patch(s,'            float sigmaMM=max(.56f,.78f*cbrtf(3.f*parcel.volume/(4*pi)));','            if(!parcel.contacted)continue;\n            float sigmaMM=max(.46f,.65f*cbrtf(3.f*parcel.volume/(4*pi)));')
s=patch(s,'    void renderStateS03(const State& state,int f,unsigned char*out){',r'''    struct Section{float mass=0,x=0,z=0,rad=0;int n=0;};
    void reconstructedJet(){
        // Fixed world-height slices, in units of the 33mm interior radius.
        // Each cross section's area = sampled liquid volume / slice length.
        // No independently animated centerline or authored arrival time.
        constexpr int N=360;constexpr float dh=1.0f/33.f;
        array<Section,N> bins{};
        for(const auto& a:st->parcels){
            if(a.contacted)continue;
            int i=int(floorf(a.p.y/dh));
            if(i<0||i>=N)continue;
            auto &b=bins[i];b.mass+=a.volume;b.x+=a.p.x*a.volume;b.z+=a.p.z*a.volume;b.n++;
        }
        int low=N,high=-1;
        for(int i=0;i<N;i++)if(bins[i].mass>.00001f){
            auto& b=bins[i];b.x/=b.mass;b.z/=b.mass;
            b.rad=sqrtf(b.mass/pi)/33.f; // mm^3 / 1mm -> mm^2, then normalize
            low=min(low,i);high=max(high,i);
        }
        if(high-low<2)return;
        // Fill only short sampling holes (<=3 mm), never join detached
        // regions across physically absent flow.
        for(int i=low+1;i<high;){
            if(bins[i].n){i++;continue;}
            int a=i-1,b=i;
            while(b<=high&&!bins[b].n)b++;
            if(b<=high&&b-a<=4)for(int j=i;j<b;j++){
                float u=float(j-a)/(b-a);bins[j].x=mix(bins[a].x,bins[b].x,u);
                bins[j].z=mix(bins[a].z,bins[b].z,u);
                bins[j].rad=mix(bins[a].rad,bins[b].rad,u);bins[j].n=1;
            }
            i=b;
        }
        auto filtered=bins;
        for(int i=low;i<=high;i++)if(bins[i].n){
            float total=0,x=0,z=0,r=0;
            for(int j=max(low,i-3);j<=min(high,i+3);j++)if(bins[j].n){
                float w=4-abs(j-i);total+=w;x+=w*bins[j].x;z+=w*bins[j].z;r+=w*sq(bins[j].rad);
            }
            filtered[i].x=x/total;filtered[i].z=z/total;filtered[i].rad=sqrtf(r/total);
        }
        auto point=[&](float h,float a,float radiusScale){
            int i=clamp(int(floorf(h)),low,high),j=min(i+1,high);float u=sat(h-i);
            Section b=filtered[i],c=filtered[j];if(!c.n)c=b;
            float xx=mix(b.x,c.x,u),zz=mix(b.z,c.z,u),yy=(h+.5f)*dh;
            float phase=tau*a;
            float r=mix(b.rad,c.rad,u)*radiusScale*(1+.045f*sin(3*phase+yy*24+elapsed*20)+.025f*sin(7*phase-yy*41+elapsed*29));
            float z=zz+r*sinf(phase),x=xx+r*cosf(phase);
            return world({GX+x*GR,FLOOR-(yy-.12f*z)*GR,z*GR});
        };
        // Only mesh connected occupied runs. Ridges modulate actual sampled
        // cross-sections at material scale; no whole-stream photo overlay.
        for(int a=low;a<=high;){
            while(a<=high&&!filtered[a].n)a++;
            int b=a;while(b<=high&&filtered[b].n)b++;b--;
            if(b-a>=2){
                surface(64,max(8,(b-a)*3),true,[&](float u,float v)->Vertex{
                    float h=mix(float(a),float(b),v);
                    float taper=.75f+.25f*s(0,.025f,v)*s(1,.975f,v);
                    return {point(h,u,taper),{},.28f,1};
                });
            }
            a=b+1;
        }
        // Jet is depth-tested against can/lid by the native rasterizer.
        // Dynamic ice depth is resolved against the same S03 optical rays.
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            int k=j*w+i;const Ray& hit=wet[k];if(hit.z<=-1)continue;
            V p=unproject(i,j);
            float gx=(p.x-GX)/GR,gy=(FLOOR-p.y)/GR;
            if(fabsf(gx)<1.045f&&gy<5.05f&&gy>-.19f){
                V ray={0,-.12f,-1},o={gx*.965f,gy+.12f,1.15f};
                if(fabsf(gx)<.99f&&gy<=rimH+.17f){
                    float z=sqrtf(max(0.f,.99f*.99f-gx*gx));
                    ray.x=-.10f*gx/max(.22f,z);o.x-=ray.x*(1-z);
                }
                Hit ice=iceHit(o,ray);
                if(ice.which>=0&&hit.z/GR<o.z+ray.z*ice.near)continue;
            }
            V n=unit(hit.normal);if(n.z<0)n=n*(-1);
            float h=(FLOOR-p.y)/GR,phase=atan2f(n.x,max(.001f,n.z));
            float optical=.14f+.86f*n.z;
            V through=base[clamp(j-int(n.y*2.8f),0,w-1)*w+clamp(i-int(n.x*3.8f),0,w-1)];
            V tr={expf(-.46f*optical),expf(-1.85f*optical),expf(-4.2f*optical)};
            V c=through*tr+V{201,55,7}*(V{1,1,1}-tr);
            float alpha=0;
            V tex=atlas.sample(640+390*sinf(phase*1.8f+h*2.4f),970+55*cosf(h*13+elapsed*15),&alpha);
            if(useS04Maps){
                float u=phase/tau+.5f,v=h*.65f+elapsed*3.4f;
                v-=floorf(v);tex=streamDetail.sample(1+sat(u)*509,1+v*1021,&alpha);
            }
            // Source image contributes fine optical color and highlights,
            // not alpha, not silhouette, not emission position.
            c=mix(c,tex,.33f*alpha);
            float strip=bell((n.x+.67f)*13),rim=bell((fabsf(n.x)-.92f)*24);
            c=mix(c,white,sat(.36f*strip+.23f*rim+.18f*powf(1-n.z,4)+.16f*s(185,245,tex.y)*alpha));
            base[k]=mix(base[k],c,hit.coverage);
        }
        fill(wet.begin(),wet.end(),Ray{});
    }
    void renderStateS03(const State& state,int f,unsigned char*out){''')
# Metal geometry stays same, use surface normals + local microdetail.
s=patch(s,'V n=unit(wet[k].normal);float lit=.58f+.30f*fabsf(n.z)+.12f*n.x;\n            base[k]=color*lit+keyLight*(.12f*bell((n.x+.47f)*8));',r'''V n=unit(wet[k].normal);
            V p=rev(unproject(k%w,k/w)-q.canCenter);
            float lit=.68f+.28f*fabsf(n.z)+.12f*n.x;
            float detail=.025f*sin(650*p.x+21*sin(31*p.y))+.014f*sin(930*p.y);
            if(useS04Maps){
                float u=p.x*2.6f+.5f,v=(p.y+.49f)*5.f+.5f;
                u-=floorf(u);v-=floorf(v);
                detail=(metalDetail.sample(1+u*509,1+v*509).x/255.f-.5f)*.24f;
            }
            // Keep the recessed interior dark and metallic highlights
            // on the actual moving annulus/tab/panel only.
            float bright=s(35,150,color.x);
            base[k]=color*(lit+detail*bright)+keyLight*(bright*(.22f*bell((n.x+.47f)*8)+.08f*bell((p.x+.08f)*32)));''')
s=patch(s,'lid(); // No analytic proxy jet: only the registered cache supplies liquid.','lid();reconstructedJet(); // Both primary jet and runoff are reconstructed from S03 data.')
s=patch(s,'    can.load(dir+"/rossa.rgba",1024,1536);atlas.load(dir+"/splash.rgba",1254,1254);',r'''    can.load(dir+"/rossa.rgba",1024,1536);atlas.load(dir+"/splash.rgba",1254,1254);
    if(FILE* f=fopen((dir+"/ice-detail.rgba").c_str(),"rb")){
        fclose(f);iceDetail.load(dir+"/ice-detail.rgba",512,512);
        streamDetail.load(dir+"/stream-uv.rgba",512,1024);
        metalDetail.load(dir+"/metal-detail.rgba",512,512);
        useS04Maps=true;
    }
    fprintf(stderr,"S04A materials=%s\n",useS04Maps?"isolated image maps + original atlas":"original atlas, neutral procedural fallback");''')
(p/'s04-render.generated.cpp').write_text(s)
print('S04A: generated in-context native surface reconstruction; no camera or simulation edits')
