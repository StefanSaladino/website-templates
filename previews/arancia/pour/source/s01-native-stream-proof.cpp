// S01 native optical A/B. Use the original asset pipeline and actual dry
// ARANCIA scene. An analytic tube is a MATERIAL coupon, not a solved pour.
// No preview/gallery modification, no new art, no production choreography.
#define ARANCIA_DRY_LIBRARY
#include "dry-lift.cpp"

struct StreamProof:Dry{
    StreamProof(int size):Dry(size){}
    V origin,contact;
    float stamp=0;

    // Smooth tube from registered legacy mouth toward glass rim. The dry
    // scene is fixed for this proof; physics and opening are separate gates.
    V center(float u) const{
        V p=mix(origin,contact,u);
        p.x+=.014f*sin(pi*u);
        p.y-=.035f*sin(pi*u);
        return p;
    }

    void geometry(){
        surface(160,216,true,[&](float a,float u)->Vertex{
            V p=center(u);
            V tangent=unit(center(min(1.f,u+.001f))-center(max(0.f,u-.001f)));
            V across=unit(V{-tangent.y,tangent.x,0});
            // Thin falling stream, small advected ridges; no noise per frame.
            float phase=tau*a;
            float wave=.06f*sin(phase*3+u*27-stamp*17)
                       +.035f*sin(phase*7-u*41+stamp*23);
            float r=.014f/sqrtf(1+1.7f*u)*(1+wave);
            V radial=across*cosf(phase)+V{0,0,sinf(phase)};
            return {p+radial*r,{},.22f+.18f*(1-u),1.f};
        });
    }

    V shade(int i,int j,bool withAtlas){
        int id=j*w+i;
        const Ray &hit=wet[id];
        V n=unit(hit.normal);
        if(n.z<0)n=n*(-1);
        V reflected=n*(2*n.z)-V{0,0,1};
        // Same optical vocabulary as the original Scene::glass:
        // depth, displaced background, warm transmission, reflected strips.
        float thickness=sat(hit.depth*(.28f+.72f*n.z));
        float bend=.007f+.037f*thickness*thickness;
        int ii=clamp(i-int(n.x*bend*scale),0,w-1);
        int jj=clamp(j-int(n.y*bend*scale),0,w-1);
        V through=base[jj*w+ii];
        V transmission={expf(-.60f*thickness),expf(-2.9f*thickness),expf(-5.8f*thickness)};
        float lit=sat(.50f-.40f*n.x-.27f*n.y+.18f*reflected.z);
        V c=through*transmission+mix(V{105,5,2},V{255,105,13},lit)*(V{1,1,1}-transmission);
        float u=sat((coord(j)-origin.y)/(contact.y-origin.y));
        V p=center(u);
        // Sample only the lower juice region of the SAME splash atlas.
        // Source color/detail is modulated, never an alpha-shaped sprite.
        float phase=atan2f(coord(i)-p.x,max(.001f,hit.z));
        float advect=phase+4.1f*u-stamp*4.2f;
        float alpha=0;
        V tex=atlas.sample(640+410*sinf(advect)+14*sinf(19*u),
            970+57*cosf(17*u-stamp*8)+20*sinf(7*advect+17*u),&alpha);
        if(withAtlas){
            c=mix(c,tex,.22f*alpha);
            c=mix(c,white,.29f*s(172,235,tex.y)*alpha);
        }
        float fres=powf(1-n.z,3.6f);
        float strip=bell((reflected.x+.66f)*23)*s(.88f,.58f,fabsf(reflected.y+.15f));
        float rim=bell((reflected.x-.91f)*20)+.6f*bell((reflected.x+.97f)*25);
        float spot=bell((reflected.y+.49f+.19f*reflected.x)*38);
        c=mix(c,white,sat(.71f*strip+.34f*rim+.38f*spot+.48f*fres));
        return mix(base[id],c,hit.coverage);
    }

    void proof(float time,bool withAtlas,unsigned char* out){
        stamp=time;
        renderDry(1.75f,out);
        for(int k=0;k<w*w;k++)base[k]={float(out[3*k]),float(out[3*k+1]),float(out[3*k+2])};
        // Dry's solid buffer is in original local can coordinates, so do not
        // pretend it is a valid world-space occlusion map for this coupon.
        fill(solid.begin(),solid.end(),-2);
        fill(wet.begin(),wet.end(),Ray{});
        origin=V{ex,ey,0}+rot({.096f,-.49f,0})*cs;
        contact={glassX,ground-rimH*glassRadius-.012f,0};
        if(contact.y<=origin.y)abort();
        geometry();
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            int k=j*w+i;
            if(wet[k].z<=-1)continue;
            V c=shade(i,j,withAtlas);
            out[k*3]=clamp(c.x+.5f,0.f,255.f);
            out[k*3+1]=clamp(c.y+.5f,0.f,255.f);
            out[k*3+2]=clamp(c.z+.5f,0.f,255.f);
        }
        fprintf(stderr,"material coupon: atlas=%d phase=%.3f mouth=(%.6f,%.6f) rim-target=(%.6f,%.6f)\n",withAtlas,time,origin.x,origin.y,contact.x,contact.y);
    }
};
int main(int argc,char**argv){
    if(argc!=5)return 2;
    int w=atoi(argv[1]);bool texture=atoi(argv[2]);float stamp=atof(argv[3]);
    if(w<128||w>2048)return 2;
    string dir=string(argv[4])+"/";
    can.load(dir+"rossa.rgba",1024,1536);
    atlas.load(dir+"splash.rgba",1254,1254);
    StreamProof scene(w);vector<unsigned char> rgb(w*w*3);
    scene.proof(stamp,texture,rgb.data());
    fwrite(rgb.data(),1,rgb.size(),stdout);
}
