// Lets the bubbles of the last moment go on rising: the free ones from where that picture has them, then one path per source, to be repeated.
// Build and run beside motion.dat and fine.dat, like export.cpp:  c++ -O2 -std=c++17 -I<source> rise.cpp -o rise && ./rise > rise.txt
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <algorithm>
using namespace std;
#include "math.h"
#include "motion.h"
Ice ice[3];float t,level,flow,lemon,tonic,impact,finish,oblique;V bg;
float noise(float x,float y){return 0;}
struct Hit{float d=100;V n;int id=-1;float tint=0;};
#include "vessel.h"
float surface(V p){return p.y;}
struct B{V p;float r,a;long id;};vector<B> out;long bid=0;
void bead(V p,float r,float,float,float power,bool=false){out.push_back({p,r,power,bid});}
#define source at_source
#include "carb_id.h"
using namespace fizz;
constexpr int END=413,START=396; // the film's own last frame, and the frame from which the page draws the loose bubbles itself
int main(){loadIce();level=fillLevel(END);
 // fine strings that begin once the drink stands still, from points low on the glass
 for(int i=0,made=0;made<26&&i<400;i++){float u=randf(97*i+5)*2-1,y=1.62f+.75f*sq(randf(97*i+6)),th=u*1.15f,R=sqrtf(radius2(y))-.02f;V p(R*sinf(th),y,R*cosf(th));float r=.0048f+.0045f*randf(97*i+7),grow=1.1f,speed=.030f+1.9f*r,phase=97*i;vector<B> path;V q=p;clearIce(q,END,.03f);if((q-p).dot(q-p)>1e-5f&&q.z<p.z-.02f)continue;
  for(int j=0;j<=150;j++){if(j){p.y+=speed*(1-expf(-.3f*j))*(1+j*.006f);p.x+=.0035f*sinf(j*.31f+phase);p.z+=.003f*cosf(j*.23f+phase);clearIce(p,END,r);}if(p.y>level-.004f)break;path.push_back({p,r*(1+grow*sm(0,60,j)),0,0});}
  if(path.size()<12)continue;made++;printf("2 %d %d %d %d",i,int(4+44*randf(97*i+8)),int(4+6*randf(97*i+9)),int(path.size()));for(auto&b:path)printf(" %.4f %.4f %.4f %.5f",b.p.x,b.p.y,b.p.z,b.r);printf("\n");}
 for(int i=0;i<980;i++){Seed seed=anchor(i);int cycle=29+int(23*randf(79*i+9)),hold=9+int(17*randf(79*i+11)),first=279+int(seed.delay);bool next=false;
  for(int birth=first;!next;birth+=cycle){
   int release=birth+hold,age=START-birth;if(age>hold+69)continue;if(release>START)next=true;
   float full=seed.r*(.86f+.27f*randf(481*i+birth));V p=at_source(seed,min(release,END),full);if(p.y>fillLevel(min(release,END))-.018f)continue;
   float speed=.034f+2.67f*full,phase=79*i+birth;vector<B> path;
   for(int j=release;j<=release+110;j++){
    if(j>release){float dt=j-release;p.y+=speed*(1-expf(-.251f*dt));p.x+=.006f*sinf(dt*.26f+phase)+.005f*p.z;p.z+=.005f*cosf(dt*.19f+phase)-.005f*p.x;clearIce(p,min(j,END),full);}
    if(p.y>level-.004f)break;
    if(j>=START)path.push_back({p,full*(1+.18f*sm(0,22,j-release)),0,0});
   }
   if(path.size()<2)continue;
   printf("%d %d %d %d %d",next?1:0,i,max(release,START)-START,cycle,int(path.size()));for(auto&b:path)printf(" %.4f %.4f %.4f %.5f",b.p.x,b.p.y,b.p.z,b.r);printf("\n");
  }}
}
