// ARANCIA | Macro product shot. Ortho camera faces -Z, +Y points down.
// Build in source/build.sh. All lengths are relative to the fruit texture.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <string>
#include <random>
using namespace std;
constexpr float pi=M_PI, tau=2*pi, frame=1.36f;
float sq(float a){return a*a;}
float sat(float x){return min(1.f,max(0.f,x));}
float s(float a,float b,float x){float f=sat((x-a)/(b-a));return f*f*(3-2*f);}
float bell(float a){return expf(-a*a);}
float mix(float a,float b,float k){return a+(b-a)*k;}
struct V{
    float x=0,y=0,z=0;
    V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
    V operator*(float k)const{return {x*k,y*k,z*k};}
    V operator*(V p)const{return {x*p.x,y*p.y,z*p.z};}
};
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V unit(V p){return p*(1.f/sqrtf(1.e-19f+dot(p,p)));}
V mix(V a,V b,float u){return a+(b-a)*u;}
struct Rotation{
    float c,s;
    Rotation(float a):c(cosf(a)),s(sinf(a)){}
    V operator()(V p)const{return {c*p.x-s*p.y,s*p.x+c*p.y,p.z};}
};
using byte4=array<unsigned char,4>;
struct Image{
    int w,h;
    vector<byte4> tex;
    void load(string path,int width,int height){
        w=width;h=height;tex.resize(w*h);FILE* f=fopen(path.c_str(),"rb");
        if(!f||fread(tex.data(),4,w*h,f)!=size_t(w*h))abort();
        fclose(f);
    }
    V rgb(int i)const{auto p=tex[i];return {float(p[0]),float(p[1]),float(p[2])};}
    V sample(float x,float y,float* alpha=nullptr)const{
        if(x<0||x>=w-1||y<0||y>=h-1){if(alpha)*alpha=0;return {};}
        int ix=x,iy=y,i=iy*w+ix;float a=x-ix,b=y-iy;
        if(alpha)*alpha=mix(mix(tex[i][3],tex[i+1][3],a),mix(tex[i+w][3],tex[i+w+1][3],a),b)/255;
        return mix(mix(rgb(i),rgb(i+1),a),mix(rgb(i+w),rgb(i+w+1),a),b);
    }
} fruit,atlas,can;
constexpr V cream{255,242,217}, white{255,251,238};
struct Ray{float z=-2;V normal;float depth=0,coverage=1;};
struct Scene{
    int w;
    float pix,scale,t,open,fall,bloom,form,flush,land,roll,rise;
    Rotation turn,inv;
    vector<V> base;
    vector<float> solid;
    vector<Ray> wet;
    Scene(int width):w(width),pix(frame/w),scale(w/frame),turn(0),inv(0),
        base(w*w),solid(w*w),wet(w*w){}
    V screen(V p)const{return turn(p)+V{0,rise,0};}
    float coord(int a)const{return (a+.5f-w*.5f)*pix;}
    int idx(float x)const{return clamp(int(x*scale+w*.5f),0,w-1);}
    float e(float a,float b){return s(a,b,t);}
    static float tilt(float t){
        auto ramp=[&](float a,float b){return s(a,b,t);};
        return -.034f-.092f*ramp(0,1.34f)+.34f*ramp(1.24f,3.47f)-.14f*ramp(3.35f,5.23f)+.041f*ramp(5.14f,6.12f);
    }
    static float height(float t){
        return -.035f*sinf(pi*s(0,1.45f,t))+.038f*s(.34f,1.64f,t)-.074f*s(1.62f,2.91f,t)+.069f*s(4.03f,5.39f,t)-.013f*s(5.35f,6.17f,t);
    }
    void pose(float time){
        t=time;open=e(.34f,1.64f);fall=e(1.47f,2.56f);
        bloom=e(.89f,1.82f);form=e(1.62f,2.91f);
        flush=e(2.58f,5.04f);land=e(4.51f,5.74f);
        roll=tilt(t);rise=height(t);
        turn=Rotation(roll);inv=Rotation(-roll);
        fill(solid.begin(),solid.end(),-2);fill(wet.begin(),wet.end(),Ray{});
    }
    // Project both cut planes of the sphere. Their common seam separates as
    // the two faces turn towards the camera. The leaf travels with the rind.
    void orange(int sign){
        float size=1-.25f*open-.51f*fall, radius=.433f;
        float gap=.18f*open+.05f*open*(1-open)-.082f*fall;
        float tip=.505f*open+.32f*fall, st=sinf(tip),ct=cosf(tip);
        float swivel=.047f*open+.28f*fall;
        Rotation local(-roll-sign*swivel),face(sign*(open*.13f+fall*.68f));
        V center=screen({sign*(.017f*open-.017f*fall),sign*gap,0});
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            int k=j*w+i;
            V p=local(V{coord(i),coord(j),0}-center)*(1/size);
            float x=p.x,y=sign*p.y;
            if(y< -st*radius || x<-.45f || x>.56f || y>.556f)continue;
            float a=1,z=0;
            V c;
            if(st>.00001f && sq(x)+sq(y/st)<sq(radius)){
                V uv=face({x,p.y/st,0});
                float r=sqrtf(sq(uv.x)+sq(uv.y))/radius;
                c=atlas.sample(620+uv.x*271/radius,315+uv.y*271/radius,&a);
                c=mix({234,119,16},c,a);a=1;
                z=y/st*ct;
                float sheen=bell((uv.x+.14f+.15f*open-.55f*fall)*9+uv.y*1.1f);
                c=mix(c*V{1,.95f,.9f},white, .13f*sheen*sq(c.x/255));
                c=mix(c,{255,189,66},.62f*s(.972f,.997f,r));
            }else{
                if(y<0)continue;
                float r=sq(radius)-x*x-y*y;
                z=sqrtf(max(0.f,r));
                float u=x+.024f*open*(1-sq(x/radius))*s(0,.15f,z);
                c=fruit.sample(552+1254*u,691+1254*p.y,&a);
                if(a<.02f)continue;
                c=mix(c,white,.09f*open*bell((x+.28f-open*.13f)*8)*s(0,.25f,z));
                if(z<.01f)z=.01f;
            }
            float depth=(z-.35f*fall)*size;
            if(depth>=solid[k]){
                solid[k]=depth;base[k]=mix(base[k],c,a);
            }
        }
    }
    // Sample the label along the cylindrical surface, with moving softbox
    // reflections. Profile includes the rolled seam and lower bevel.
    void package(){
        float yaw=.37f*(1-e(2.53f,5.6f))-.045f*bell((t-5.f)*2);
        const float profile[][3]={
            {-.517f,-.017f,.025f},{-.514f,-.081f,.084f},{-.507f,-.139f,.143f},
            {-.5f,-.162f,.164f},{-.494f,-.167f,.169f},{-.48f,-.167f,.169f},
            {-.476f,-.163f,.165f},{-.464f,-.167f,.168f},{-.438f,-.18f,.182f},
            {-.424f,-.183f,.184f},{-.4f,-.183f,.184f},{.42f,-.188f,.187f},
            {.456f,-.188f,.187f},{.466f,-.185f,.184f},{.48f,-.177f,.176f},
            {.495f,-.169f,.168f},{.50f,-.165f,.161f},{.505f,-.143f,.132f},
            {.51f,-.074f,.066f},{.511f,-.04f,.021f}
        };
        Rotation baked(.115f);
        float sizeFactor=.55f+.45f*e(2.23f,2.78f);
        for(int j=0;j<w;j++)for(int i=idx(-.34f);i<=idx(.34f);i++){
            int k=j*w+i;V p=inv({coord(i),coord(j)-rise,0})*(1/sizeFactor);
            float y=p.y;
            if(y<profile[0][0]||y>profile[size(profile)-1][0])continue;
            int h=1;while(profile[h][0]<y)h++;
            auto a=profile[h-1],b=profile[h];float f=(y-a[0])/(b[0]-a[0]);
            float l=mix(a[1],b[1],f),r=mix(a[2],b[2],f);
            float x=p.x+.005f;if(x<l||x>r)continue;
            float u=(2*x-l-r)/(r-l),z=sqrtf(max(0.f,1-u*u));
            float sh=yaw*s(-.48f,-.42f,y)*s(.47f,.44f,y);
            float v=u-sh*z*z*(1+.45f*u*sh);
            V uv=baked({.5f*(l+r+v*(r-l)),y,0});
            V c=can.sample(512+(uv.x-.005f)*1204.706f,727+uv.y*1204.706f);
            float shine=bell((u+.81f-.96f*e(3.06f,5.92f))*6.7f);
            float spec=(.17f*shine+.15f*bell((u-.83f)*24))*s(6.16f,4.75f,t);
            base[k]=mix(c*(1-sh*u*.55f),white,spec);
            solid[k]=.181f*z*sizeFactor*(1-.25f*s(.445f,.515f,fabsf(y)));
        }
    }
    struct Vertex{V p,n;float d,coverage=1;};
    void tri(Vertex a,Vertex b,Vertex c){
        V u=b.p-a.p,v=c.p-a.p;
        float det=u.x*v.y-v.x*u.y;
        if(fabsf(det)<1.e-12f)return;
        int x0=idx(min({a.p.x,b.p.x,c.p.x})),x1=idx(max({a.p.x,b.p.x,c.p.x}));
        int y0=idx(min({a.p.y,b.p.y,c.p.y})),y1=idx(max({a.p.y,b.p.y,c.p.y}));
        V dn=b.n-a.n,en=c.n-a.n;
        for(int j=y0;j<=y1;j++){
            float y=coord(j)-a.p.y;
            for(int i=x0;i<=x1;i++){
                float x=coord(i)-a.p.x;
                float f=(x*v.y-y*v.x)/det,g=(u.x*y-u.y*x)/det;
                if(f<-.00001f||g<-.00001f||f+g>1.00001f)continue;
                int k=j*w+i;
                float z=a.p.z+u.z*f+v.z*g;
                if(z>wet[k].z&&z>solid[k]-.001f){
                    float mask=a.coverage+f*(b.coverage-a.coverage)+g*(c.coverage-a.coverage);
                    if(mask>.001f)wet[k]={z,a.n+dn*f+en*g,a.d+(b.d-a.d)*f+(c.d-a.d)*g,mask};
                }
            }
        }
    }
    template<class F>void surface(int m,int n,bool wrap,F make){
        vector<Vertex> pts((m+1)*(n+1));
        auto at=[&](int i,int j)->Vertex&{return pts[i*(n+1)+j];};
        for(int i=0;i<=m;i++)for(int j=0;j<=n;j++)
            at(i,j)=make(float(i)/m,float(j)/n);
        for(int i=0;i<=m;i++)for(int j=0;j<=n;j++){
            V a=at(i==m?(wrap?1:m):i+1,j).p-at(i==0?(wrap?m-1:0):i-1,j).p;
            V b=at(i,min(n,j+1)).p-at(i,max(0,j-1)).p;
            at(i,j).n=unit(cross(a,b));
        }
        for(int i=0;i<m;i++)for(int j=0;j<n;j++){
            tri(at(i,j),at(i+1,j),at(i,j+1));
            tri(at(i+1,j),at(i+1,j+1),at(i,j+1));
        }
    }
    // The liquid skin expands from the cut, carries a bank of travelling
    // capillary waves, then collects in a crown and separates into drops.
    float drift(){
        // Keep the fresh cut almost still. Shear develops as the can turns.
        float dt=t-1.04f;
        return mix(2.82f+.15f*(t-2.58f),1.88f*dt-.62f*sinf(dt*1.3f),e(2.13f,2.93f));
    }
    void juice(){
        if(t<.76f||t>=4.79f)return;
        float burst=e(.61f,1.49f),drain=e(3.18f,4.51f),full=e(1.39f,2.67f);
        float curl=.26f*e(1.2f,1.83f)*(1-e(1.88f,2.45f));
        float thin=e(2.20f,3.54f);
        float body=.316f*burst-.097f*e(1.71f,2.49f)-.021f*thin;
        float time=t-1.04f;
        surface(464,156,true,[&](float u,float v)->Vertex{
            float a=tau*u;
            float q=a-drift();
            float wave=.034f*sinf(2*q+.3f)+.026f*sinf(3*q-1)+.018f*cosf(7*q+time);
            float fast=.017f*sinf(5*q+time)+.006f*cosf(12*q-2*time)+.003f*sinf(23*q);
            float b=burst*mix(.021f,.061f,bloom)+.481f*full;
            float gather=.27f+.73f*e(1.48f,2.45f);
            wave*=gather;fast*=gather;
            float lower=b+burst*((.66f-.48f*form)*wave+(.74f-.38f*form)*fast);
            float upper=-b+burst*((1-.40f*form)*wave-.49f*fast);
            float spill=a-.52f*time;
            float thread=powf(.5f+.5f*cosf(5*spill+.89f*sinf(3*spill)+.4f*time),9);
            float edge=.123f*sinf(spill+.7f)+.088f*cosf(2*spill+.51f*time)+.047f*sinf(3*spill-1.41f)+.023f*sinf(7*spill+time);
            float travel=flush*1.19f+(.91f*edge-.144f*thread+.028f*cosf(9*spill))*
                         e(2.73f,3.41f)*(1-e(4.39f,5.07f));
            upper+=max(-.012f,travel);
            // Let the juice follow the rolled bottom seam. At its leading
            // edge the film pinches off in lobes, never a flat disk.
            lower-=.043f*e(2.64f,3.32f);
            lower+=drain*(.026f*sinf(3*spill+time)+.016f*cosf(6*q)+.014f*thread);
            lower-=.026f*drain;
            float breaking=e(1.32f,1.94f)*(1-e(2.28f,2.78f));
            upper+=breaking*(.056f*sin(3*q+2*time)+.058f*cosf(q-.83f)-.018f*sinf(8*q));
            lower+=breaking*(.033f*cosf(3*q-4*time)+.055f*sinf(2*q+1.9f)+.028f*cosf(8*q+time));
            float width=lower-upper;
            float film=s(.001f,.044f,width)*(1-e(4.48f,4.79f));
            upper=min(upper,lower);
            float f=.5f-.5f*cosf(pi*v);
            float y=mix(upper,lower,f)+.063f*burst*(1-full);
            float shear=e(2.29f,3.24f);
            float phase=q-y*3.1f*shear+.19f*sinf(4*q-9*y+time);
            float turbulence=.8f*sinf(2*q+9*y-time)+.47f*sinf(7*q+24*y+time);
            turbulence+=(1-shear)*(.59f*sinf(5*q-13*y+time)+.38f*cosf(3*q-26*y+time*2));
            
            float rip=.016f*sinf(3*phase-4*y+turbulence)+.006f*cosf(5*phase-8*y+time+2*turbulence)+
                      .004f*sinf(12*q+48*y+2.6f*sinf(3*phase)-time);
            rip+=.0018f*sinf(18*q-71*y+2*sinf(4*phase+time))+.0012f*cosf(31*q+110*y+3*sinf(8*q+5*y));
            float flicker=1-e(2.55f,3.41f);
            rip+=flicker*(.009f*sinf(6*q+19*y+turbulence*3+2*time)+.005f*cosf(13*q-25*y+turbulence*2)
                         +.003f*sinf(18*q+38*y+turbulence*4)+.0014f*cosf(29*q-53*y+4*sinf(4*q+11*y)));
            float rim=powf(1-f,7)+.7f*powf(f,9);
            // Downward acceleration shears the hollow spinning sheet into rivulets.
            float spin=q+(1.2f+2.38f*shear)*y-.63f*sq(time-1)+.21f*sinf(3*q+6*y);
            float bands=sinf(3*spin)+.48f*sinf(7*spin+5*y+time)+.21f*sinf(11*spin-4*y);
            float lane=s(.05f,1.45f,bands);
            float base=body+burst*rip*(.9f+.1f*shear)*(1.2f-.72f*form+.32f*rim)+thin*(.056f*lane-.011f);
            float spread=bell((y+.04f+.11f*sinf(phase))/.16f);
            float r=base+.082f*curl*spread+.009f*rim;
            float roundness=s(.31f,.58f,fabsf(y))*(1-s(2.46f,2.90f,t));
            r-=.075f*roundness;
            r+=.021f*curl*sinf(phase*2+time);
            r+=breaking*(.041f*sinf(4*q+6*y+time)+.018f*sinf(6*q-11*y-2*time)
                          +.041f*rim*cosf(q*3+6*y+2*time));
            r+=.023f*bell((f-.14f)*8)*e(3,3.5f)*(1-e(4.35f,4.79f));
            r-=.010f*form*s(.38f,.54f,fabsf(y));
            // Round the two free edges instead of trimming the surface flat.
            r-=.034f*(bell(v*23)+bell((1-v)*23))*burst;
            r+=.012f*burst*bell((f-.08f)*19)*(.67f+.3f*sinf(3*q+time));
            float cuff=s(.36f,.53f,y)*thin;
            r-=cuff*(.023f+.036f*sq(f))+.025f*drain*s(.38f,.474f,y);
            r+=drain*(.021f+.013f*cosf(5*phase))*sin(pi*f)*film;
            y-=cuff*(.018f*sq(f)+.008f*cosf(4*q+6*f));
            r*=mix(.69f,1,film);
            float depth=(.50f+.27f*cosf(4*phase-3*y)+.18f*sinf(7*phase+time));
            depth=mix(depth,.09f+.16f*depth+.5f*lane+.13f*rim,thin)*film;
            return {screen({r*sinf(a),y,r*cosf(a)}),{},depth,film};
        });
    }
    // Bridges of juice pinned to the two moving cut faces. They thin
    // under tension, part at different times and retract into beads.
    void meniscus(){
        if(t<.42f||t>1.74f)return;
        float size=1-.25f*open-.51f*fall,tip=.505f*open+.32f*fall;
        float gap=.18f*open+.05f*open*(1-open)-.082f*fall;
        for(int i=0;i<6;i++){
            float seed=i*32.89f,base=.5f+.5f*sinf(seed*2.177f);
            float x=.325f*sin(i*2.404f+.41f);
            float z=(.16f+.178f*cosf(i*5.21f))*sqrtf(1-sq(x/.435f));
            auto contact=[&](int side){
                V p=Rotation(side*(.047f*open+.28f*fall))({x*size,side*z*size*sinf(tip),z*size*cosf(tip)});
                return p+V{side*(.017f*open-.017f*fall),side*gap,.004f};
            };
            V a=contact(-1),b=contact(1);
            float dt=t-(.612f+.147f*base+.078f*sinf(seed));
            float amount=e(.43f+.12f*base,.69f)*(1-s(.12f,.43f,dt));
            float width=(.004f+.008f*sq(base))*amount;
            float neck=.42f+.23f*sinf(3*seed);
            float u=s(0,.14f,dt);
            for(int j=0;j<=110;j++){
                float f=j/110.f;
                float thin=1-s(-.17f,.04f,dt)*bell(9*(f-neck));
                float g=mix(f,1.f,u*s(neck-.018f,neck+.022f,f));
                g*=1-u*s(neck+.022f,neck-.018f,f);
                V p=mix(a,b,g);
                p.x+=.007f*sinf(pi*g)*sinf(seed+t*4);
                p.y+=.045f*u*sinf(pi*g);
                float r=width*(.39f+.76f*powf(fabsf(2*f-1),6)+.16f*sinf(pi*f+seed)
                         +.36f*bell(17*(f-neck+.13f)))*thin;
                if(dt<0||fabsf(f-neck)>.022f)bead(screen(p),r,0,1);
            }
            if(dt>0&&i%3!=0){
                V p=mix(a,b,neck);
                p.y+=1.28f*sq(dt);
                p.x+=.086f*dt*cosf(seed);
                bead(screen(p),width*.77f,pi*.5f,1+.38f*bell(13*dt));
            }
        }
    }
    // A shallow fan runs out along each edge of the cut. The two lips
    // leave the fruit at slightly different speeds, then fall under gravity.
    void fans(){
        if(t<.88f||t>=2.87f)return;
        for(int side:{-1,1}){
            const float start=side>0?.87f:1.057f;
            if(t<start)continue;
            auto lip=[&](float u,float v)->Vertex{
                float q=(u-.5f)*2.f,phase=q*3.16f+.83f*side;
                float lobe=.55f+.26f*cosf(4*phase+.64f*sinf(phase))+.19f*sinf(7*phase+side);
                float delay=.083f*sinf(2*phase)+.13f*q*q;
                float age=max(0.f,t-start-delay);
                float out=s(0,.87f,age),reach=s(0,.58f,age)*(1-s(.69f,1.26f,age));
                float lane=s(1,.39f,fabsf(q));
                float radial=.19f+.049f*s(0,.52f,age)-.10f*s(.51f,1.32f,age);
                float distance=lane*reach*(.142f+.138f*out+.077f*sq(lobe)+.043f*sinf(3*phase));
                float x=radial+.014f*out*sin(4*phase+v*4)+v*distance;
                float z=q*(.19f+.10f*out)+.103f*reach*v+.13f*(1-v)+.014f*sinf(6*phase-age);
                float velocity=(side>0?.268f:.12f)+.107f*lobe+.095f*cosf(2*phase+.45f)+.091f*sinf(5*phase);
                float y=.064f-.032f*out+.05f*q+.014f*reach*sinf(4*phase-3*age);
                float flight=max(0.f,age-.16f);
                y+=v*lane*(flight*(-velocity+.339f*flight)-.052f*reach*sq(lobe));
                y+=reach*(.037f*sin(pi*v)+.014f*sinf(8*phase+4*v+age)+.006f*cosf(14*phase-5*v));
                x+=reach*(.014f*sinf(6*phase+7*v-age)+.006f*sinf(18*phase+4*v));
                float rim=bell(21*(v-.965f));
                y-=rim*reach*.014f;
                y+=reach*(.019f*sinf(2*phase+6*v-age*3)+.009f*sinf(7*phase+9*v)
                  +.005f*cosf(21*phase+6*v)+.002f*sinf(38*phase-15*v));
                z+=.017f*reach*sinf(3*phase+12*v+2*age);
                x+=.01f*reach*sinf(10*phase+v*9);
                z+=.044f*reach*cosf(phase+7*v);
                float breakup=.58f+.24f*sinf(4*phase+v*3)+.14f*sinf(7*phase-4*v)+.08f*sinf(17*phase+v*5);
                float skin=1-s(.77f,1.19f,age)*sin(pi*v)*s(.34f,.78f,breakup);
                float coverage=skin*s(.072f,.35f,age)*s(1.26f,.83f,age)*s(1,.76f,fabsf(q));
                return {screen({side*x,y,z}),{},.47f-.24f*v+.13f*rim,coverage};
            };
            surface(228,48,false,lip);
            for(int i=0;i<27;i++){
                float seed=41.351f*i+side;
                float u=.12f+.76f*(i+.3f*sin(seed))/27;
                V root=lip(u,1.f).p;
                float length=.5f+.5f*cosf(seed*4.23f);
                float power=s(.24f,.69f,t-start)*s(1.24f,.82f,t-start);
                float cut=s(.63f,1.02f,t-start);
                V vel={side*(.019f+.045f*length),-.057f*sq(length)+.072f*cut,.034f*sinf(seed)};
                for(int j=0;j<21;j++){
                    float g=j*.05f,thin=1-cut*bell(8*(g-.62f));
                    V p=root+vel*(power*g)+V{0,.023f*g*g*power,0};
                    bead(p,power*thin*(.0025f+.004f*length)*(.95f+.4f*cosf(tau*g)),0,1);
                }
            }
        }
    }
    // The last spiral spills over one shoulder of the wrap, then the other.
    // The lip keeps moving outward as the trailing edge catches it.
    void release(){
        if(t<=3.435f||t>=5.85f)return;
        for(int side:{-1,1}){
            float start=side<0?3.435f:3.87f;
            float dt=t-start;
            if(dt<=0||dt>=1.96f)continue;
            auto wing=[&](float u,float v,float age)->Vertex{
                float push=s(0,.69f,age),turn=s(.11f,1.18f,age);
                float peel=s(.63f,1.28f,age);
                float q=3.96f*u+.71f*side;
                float energy=s(0,.31f,u)*s(1,.67f,u);
                float crest=.5f+.5f*cosf(8*q+1.2f*sinf(6*q+age)+1.7f*age);
                float tip=powf(crest,6);
                float speed=(.221f+.025f*side)+.058f*sinf(4*q)+.032f*cosf(6*q+age)+.044f*tip;
                float a=.18f+2.69f*u+side*(turn-.6f)*.79f+(.41f+.15f*sinf(q*3))*(v-.5f);
                float f=.86f*v+.14f*sin(pi*.5f*v);
                float wide=energy*speed*push*age;
                float r=.143f+.046f*push+wide*mix(.95f*peel,1,f);
                float texture=.014f*sinf(q*13-v*5)+.008f*cosf(17*q+9*v+age)+.004f*sinf(31*q+v*7+3*sinf(7*q-4*v));
                r+=push*(.014f*sinf(6*q+age)+texture+.032f*energy*sin(pi*v)*cosf(7*q));
                float arc=.041f*sinf(3*q+.8f*age)+.021f*sinf(6*q)+.012f*cosf(10*q+age);
                float rim=(side<0?.084f:.049f)+.057f*sinf(q*4+age)+.031f*cosf(7*q-.4f)+.074f*tip;
                float lift=side<0?.29f+.101f*turn:.38f-.074f*turn;
                float tuck=1-.84f*peel;
                float y=lift+side*.14f*(u-.5f)+push*(arc+texture+.036f*sinf(pi*v)*tuck);
                y-=energy*push*(rim*sq(v)*tuck+.049f*f+.093f*(side<0?powf(v,3):.23f)*tuck);
                float high=side<0?.39f:.59f;
                float roll=bell(5*(u-high-.07f*sinf(age*5)));
                float curl=push*roll*(v*.63f+.37f*sq(v))*(1-.44f*peel);
                y-=curl*(side<0?.025f:.07f);
                r+=curl*(.057f+.019f*cosf(q*11));
                y+=push*energy*(.027f*sinf(5*q-4*v+age)+.009f*sinf(q*13-7*v)
                              +.004f*sinf(q*31+21*v+2*sinf(12*q+v*12)));
                y+=.024f*turn*(1-energy);
                // A stronger curl at the trailing tip and an opening in the
                // thinnest part of the sheet keep the label unobstructed.
                float thinning=sin(pi*v)*s(.34f,.87f,age);
                if(side>0){
                    y+=push*(.032f*sinf(q*5+v*5+age)+.008f*sinf(q*15+v*11+cosf(v*4-q)));
                    r+=push*(.016f*sinf(q*7-v*6)+.011f*cosf(q*11+v*4));
                }
                y+=.46f*sq(max(0.f,age-.7f))*(.83f+.26f*cosf(3*q));
                float neck=.55f+.2f*sinf(10*q+v*7+age)+.14f*cosf(18*q-8*v)+.11f*sinf(q*24+4*v);
                float stretch=sin(pi*v)*(.78f+.31f*sinf(q*7+v*9)+.19f*cosf(q*21+v*6));
                float life=.72f+.29f*neck+.132f*sq(v)+.08f*energy+.051f*tip-.161f*stretch;
                float curlLight=bell((life-age-.021f)*35.f);
                r+=.007f*curlLight;
                float crease=sinf(22*q-17*v+2.3f*sinf(q*7-6*v+age*2));
                r+=push*energy*(.006f*crease+.003f*cosf(39*q+11*v+3*crease));
                y+=push*(.004f*sinf(24*q-15*v+3*cosf(6*q+5*v+age))
                        +.002f*cosf(41*q+26*v+2*crease));
                float inner=mix(s(.469f,.365f,y),s(.525f,.45f,y),s(.19f,.25f,r*sinf(a)));
                float lace=s(.92f,.47f,thinning*(.79f+.28f*sinf(q*8+v*6)+.21f*cosf(15*q+v*5)));
                float mask=s(0,.24f,age)*s(0,.32f,energy)*s(life+.045f,life-.025f,age)*inner*lace;
                float depth=.143f+.19f*sq(1-v)+.095f*tip+.13f*bell(13*(1-v))+.086f*sinf(q*6+v*7)+.14f*curlLight;
                float time=start+age;
                V point=Rotation(tilt(time))({side*r*sinf(a),y,r*cosf(a)})+V{0,height(time),0};
                return {point,{},depth,mask};
            };
            if(dt<1.4f)surface(388,60,false,[&](float u,float v){return wing(u,v,dt);});
            // Small beads from the thin wall between the ribs. Seed them
            // on the actual film so there is no jump at separation.
            mt19937 rng(925+side);
            auto randf=[&](){return float(rng())/rng.max();};
            for(int i=0;i<76;i++){
                float u=.22f+.51f*randf(),v=randf();
                float birth=.68f+.36f*randf();
                float g=dt-birth;
                float r=.0014f+.009f*powf(randf(),3);
                float speed=.08f+.24f*randf(),vy=-.22f+.46f*randf();
                if(g<0||g>.67f)continue;
                V p=wing(u,v,birth).p;
                V velocity=(p-wing(u,v,birth-.02f).p)*16.f+V{side*speed,vy,0};
                p=p+velocity*g+V{0,.59f*g*g,0};
                float weight=s(.0f,.085f,g)*s(.67f,.28f,g)*s(.62f,.49f,max(fabsf(p.x),fabsf(p.y)));
                bead(p,r*weight,atan2f(velocity.y+1.18f*g,velocity.x),1+.31f*s(.31f,0,g));
            }
            // Each finger stretches, pinches and hands its velocity to the
            // detached bead. Once free, the bead moves in camera space.
            for(int strand=0;strand<76;strand++){
                float u=(strand+.5f+.42f*cosf(37.f*strand))/76;
                float seed=23.91f*strand+side;
                float power=.5f+.5f*sinf(3.17f*seed);
                float launch=.57f+.4f*power;
                float g=max(0.f,dt-launch);
                float weight=s(.11f,.32f,u)*s(.81f,.62f,u);
                float length=(.016f+.108f*sq(power))*weight*s(.17f,.82f,min(dt,launch));
                V p=wing(u,1,dt).p;
                V dir=unit(V{side*(.65f+.34f*cosf(seed)),-.53f-.51f*sinf(seed*2),.21f*cosf(31*seed)});
                float scale=s(.16f,.59f,dt)*weight;
                float rad=(.0017f+.0046f*sq(cosf(1.9f*seed)))*scale;
                if(dt<1.2f){
                    for(int b=0;b<=21;b++){
                        float x=b/21.f;
                        float pinch=1-s(.56f,.96f,dt)*s(.13f,.52f,x)*s(.96f,.64f,x);
                        V pos=p+dir*(length*x)+V{side*.07f*g*x,.16f*g*g*x,0};
                        float width=rad*pinch*(.8f+.43f*cosf(tau*x)+.49f*power*bell((1-x)*9));
                        bead(pos,width*s(1.2f,.91f,dt),0,1);
                    }
                }
                V origin=wing(u,1,min(launch,dt)).p;
                V tangent=(origin-wing(u,1,min(launch,dt)-.015f).p)*(1/.015f);
                V velocity=tangent*.38f+dir*(.068f+.19f*power)+V{side*.058f,-.132f+.36f*cosf(seed),0};
                velocity.x=side*max(.075f,velocity.x*side);
                V drop=origin+dir*(length*(1.08f+.45f*sinf(seed)))+velocity*g+V{0,.72f*g*g,0};
                float fade=s(.643f,.50f,max(fabsf(drop.x),fabsf(drop.y)))*s(.96f,.45f,g);
                bead(drop,rad*(.69f+1.62f*powf(power,5))*fade,atan2f(velocity.y+1.44f*g,velocity.x),1.16f+.21f*g);
            }
        }
    }
    void bead(V p,float r,float angle,float stretch){
        if(r<pix*.23f)return;
        float radius=r*stretch;
        Rotation rot(angle),rev(-angle);
        for(int j=idx(p.y-radius);j<=idx(p.y+radius);j++)
        for(int i=idx(p.x-radius);i<=idx(p.x+radius);i++){
            V q=rev({coord(i)-p.x,coord(j)-p.y,0})*(1/r);
            q.x/=stretch;
            float z2=1-dot(q,q);
            if(z2<=0)continue;
            float dz=sqrtf(z2),z=p.z+r*dz;
            int k=j*w+i;
            if(z>solid[k]&&z>wet[k].z)wet[k]={z,rot({q.x/stretch,q.y,dz}),.21f+.18f*dz};
        }
    }
    void spray(){
        mt19937 rng(436);
        auto random=[&](){return float(rng())/rng.max();};
        for(int i=0;i<470;i++){
            bool late=i>=250;
            float side=random()<.5f?-1:1;
            float time=late?3.17f+1.7f*random():1.012f+1.29f*random();
            float life=.68f+.96f*random(),v=.16f+.49f*random(),a=random();
            float rad=.0013f+.014f*powf(random(),4),z=.79f*random()-.35f;
            float h=random(),ang=random()*pi;
            float dt=t-time,u=dt/life;
            if(u<=0||u>=1)continue;
            if(!late&&i%5==1)continue;
            float vy=late?-.45f+.74f*a:-.52f+.79f*a;
            float x0=late?.21f:.254f+.14f*h-.097f*s(1.59f,2.24f,time);
            float y0=late?min(.48f,-.5f+1.15f*s(2.73f,5.07f,time)):(h-.5f)*.15f;
            if(!late)y0+=.127f*cosf(ang*9)*s(1.51f,2.21f,time);
            float vx=side*v*(late?.72f:.75f);
            V p=screen({side*x0,y0,z});p.x+=vx*dt;p.y+=dt*(vy+(late?.72f:.43f)*dt);
            float r=rad*(late?s(4.47f,3.78f,time):(.53f+.285f*s(1.11f,1.58f,time)))*s(0,.111f,u)*s(5.92f,5.35f,t)*s(1,.55f,u)*s(.655f,.52f,max(fabsf(p.x),fabsf(p.y)));
            float vel=vy+(late?1.44f:.86f)*dt;
            bead(p,r,atan2f(vel,vx)+.17f*sinf(ang+dt*7),1+.74f*sq(1-u));
        }
    }
    // Screen-space refraction, absorption and strip-light reflections.
    // Thin entrained pockets of air, with lit crescent and pinpoint catchlight.
    float air(float u,float v){
        int x=floorf(u),y=floorf(v);
        unsigned h=x*0x1f123bb5u+y*0x54429951u;
        h=(h^(h>>16))*0x45d9f3bu;h^=h>>16;
        float a=u-x-.24f-.52f*(h&255)/255;
        float b=v-y-.24f-.52f*((h>>8)&255)/255;
        float radius=.041f+.19f*sq(((h>>16)&255)/255.f);
        if(a*a+b*b>radius*radius)return 0;
        a/=radius;b/=radius;
        float r=a*a+b*b;
        return (.94f*bell((a+.37f)*4)*bell((b+.42f)*4)+s(.38f,.84f,r)*(.04f+.52f*b)-.08f)*s(1,.81f,r);
    }
    V glass(int i,int j){
        int k=j*w+i;Ray a=wet[k];
        V n=unit(a.normal);
        if(n.z<0)n=n*(-1);
        V r=n*(2*n.z)-V{0,0,1};
        float thick=sat(a.depth+.08f+.17f*(1-n.z));
        float amount=.007f+.049f*thick*thick;
        int ii=clamp(i-int(n.x*amount*scale),0,w-1),jj=clamp(j-int(n.y*amount*scale),0,w-1);
        V through=base[jj*w+ii];
        float reveal=e(2.25f,2.81f);
        float cover=e(1.94f,2.245f)*(1-reveal);
        through=mix(through,cream,cover);
        float stripe=bell((r.y+.32f+.24f*r.x)*3);
        float light=sat(.49f-.40f*n.x-.27f*n.y+.18f*r.z+.11f*stripe);
        float gold=powf(1-thick,2.1f)*(.36f+.64f*light);
        V juice=mix(V{101,0,6},V{243,36,3},light);
        juice=mix(juice,{255,139,19},gold);
        juice=mix(juice,through*V{1.09f,.49f,.12f},.51f*(1-thick)+.03f);
        float fres=powf(1-n.z,3.6f);
        float top=s(-.57f,-.63f,r.y)*s(.45f,.12f,r.x);
        float box=bell((r.x+.66f)*23)*s(.88f,.58f,fabsf(r.y+.15f))*s(-.3f,.3f,r.z);
        float rim=bell((r.x-.91f)*20)*s(.55f,.38f,fabsf(r.y))+.6f*bell((r.x+.97f)*25);
        float spot=bell((r.y+.49f+.19f*r.x)*38)*s(.75f,.34f,fabsf(r.x+.14f));
        float spec=.097f*top+.91f*box+.44f*rim+.76f*spot;
        float dark=bell((r.y-.31f)*5)*(.11f+.22f*s(-.65f,.62f,r.x));
        // Small scale highlights from the macro juice plate, advected in
        // cylindrical space with the same spin and shear as the liquid.
        V point=inv({coord(i),coord(j)-rise,a.z});
        float y=point.y;
        float angle=atan2f(point.x,point.z)-drift();
        float u=angle-2.32f*y*e(2.35f,3.05f)+.115f*sinf(6*angle-8*y+t);
        float v=17*y-3*angle+.4f*cosf(8*angle+11*y-t);
        float alpha;
        V texture=atlas.sample(640+410*sinf(u)+14*sinf(v*3),970+57*cosf(v)+20*sinf(7*u+v),&alpha);
        juice=mix(juice,texture,.135f*alpha);
        float flash=s(172,235,texture.y);
        juice=mix(juice,white,.32f*flash*alpha);
        float clear=s(.4f,.06f,thick);
        juice=mix(juice,through,.04f+clear*.55f);
        // The print resolves under a thinning coat of juice before it clears.
        if(solid[k]>-.01f){
            // Light transmitted through the syrup rises exponentially as it drains.
            float film=sat((.46f+.30f*e(2.68f,3.29f))*thick+.29f*(1-reveal)+.05f*sinf(v));
            float hint=reveal*expf(-1.9f*film*film);
            V label=mix(base[k],through,.42f+.22f*e(2.77f,3.27f))*V{1.04f,1-.54f*film,1-.92f*film};
            juice=mix(juice,label,hint);
        }
        float caustic=bell((r.y+.58f*sinf(v*2+u)) * 5.2f);
        juice=mix(juice,{255,128,12},.18f*caustic);
        juice=juice*(1-dark);
        juice=mix(juice,V{255,148,19},.42f*bell((r.y-.78f)*9));
        juice=mix(juice,white,sat(spec+fres*(.41f+.47f*top)+.032f*stripe));
        float ax=angle*8.912677f,ay=y*34-2.2f*t+.53f*sinf(7*angle-14*y);
        float foam=air(ax,ay)+.56f*air(2*ax,2*ay)+.4f*air(4*ax,4*ay);
        float density=s(-.52f,.52f,cosf(v*.6f+u)+.52f*cosf(3*angle+y*15));
        juice=mix(juice,foam<0?V{109,5,0}:white,sat(fabsf(foam)*(.38f+1.5f*density)));
        // Subpixel spray at the extreme edges goes out of focus.
        float edge=s(.67f,.61f,max(fabsf(coord(i)),fabsf(coord(j))));
        return mix(base[k],juice,edge*a.coverage);
    }
    void draw(float time, unsigned char *dest){
        pose(time);
        float softness=.264f-.12f*form+.025f*sinf(4*t)*e(4,5)*s(6,5,t);
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            float x=coord(i)+.042f*form,y=coord(j)-.593f;
            float shadow=.22f*bell(x/softness)*bell(y/.033f)+(.045f+.12f*land)*bell(x/(.6f*softness))*bell(y/.014f);
            base[j*w+i]=mix(cream,{96,34,3},shadow);
        }
        if(t<2.25f){orange(-1);orange(1);}
        else package();
        meniscus();juice();fans();release();spray();
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            int k=j*w+i;V c=wet[k].z>-1?glass(i,j):base[k];
            *dest++=clamp(c.x+.5f,0.f,255.f);
            *dest++=clamp(c.y+.5f,0.f,255.f);
            *dest++=clamp(c.z+.5f,0.f,255.f);
        }
    }
};
#ifndef ARANCIA_SHARED
int main(int argc,char **argv){
    if(argc<6)return 1;
    int w=atoi(argv[1]),frames=atoi(argv[2]);
    float fps=atof(argv[3]),start=atof(argv[4]);
    string dir=string(argv[5])+"/";
    fruit.load(dir+"fruit.rgba",1254,1254);atlas.load(dir+"splash.rgba",1254,1254);can.load(dir+"rossa.rgba",1024,1536);
    #pragma omp parallel
    {
        Scene scene(w);
        vector<unsigned char> frame(w*w*3),early(frame.size()),late(frame.size());
        #pragma omp for ordered schedule(dynamic,1)
        for(int i=0;i<frames;i++){
            float time=start+i/fps;
            scene.draw(time,frame.data());
            // Shutter samples remain close at lower preview frame rates.
            if(time>0.4f && time<5.74f){
                scene.draw(time-.19f/max(fps,60.f),early.data());
                scene.draw(time+.19f/max(fps,60.f),late.data());
                for(size_t k=0;k<frame.size();k++)frame[k]=(early[k]+frame[k]+late[k]+1)/3;
            }
            #pragma omp ordered
            fwrite(frame.data(),1,frame.size(),stdout);
        }
    }
}
#endif
