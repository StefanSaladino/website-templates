// Compute an impact with the actual moving ice once per exposure. The
// run-off traces the upper envelope of the rounded boxes before free fall.
struct Segment{V a,dir;float len,r;};
struct Branch{
 Segment part[30];int used;
 V lo,hi;
 void reset(){used=0;lo=V(100);hi=V(-100);}
 void add(V a,V b,float radius){
  float length=sqrtf((a-b).dot(a-b));if(length<.001f)return;
  part[used++]={a,(b-a)*(1/length),length,radius};
  lo=mn(lo,mn(a,b)-V(radius));hi=mx(hi,mx(a,b)+V(radius));
 }
 void intersect(V p,V d,Hit&h)const{
  if(!used)return;
  V inv(1/d.x,1/d.y,1/d.z),a=(lo-p)*inv,b=(hi-p)*inv,l=mn(a,b),u=mx(a,b);
  if(max(l.x,max(l.y,l.z))>min(h.d,min(u.x,min(u.y,u.z))))return;
  for(int i=0;i<used;i++){
   auto &s=part[i];V q=p-s.a;
   float v=d.dot(s.dir),w=q.dot(s.dir),k0=q.dot(d);
   float k=clamp((w-v*k0)/max(.000001f,1-v*v),0.f,s.len);
   V r=q-s.dir*k;
   float dist=-r.dot(d);if(dist<0||dist>h.d+s.r)continue;
   V norm=r+d*dist;
   float r2=sq(s.r)-norm.dot(norm);
   if(r2<=0)continue;
   float front=sqrtf(r2);dist-=front;
   if(dist>.0003f&&dist<h.d)h={dist,(norm-d*front).unit(),8};
  }
 }
} runoff[3];
V contact,wake;
float hitPower,jetX,jetZ,hitAge;
Hit strike(float x,float z){
 Hit h;
 for(int i=0;i<3;i++)cube(V(x,6.8,z),V(.0000004,-1,.0000002),h,ice[i],i+1);
 return h;
}
void preparePour(){
 for(auto& r:runoff)r.reset();
 float age=lemon>0?t-136:tonic>0?t-277:t-66;
 jetX=lemon>0?-.11f:tonic>0?-.36f:.335f;
 jetX+=.038f*sinf(.23*t)+.013f*sinf(.57*t);
 jetZ=lemon>0?.38f:.237f;
 Hit h=strike(jetX,jetZ);
 contact=V(jetX,max(level,6.8f-h.d),jetZ);
 hitAge=lemon?fmodf(max(0.f,age-8.9f),5.6f):age-2.6f;
 hitPower=(flow+.73f*tonic)*sm(2.35f,3.5f,age)+.47f*lemon*sm(9,10,age)*sm(4,0,hitAge);
 wake=contact;
 if(hitPower<.001||contact.y<=level+.008f)return;
 V downhill=V(h.n.x,0,h.n.z).unit();
 for(int side=0;side<3;side++){
  float phi=-.073f+side*2.085f+.13f*sinf(t*.22+side);
  V tangent=(V(-sinf(phi),0,cosf(phi))+downhill*.39).unit();
  V a=contact;
  float step=.043f;
  for(int j=0;j<26&&a.y>level;j++){
   V b=a+tangent*step;
   float y=6.8f-strike(b.x,b.z).d;
   float radius=(side==0?.051f:.033f)*hitPower*(1+.17f*sinf(1.1f*t-j*.83f)+.86f*sm(6,0,j));
   if(y>a.y+.034f||sq(b.x)+sq(b.z)>radius2(a.y)-.03f)y=-100;
   if(y<a.y-.16f){
    float length=max(.001f,a.y-level);
    for(int k=1;k<=4;k++){
     float dt=k*.25f;
     b=a+tangent*(.076f*sqrtf(length))+V(.017*sinf(t*.5+k),-length*.25,0);
     float rad=sqrtf(max(.0001f,radius2(b.y)))*.95f;
     float fit=min(1.f,rad/sqrtf(sq(b.x)+sq(b.z)+.0001f));
     b.x*=fit;b.z*=fit;
     runoff[side].add(a,b,radius*(1-.42f*dt));a=b;
    }
    break;
   }
   b.y=y+.008;runoff[side].add(a,b,radius);a=b;
  }
  if(side==0)wake=a;
 }
}
float surface(V q){
 float dx=q.x-wake.x,dz=q.z-wake.z;
 float r=sqrtf(dx*dx+dz*dz),r2=sqrtf(sq(q.x-contact.x)+sq(q.z-contact.z));
 float envelope=hitPower+.37f*impact;
 float wave=.052f*sinf(r*18-t*.87f)*expf(-1.44f*r)-.073f*expf(-32*r*r);
 wave+=.019f*cosf(r2*13-t*.61f)+.011f*sinf(q.x*8+q.z*4+t*.49);
 float ring=.033f*sm(-.24,0,sq(q.x)+sq(q.z)-radius2(q.y));
 return level+envelope*wave+ring;
}
void stream(V p,V d,Hit&h){
 if(flow+tonic+lemon<=0||d.z>-.08f||p.z<-.2f)return;
 float k=(jetZ-p.z)/d.z;V q=p+d*k;float y=q.y;
 if(y<level-.05)return;
 if(y<contact.y+.4f)for(auto &branch:runoff)branch.intersect(p,d,h);
 if(y<contact.y-.04)return;
 if(lemon>0){
  for(int j=0;j<10;j++){
   float dt=t-(136+5.6*j);if(dt<0||dt>10)continue;
   float dy=y-(6.82-.038*dt*dt),cx=jetX+.035f*sin(j*2.3)+.038*dy;
   float rr=(.048+.028*sq(sinf(j*2.15+1)))*(1-.34*sat(dy/.11f));
   float w=sq((q.x-cx)/rr)+sq(dy/(rr*1.63f));if(w>=1)continue;
   float s=k+sqrtf(1-w)*rr/d.z;
   if(s>.0003&&s<h.d)h={s,V(q.x-cx,dy*.4,sqrtf(1-w)*rr).unit(),7};
  }return;
 }
 float a=y-contact.y,age=tonic>0?t-277:t-66;
 if(y<6.9f-age*.93f-.051f*age*age)return;
 float outward=tonic>0?-1:1;
 float fall=y*5+t*1.25f,noiseA=noise(fall,t*.21)-.5;
 float x=jetX+outward*(.123*a+.018*sq(a))+.005*sinf(fall)+.008*noiseA;
 float radius=(flow*.071+tonic*.054)*(1+.08*a+.21*noiseA+.061*sinf(3*fall)+.93*sm(.19,0,a));
 float v=(q.x-x)/radius;if(abs(v)>1)return;
 float o=sqrtf(1-v*v);k+=radius*o/d.z;
 float rough=.087*sin(3*fall+v*3)+.07*noiseA;
 if(k>.0003&&k<h.d)h={k,V(v+rough,-v*outward*(.12+.036*a)+rough,o).unit(),6};
}
