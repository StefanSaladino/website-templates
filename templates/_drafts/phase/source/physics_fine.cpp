#include <cstdio>
#include <cmath>
#include <cstdlib>
#include <algorithm>
using namespace std;
#include "math.h"
#include "motion.h"
struct Hit{float d=100;V n;int id=-1;float tint=0;};
#include "vessel.h"
constexpr float corner=.117f,dt=1.f/14;
struct Body{
 Ice pose;
 V speed,spin;
 float invMass,invInertia;
 V velocity(V arm)const{return speed+cross(spin,arm);}
 void impulse(V arm,V j){
  speed=speed+j*invMass;
  spin=spin+cross(arm,j)*invInertia;
 }
};
Body bodies[3],fixed;
V samples[3][26];
int release[]={10,24,38};
void solve(Body& a,Body& b,V hit,V n,float depth){
 V ra=hit-a.pose.pos,rb=hit-b.pose.pos;
 V dv=a.velocity(ra)-b.velocity(rb);
 float vn=n.dot(dv);
 float target=clamp(.10f*(depth-.001f)/dt,0.f,.048f);
 if(vn>=target)return;
 auto effective=[&](V axis){
  V u=cross(ra,axis),v=cross(rb,axis);
  return a.invMass+b.invMass+a.invInertia*u.dot(u)+b.invInertia*v.dot(v);
 };
 float force=(target-vn*(vn<-.065f?1.28f:1.f))/effective(n);
 V slide=dv-n*vn;
 V axis=slide.unit();
 V j=n*force-axis*min(force*.23f,slide.dot(axis)/effective(axis));
 a.impulse(ra,j);b.impulse(rb,j*(-1));
}
void resolve(int i,int j){
 auto &a=bodies[i],&b=j<0?fixed:bodies[j];
 V ext=halfSize(j)-V(corner);
 for(V v:samples[i]){
  V p=a.pose.pos+a.pose.r.world(v);
  if(j<0){
   if(p.y>rim+corner)continue;
   float y=min(p.y,rim),k=y<belly?k3:k4;
   V n(p.x,(y-belly)*k,p.z);
   float d=(radius2(y)-sq(p.x)-sq(p.z))/(2*sqrtf(n.dot(n)+.000001f));
   if(d>=corner)continue;
   n=n.unit()*(-1);
   solve(a,b,p-n*corner,n,corner-d);
  }else{
   V local=b.pose.r.local(p-b.pose.pos);
   V q=local-mn(mx(local,ext*(-1)),ext);
   if(q.dot(q)>=4*corner*corner)continue;
   V n=b.pose.r.world(q.unit());
   solve(a,b,p-n*corner,n,2*corner-sqrtf(q.dot(q)));
  }
 }
}
void advance(int i,float frame){
 auto &b=bodies[i];auto &r=b.pose.r;
 V pos=b.pose.pos;
 // Integrate displaced volume and centre of buoyancy from 64 cells.
 float wet=0;V moment;
 float level=fillLevel(frame);
 for(int x=-3;x<=3;x+=2)for(int y=-3;y<=3;y+=2)for(int z=-3;z<=3;z+=2){
  V arm=r.world(V(x,y,z)*halfSize(i)*.24f);
  float sub=sat(.5f+(level-pos.y-arm.y)*4.8f);
  wet+=sub;moment=moment+arm*sub;
 }
 wet/=64;
 float buoy=.036f*(1.086f+.024f*sm(280,334,frame));
 b.speed.y+=dt*(wet*buoy-.036f);
 b.spin=b.spin+cross(moment,V(0,buoy,0))*(dt*b.invInertia/(64*b.invMass));
 float gin=sm(71,78,frame)*sm(134,128,frame),tonic=sm(280,285,frame)*sm(334,330,frame);
 float pulse=gin+tonic;
 if(i==2){
  V strike(.11+.054*sin(frame*.26),.43,.14);
  b.impulse(strike,V(-.00053,-.0021,.00051)*(pulse*dt));
 }
 // Short-lived circulating current, with the moving fluid entraining the ice.
 float swirl=(.012f*pulse+.011f*sm(153,200,frame)*sm(269,219,frame));
 V carrier=V(pos.z+.11,.16*sin(frame*.31+i),-pos.x)*swirl;
 b.speed=b.speed+(carrier-b.speed)*(dt*(.124f*wet+.065f*sm(5,3.4,pos.y)));
 b.spin=b.spin*(1-dt*(.174f*wet+.115f*sm(5,3.55,pos.y)));
 b.pose.pos=pos+b.speed*dt;
 r.x=(r.x+cross(b.spin,r.x)*dt).unit();
 r.y=r.y+cross(b.spin,r.y)*dt;
 r.z=cross(r.x,r.y).unit();r.y=cross(r.z,r.x);
}
int main(){
 FILE*fine=fopen("fine.dat","wb");
 for(int i=0;i<3;i++){
  auto& b=bodies[i];
  b.pose={{i==0?-.125f:i==1?.177f:-.042f,7.21f,i==0?.019f:i==1?-.018f:.071f},
          Rot(-.54+.27*i,.79f-.47*i,.63f-.49*i)};
  b.spin=V(.035f-.014f*i,i==1?.048f:-.035f,i==0?-.049f:i==1?.032f:.018f);
  b.invMass=i==2?.56:1;b.invInertia=i==2?3.6:9.42;
  int k=0;
  for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++)
   if(x||y||z)samples[i][k++]=V(x,y,z)*(halfSize(i)-V(corner));
 }
 for(int f=0;f<frames;f++){
  for(int step=0;step<14;step++){
   for(int i=0;i<3;i++)if(f>release[i])advance(i,f-1+dt*(step+1));
   for(int pass=0;pass<6;pass++){
    for(int i=0;i<3;i++)if(f>release[i]){
     resolve(i,-1);
     for(int j=0;j<3;j++)if(i!=j&&f>release[j])resolve(i,j);
    }
   }
   for(int i=0;i<3;i++)fwrite(&bodies[i].pose,1,sizeof(Ice),fine);
  }
  for(int i=0;i<3;i++){
   history[f][i]=bodies[i].pose;
   auto p=history[f][i].pos;
   if(!(abs(p.x)<1.22&&abs(p.z)<1.22&&p.y>base&&p.y<8))abort();
   if(f%10==0)printf(" %3d (%5.2f %5.2f %5.2f)%s",f,p.x,p.y,p.z,i==2?"\n":"");
  }
 }
 fclose(fine);auto out=fopen("motion.dat","wb");if(!out)abort();
 fwrite(history,1,sizeof history,out);fclose(out);
}
