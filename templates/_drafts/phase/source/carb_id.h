// Nucleation sites move with each ice face. When a bead detaches, advect
// it from the pose at release, accelerating toward a size-dependent speed.
namespace fizz {
struct Seed { V site,normal; int body; float r,delay; };
Seed anchor(int i){
 float u=randf(79*i+3)*2-1,v=randf(79*i+4)*2-1;
 int face=i%6,body=(i/6)%3;
 V n=face%3==0?V(0,0,1):face%3==1?V(1,0,0):V(0,1,0);
 if(face>=3)n=n*(-1);
 V a=face%3==0?V(u,v,0):face%3==1?V(0,v,u):V(u,0,v);
 V size=halfSize(body);
 V p=n*size+a*(size-V(.106));
 if(i%4==0){
  float y=1.85f+(v+1)*.69f,theta=u*1.39f,rad=sqrtf(radius2(y));
  n=V(-sinf(theta),0,-cosf(theta));
  p=V(-n.x*rad,y,-n.z*rad);body=-1;
 }
 return {p,n,body,.0055f+.0195f*sq(randf(i*79+5)),randf(i*79+7)*42};
}
V source(const Seed& s,int f,float r){
 V a=s.site+s.normal*r;
 if(s.body<0)return a;
 Ice &cube=history[f][s.body];return cube.pos+cube.r.world(a);
}
void clearIce(V& p,int f,float r){
 for(int j=0;j<3;j++){
  const Ice& cube=history[f][j];
  V q=cube.r.local(p-cube.pos);
  V edge=halfSize(j)-V(.117f);
  V d=q-mn(mx(q,edge*(-1)),edge);
  if(d.dot(d)<sq(.117f+r))p=p+cube.r.world(d.unit()*(.117f+r)-d);
 }
 float rr=radius2(p.y);
 float s=sqrtf(sq(p.x)+sq(p.z));
 if(rr>0&&s>sqrtf(rr)-r){
  float scale=(sqrtf(rr)-r)/max(s,.0001f);p.x*=scale;p.z*=scale;
 }
}
void draw(int f){
 if(f<=278)return;
 for(int i=0;i<980;i++){
  Seed seed=anchor(i);
  int cycle=29+int(23*randf(79*i+9));
  int hold=9+int(17*randf(79*i+11));
  int first=279+int(seed.delay);
  for(int birth=first;birth<=f;birth+=cycle){
   int age=f-birth;bid=long(i)*1000+birth;
   if(age>hold+69)continue;
   int release=birth+hold;
   float r=seed.r*(.86f+.27f*randf(481*i+birth))*sqrtf(sat(float(age)/hold));
   V p=source(seed,min(release,f),r);
   if(p.y>fillLevel(min(release,f))-.018f)continue;
   float speed=.034f+2.67f*r,phase=79*i+birth;
   for(int j=release+1;j<=f;j++){
    float dt=j-release;
    p.y+=speed*(1-expf(-.251f*dt));
    p.x+=.006f*sinf(dt*.26f+phase)+.005f*p.z;
    p.z+=.005f*cosf(dt*.19f+phase)-.005f*p.x;
    clearIce(p,j,r);
    if(p.y>fillLevel(j)+.01f)break;
   }
   float distance=level-p.y;
   if(distance<.012f)continue;
   float visibility=sm(-.95f,.55f,p.z)*.81f+.158f;
   for(auto &cube:ice){
    if(cube.pos.z>p.z&&sq(p.x-cube.pos.x)+sq(p.y-cube.pos.y)<.155f)visibility*=.32f;
   }
   float nearSurface=sm(.02,.10,distance);
   bead(p,r*(1+.18f*sm(0,22,age-hold)),1,.97f,visibility*nearSurface);
  }
 }
 // Tiny clusters linger along the front meniscus, then dissipate.
 float onset=sm(280,316,f);
 for(int i=0;i<284;i++){
  bid=9000000+i;float a=(randf(i*17+3)-.5f)*2.74f;
  float rad=sqrtf(radius2(level))-.034f-.048f*randf(11*i+71);
  V p(rad*sinf(a),level,rad*cosf(a));
  p.y=surface(p)-.016f-.046f*sq(randf(i*17+4));
  float age=fmodf(f+51*randf(17*i+5),41.f);
  float strength=sm(0,6,age)*sm(41,33,age)*onset;
  bead(p,.005f+.014f*sq(randf(i*17+6)),1,.92f,.84f*strength);
 }
}
}
