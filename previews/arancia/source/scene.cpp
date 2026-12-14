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
struct Ray{float z=-2;V normal;float depth=0;};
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
    void pose(float time){
        t=time;open=e(.34f,1.64f);fall=e(1.47f,2.56f);
        bloom=e(.89f,1.82f);form=e(1.62f,2.91f);
        flush=e(2.58f,5.04f);land=e(4.51f,5.74f);
        roll=-.034f-.092f*e(0,1.34f)+.34f*e(1.24f,3.47f)-.14f*e(3.35f,5.23f)+.041f*e(5.14f,6.12f);
        rise=-.035f*sinf(pi*e(0,1.45f))+.038f*open-.074f*form+.069f*e(4.03f,5.39f)-.013f*e(5.35f,6.17f);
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
        float sizeFactor=.74f+.26f*e(2.545f,3.04f);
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
    struct Vertex{V p,n;float d;};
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
                if(z>wet[k].z&&z>solid[k]-.001f)
                    wet[k]={z,a.n+dn*f+en*g,a.d+(b.d-a.d)*f+(c.d-a.d)*g};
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
    void juice(){
        if(t<.76f||t>=5.46f)return;
        float burst=e(.76f,1.28f),close=e(4.78f,5.46f),full=e(1.53f,2.65f);
        float curl=e(1.13f,1.85f)*(1-e(2.11f,2.95f));
        float thin=e(2.20f,3.54f);
        float body=.324f*burst-.105f*form-.021f*thin;
        float time=t-1.04f;
        surface(464,156,true,[&](float u,float v)->Vertex{
            float a=tau*u;
            float q=a-time*1.88f+.62f*sin(time*1.3f);
            float wave=.034f*sinf(2*q+.3f)+.026f*sinf(3*q-1)+.018f*cosf(7*q+time);
            float fast=.017f*sinf(5*q+time)+.006f*cosf(12*q-2*time)+.003f*sinf(23*q);
            float b=burst*mix(.054f,.107f,bloom)+.435f*full;
            float lower=b+burst*((.66f-.48f*form)*wave+(.74f-.38f*form)*fast);
            float upper=-b+burst*((1-.40f*form)*wave-.49f*fast);
            float spill=a-.52f*time;
            float thread=powf(.5f+.5f*cosf(5*spill+.89f*sinf(3*spill)+.4f*time),9);
            float edge=.123f*sinf(spill+.7f)+.088f*cosf(2*spill+.51f*time)+.047f*sinf(3*spill-1.41f)+.023f*sinf(7*spill+time);
            float travel=flush*1.19f+(.91f*edge-.144f*thread+.028f*cosf(9*spill))*
                         e(2.73f,3.41f)*(1-e(4.39f,5.07f));
            upper+=max(-.012f,travel);
            upper=min(upper,lower-.008f);
            lower+=.06f*close;upper+=.06f*close;
            float f=.5f-.5f*cosf(pi*v);
            float y=mix(upper,lower,f);
            float phase=q-y*3.1f+.19f*sinf(4*q-9*y+time);
            float turbulence=.8f*sinf(2*q+9*y-time)+.47f*sinf(7*q+24*y+time);
            
            float rip=.016f*sinf(3*phase-4*y+turbulence)+.006f*cosf(5*phase-8*y+time+2*turbulence)+
                      .004f*sinf(12*q+48*y+2.6f*sinf(3*phase)-time);
            rip+=.0018f*sinf(18*q-71*y+2*sinf(4*phase+time))+.0012f*cosf(31*q+110*y+3*sinf(8*q+5*y));
            float rim=powf(1-f,7)+.7f*powf(f,9);
            // Downward acceleration shears the hollow spinning sheet into rivulets.
            float spin=q+3.58f*y-.63f*sq(time-1)+.21f*sinf(3*q+6*y);
            float bands=sinf(3*spin)+.48f*sinf(7*spin+5*y+time)+.21f*sinf(11*spin-4*y);
            float lane=s(.05f,1.45f,bands);
            float base=body+burst*rip*(1.2f-.72f*form+.32f*rim)+thin*(.056f*lane-.011f);
            float spread=bell((y+.04f+.11f*sinf(phase))/.16f);
            float r=base+.082f*curl*spread+.009f*rim;
            float roundness=s(.31f,.58f,fabsf(y))*(1-s(2.46f,2.90f,t));
            r-=.075f*roundness;
            r+=.021f*curl*sinf(phase*2+time);
            r+=.023f*bell((f-.14f)*8)*e(3,3.5f)*(1-e(4.35f,4.79f));
            r-=.010f*form*s(.38f,.54f,fabsf(y));
            // Round the two free edges instead of trimming the surface flat.
            r-=.034f*(bell(v*23)+bell((1-v)*23))*burst;
            r+=.012f*burst*bell((f-.08f)*19)*(.67f+.3f*sinf(3*q+time));
            r+=e(4.22f,5.01f)*.073f*(1+.48f*cosf(5*phase)+.31f*sinf(9*q))*sq(f);
            r*=1-.49f*close;
            y+=.036f*close;
            y+=.024f*close*s(.042f,.008f,lower-upper);
            float depth=(.50f+.27f*cosf(4*phase-3*y)+.18f*sinf(7*phase+time));
            depth=mix(depth,.09f+.16f*depth+.5f*lane+.13f*rim,thin)*(1-.65f*close);
            return {screen({r*sinf(a),y,r*cosf(a)}),{},depth};
        });
    }
    // Three-dimensional ribbons thrown off the rotating core. The large
    // lateral fans stretch, curl and thin as the rim catches up to them.
    void fans(){
        for(int layer=0;layer<3;layer++){
            bool last=layer==2;
            float start=last?3.82f:.89f+layer*.24f;
            float end=last?5.65f:2.86f+layer*.43f;
            if(t<=start||t>=end)continue;
            float age=(t-start)/(end-start),k=s(0,.44f,age)*(1-s(.52f,1,age));
            float reach=s(0,.52f,age)*(1-s(.51f,1,age));
            float pitch=last?.04f:layer==0?-.151f:.124f;
            float lift=last?.49f-.19f*(1-s(0,.5f,age))+.215f*s(.56f,1,age):layer==0?-.04f:-.04f+.28f*s(.23f,.89f,age);
            auto sheet=[&](float u,float v)->Vertex{
                float d=2*u-1;
                float a=d*2.85f+(age-.45f)*(last?2.7f:3.98f)+(layer==1?2.91f:-.39f);
                float q=d*2.85f+1.31f*layer;
                float crest=.5f+.5f*sinf(7*q+1.42f*sinf(3*q+age)+2*age);
                float lane=s(1,.63f,fabsf(d))*(.8f+.19f*sinf(5*q-.8f)+.11f*sinf(3*q+age));
                float h=sin(pi*.5f*v);
                float r=mix(layer==0?.314f:.3f,.202f,form)+k*lane*(.029f+.015f*cosf(4*q+age));
                r+=reach*lane*((last?.222f:.20f)+.056f*powf(crest,4)+.022f*sinf(12*q+age))*h;
                r+=.013f*k*sinf(14*q+7*h+3*sinf(3*q+age))+.006f*k*cosf(27*q-11*h+2*age);
                float scallop=.084f*sinf(2*q+age*4)+.037f*cosf(5*q-.9f)+.097f*powf(crest,7);
                float y=lift+pitch*d+(.06f*sinf(3*q+2*age)+.016f*sinf(9*q))*k;
                if(last)y-=.054f*k;
                y+=lane*k*(.06f*sinf(pi*v)-h*h*(scallop+.04f)+.008f*cosf(10*q+v*4));
                y+=.006f*k*cosf(21*q+2*sinf(4*q)+v*9);
                r*=.65f+.35f*s(0,.28f,age);
                if(last)y-=.064f*(1-s(.61f,.90f,age));
                float shrink=s(.7f,1,age);
                if(last)r+=.126f*shrink;
                r-=.072f*shrink;
                return {screen({r*sinf(a),y,r*cosf(a)}),{},mix(.42f,.11f,h)*lane};
            };
            surface(388,48,false,sheet);
            // Rolled free rim with small liquid fingers that taper into beads.
            for(int strand=0;strand<104;strand++){
                float u=(strand+.5f+.485f*sinf(strand*82.6f))/104;
                float seed=19*strand+3*layer;
                float strength=powf(.5f+.5f*sinf(43*seed+.7f+.9f*cosf(strand*17)),3);
                float tail=.006f+.082f*strength;
                float h=reach*s(0,.3f,age)*s(1,.59f,age);
                V origin=sheet(u,1).p;
                V outward=unit(origin-V{0,lift+rise,0});
                V tangent=unit(sheet(u+.002f,1).p-sheet(u-.002f,1).p);
                V velocity=outward*.67f+tangent*(.25f+.33f*cosf(seed))+V{0,-.4f-.66f*strength,0};
                float radius=.002f+.006f*(1-strength*.48f)*(.66f+.34f*cosf(27*u));
                for(int b=0;b<=22;b++){
                    float g=b/22.f;
                    float breakup=1-s(.54f,.8f,age)*s(.35f,.51f,g)*s(.93f,.81f,g);
                    V p=origin+(velocity*g+V{0,.77f*sq(g)*age,0})*(tail*h);
                    float r=radius*h*(.77f+.44f*cosf(g*6.28f)+strength*bell(10*(1-g)))*breakup;
                    bead(p,r,0,1);
                    if(b==22){
                        V drop=p+velocity*(.053f*h*(1.15f+.9f*cosf(seed)));
                        bead(drop,r*.45f,0,1);
                    }
                }
            }
        }
    }
    // Thin sheets torn away by rotation during the wrap. Each segment runs
    // over part of the circumference and ends in a thick, beaded free edge.
    void tails(){
        for(int k=0;k<3;k++){
            float age=(t-1.89f-.32f*k)/1.47f;
            if(age<=0||age>=1)continue;
            float power=s(0,.34f,age)*s(1,.54f,age);
            auto spiral=[&](float u,float v)->Vertex{
                float a=3.24f*u+3.01f*k+2.89f*age-.93f;
                float width=s(0,.26f,u)*s(1,.73f,u)*power;
                float q=u*7+age+k;
                float r=mix(.27f,.17f,form)+width*(.042f+v*(.069f+.014f*cosf(7*q)+.019f*sinf(3*q))+.006f*sinf(q*8+v*5));
                float y=(-.26f+.36f*age*age+.145f*k+.32f*(u-.5f))+.06f*cosf(1.4f*q);
                y+=width*(.085f*(v-.5f)+.016f*sinf(q*6+v*3)+.013f*sinf(q*10));
                return {screen({r*sinf(a),y,r*cosf(a)}),{},.09f+.26f*sq(v)};
            };
            surface(236,28,false,spiral);
            for(int i=0;i<42;i++){
                float u=.02f+.96f*i/42,h=.5f+.5f*sinf(i*47.f);
                V origin=spiral(u,1).p;
                V dir=unit(spiral(u,1).p-spiral(u,.89f).p);
                bead(origin+dir*(power*(.011f+.057f*h)),(.002f+.009f*h*h)*power,0,1);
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
            float time=late?3.17f+1.7f*random():.93f+1.11f*random();
            float life=.68f+.96f*random(),v=.16f+.49f*random(),a=random();
            float rad=.0013f+.014f*powf(random(),4),z=.79f*random()-.35f;
            float h=random(),ang=random()*pi;
            float dt=t-time,u=dt/life;
            if(u<=0||u>=1)continue;
            float vy=(late?-.45f:-.64f)+.74f*a;
            float x0=late?.21f:.25f+.11f*h;
            float y0=late?min(.48f,-.5f+1.15f*s(2.73f,5.07f,time)):(h-.5f)*.14f;
            float vx=side*v*(late?.72f:1.f);
            V p=screen({side*x0,y0,z});p.x+=vx*dt;p.y+=dt*(vy+(late?.72f:.43f)*dt);
            float r=rad*s(0,.125f,u)*s(5.92f,5.35f,t)*s(1,.55f,u)*s(.655f,.52f,max(fabsf(p.x),fabsf(p.y)));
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
        float reveal=e(2.55f,3.40f);
        float cover=e(2.10f,2.48f)*(1-reveal);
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
        float angle=atan2f(point.x,point.z)-1.88f*(t-1.04f)+.62f*sinf(1.3f*(t-1.04f));
        float u=angle-2.32f*y+.115f*sinf(6*angle-8*y+t);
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
            float film=sat(.76f*thick+.36f*(1-reveal)+.05f*sinf(v));
            float hint=reveal*expf(-1.9f*film*film);
            V label=mix(base[k],through,.64f)*V{1.04f,1-.54f*film,1-.92f*film};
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
        // Clear the liquid into the defocused foreground before the lower matte.
        edge*=1-e(4.72f,5.28f)*s(.515f,.616f,coord(j));
        return mix(base[k],juice,edge);
    }
    void draw(float time, unsigned char *dest){
        pose(time);
        float softness=.264f-.12f*form+.025f*sinf(4*t)*e(4,5)*s(6,5,t);
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            float x=coord(i)+.042f*form,y=coord(j)-.593f;
            float shadow=.22f*bell(x/softness)*bell(y/.033f)+(.045f+.12f*land)*bell(x/(.6f*softness))*bell(y/.014f);
            base[j*w+i]=mix(cream,{96,34,3},shadow);
        }
        if(t<2.55f){orange(-1);orange(1);}
        else package();
        juice();fans();tails();spray();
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
            // Three samples across a 200-degree shutter in the fast portion.
            if(time>0.4f && time<5.74f){
                scene.draw(time-.19f/fps,early.data());
                scene.draw(time+.19f/fps,late.data());
                for(size_t k=0;k<frame.size();k++)frame[k]=(early[k]+frame[k]+late[k]+1)/3;
            }
            #pragma omp ordered
            fwrite(frame.data(),1,frame.size(),stdout);
        }
    }
}
#endif
