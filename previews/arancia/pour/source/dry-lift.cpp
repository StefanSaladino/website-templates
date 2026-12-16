// D1.1 dry-lift optical refinement. Uses original can texture, camera coordinates and light.
// The highball hulls derive from the approved reference's six calibrated outlines.
// No fluid emission, no CSS geometry, no independent studio cut.
#define main gallery_serve_main
#include "../../../../templates/arancia/source/serve.cpp"
#undef main
#include "dry-ice.hpp"
constexpr float rimH=4.165f, footH=.45f, glassR=.145f;
constexpr V keyLight{255,249,229};
struct Dry:Serve {
    float lift,enterGlass,tip,camera,glassX,glassRadius,footX,footY,air;
    vector<V> platePixels,reflection;
    Dry(int size):Serve(size),platePixels(size*size),reflection(size*size){}
    void poseDry(float t){
        time=t;
        lift=k(.31f,.79f);
        tip=k(.73f,1.58f);
        enterGlass=k(.58f,1.36f);
        camera=1-.30f*k(.42f,1.17f);
        cs=camera;
        angle=1.70f*tip;rot=Rotation(angle);rev=Rotation(-angle);
        glassRadius=glassR*camera/.70f;
        glassX=.28f+1.13f*(1-enterGlass);
        // Lift first; transfer the rotation pivot to the mouth only after clearance.
        V lipOffset=rot({.096f,-.49f,0})*cs;
        V pivot={.20f,-.315f,0};
        float align=k(.91f,1.58f);
        ex=mix(-.24f*lift,pivot.x-lipOffset.x,align);
        ey=mix(mix(-.056f,-.35f,lift),pivot.y-lipOffset.y,align);
        V foot=V{ex,ey,0}+rot({0,.511f,0})*cs;
        footX=foot.x;footY=foot.y;air=max(0.f,ground-footY);
    }
    V lighting(float x,float y){
        float d=y-ground;
        float vignette=s(.678f,.47f,max(fabsf(x),fabsf(y)));
        float halo=bell((x+.078f)*2.34f)*bell((y-.095f)*1.63f);
        float glow=bell(x*2.14f)*bell(d*6.11f);
        float floor=bell((d-.039f)*21)*bell((x+.19f)*3.1f);
        float shadow=.63f*bell((x-footX)*(4/(1+2*air)))*bell(d*27)*(1-.7f*s(0,.5f,air));
        float contact=.64f*s(.212f,.137f,fabsf(x-footX))*bell((d+.004f)*104)*(1-s(0,.035f,air));
        V c=wine+V{96,22,4}*halo+V{34,6,8}*glow+V{39,21,11}*floor;
        c=c*((1-shadow)*(1-contact));
        float u=(x-glassX)/glassRadius;
        if(enterGlass>0)c=c*(1-.44f*bell(u*.85f)*bell(d*36)-.27f*bell(u)*bell((d+.002f)*110));
        return mix(wine,c,vignette);
    }
    V movingCan(V bg,float x,float y){
        V p=rev({x-ex,y-ey,0})*(1/cs);
        if(fabsf(p.x)>.194f||fabsf(p.y)>.537f)return bg;
        float top=p.y+.49f,tilt=.19f*k(.73f,1.58f);
        if(tilt>.002f&&sq(p.x)+sq(top/tilt)<sq(.168f))return metal(bg,x,y);
        int i=idx(p.x),j=idx(p.y-.056f),id=j*w+i;
        if(solid[id]<-1)return bg;
        V c=metal(bg,x,y);
        float nearFoot=.49f+.51f*s(0,.012f,.511f-p.y);
        return c*mix(nearFoot,1.f,s(0,.08f,air));
    }
    // Convex intersections in the original photo-calibrated glass coordinates.
    bool hullHit(const DryHull& hull,V o,V ray,float &depth,V &pt,V &n,float &thickness){
        float near=0,far=4.f;V entry{};
        for(int i=0;i<hull.count;i++){
            const auto &p=hull.planes[i];V normal={p[0],p[1],p[2]};
            float side=dot(normal,o)+p[3],den=dot(normal,ray);
            if(fabsf(den)<1e-7f){if(side>0)return false;continue;}
            float t=-side/den;
            if(den<0){if(t>near){near=t;entry=normal;}}
            else far=min(far,t);
            if(near>far)return false;
        }
        if(near<0||near>=depth||far<0)return false;
        depth=near;
        V world=o+ray*near;
        pt=world-hull.center;
        thickness=max(0.f,far-near)*sqrtf(dot(ray,ray));
        // Collision planes define the silhouette. Blend adjacent optical
        // normals near seams rather than displaying triangulated collision faces.
        V smooth{};
        for(int i=0;i<hull.count;i++){
            const auto &p=hull.planes[i];V normal={p[0],p[1],p[2]};
            float d=dot(normal,world)+p[3];
            float weight=bell(d/.075f);
            smooth=smooth+normal*weight;
        }
        n=dot(smooth,smooth)>1.e-5f?unit(smooth):entry;
        if(dot(n,n)<.5f)n=unit(pt);
        V round=unit(pt+V{.00001f,0,0});
        n=unit(n*.74f+round*.26f);
        return true;
    }
    // Optical approximation: cooler transmission, scattered light inside
    // the crystal, softbox glints, and fine surface irregularities. The
    // geometry and depth interval are shared with the dry collision hull.
    V dryIce(V pt,V n,V ray,V behind,float thickness,int cube){
        float u=pt.x+.57f*pt.z+cube*.187f;
        float v=pt.y-.73f*pt.z+cube*.311f;
        float rough=noise(19*u,16*v),grain=noise(122*u,105*v);
        float crystal=noise(48*u,62*v);
        V normal=unit(n+V{.11f*rough+.025f*grain,
                            .08f*noise(14*u,21*v)+.018f*crystal,
                            .045f*noise(23*u,28*v)});
        float incidence=sat(fabsf(dot(ray,normal)));
        float fres=.036f+.46f*powf(1-incidence,3);
        float core=1-expf(-1.35f*thickness);
        float cloud=s(.08f,.45f,noise(6*u,8*v)+.39f*noise(17*u,19*v));
        float scatter=.36f+.37f*core+.11f*cloud;
        // The clear interior retains some burgundy transmission, but the
        // ice itself reflects a neutral/cooler key, not an opaque red centre.
        V transmitted=behind*V{.78f,.95f,1.02f};
        V internal=V{196,207,213}+V{37,35,30}*(.35f*crystal+.24f*grain);
        V c=mix(transmitted,internal,sat(scatter));
        V reflection=studio(mirror(ray,normal));
        float luminance=.24f*reflection.x+.65f*reflection.y+.11f*reflection.z;
        reflection=mix(reflection,V{luminance,luminance,luminance},.68f);
        c=mix(c,reflection,fres*.65f);
        float f1=bell((u+.34f*v+.04f*noise(9*u,12*v)+.013f*crystal)*135);
        float f2=bell((v-.55f*u+.05f*noise(8*u,13*v)-.035f)*115);
        float breakage=s(-.25f,.23f,noise(17*u,14*v));
        float fractures=(.22f*f1+.13f*f2)*breakage*core;
        float frost=s(.24f,.58f,crystal+.65f*grain)*(.14f+.22f*cloud)*core;
        float edge=powf(1-incidence,2)*s(.015f,.11f,thickness);
        float shine=bell((normal.x+.45f)*4)*bell((normal.y-.34f)*3);
        c=c+keyLight*(fractures+frost+.19f*edge+.16f*shine);
        c=c+V{12,20,24}*core;
        return c;
    }
    V highball(float x,float y,V bg){
        const float outer=.95f+.045f*s(0,rimH,y),ax=fabsf(x);
        if(ax>1.04f||y<-.19f||y>5.05f)return bg;
        float z=sqrtf(max(0.f,outer*outer-x*x)),rim=sqrtf(max(0.f,1-x*x));
        bool above=y>rimH+.17f*rim+.022f;
        bool wall=ax<outer&&y>=-.12f*z&&y<=rimH+.17f*rim;
        float h=y+.17f*z;
        float lip=abs(abs(y-rimH)-.17f*rim);
        V ray={0,-.12f,-1},origin={x*.965f,y+.12f,1.15f};
        if(wall){ray.x=-.10f*x/max(.22f,z);origin.x-=ray.x*(1-z);}
        V p{},n{};float depth=4,thickness=0;int which=-1;
        for(int i=0;i<dryHullCount;i++)if(hullHit(dryHulls[i],origin,ray,depth,p,n,thickness))which=i;
        if(!wall&&which<0&&!(ax<=1.015f&&lip<.026f))return bg;
        V c=bg*V{.91f,.91f,.94f};
        if(which>=0)c=dryIce(p,n,unit(ray),c,thickness,which);
        if(wall&&!above){
            float a=asinf(clamp(x/outer,-1.f,1.f));
            V normal={sinf(a),.004f,cosf(a)};
            float fres=.046f+.69f*powf(1-sat(z),3.1f);
            c=mix(c,studio(mirror({0,-.141f,-1},normal)),fres);
            float reflect=.37f*bell((x/outer+.85f)*34)+.28f*bell((x/outer-.83f)*51)+.14f*bell((x+.48f)*14);
            c=c+keyLight*(reflect+.24f*bell((ax/outer-.981f)*140));
            c=c*(1-.43f*bell((ax/outer-.934f)*78));
            // The heavy clear foot is below the interior ice. No drink mask.
            float foot=s(footH+.025f,footH-.025f,h);
            V glassBase=bg*V{.61f,.56f,.58f}+keyLight*(.22f+.38f*bell((h-.11f)*35)+.34f*bell((h-.36f)*43)+.16f*cosf(29*h+2*a));
            c=mix(c,glassBase,foot);
            c=c+keyLight*(.35f*bell((h-.04f)*105)+.34f*bell((h-footH)*82));
            c=c+keyLight*(.25f*bubbles(x,h,11,0,11)+.17f*bubbles(x,h,23,0,33));
        }
        if(ax<1.015f&&lip<.028f&&(!above||which<0||depth>1.4f)){
            c=mix(c,V{78,18,16},bell(lip*56));
            c=c+keyLight*((.70f+.22f*cosf(12*x))*bell((lip-.009f)*164)+.30f*bell(lip*105));
        }
        return c;
    }
    void renderDry(float stamp,unsigned char* out){
        poseDry(stamp);
        int floorIndex=idx(ground);
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            float x=coord(i),y=coord(j);
            V c=movingCan(lighting(x,y),x,y);
            float u=(x-glassX)/glassRadius,h=(ground-y)/glassRadius;
            if(enterGlass>0&&fabsf(u)<1.045f)c=highball(u,h,c);
            platePixels[j*w+i]=c;
        }
        // The floor reflection is derived from the same moving scene, not a stale
        // still. At the upright pose it follows the original pool's lacquer.
        for(int j=floorIndex;j<w;j++)for(int i=0;i<w;i++){
            float x=coord(i),d=max(0.f,coord(j)-ground);
            int radius=max(1,int(scale*(.004f+.22f*d)));
            int src=idx(ground-max(.001f,1.15f*d));V sum{};
            for(int k=-radius;k<=radius;k++)sum=sum+platePixels[src*w+clamp(i+k,0,w-1)]*(radius+1-abs(k));
            reflection[j*w+i]=sum*(1/sq(radius+1));
        }
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            float x=coord(i),d=coord(j)-ground;
            V c=platePixels[j*w+i];
            if(j>=floorIndex&&d>0){
                int radius=max(1,int(scale*(.006f+.29f*d)));V sum{};
                for(int k=-radius;k<=radius;k++)sum=sum+reflection[clamp(j+k,floorIndex,w-1)*w+i]*(radius+1-abs(k));
                float canMask=s(.24f,.14f,fabsf(x-footX));
                float glassMask=enterGlass*s(glassRadius*1.4f,glassRadius*.85f,fabsf(x-glassX));
                float mask=max(canMask,glassMask);
                float key=.36f*bell(d*11.8f)*s(0,.012f,d)*mask;
                c=mix(c,sum*V{1,.74f,.63f}*(1/sq(radius+1)),key);
            }
            *out++=clamp(c.x+.5f,0.f,255.f);
            *out++=clamp(c.y+.5f,0.f,255.f);
            *out++=clamp(c.z+.5f,0.f,255.f);
        }
    }
};
int main(int argc,char** argv){
    if(argc==3&&string(argv[1])=="--registration"){
        can.load(string(argv[2])+"/rossa.rgba",1024,1536);
        Dry scene(96);
        scene.poseDry(84.f/48.f);
        // The renderer's lid opening is p=(.096,-.49). Never estimate it
        // from a screenshot or reuse an inlet from another camera.
        V lip=V{scene.ex,scene.ey,0}+scene.rot({.096f,-.49f,0})*scene.cs;
        float mmPerUnit=33.f/scene.glassRadius;
        printf("{\"fps\":48,\"dry_frame\":84,\"gate_scene_units\":%.9g,\"glass_center_x\":%.9g,\"floor_y\":%.9g,\"glass_radius_scene\":%.9g,\"mm_per_scene_unit\":%.9g,\"interior_floor_mm\":%.9g,\"rim_height_mm\":%.9g,\"can_angle_rad\":%.9g,\"can_scale\":%.9g,\"can_center\":[%.9g,%.9g],\"nozzle_screen\":[%.9g,%.9g],\"nozzle_mm\":[%.9g,0,%.9g]}\n",
            frame,scene.glassX,ground,scene.glassRadius,mmPerUnit,
            footH*33.f,rimH*33.f,scene.angle,scene.cs,scene.ex,scene.ey,
            .5f+lip.x/frame,.5f+lip.y/frame,
            (lip.x-scene.glassX)*mmPerUnit,(ground-lip.y)*mmPerUnit);
        return 0;
    }
    if(argc!=6)return 1;
    int w=atoi(argv[1]),frames=atoi(argv[2]);
    float fps=atof(argv[3]),start=atof(argv[4]);
    if(w<64||frames<1||fps<=0)return 2;
    can.load(string(argv[5])+"/rossa.rgba",1024,1536);
    #pragma omp parallel
    {
        Dry scene(w);vector<unsigned char> pixels(w*w*3);
        #pragma omp for ordered schedule(dynamic,1)
        for(int i=0;i<frames;i++){
            scene.renderDry(start+i/fps,pixels.data());
            #pragma omp ordered
            fwrite(pixels.data(),1,pixels.size(),stdout);
        }
    }
}
