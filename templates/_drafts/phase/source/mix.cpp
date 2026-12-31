#include <cmath>
#include <cstdio>
#include <algorithm>
using namespace std;
#include "math.h"
#include "motion.h"
constexpr int W=240,H=420;
using Grid=float[H][W];
Grid psi,u,v,a,b,c,freeFlow;
// Project the submerged ice into the flow plane. Attenuating the
// stream function bends the current around the rotating faces while
// preserving some through-flow for water in front and behind the ice.
void obstacles(int f){
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
  float X=(i-119.5f)/98.f,Y=fillLevel(f)-j/207.f;
  float occlusion=0;
  for(int id=0;id<3;id++){
   auto &block=history[f][id];
   V e=halfSize(id)-V(.117f);
   float d=1;
   for(float z:{-.21f,0.f,.21f}){
    V p=block.r.local(V(X-block.pos.x,Y-block.pos.y,z));
    V q=p-mn(mx(p,e*(-1)),e);
    d=min(d,q.dot(q));
   }
   occlusion=max(occlusion,sm(.286f,.017f,sqrtf(d))*(.39f+.19f*block.pos.z));
  }
  freeFlow[j][i]=1-occlusion*sm(0,24,j);
 }
}
float sample(Grid g,float x,float y){
 x=clamp(x,.0f,W-1.01f);y=clamp(y,.0f,H-1.01f);
 int i=x,j=y;x-=i;y-=j;
 return (g[j][i]*(1-x)+g[j][i+1]*x)*(1-y)+(g[j+1][i]*(1-x)+g[j+1][i+1]*x)*y;
}
int main(){
 loadIce();
 unsigned char bytes[H][W];
 for(int f=145;f<=275;f++){
 obstacles(f);
 for(int k=0;k<4;k++){
 float t=f-145+.25*k;
 float dt=fmodf(t,5.6f),pulse=expf(-sq((dt-.94f)/1.32f));
 float origin=109.0f+3.8f*sinf((t+145)*.23f)+1.25f*sinf((t+145)*.57f)+3.4f*sinf(floorf(t/5.6f)*2.3f);
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 float x=i/239.f,y=j/419.f,z=x-origin/239.f-.046*sin(y*10+t*.069)*sm(0,.12,y);
 float wave=sin(M_PI*x)*sin(M_PI*y);
 float p=sin(x*7+y*4-t*.067)*sin(y*7-t*.033)*.87+sin(x*12-y*8+t*.135)*sin(y*10+t*.08)*.35+sin(x*21+y*14+t*.1)*cos(y*20-t*.09)*.11;
 float small=sin(43*x-32*y+.21*t)*cos(27*y+22*x+.17*t);
 float jet=-z*exp(-z*z*34-y*1.75)*min(1.f,y*30)*10.4*(.51+.47*pulse+.22*cos(.26*t))*clamp((64-t)/26,0.f,1.f);
 psi[j][i]=118*freeFlow[j][i]*(jet+wave*(p*(.65+.35*min(1.f,t/45))+.055*small+.85*sin(t*.055)-.4));
 }
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 float dx=.5*(psi[min(j+1,H-1)][i]-psi[max(j-1,0)][i]),dy=.5*(psi[j][max(i-1,0)]-psi[j][min(i+1,W-1)]);
 u[j][i]=dx;v[j][i]=dy;b[j][i]=sample(a,i-dx,j-dy);
 }
 for(int j=0;j<H;j++)for(int i=0;i<W;i++)c[j][i]=a[j][i]+.4*(a[j][i]-sample(b,i+u[j][i],j+v[j][i]));
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 float density=sample(c,i-u[j][i],j-v[j][i]);
 float dx=(i-origin-3*sin(j*.1))*.078,dy=(j-7)*.078;
 float source=t<55?exp(-dx*dx-dy*dy)*(.08+.94*pulse):0;
 a[j][i]=clamp(density+source,0.f,1.f);bytes[j][i]=round(a[j][i]*255);
 }}
 char name[80];sprintf(name,"mix/%d.raw",f);auto out=fopen(name,"wb");fwrite(bytes,1,W*H,out);fclose(out);
 }}
