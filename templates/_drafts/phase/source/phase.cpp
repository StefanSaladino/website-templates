#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <algorithm>
using namespace std;
extern "C" size_t WebPEncodeRGBA(const unsigned char*,int,int,int,float,unsigned char**);
extern "C" void WebPFree(void*);
#include "math.h"
#include "motion.h"
Ice ice[3];float t,level,flow,lemon,tonic,impact,finish,oblique;
V bg;
unsigned char field[420][240];
float dye(float x,float y){
 float u=clamp(119.5f+x*98,0.f,238.99f),v=clamp((level-y)*207.f,0.f,418.99f);
 int a=u,b=v;u-=a;v-=b;auto p=&field[b][a];
 return ((p[0]*(1-u)+p[1]*u)*(1-v)+(p[240]*(1-u)+p[241]*u)*v)/255;
}
float pulse(float a,float b){return sm(a,a+4,t)*sm(b,b-4,t);}
#include "optics.h"
void setup(int f){
 t=f;flow=pulse(66,132);lemon=pulse(136,201);tonic=pulse(277,333);
 impact=sm(68,80,t)*sm(150,124,t)+.4*lemon+.8*tonic;
 level=fillLevel(t);
 finish=sm(205,268,t);oblique=.178-.032*sm(18,75,t)+.148*sm(95,140,t)-.134*sm(144,220,t)+.049*sm(255,330,t)-.06*sm(350,408,t);
 bg=lerp({.83,.784,.983},{.73,.88,1},sm(14,53,t));
 bg=lerp(bg,{.034,.112,.312},sm(61,104,t));bg=lerp(bg,{1,.872,.39},sm(123,159,t));bg=lerp(bg,{1,.717,.85},sm(179,258,t));
 bg=lerp(bg,{.55,.81,.73},sm(269,306,t));bg=lerp(bg,{1,.67,.648},sm(325,364,t));bg=lerp(bg,{.26,.052,.069},sm(373,407,t));
 if(f>=145&&f<=268){
 char path[48];sprintf(path,"mix/%d.raw",f);
 auto in=fopen(path,"rb");
 if(!in||fread(field,1,sizeof field,in)!=sizeof field)abort();
 fclose(in);
 }
 for(int i=0;i<3;i++)ice[i]=history[int(t)][i];
}
struct Hit{float d=100;V n;int id=-1;float tint=0;};
#include "vessel.h"
void cube(V p,V d,Hit&h,const Ice &s,int id){
 V q=s.r.local(p-s.pos),v=s.r.local(d),inv(1/v.x,1/v.y,1/v.z);
 V ext=halfSize(id-1),l=(ext*(-1)-q)*inv,r=(ext-q)*inv,A=mn(l,r),B=mx(l,r);
 float a=max(A.x,max(A.y,A.z)),b=min(B.x,min(B.y,B.z));if(b<=.0002||b<a||a>=h.d)return;
 // Refine the box intersection against a rounded surface instead of
 // changing only the normals at the corners.
 bool enter=a>.0002;float k=enter?a:b;
 if(k>=h.d)return;
 V inner=ext-V(.117),z,e;
 for(int j=0;j<5;j++){
  z=q+v*k;e=z-mn(mx(z,inner*(-1)),inner);
  float delta=sqrtf(e.dot(e))-.117f;
  if(delta<.0002f)break;
  k+=(enter?1:-1)*delta;
  if(k>b||k<a||k<.00015f||k>h.d)return;
 }
 if(e.dot(e)>.0187f)return;
 V n=e.unit();
 float x=z.x*1.7+z.z,y=z.y-z.z*.7,g=.018+.012*sq(sinf(12*x+4*y));
 n=n+V(sinf(18*y+15*x)+.21f*cosf(78*x-131*y),cosf(24*y+4*x)+.24f*sinf(79*x+56*y),sinf(18*x-12*y))*g;
 h={k,s.r.world(n).unit(),id,.024f};
}
#include "pour.h"
void water(V p,V d,Hit&h){
 if(level<=base)return;float k=(level-p.y)/d.y;
 if(k<-.15||k>h.d+.4)return;
 for(int i=0;i<2;i++)k=(surface(p+d*k)-p.y)/d.y;
 if(k<.00025||k>=h.d)return;
 V q=p+d*k;if(q.x*q.x+q.z*q.z>radius2(q.y))return;float s=surface(q);
 h={k,V(s-surface(q+V(.004,0,0)),.004,s-surface(q+V(0,0,.004))).unit(),5};
}
V scatter(V p){
 float x=p.x+.023*sinf(p.y*7+t*.09f),dy=sat((p.y-base)/max(.01f,level-base)),a=0,b=0,c=0;
 if(t>=145&&t<269){
 float y=level-(level-p.y)*(.98f-.15f*sm(174,230,t));a=dye(x,y);b=dye(x+.08*sinf(9*p.y-6*x),y+.042f);c=dye(x-.14,y-.11f);}
 float m=sat(sqrtf(a)*1.14f+.16*b),wave=sm(173,254,t)*sm(-.2,1,dy);
 V body=lerp(lerp({.031,.184,.986},{.531,.126,.977},sat(wave+.65f*c+.3f*b)),{1,.12,.616},m);
 body=body+V(.48,.23,.37)*(sm(.015,.28,a)*sm(.96,.15,a));
 return lerp(body,V(1,.32,.475),finish)*(.47+.18*dy+.05*cosf(12*x)+.07*sinf(8*dy));
}
V transmit(V p,V d,float length){
 V density;
 for(int i=0;i<4;i++){
 V q=p+d*(length*(i+.5f)/4);float s=0;
 if(t>=145&&t<=268){
 float x=q.x+.09*sinf(4*q.z+2*q.y+t*.043f);
 s=sat(.98f*sqrtf(dye(x,q.y))+.34f*dye(x-.15+.105*cosf(5*q.y+2*q.z),q.y+.15));}
 s=max(s,.52f*sm(185,246,t)*sm(.1,3.4,q.y));
 density=density+lerp(lerp({1.52,.725,.028},{.092,1.37,.22},s),{.047,.76,.41},finish);}
 density=density*(length/4);
 return {expf(-density.x),expf(-density.y),expf(-density.z)};
}
V trace(V p,V d,float&alpha){
 bool inGlass=false;int inIce=0;V result,weight(1);
 for(int i=0;i<13;i++){
 Hit h;glass(p,d,h);
 if(!inGlass){
 for(int j=0;j<3;j++)if(!inIce||inIce==j+1)cube(p,d,h,ice[j],j+1);
 if(!inIce){water(p,d,h);if(i<4)stream(p,d,h);}}
 if(h.id<0){if(!i){alpha=0;return V(0);}return result+weight*studio(d,p);}
 V q=p+d*h.d,mid=(p+q)*.5f;
 if(h.id>5){
 V n=h.n,light=studio(d-n*(2*d.dot(n)),q);
 float stripe=sm(.9,.999,abs(sinf(5*n.x+3*n.y+.7+sin(21*q.y+t*.7))));
 V color=h.id==7?V(1,.9,.51):flow>0?V(.17,.38,1):V(.73,.9,1);
 float coat=h.id==7?.73f:h.id==8?.38f:.67f-.13*sm(.21,0,q.y-contact.y);
 result=result+weight*(color*(.18+.49*n.z)+light*.54+V(stripe*.47))*coat;weight=weight*(1-coat);p=q+d*(h.id==8?.085f:.185f);continue;}
 bool liquid=!inGlass&&!inIce&&mid.y>base&&mid.y<level&&sq(mid.x)+sq(mid.z)<radius2(mid.y);
 if(liquid&&p.z>0&&i<=3){
 float gain=.323+.388*sm(145,176,t)*sm(266,230,t);
 result=result+weight*scatter(p)*gain;weight=weight*(1-gain*.51f);}
 if(liquid||(inIce&&mid.y<level)){
 V tr=transmit(p,d,h.d*(inIce?.52:1.38));
 result=result+weight*(V(1)-tr)*V(.035,.019,.058);weight=weight*tr;}
 if(!inIce&&h.id>=1&&h.id<=3){
 V face=iceMap(h.id,q,h.n);
 float shade=sm(level+.07,level-.12,q.y);
 float lum=luma(face);
 V gleam=V(1.3f)*sm(.73f,1.f,lum);
 V color=lerp(face*(V(.69)+bg*.34),face*(V(.49)+scatter(q)*1.21),shade);
 float stain=sm(70,85,t)*sm(164,128,t)*sm(3.95,3.32,q.y)*sm(.84,.19,abs(q.x-.31f))*sm(.02,.2,q.z)*sm(0,.17,q.y-level);
 color=lerp(color,color*V(.25,.56,1.45),stain*(.55+.28*cosf(18*q.x+3*q.y+.7*t)));
 float strength=.77-.32*shade;
 result=result+weight*(color*strength+gleam*.41f);
 weight=weight*((1-strength)*(.23f+1.07f*lum));
 }
 if(inGlass)weight=weight*V(.982,.988,.995);
 if(inIce){result=result+weight*V(.04,.053,.067)*h.d;weight=weight*(1-.07f*h.d);}
 V n=h.n;if(d.dot(n)>0)n=n*(-1);float cosI=-d.dot(n);
 float a=inGlass?1.51f:inIce?1.31f:liquid?1.335f:1,b=1;
 if(h.id==0&&!inGlass)b=1.51;
 else if(h.id>0&&h.id<4&&!inIce)b=1.31;
 else if(h.id==5)b=liquid?1.f:1.335f;
 else if(q.y>base-.002&&q.y<level&&sq(q.x)+sq(q.z)<=radius2(q.y)+.002)b=1.335;
 float eta=a/b,k=1-eta*eta*(1-cosI*cosI);V refl=d+n*(2*cosI);
 if(k<0){d=refl;p=q+d*.00024;weight=weight*.975;continue;}
 float f0=sq((a-b)/(a+b)),u=1-cosI,F=f0+(1-f0)*sq(sq(u))*u;
 if(h.id>0&&h.id<4)F+=h.tint*.39f+.024f;
 if(h.id==5)F+=.073f;if(h.id==0&&!i)F+=.009;
 result=result+weight*studio(refl,q)*F;weight=weight*(1-F);
 d=d*eta+n*(eta*cosI-sqrtf(k));p=q+d*.00022;
 if(h.id==0)inGlass=!inGlass;if(h.id>0&&h.id<4)inIce=inIce?0:h.id;
 }
 return result+weight*studio(d,p)*.26;
}
#include "surface.h"
constexpr int W=448,H=1120;
unsigned char pixels[H][W][4];
unsigned char tonemap(float x){return (unsigned char)(255*sat((x-.04)*1.068));}
#include "moisture.h"
#include "carbonation.h"
void wet(int frame){
 // Ballistic ejecta inherit the changing point of contact.
 if(hitPower>0)for(int i=0;i<81;i++){
  float dt=fmodf(t+randf(i+18)*7.25f,7.25f);
  if(lemon>0&&dt>hitAge)continue;
  float az=randf(i*11+12)*6.283f;
  float xz=dt*(.032f+.087f*randf(i*13+2));
  V p=contact+V(xz*cosf(az),dt*(.061f+.093f*randf(i*17+3)-.022f*dt),xz*sinf(az));
  if(p.y<level||p.y<contact.y-.07||p.z<-.12f)continue;
  bead(p,(.003f+.016f*sq(randf(i*17+26)))*sqrtf(hitPower),.9,1.22,.9);
 }
 fizz::draw(frame);
 condensation(frame);
}
#include "garnish.h"
void render(int f,int aa){
 setup(f);preparePour();V axis=V(0,oblique,1).unit(),up(0,axis.z,-axis.y),eye=V(0,2.3,0)+axis*22;
 #pragma omp parallel for schedule(dynamic,5)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 // Clear colour even for transparent samples so WebP encoding is seek independent.
 auto px=pixels[j][i];px[0]=px[1]=px[2]=0;V col;float alpha=0;
 for(int k=0;k<aa;k++){
 float x=(i+(k+.5)/aa-W*.5f)/160.f,y=6.62f-(j+((k*5)%aa+.5f)/aa)/160.f;
 if((y<1.32&&y>.51&&abs(x)>.202)||(y<1.35&&abs(x)>.94))continue;
 if(y>4.84&&!(flow+lemon+tonic>0)&&(t>56||t<11))continue;
 if(y>4.84&&abs(x)>.95)continue;
 if(y>1.36f&&y<4.74f&&abs(x)>1.274f)continue;
 V ray=(V(x,2.3,0)+up*(y-2.3f)-eye).unit();
 float a=1;V c=trace(eye,ray,a);if(a)c=finishGlass(c,eye,ray);col=col+mn(c,V(1.15))*a;alpha+=a;}
 if(alpha>0){
 col=col*(1/alpha);float noise=(randf(j*W+i)-.5f)*.018;
 px[0]=tonemap(col.x+noise);px[1]=tonemap(col.y+noise);px[2]=tonemap(col.z+noise);}
 px[3]=round(255*alpha/aa);}
 wet(f);garnish(f);
 unsigned char* bytes;size_t len=WebPEncodeRGBA(&pixels[0][0][0],W,H,W*4,82,&bytes);
 char path[99];sprintf(path,"frames/%03d.webp",f);
 FILE*out=fopen(path,"wb");fwrite(bytes,1,len,out);fclose(out);WebPFree(bytes);
}
int main(int argc,char**argv){loadIce();growDew();readPlates();bloom.load("bloom.rgba");frost.load("frost.rgba");for(int i=atoi(argv[1]);i<=atoi(argv[2]);i+=argc>3?atoi(argv[3]):1)render(i,argc>4?atoi(argv[4]):4);}
