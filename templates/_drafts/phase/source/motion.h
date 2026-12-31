#pragma once
// Simulation time is in film frames, dimensions in model space.
constexpr int frames=414;
Ice history[frames][3];
V halfSize(int i){return i==2?V(.511,.457,.48):V(.389,.405,.395);}
float fillLevel(float frame){
 return base-.01+1.895*sm(70,134,frame)+.14*sm(146,205,frame)+.683*sm(280,337,frame);
}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
void loadIce(){
 auto file=fopen("motion.dat","rb");
 if(!file||fread(history,1,sizeof history,file)!=sizeof history)abort();
 fclose(file);
}
