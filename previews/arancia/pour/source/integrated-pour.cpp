// D2c optical proof: the D1 plate plus validated D2b state cache.
// Offline only; no external video or browser-drawn substitute.
#define ARANCIA_DRY_LIBRARY
#include "dry-lift.cpp"
#include <cstdint>
#include <stdexcept>
struct Mat3 {
    float m[9]{};
    V forward(V v)const{return {m[0]*v.x+m[1]*v.y+m[2]*v.z,m[3]*v.x+m[4]*v.y+m[5]*v.z,m[6]*v.x+m[7]*v.y+m[8]*v.z};}
    V inverse(V v)const{return {m[0]*v.x+m[3]*v.y+m[6]*v.z,m[1]*v.x+m[4]*v.y+m[7]*v.z,m[2]*v.x+m[5]*v.y+m[8]*v.z};}
};
struct Parcel {V p,v;float volume;};
struct State {float level,ml;V centers[6];Mat3 rotations[6];vector<Parcel> parcels;};
template<class T> void readExact(FILE* f,T* data,size_t n){
    if(fread(data,sizeof(T),n,f)!=n)throw runtime_error("Truncated physics cache");
}
vector<State> loadCache(const char* path){
    FILE* f=fopen(path,"rb");if(!f)throw runtime_error("Missing physics cache");
    uint32_t magic,count;readExact(f,&magic,1);readExact(f,&count,1);
    if(magic!=0x41324332||count!=361)throw runtime_error("Unexpected D2b cache header");
    vector<State> states(count);
    for(auto& st:states){
        uint32_t n;readExact(f,&st.level,1);readExact(f,&st.ml,1);readExact(f,&n,1);
        if(n>1000000||!isfinite(st.level)||!isfinite(st.ml))throw runtime_error("Invalid frame");
        for(auto& c:st.centers){float a[3];readExact(f,a,3);c={a[0],a[1],a[2]};}
        for(auto& r:st.rotations)readExact(f,r.m,9);
        st.parcels.resize(n);
        for(auto& p:st.parcels){float a[7];readExact(f,a,7);p={{a[0],a[1],a[2]},{a[3],a[4],a[5]},a[6]};}
    }
    if(fgetc(f)!=EOF)throw runtime_error("Trailing cache bytes");
    fclose(f);return states;
}
struct Hit {float near=4,far=4;V pt,n;int which=-1;};
struct Pour:Dry{
    const State* st=nullptr;int stateIndex=0;
    float elapsed=0,impactEnergy=0,impactX=0;
    vector<float> mass,depthMass;
    Pour(int w):Dry(w),mass(w*w),depthMass(w*w){}
    void poseDry(float t)override{
        elapsed=t;Dry::poseDry(84.f/48.f);
        // The D2b nozzle is stationary until emission stops. Withdrawal starts
        // only after the last emitted liquid has cleared the opening.
        float leave=s(5.18f,6.55f,t);
        angle=1.70f*(1-.88f*leave);rot=Rotation(angle);rev=Rotation(-angle);
        ex-=1.13f*leave;ey-=.26f*leave;
        V foot=V{ex,ey,0}+rot({0,.511f,0})*cs;
        footX=foot.x;footY=foot.y;air=max(0.f,ground-footY);
        time=84.f/48.f+t;
        fill(mass.begin(),mass.end(),0);fill(depthMass.begin(),depthMass.end(),0);
        // Project actual parcel volume, with short exposure integration.
        // Gaussian support is normalized so it represents thickness, not
        // independent hand-drawn droplets or an authored fill animation.
        const float mmPerPixel=33.f*pix/glassRadius;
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
                // Match the dry optical ray's slight downward pitch.
                float x=glassX+p.x*glassRadius;
                float y=ground-(p.y+.018f-.12f*p.z)*glassRadius;
                float cx=x*scale+w*.5f-.5f,cy=y*scale+w*.5f-.5f;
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
    Hit iceHit(V o,V ray){
        Hit best;
        for(int i=0;i<dryHullCount;i++){
            const auto& h=dryHulls[i];const auto& R=st->rotations[i];
            V local=R.inverse(o-st->centers[i])+h.center;
            V direction=R.inverse(ray),entry{};
            float lo=0,hi=4;
            for(int j=0;j<h.count;j++){
                const auto& p=h.planes[j];V n={p[0],p[1],p[2]};
                float a=dot(n,local)+p[3],b=dot(n,direction);
                if(fabsf(b)<1e-7f){if(a>0){lo=5;break;}continue;}
                float t=-a/b;
                if(b<0){if(t>lo){lo=t;entry=n;}}else hi=min(hi,t);
                if(lo>hi)break;
            }
            if(lo>hi||lo>=best.near||lo<0)continue;
            best.near=lo;best.far=hi;best.which=i;
            best.pt=local+direction*lo-h.center;
            if(dot(entry,entry)<.5f)entry=unit(best.pt);
            V point=local+direction*lo;
            V smooth{};
            for(int j=0;j<h.count;j++){
                const auto& q=h.planes[j];V n={q[0],q[1],q[2]};
                smooth=smooth+n*bell((dot(n,point)+q[3])/.034f);
            }
            V rounded=dot(smooth,smooth)>1.e-6f?unit(smooth):entry;
            best.n=R.forward(unit(entry*.62f+rounded*.38f));
        }
        return best;
    }
    float surfaceHeight(float x){
        // A small optical ripple approximation driven by the current
        // parcel energy; no change to the conserved mean volume.
        float radial=fabsf(x-impactX);
        float ripple=.014f*impactEnergy*sin(23*radial-18*elapsed)*bell(radial*1.25f);
        return st->level+.024f*powf(sat(fabsf(x)),10)+ripple;
    }
    V crystal(Hit hit,V ray,V bg,float submerged){
        V c=ice(hit.pt,hit.n,unit(ray),bg,submerged);
        float blend=s(0,.28f,elapsed);
        // Preserve D1 contrast, but avoid flat, opaque frosting. A modest
        // thickness-dependent cool scattering term leaves internal facets visible.
        float thickness=max(0.f,hit.far-hit.near);
        float core=(1-expf(-1.8f*thickness));
        float u=hit.pt.x+.57f*hit.pt.z+hit.which*.19f,v=hit.pt.y-.74f*hit.pt.z;
        float cloud=s(.05f,.38f,noise(12*u,14*v)+.42f*noise(37*u,44*v));
        V neutral=V{168,181,189}*mix(V{1,1,1},V{1,.71f,.48f},submerged);
        c=mix(c,neutral,blend*core*(.08f+.18f*cloud)*(1-.35f*submerged));
        float crack=bell((u+.38f*v+.025f*noise(9*u,13*v))*142)*s(.08f,.4f,noise(17*u,19*v));
        return c+keyLight*(blend*.12f*crack*core);
    }
    V liquid(V bg,float path,float x,float h){
        if(path<=0)return bg;
        V tr={expf(-.74f*path),expf(-3.6f*path),expf(-6.4f*path)};
        float glow=.45f+.55f*bell((x+.25f)*1.7f);
        V scatter={149+87*glow,16+42*glow,4+9*glow};
        // Optical approximation only: volume-derived waterline and
        // ray-length absorption, without an artist-animated fill mask.
        V c=bg*tr+scatter*(V{1,1,1}-tr);
        float body=s(.0f,.16f,path);
        float sparkle=.32f*bubbles(x,h,17,.29f,31)+.16f*bubbles(x,h,29,.47f,55);
        return c+keyLight*(sparkle*body);
    }
    bool column(V o,V d,float x,float y,float& lo,float& hi){
        if(st->ml<.00001f)return false;
        float r=.939f+.061f*s(footH,rimH,y);
        float a=sq(d.x)+sq(d.z),b=2*(o.x*d.x+o.z*d.z),c=sq(o.x)+sq(o.z)-r*r;
        float disc=b*b-4*a*c;
        if(disc<=0)return false;
        lo=max(0.f,(-b-sqrtf(disc))/(2*a));hi=min(4.f,(-b+sqrtf(disc))/(2*a));
        float water=surfaceHeight(x);
        // Clip the cylinder ray to liquid height and glass interior floor.
        float t0=(water-o.y)/d.y,t1=(footH-o.y)/d.y;
        lo=max(lo,min(t0,t1));hi=min(hi,max(t0,t1));return hi>lo;
    }
    V stream(V bg,int id,float fraction=1){
        float m=mass[id]*fraction;
        if(m<.008f)return bg;
        int i=id%w;
        float left=i>0?mass[id-1]:m,right=i<w-1?mass[id+1]:m;
        float up=id>=w?mass[id-w]:m,down=id+w<w*w?mass[id+w]:m;
        float grad=sqrtf(sq(right-left)+sq(down-up))*.5f;
        float a=1-expf(-m*.29f);
        V tr={expf(-.09f*m),expf(-.31f*m),expf(-.68f*m)};
        V c=bg*tr+V{180,44,5}*(V{1,1,1}-tr);
        // Thickness gradient highlights and a shallow refractive core.
        // They follow the solved projected stream rather than painted ribbons.
        float glint=.44f*(1-expf(-grad*.72f))*s(.05f,.85f,m);
        float core=s(.25f,2.7f,m);
        c=c+keyLight*(glint*(.54f+.46f*s(0,.75f,right-left)))+warm*(.10f*core);
        return mix(bg,c,sat(a+.14f*glint));
    }
    V glassPixel(float x,float y,V bg,int id){
        const float outer=.95f+.045f*s(0,rimH,y),ax=fabsf(x);
        if(ax>1.04f||y<-.19f||y>5.05f)return stream(bg,id);
        float z=sqrtf(max(0.f,outer*outer-x*x)),rim=sqrtf(max(0.f,1-x*x));
        bool above=y>rimH+.17f*rim+.022f;
        bool wall=ax<outer&&y>=-.12f*z&&y<=rimH+.17f*rim;
        float h=y+.17f*z;
        float lip=abs(abs(y-rimH)-.17f*rim);
        V ray={0,-.12f,-1},origin={x*.965f,y+.12f,1.15f};
        if(wall){ray.x=-.10f*x/max(.22f,z);origin.x-=ray.x*(1-z);}
        Hit hit=iceHit(origin,ray);
        if(!wall&&hit.which<0&&!(ax<=1.015f&&lip<.026f))return stream(bg,id);
        V c=bg*V{.91f,.91f,.94f};
        float lo=0,hi=0;bool wet=wall&&column(origin,ray,x,y,lo,hi);
        float parcelZ=mass[id]>.000001f?depthMass[id]/mass[id]:-10.f;
        bool streamBehind=hit.which>=0&&parcelZ<origin.z+ray.z*hit.near;
        if(streamBehind)c=stream(c,id);
        if(hit.which>=0){
            if(wet)c=liquid(c,max(0.f,hi-max(lo,hit.far)),x,h);
            float submerged=wet?sat((min(hi,hit.far)-max(lo,hit.near))/max(.001f,hit.far-hit.near)):0;
            c=crystal(hit,ray,c,submerged);
            if(wet)c=liquid(c,max(0.f,min(hi,hit.near)-lo),x,h);
        }else if(wet)c=liquid(c,hi-lo,x,h);
        if(!streamBehind)c=stream(c,id);
        if(wall&&!above){
            float a=asinf(clamp(x/outer,-1.f,1.f));
            V normal={sinf(a),.004f,cosf(a)};
            float fres=.046f+.69f*powf(1-sat(z),3.1f);
            c=mix(c,studio(mirror({0,-.141f,-1},normal)),fres);
            float reflect=.37f*bell((x/outer+.85f)*34)+.28f*bell((x/outer-.83f)*51)+.14f*bell((x+.48f)*14);
            c=c+keyLight*(reflect+.24f*bell((ax/outer-.981f)*140));
            c=c*(1-.43f*bell((ax/outer-.934f)*78));
            float foot=s(footH+.025f,footH-.025f,h);
            V glassBase=bg*V{.61f,.56f,.58f}+keyLight*(.22f+.38f*bell((h-.11f)*35)+.34f*bell((h-.36f)*43)+.16f*cosf(29*h+2*a));
            c=mix(c,glassBase,foot);
            c=c+keyLight*(.35f*bell((h-.04f)*105)+.34f*bell((h-footH)*82));
            c=c+keyLight*(.25f*bubbles(x,h,11,0,11)+.17f*bubbles(x,h,23,0,33));
            if(st->ml>.05f){
                float dy=h-surfaceHeight(x);
                float meniscus=bell(dy*112);
                float foam=bell((dy-.013f)*76)*impactEnergy*s(.04f,.55f,noise(28*x,12*elapsed)+.4f*noise(79*x,4*elapsed));
                c=c+keyLight*((.29f*meniscus+.13f*foam)*s(.05f,2.f,st->ml));
            }
        }
        if(ax<1.015f&&lip<.028f&&(!above||hit.which<0||hit.near>1.4f)){
            c=mix(c,V{78,18,16},bell(lip*56));
            c=c+keyLight*((.70f+.22f*cosf(12*x))*bell((lip-.009f)*164)+.30f*bell(lip*105));
        }
        return c;
    }
    V scenePixel(float x,float y)override{
        if(stateIndex==0)return Dry::scenePixel(x,y);
        V bg=lighting(x,y),c=movingCan(bg,x,y);
        int id=idx(y)*w+idx(x);
        float u=(x-glassX)/glassRadius,h=(ground-y)/glassRadius;
        if(fabsf(u)<1.045f)return glassPixel(u,h,c,id);
        // Mask the main can silhouette, while leaving the actual opening free.
        V p=rev({x-ex,y-ey,0})*(1/cs);
        if(fabsf(p.x)<.194f&&p.y>-.475f&&p.y<.511f&&solid[idx(p.y-.056f)*w+idx(p.x)]>-1)return c;
        return stream(c,id);
    }
    void renderState(const State& state,int i,unsigned char* out){
        st=&state;stateIndex=i;renderDry(i/48.f,out);
    }
};
#ifndef ARANCIA_POUR_LIBRARY
int main(int argc,char** argv){
    if(argc!=7){fprintf(stderr,"Usage: pour SIZE START COUNT CACHE TEXTURE_DIR FRAME_RATE_48\n");return 1;}
    int w=atoi(argv[1]),start=atoi(argv[2]),count=atoi(argv[3]);
    if(w<64||start<0||count<1||start+count>361||atoi(argv[6])!=48)return 2;
    auto states=loadCache(argv[4]);can.load(string(argv[5])+"/rossa.rgba",1024,1536);
    #pragma omp parallel
    {
        Pour scene(w);vector<unsigned char> pixels(w*w*3);
        #pragma omp for ordered schedule(dynamic,1)
        for(int i=start;i<start+count;i++){
            scene.renderState(states[i],i,pixels.data());
            #pragma omp ordered
            fwrite(pixels.data(),1,pixels.size(),stdout);
        }
    }
}

#endif
