// A05.2.6d/e: native can-only plate. Reuses original can texture and surface
// renderer; no extraction from compressed footage. Still a planar camera proof,
// not a new physically based 3D cylinder. Output straight RGBA, 30 fps.
#define main arancia_legacy_serve_main
#include "serve.cpp"
#undef main
constexpr float worldScale=.54f, startFlow=1.70f, endFlow=6.88f;
constexpr float studioFoot=820.f, glassX=630.f, glassScale=.95f;
constexpr float nozzleX=glassX+glassScale*(339.60303f-384.f);
constexpr float nozzleY=studioFoot+glassScale*(60.63191f-671.f);
constexpr float startX=225.f,startY=studioFoot-worldScale*706.f*.53f;
float toSet(float p){return (p-480.f)*1.36f/960.f;}
struct Camera{float zoom,x,y;};
Camera shotCamera(float t){
    float a=s(.15f,1.45f,t),b=s(8.3f,10.7f,t);
    return {(1/worldScale)*(1-a)+.94f*a+.39f*b,
      mix(mix(startX,480.f,a),glassX,b),
      mix(mix(startY+.056f*706.f*worldScale,430.f,a),565.f,b)};
}
float oldClock(float t){
    if(t<startFlow)return t/startFlow*1.57f;
    if(t<endFlow)return mix(1.57f,6.60f,(t-startFlow)/(endFlow-startFlow));
    return 6.60f+.79f*sat((t-endFlow)/1.35f);
}
void setNativeCan(Serve& scene,float t){
    scene.set(oldClock(t));scene.cs=worldScale;
    V lip=scene.rot({.096f,-.49f,0})*worldScale;
    float aim=s(.50f,startFlow,t),lift=s(.24f,1.4f,t),withdraw=s(endFlow,endFlow+1.25f,t);
    scene.ex=mix(toSet(startX),toSet(nozzleX)-lip.x,aim)-720.f*1.36f/960.f*withdraw;
    scene.ey=mix(toSet(startY-125.f*lift),toSet(nozzleY)-lip.y,aim)-90.f*1.36f/960.f*withdraw;
}
int main(int argc,char**argv){
    if(argc!=5)return 2;
    int width=atoi(argv[1]),count=atoi(argv[2]),first=atoi(argv[3]);
    if(width<128||count<1||first<0||first+count>330)return 2;
    can.load(string(argv[4])+"/rossa.rgba",1024,1536);
    const V empty{-1000,-1000,-1000};
    #pragma omp parallel
    {
        Serve scene(960);
        vector<unsigned char> pixels(width*width*4);
        #pragma omp for ordered schedule(dynamic,1)
        for(int i=0;i<count;i++){
            float t=(first+i)/30.f;setNativeCan(scene,t);Camera cam=shotCamera(t);
            for(int y=0;y<width;y++)for(int x=0;x<width;x++){
                float wx=cam.x+((x+.5f)*960.f/width-480.f)/cam.zoom;
                float wy=cam.y+((y+.5f)*960.f/width-480.f)/cam.zoom;
                V c=t<endFlow+1.35f?scene.metal(empty,toSet(wx),toSet(wy)):empty;
                int p=(y*width+x)*4;bool hit=c.x!=-1000.f;
                pixels[p]=hit?clamp(c.x+.5f,0.f,255.f):0;
                pixels[p+1]=hit?clamp(c.y+.5f,0.f,255.f):0;
                pixels[p+2]=hit?clamp(c.z+.5f,0.f,255.f):0;
                pixels[p+3]=hit?255:0;
            }
            #pragma omp ordered
            fwrite(pixels.data(),1,pixels.size(),stdout);
        }
    }
}
