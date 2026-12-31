// Writes the choreography of the V4 film (ice poses, dew, bubbles, pour) as JSON per frame.
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <algorithm>
using namespace std;
#include "math.h"
#include "motion.h"
Ice ice[3];float t,level,flow,lemon,tonic,impact,finish,oblique;V bg;
float pulse(float a,float b){return sm(a,a+4,t)*sm(b,b-4,t);}
float noise(float x,float y){int a=floorf(x),b=floorf(y);x=sm(0,1,x-a);y=sm(0,1,y-b);unsigned i=a+b*17391;
 return (randf(i)*(1-x)+randf(i+1)*x)*(1-y)+(randf(i+17391)*(1-x)+randf(i+17392)*x)*y;}
struct Hit{float d=100;V n;int id=-1;float tint=0;};
#include "vessel.h"
void cube(V p,V d,Hit&h,const Ice &s,int id){
 V q=s.r.local(p-s.pos),v=s.r.local(d),inv(1/v.x,1/v.y,1/v.z);
 V ext=halfSize(id-1),l=(ext*(-1)-q)*inv,r=(ext-q)*inv,A=mn(l,r),B=mx(l,r);
 float a=max(A.x,max(A.y,A.z)),b=min(B.x,min(B.y,B.z));if(b<=.0002f||b<a||a>=h.d)return;
 float k=a>.0002?a:b;if(k>=h.d)return;V inner=ext-V(.117),z,e;
 for(int j=0;j<5;j++){z=q+v*k;e=z-mn(mx(z,inner*(-1)),inner);float dl=sqrtf(e.dot(e))-.117f;if(dl<.0002f)break;k+=dl;if(k>b||k<a||k>h.d)return;}
 if(e.dot(e)>.0187f)return;h={k,s.r.world(e.unit()).unit(),id,.024f};}
#include "pour.h"
constexpr int W=448,H=1120;unsigned char pixels[H][W][4];
#define bead dewbead
#include "moisture.h"
#undef bead
struct B{V p;float r,a;long id;};vector<B> out;long bid=0;
void bead(V p,float r,float,float,float power,bool=false){out.push_back({p,r,power,bid});}
#include "carb_id.h"
#include <map>
int main(int c,char**v){loadIce();growDew();static Ice fine[frames*14][3];{FILE*q=fopen("fine.dat","rb");if(!q||fread(fine,1,sizeof fine,q)!=sizeof fine)abort();fclose(q);}
 for(int k=1;k<c;k++){double T=atof(v[k]);int f=int(floor(T+1e-6));float fr=T-f;if(f>=413){f=413;fr=0;}
 auto globals=[&](float x){t=x;flow=pulse(66,132);lemon=pulse(136,201);tonic=pulse(277,333);
 impact=sm(68,80,t)*sm(150,124,t)+.4*lemon+.8*tonic;level=fillLevel(t);
 finish=sm(205,268,t);oblique=.178-.032*sm(18,75,t)+.148*sm(95,140,t)-.134*sm(144,220,t)+.049*sm(255,330,t)-.06*sm(350,408,t);
 for(int i=0;i<3;i++){int s=clamp(int(lround((x+1)*14))-1,0,frames*14-1);ice[i]=fine[s][i];}preparePour();};
 out.clear();globals(f);fizz::draw(f);vector<B> A=out;out.clear();if(fr>0){globals(f+1);fizz::draw(f+1);}map<long,B> nx;for(auto&b:out)nx[b.id]=b;out.clear();
 for(auto&b:A){auto it=nx.find(b.id);if(fr>0){if(it!=nx.end()&&(it->second.p-b.p).dot(it->second.p-b.p)<.09f){auto&c=it->second;out.push_back({lerp(b.p,c.p,fr),b.r+(c.r-b.r)*fr,b.a+(c.a-b.a)*fr,b.id});nx.erase(it);}else out.push_back({b.p,b.r*(1-fr),b.a,b.id});}else out.push_back(b);}
 for(auto&q:nx){auto b=q.second;b.r*=fr;out.push_back(b);}
 globals(T);
 char n[60];sprintf(n,"f%.3f.json",T);FILE*o=fopen(n,"w");
 fprintf(o,"{\"f\":%g,\"level\":%g,\"flow\":%g,\"lemon\":%g,\"tonic\":%g,\"impact\":%g,\"finish\":%g,\"oblique\":%g,\"hit\":%g,\"jet\":[%g,%g],\"contact\":[%g,%g,%g],\"wake\":[%g,%g,%g],\"ice\":[",T,level,flow,lemon,tonic,impact,finish,oblique,hitPower,jetX,jetZ,contact.x,contact.y,contact.z,wake.x,wake.y,wake.z);
 for(int i=0;i<3;i++){auto&p=ice[i];fprintf(o,"%s[%g,%g,%g,%g,%g,%g,%g,%g,%g,%g,%g,%g]",i?",":"",p.pos.x,p.pos.y,p.pos.z,p.r.x.x,p.r.x.y,p.r.x.z,p.r.y.x,p.r.y.y,p.r.y.z,p.r.z.x,p.r.z.y,p.r.z.z);}
 fprintf(o,"],\"dew\":[");bool q=0;for(int i=0;i<beads;i++){Bead d=dew[f][i];if(fr>0){Bead&c=dew[f+1][i];if(c.r>0&&d.r>0&&fabs(c.y-d.y)<.12f&&fabs(c.angle-d.angle)<.12f){d.angle+=(c.angle-d.angle)*fr;d.y+=(c.y-d.y)*fr;d.r+=(c.r-d.r)*fr;d.speed+=(c.speed-d.speed)*fr;}else if(d.r>0)d.r*=1-fr;else{d=c;d.r*=fr;}}if(d.r<=.0025)continue;fprintf(o,"%s[%g,%g,%g,%g]",q?",":"",d.angle,d.y,d.r,d.speed);q=1;}
 fprintf(o,"],\"fizz\":[");q=0;for(auto&b:out){fprintf(o,"%s[%g,%g,%g,%g,%g]",q?",":"",b.p.x,b.p.y,b.p.z,b.r,b.a);q=1;}
 fprintf(o,"],\"run\":[");q=0;for(auto&r:runoff){for(int i=0;i<r.used;i++){auto&s=r.part[i];fprintf(o,"%s[%g,%g,%g,%g,%g,%g,%g]",q?",":"",s.a.x,s.a.y,s.a.z,s.dir.x*s.len,s.dir.y*s.len,s.dir.z*s.len,s.r);q=1;}}
 fprintf(o,"]}\n");fclose(o);}
}
