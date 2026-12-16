// Offline full-scene preparation only. Export the exact legacy serving poses
// independently of the optical renderer choice. No media or runtime changes.
#define ARANCIA_POUR_LIBRARY
#include "integrated-pour.cpp"
int main(int argc,char** argv){
    if(argc!=3){fprintf(stderr,"usage: register CACHE TEXTURE_DIR\n");return 1;}
    auto states=loadCache(argv[1]);can.load(string(argv[2])+"/rossa.rgba",1024,1536);
    Dry dry(96);Pour pour(96);
    for(int f=0;f<=444;f++){
        bool first=f<=84;
        Dry* scene=first?&dry:&pour;
        if(first)dry.poseDry(f/48.f);
        else{
            pour.st=&states[f-84];pour.stateIndex=f-84;
            pour.poseDry((f-84)/48.f);
        }
        V lip=V{scene->ex,scene->ey,0}+scene->rot({.096f,-.49f,0})*scene->cs;
        V foot=V{scene->ex,scene->ey,0}+scene->rot({0,.511f,0})*scene->cs;
        // Existing coordinates are projected scene units (x right, y down).
        // They are not a measured 3D motion-capture track.
        printf("{\"frame\":%d,\"time\":%.9g,\"can_center\":[%.9g,%.9g],\"can_scale\":%.9g,\"can_angle\":%.9g,\"lip\":[%.9g,%.9g],\"foot\":[%.9g,%.9g],\"glass_center_x\":%.9g,\"glass_radius\":%.9g,\"floor_y\":%.9g,\"glass_entry\":%.9g}\n",
            f,f/48.f,scene->ex,scene->ey,scene->cs,scene->angle,lip.x,lip.y,foot.x,foot.y,scene->glassX,scene->glassRadius,ground,scene->enterGlass);
    }
}
