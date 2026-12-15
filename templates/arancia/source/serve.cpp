// The serving ritual, in the same camera space as the condensation shot.
// Y points down on the set. Inside the tumbler we use heights above the glass foot.
#define ARANCIA_SHARED
#include "scene.cpp"
constexpr V wine{97,14,19},key{255,249,229},warm{255,158,64};
constexpr float ground=.455f,H=2.62f,slope=.216f,glassStretch=1.17f;
float hash1(int a){
    unsigned h=unsigned(a)*0x9e3779b9; h=(h^(h>>16))*0x21f0aaad;h=(h^(h>>15))*0x735a2d97;
    return float(h^(h>>15))/4294967295.f;
}
float saw(float x){return x-floorf(x);}
float noise(float x,float y){
    int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;
    a*=a*(3-2*a);b*=b*(3-2*b);int n=i+j*137;
    return mix(mix(hash1(n),hash1(n+1),a),mix(hash1(n+137),hash1(n+138),a),b)-.5f;
}
float box(float x,float a,float b,float blur){return s(a-blur,a+blur,x)*s(b+blur,b-blur,x);}
V mirror(V d,V n){return d-n*(2*dot(n,d));}
V studio(V d){
    float x=atan2f(d.x,d.z),y=d.y;
    V c=mix(V{53,5,9},V{164,24,11},.45f+.4f*sin(3*x+2*y));
    c=mix(c,V{15,4,8},.81f*bell((y-.07f)*5));
    c=c+V{328,185,79}*(bell((fabsf(x)-2.48f)*5)*s(.1f,-.72f,y));
    c=c+key*(1.82f*box(x,-1.37f,-1.08f,.034f)+.6f*box(x,-.95f,-.89f,.009f)
       +1.14f*box(x,1.55f,1.69f,.03f)+.93f*box(x,2.72f,2.79f,.037f));
    c=c+V{372,334,291}*(s(.56f,.84f,y)+.66f*bell((y-.42f+.19f*x)*35));
    c=c+key*(4*bell((x+.46f)*15)*bell((y-.5f)*12)+1.61f*bell((y+.72f)*40));
    return c;
}
struct Rock{
    V center,ax[3];float r;
    void set(V c,float a,float b,float d,float size){
        center=c;r=size;
        Rotation x(a),y(b),z(d);
        for(int i=0;i<3;i++){
            V p=x({float(i==0),float(i==1),float(i==2)});
            V q=y({p.z,p.x,p.y}),v=z({q.z,q.x,q.y});
            ax[i]={v.z,v.x,v.y};
        }
    }
    V local(V v){return {dot(v,ax[0]),dot(v,ax[1]),dot(v,ax[2])};}
    V world(V v){return ax[0]*v.x+ax[1]*v.y+ax[2]*v.z;}
    bool hit(V o,V d,float &depth,V &pt,V &norm){
        V p=local(o-center),u=local(d);
        float near=0,far=depth;
        auto clip=[&](float a,float b){
            float inv=1/(b+1.e-13f),m=-a*inv,h=fabsf(inv)*r;
            near=max(near,m-h);far=min(far,m+h);
        };
        clip(p.x,u.x);clip(p.y,u.y);clip(p.z,u.z);
        if(far<near)return false;
        for(int j=0;j<7;j++){
            V v=p+u*near;
            float b=r-.075f;
            V n=v-V{clamp(v.x,-b,b),clamp(v.y,-b,b),clamp(v.z,-b,b)};
            float dist=sqrtf(dot(n,n))-.075f;
            if(dist<.001f){pt=v;norm=world(unit(n));depth=near;return true;}
            near+=dist;if(near>far)break;
        }
        return false;
    }
};
struct Serve:Scene{
    Rock cubes[7];float time,enter,zoom,fillLevel,stop,activity,radius,cx,angle,cs,ex,ey,exitCan;
    Rotation rot{0},rev{0};
    vector<V> back;
    Serve(int w):Scene(w),back(w*w){
        pose(6.23f);rise=ground-.511f;turn=inv=Rotation(0);package();
    }
    float k(float a,float b){return s(a,b,time);}
    // Integrated smooth flow envelope: deposited volume follows emission, not a rising linear mask.
    float rampIntegral(float t,float a,float b){float p=sat((t-a)/(b-a));return (b-a)*(p*p*p-.5f*p*p*p*p)+max(0.f,t-b);}
    float flow(float t){return s(1.44f,1.94f,t)*(1-s(6.45f,6.91f,t));}
    void set(float stamp){
        time=stamp;
        enter=k(.58f,1.39f);zoom=k(6.92f,8.23f);
        float lift=k(.31f,1.29f),tip=k(.63f,1.57f),drain=k(1.91f,6.59f);
        stop=k(6.65f,7.18f);exitCan=k(7.02f,7.88f);
        angle=1.98f*tip+.211f*drain-.94f*stop-.45f*exitCan;
        cs=1-.43f*lift-.11f*exitCan;
        rot=Rotation(angle);rev=Rotation(-angle);
        V pivot=V{-.048f+.066f*drain,-.265f+.016f*drain-.007f*sin(pi*drain),0}-rot({.115f,-.51f,0})*cs;
        ex=lift*mix(-.27f,pivot.x,k(1.13f,1.55f))-.83f*exitCan;
        ey=mix(-.056f,mix(-.365f,pivot.y,k(1.13f,1.55f)),lift)-.32f*exitCan;
        activity=k(1.56f,2.04f)*(1-k(6.83f,8.13f));
        float volume=rampIntegral(time-.16f,1.44f,1.94f)-rampIntegral(time-.16f,6.45f,6.91f);
        fillLevel=.20f+2.04f*sat(volume/4.99f);
        radius=(.197f+.105f*zoom)*(.93f+.07f*enter);
        cx=.098f*(1-zoom)+.79f*(1-enter);
        float buoy=s(.65f,2.3f,fillLevel),impact=activity*(.66f*sin(9*time)+.34f*sin(16.3f*time));
        for(int i=0;i<7;i++){
            float side=i%2?-1:1;
            float tier=i/2;
            float x=side*(.38f-.025f*tier),z=(i%4==1||i%4==2)?.325f:-.31f;
            if(i==6){x=-.08f;z=-.31f;}
            float a=.25f*sin(i*7.83f+1.9f)+.17f*sin(i*13+time*6)*activity;
            float h=.56f+.616f*tier+.053f*cos(5*i)+(.1f+.14f*tier)*buoy;
            if(i==6)h=2.11f+.31f*buoy;
            if(i==4){h-=.023f;z=.32f;}if(i==5)z=.27f;
            float submerged=s(h-.34f,h+.16f,fillLevel);
            float jolt=activity*(.017f+.045f*submerged)*sin(time*(8.4f+.38f*i)+3.6f*i);
            cubes[i].set({x+jolt,h+jolt+.036f*impact,z},a,.47f*i+.24f*buoy,.193f*side+.22f*cos(i*7.16f)+jolt+.14f*sin(i*2.36f+buoy*2),.328f+.016f*sin(3*i));
        }
    }
    V plate(float x,float y){
        float d=y-ground;
        float vignette=s(.678f,.47f,max(fabsf(x),fabsf(y)));
        float halo=bell((x+.078f)*2.34f)*bell((y-.095f)*1.63f);
        float glow=bell(x*2.14f)*bell(d*6.11f);
        float shadow=(.63f*bell(x*4)*bell(d*27)+.61f*s(.21f,.137f,fabsf(x))*bell((d+.004f)*104))*(1-k(.3f,.65f));
        float floor=bell((d-.039f)*21)*bell((x+.19f)*3.1f);
        V c=wine+V{96,22,4}*halo+V{34,6,8}*glow+V{39,21,11}*floor;
        return mix(wine,c*(1-shadow),vignette);
    }
    V metal(V bg,float x,float y){
        V p=rev({x-ex,y-ey,0})*(1/cs);
        if(abs(p.x)>.194f||fabsf(p.y)>.537f)return bg;
        float tilt=.19f*k(.58f,1.49f);
        float top=p.y+.49f;
        if(tilt>.002f&&sq(p.x)+sq(top/tilt)<sq(.168f)){
            float a=top/tilt,b=p.x;
            float d=sqrtf(sq(a)+sq(b));
            V c=V{152,117,89}+key*(.28f*sin(atan2(a,b)*4)+.5f*bell((b+.036f)*42));
            c=c*(1-.77f*bell((d-.146f)*350)) +key*(.82f*bell((d-.157f)*340)+.53f*bell((d-.132f)*490));
            if(sq((b-.096f)/.049f)+sq(a/.072f)<1)c={39,12,5};
            if(sq((b+.039f)/.076f)+sq(a/.042f)<1)c=key*(.55f+.5f*cos(a*64));
            return c;
        }
        int i=idx(p.x),j=idx(p.y-.056f),id=j*w+i;
        if(solid[id]<-1)return bg;
        V c=base[id]*V{1,.99f,.95f}+V{55,14,0}*s(.11f,.188f,fabsf(p.x))+V{255,183,105}*(.21f*bell((p.x-.172f)*90));
        c=c+key*(.31f*sin(angle)*bell((p.x+.148f-.075f*sin(angle))*39));
        return c;
    }
    V ice(V pt,V n,V ray,V behind,float wet){
        float u=pt.x+.64f*pt.z,v=pt.y-.83f*pt.z;
        float grains=noise(99*u,86*v),flakes=noise(27*u,22*v);
        float jitter=.075f*noise(13*u,11*v)+.036f*flakes+.009f*grains;
        V normal=unit(n+V{jitter,.16f*noise(8*u,19*v)+.023f*grains,0});
        V refl=mirror(ray,normal);
        float cosine=fabsf(dot(ray,normal));
        float fres=.061f+.69f*powf(1-cosine,3);
        float inclusion=bell(9*(u-.07f))*bell(6*(v+.09f));
        float frost=s(.21f,.51f,grains+.62f*flakes)*inclusion;
        float fracture=bell((u+.4f*v+noise(6*u,4*v)*.15f+.025f*flakes)*142)*s(.36f,.16f,fabsf(v));
        float edge=s(.23f,.295f,max({min(abs(pt.x),abs(pt.y)),min(abs(pt.z),abs(pt.x)),min(abs(pt.y),abs(pt.z))}));
        V receding=studio(unit(refl+V{.3f*grains,.3f*flakes,.17f}));
        V c=behind*V{.65f,.67f,.65f}+V{31,50,62}+key*(.12f*noise(u*7,v*9));
        c=c+receding*(.13f+.12f*edge);
        c=mix(c,studio(refl),fres)+key*(.35f*frost+.44f*fracture+.29f*edge*sat(.66f+grains+flakes));
        return c*mix(V{1,1,1},V{1,.78f,.59f},wet);
    }
    float bubbles(float x,float y,float count,float speed,float seed){
        float u=count*x+seed,v=count*(y-time*speed);
        int a=floorf(u),b=floorf(v);
        float r=hash1(673*a+37*b),h=hash1(17*a+391*b);
        float dx=saw(u)-.18f-.64f*r,dy=saw(v)-.14f-.72f*h;
        float size=.046f+.151f*r*r*r;
        float d=(dx*dx+dy*dy)/(size*size);
        if(d>1.45f)return 0;
        return (bell((d-.73f)*4)*(.46f-.55f*dy/size)+.29f*bell((dx/size+.31f)*5)*bell((dy/size-.31f)*5)-.26f*bell(d*3))*s(.07f,.46f,h);
    }
    V drink(V c,float x,float y,float depth,float front){
        float path=max(0.f,depth);
        float sun=bell((x+.29f)*1.56f)*(.68f+.32f*bell((y-.52f)*2));
        float fire=bell((fabsf(x)-.809f)*11)+.53f*bell((y-.31f)*19);
        float sparkle=bubbles(x,y,12,.36f,47)+.73f*bubbles(x,y,34,.57f,76);
        float eff=s(.18f,.28f,y)*s(fillLevel+.051f,fillLevel-.07f,y);
        V transmission={expf(-path*1.51f),expf(-path*3.9f),expf(-path*6.6f)};
        V glow=V{100,4,2}+V{156,26,1}*sun+V{71,67,4}*fire;
        glow=glow+warm*(.25f*bell((x+.51f)*13)*s(1.46f,.34f,y));
        c=c*transmission+glow*(V{1,1,1}-transmission);
        return c+key*(eff*.73f*sparkle*front);
    }
    V glass(float x,float y,V bg){
        float outer=.945f+.019f*clamp(y,0.f,H);
        float dx=fabsf(x);
        float bead=sqrtf(max(0.f,1-x*x));
        float z=sqrtf(max(0.f,sq(outer)-x*x));
        float lipDist=abs(abs(y-H)-slope*bead);
        if(y<-.17f||dx>1.013f||y>H+.65f)return bg;
        bool over=y>H-slope*bead;
        bool under=y< -slope*z;
        bool side=dx<=outer&&!over&&!under;
        if(!side&&!over&&lipDist>.02f)return bg;
        bool aboveRim=over&&y>H+slope*bead+.017f;
        float front=y+slope*z;
        float flute=s(.18f,.48f,front)*s(2.35f,1.92f,front);
        float polar=asinf(clamp(x/outer,-1.f,1.f));
        float rib=sin(32*polar+.14f*front)*flute;
        float core=over?x:x*(.943f+.041f*sq(x))+.011f*rib;
        float nearZ=sqrtf(max(0.f,.918f*.918f-core*core));
        float hitX=clamp((jet(ground-radius*glassStretch*2.23f).x-cx)/radius,-.64f,.64f);
        float q=x-hitX;
        // Depression at impact, outward travelling ripples, reflected wall slosh and meniscus.
        float shock=-.105f*bell(q*5.8f)+.078f*sin(14*fabsf(q)-13*time)*expf(-1.5f*fabsf(q));
        float top=fillLevel+activity*(shock+.045f*sin(3.7f*x+7.3f*time)+.027f*noise(13*x,8*time))+.044f*powf(sat(dx),10);
        float level=top-slope*nearZ;
        float wet=s(level+.013f,level-.019f,y);
        float backWet=s(top+slope*nearZ+.02f,top+slope*nearZ-.01f,y);
        V c=V{144,35,20}+key*(.36f*bell((core+.63f)*11)+.55f*bell((core-.76f)*18)+.25f*bell((y-.24f)*20));
        c=c+V{82,46,20}*(.42f+.39f*noise(9*core,12*y));
        V ray={0,-slope,-1},origin={core,y+.216f,1};
        if(!over){
            ray.x=-.071f*x/max(.22f,z)+.088f*rib-.28f*x*wet;
            ray.y+=.056f*wet;
            origin.x-=ray.x*(1-z);
        }
        float depth=3.f;
        V pt,n;
        int which=-1;
        for(int i=0;i<7;i++){
            if(abs(cubes[i].center.y-y)>.82f)continue;
            if(cubes[i].hit(origin,ray,depth,pt,n))which=i;
        }
        if(aboveRim&&which<0)return bg;
        float iceZ=which<0?-nearZ:clamp(1-depth,-nearZ,nearZ);
        float dist=nearZ-iceZ;
        float water=s(.22f,.3f,fillLevel);
        if(which>=0)c=ice(pt,n,unit(ray),c,backWet*water);
        if(which>=0 && activity>0 && y<2.4f){
            float run=abs(core-hitX+.18f*sin(4*y+1.7f*time)+.09f*noise(x*9,y*6-time*9));
            float branch=abs(run-.24f-.12f*sin(6*y+which));
            float sheet=(.72f*bell(run*7.2f)+.37f*bell(branch*14))*s(2.46f,2.12f,y)*s(top-.12f,top+.10f,y);
            float rivulet=.5f+.5f*sin(27*y-32*time+7*noise(x*8,y*5));
            float stain=activity*sheet*(.48f+.52f*rivulet);
            c=mix(c,V{207,46,4}+key*(.16f*noise(x*45,y*24+time*16)+.38f*bell((run-.07f)*64)),stain*.76f);
        }
        if(backWet>0&&water>0){
            float column=dist*wet+(1-wet)*max(0.f,(top-y)/slope-iceZ);
            c=mix(c,drink(c,core,front,column,1),backWet*water);
            float meniscus=bell((front-top)*81);
            float foamWidth=.026f+.064f*activity*bell(q*1.9f);
            float foam=bell((front-top+.025f)/foamWidth)*(.13f+.87f*activity);
            float fiz=noise(117*x,48*front)+.75f*noise(43*x,26*front+time*2.7f);
            float clusters=s(-.21f,.33f,noise(8*x,3*time)+.55f*noise(25*x,front*29));
            c=c+key*(meniscus*.32f+foam*clusters*(.31f+.66f*fiz))*water;
            if(y>level&&which<0)c=c+warm*(water*backWet*(.33f+.14f*noise(x*73,front*61)));
        }
        if(side){
            float foot=s(.245f,.169f,front);
            float gleam=cos(27*polar+.31f*front);
            float polish=bell((front-.045f)*67)+.59f*bell((front-.187f)*129);
            V base=V{58,8,11}+V{177,52,6}*(.45f+.42f*cos(43*front+3*polar));
            base=base+key*(polish*(.44f+.41f*sin(12*x+front*5))+.51f*sq(gleam)*bell((front-.148f)*31));
            c=mix(c,base,foot);
            float nx=polar+.073f*rib;
            V normal={sinf(nx),.005f,cosf(nx)};
            float fres=.054f+.62f*powf(1-z,3.1f);
            c=mix(c,studio(mirror({0,-.141f,-1},normal)),fres);
            float reflection=box(x/outer,-.838f,-.668f,.024f)*.23f+box(x/outer,.83f,.871f,.012f)*.41f
                    +.44f*bell((x/outer+.877f)*139)+.18f*bell((x/outer+.47f)*27);
            c=c+key*reflection*(.57f+.49f*front/H);
            c=c*(1-.56f*bell((dx/outer-.934f)*68)) +key*(.71f*bell((dx/outer-.971f)*94)+.22f*bell((dx/outer-.996f)*140));
            c=c+key*(flute*(.092f*gleam+.075f*sq(gleam))+.51f*bell((front-.015f)*135));
            c=c+key*(.41f*bubbles(x,front,10,0,11)+.29f*bubbles(x,front,21,0,33));
        }
        if(lipDist<.027f&&(y<H||which<0||iceZ<-.49f)){
            float shine=.67f+.29f*cos(9*polar)+.26f*sin(17*polar);
            c=mix(c,V{78,18,16},bell(lipDist*47));
            c=c+key*(shine*bell((lipDist-.011f)*157)+.38f*bell(lipDist*103));
        }
        return c;
    }
    // The jet narrows as gravity accelerates it. Evaluate the flow at
    // emission time so the last of the juice can fall away from the lip.
    struct Jet{float x,r,dist,hit;};
    Jet jet(float y){
        V lip=V{ex,ey,0}+rot({.096f,-.49f,0})*cs;
        float d=y-lip.y;
        float age=(sqrtf(.0324f+24*max(0.f,d))-.18f)/12;
        float start=time-age;
        float amp=flow(start);
        float center=lip.x+age*(.72f-.15f*k(1.9f,6.4f))+.0037f*sin(start*37)*s(0,.065f,d);
        float contact=ground-radius*glassStretch*(2.15f+.34f*s(1.55f,2.22f,fillLevel));
        // Conservation of flow: increasing fall velocity reduces cross-section.
        float velocity=sqrtf(.0324f+24*max(0.f,d));
        float pulse=.83f+.12f*sin(31*start)+.05f*sin(67*start);
        float r=.032f*sqrtf(.18f/max(.18f,velocity))*sqrtf(amp)*pulse;
        r*=s(-.006f,.003f,d)*s(contact+.027f,contact-.007f,y);
        return {center,r,d,contact};
    }
    V ribbon(float x,float y,Jet a,V bg){
        float dx=x-a.x,dy=y-a.hit;
        if(a.r>0&&fabsf(dx)<a.r+.001f){
            float u=dx/a.r;
            float v=37*y-55*time;
            float l=.13f*sin(v+3*u)+.073f*sin(2*v-u)+.12f*noise(14*u,3*v);
            float m=bell((u+.63f+l)*14)+.53f*bell((u-.8f-l*.51f)*29)+.27f*bell((u+.229f+l)*9);
            V c=V{176,22,0}+V{99,79,15}*(.52f+.32f*cos(5*u-3*l)+.26f*sin(v+u));
            c=c+key*(.82f*m+.26f*bell((abs(u)-.96f)*34)) +warm*(.4f*bell((u-.46f+l)*7));
            float broken=s(.035f,.11f,a.dist)*(1-s(.006f,.012f,a.r));
            float ligaments=s(-.18f,.24f,noise(29*u,54*y-46*time));
            bg=mix(bg,c,s(a.r+.001f,a.r-.001f,abs(dx))*s(.035f,.0f,dy)*mix(1.f,ligaments,broken));
        }
        if(activity>0&&abs(dy)<.064f&&abs(dx)<.096f){
            float q=noise(dx*88,(dy-time*.25f)*121);
            float spread=bell(dx*20)*bell((dy-.013f+.021f*q)*53);
            bg=mix(bg,V{255,114,13}+key*(.21f+.42f*q),spread*activity);
            for(int j=0;j<13;j++){
                float t=saw(time*4+hash1(307*j));
                float offset=(j%2?1:-1)*(.017f+t*(.027f+.047f*hash1(123*j)));
                float alt=(.026f+.05f*hash1(j*9))*4*t*(1-t);
                float size=.0014f+.0039f*hash1(71*j);
                float d=sq((dx-offset)/size)+sq((dy+alt-.022f)/size);
                bg=mix(bg,V{255,130,24}+key*(.67f*bell((dx-offset+.3f*size)*550)),activity*s(1.23f,.71f,d));
            }
        }
        return bg;
    }
    void render(float stamp,unsigned char *out){
        set(stamp);
        for(int j=0;j<w;j++){
            float y=coord(j),h=(ground-y)/(radius*glassStretch);
            Jet a=jet(y);
            for(int i=0;i<w;i++){
                float x=coord(i),u=(x-cx)/radius;
                V c=plate(x,y);
                if(h<.34f&&abs(u)<2.9f){
                    c=c*(1-.55f*bell(u*.86f)*bell(h*4)-.35f*bell((h+.126f)*10)*bell(u));
                    c=c+warm*(.17f*bell((u+.97f)*3)*bell((h+.21f)*8));
                    if(h<-.05f){
                        V refl;
                        for(int m=-2;m<=2;m++)
                            refl=refl+back[idx(ground+h*radius*glassStretch)*w+idx(x+m*.012f*h)];
                        c=mix(c,refl*V{.168f,.11f,.082f},.37f*bell((h+.12f)*3.2f)*s(1.2f,.82f,abs(u)));
                    }
                }
                if(exitCan<1)c=metal(c,x,y);
                if(abs(u)<1.015f)c=glass(u,h,c);
                if(stamp>1.40f&&stamp<7.25f)c=ribbon(x,y,a,c);
                c=mix(wine,c,s(.68f,.572f,max(abs(x),abs(y))));
                back[j*w+i]=c;
                *out++=clamp(c.x+.5f,0.f,255.f);
                *out++=clamp(c.y+.5f,0.f,255.f);
                *out++=clamp(c.z+.5f,0.f,255.f);
            }
        }
    }
};
int main(int argc,char **argv){
    if(argc<6)return 1;
    int w=atoi(argv[1]),frames=atoi(argv[2]);
    float fps=atof(argv[3]),start=atof(argv[4]);
    can.load(string(argv[5])+"/rossa.rgba",1024,1536);
    #pragma omp parallel
    {
        Serve scene(w);
        vector<unsigned char> frame(w*w*3);
        #pragma omp for ordered schedule(dynamic,1)
        for(int i=0;i<frames;i++){
            float t=start+i/fps;
            scene.render(t,frame.data());
            #pragma omp ordered
            fwrite(frame.data(),1,frame.size(),stdout);
        }
    }
}
