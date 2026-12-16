// R01 camera blocking. Original renderer and D2b cache remain immutable.
// The camera changes ray/sample coordinates, not can/glass/ice world poses.
// This is orthographic-style framing, not a new perspective ray tracer.
#define ARANCIA_POUR_LIBRARY
#include "integrated-pour.cpp"
struct Gate {
    float x,y,z;
};
Gate cameraGate(float t){
    // A single smooth curve through the continuous serving timeline.
    // Hold the registered opening, then gently approach while flow is active.
    // Delay the decisive reframe until the can has substantially withdrawn.
    const float times[]={0,.25f,.85f,1.75f,2.2f,4.5f,6.93f,7.65f,8.55f,9.25f};
    const Gate gates[]={{0,0,1},{0,0,1},{0,-.15f,.94f},{.015f,-.065f,1},{.025f,-.055f,1.025f},
        {.04f,-.045f,1.065f},{.045f,-.045f,1.075f},{.09f,.005f,1.14f},
        {.28f,.12f,1.55f},{.28f,.12f,1.55f}};
    for(int i=1;i<10;i++)if(t<=times[i]){
        float q=sat((t-times[i-1])/(times[i]-times[i-1]));q=q*q*(3-2*q);
        return {mix(gates[i-1].x,gates[i].x,q),mix(gates[i-1].y,gates[i].y,q),mix(gates[i-1].z,gates[i].z,q)};
    }
    return gates[9];
}
struct CameraStudy:Pour{
    CameraStudy(int w):Pour(w){}
    void renderFrame(int sourceFrame,const vector<State>& states,unsigned char* out){
        const float t=sourceFrame/48.f;
        const Gate g=cameraGate(t);
        const bool dry=sourceFrame<=84;
        if(dry){
            stateIndex=0;st=&states[0];
            Dry::poseDry(t);
        }else{
            stateIndex=sourceFrame-84;st=&states[stateIndex];
            Pour::poseDry(stateIndex/48.f);
        }
        // Exact legacy opening, including original floor-reflection sampling.
        // Pour::poseDry is virtual, so do not call renderDry on this subclass
        // for a dry frame: use the independent Dry reference at the caller.
        auto wx=[&](int i){return g.x+coord(i)/g.z;};
        auto wy=[&](int j){return g.y+coord(j)/g.z;};
        auto ix=[&](float x){return idx((x-g.x)*g.z);};
        auto iy=[&](float y){return idx((y-g.y)*g.z);};
        const int floorIndex=iy(ground);
        const float projectedScale=scale*g.z;
        // Direct world-coordinate scene evaluation at each new camera sample.
        // Parcel thickness and object occlusion still use the baseline
        // world-space grid. No existing encoded frame is enlarged or cropped.
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            float x=wx(i),y=wy(j);
            platePixels[j*w+i]=dry?Dry::scenePixel(x,y):Pour::scenePixel(x,y);
        }
        for(int j=floorIndex;j<w;j++)for(int i=0;i<w;i++){
            float d=max(0.f,wy(j)-ground);
            int radius=max(1,int(projectedScale*(.004f+.22f*d)));
            int src=iy(ground-max(.001f,1.15f*d));V sum{};
            for(int k=-radius;k<=radius;k++)sum=sum+platePixels[src*w+clamp(i+k,0,w-1)]*(radius+1-abs(k));
            reflection[j*w+i]=sum*(1/sq(radius+1));
        }
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            float x=wx(i),d=wy(j)-ground;
            V c=platePixels[j*w+i];
            if(j>=floorIndex&&d>0){
                int radius=max(1,int(projectedScale*(.006f+.29f*d)));V sum{};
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
    void geometry(int f,const vector<State>& states){
        float t=f/48.f;Gate g=cameraGate(t);
        if(f<=84){stateIndex=0;st=&states[0];Dry::poseDry(t);}
        else{stateIndex=f-84;st=&states[stateIndex];Pour::poseDry(stateIndex/48.f);}
        V lip=V{ex,ey,0}+rot({.096f,-.49f,0})*cs;
        auto px=[&](float x){return .5f+(x-g.x)*g.z/frame;};
        auto py=[&](float y){return .5f+(y-g.y)*g.z/frame;};
        float left=1e3f,right=-1e3f,top=1e3f,bottom=-1e3f;
        for(float x:{-.194f,.194f})for(float y:{-.537f,.537f}){
            V p=V{ex,ey,0}+rot({x,y,0})*cs;
            left=min(left,px(p.x));right=max(right,px(p.x));top=min(top,py(p.y));bottom=max(bottom,py(p.y));
        }
        printf("{\"frame\":%d,\"t\":%.8g,\"camera\":[%.8g,%.8g,%.8g],\"nozzle_world\":[%.8g,%.8g],\"nozzle_uv\":[%.8g,%.8g],\"can_bounds\":[%.8g,%.8g,%.8g,%.8g],\"glass_entry\":%.8g,\"glass_bounds\":[%.8g,%.8g,%.8g,%.8g],\"glass_foot_uv\":[%.8g,%.8g]}\n",f,t,g.x,g.y,g.z,lip.x,lip.y,px(lip.x),py(lip.y),left,top,right,bottom,enterGlass,px(glassX-1.045f*glassRadius),py(ground-5.05f*glassRadius),px(glassX+1.045f*glassRadius),py(ground+.19f*glassRadius),px(glassX),py(ground));
    }
};
int main(int argc,char** argv){
    if(argc!=5){fprintf(stderr,"usage: camera SIZE CACHE TEXTURE_DIR frames|geometry\n");return 1;}
    int w=atoi(argv[1]);if(w<64)return 2;
    auto states=loadCache(argv[2]);can.load(string(argv[3])+"/rossa.rgba",1024,1536);
    if(string(argv[4])=="geometry"){
        CameraStudy scene(96);
        for(int f=0;f<=444;f+=2)scene.geometry(f,states);
        return 0;
    }
    if(string(argv[4])!="frames")return 2;
    #pragma omp parallel
    {
        Dry baseline(w);CameraStudy scene(w);vector<unsigned char> pixels(w*w*3);
        #pragma omp for ordered schedule(dynamic,1)
        for(int f=0;f<=444;f+=2){
            if(f<=12)baseline.renderDry(f/48.f,pixels.data());
            else scene.renderFrame(f,states,pixels.data());
            #pragma omp ordered
            fwrite(pixels.data(),1,pixels.size(),stdout);
        }
    }
}
