// Revolve a pair of ellipses about the stem. The two arcs meet at the
// widest cross section, sharing the same normal. Radius varies with height.
constexpr float belly=2.84f,outer=1.231f,inner=1.202f,low=1.47f;
constexpr float k1=outer*outer/sq(belly-low),k2=.205f;
constexpr float k3=inner*inner/sq(belly-base),k4=.202f;
inline float radius2(float y,bool inside=true){
 return sq(inside?inner:outer)-sq(y-belly)*(y<belly?(inside?k3:k1):(inside?k4:k2));
}
inline void shell(V p,V d,Hit&h,float radius,float k,float lo,float hi){
 float a=d.x*d.x+d.z*d.z+k*d.y*d.y,b=p.x*d.x+p.z*d.z+k*(p.y-belly)*d.y;
 float c=sq(p.x)+sq(p.z)+k*sq(p.y-belly)-radius*radius,disc=b*b-a*c;if(disc<0)return;
 float s=sqrtf(disc);
 for(float v:{(-b-s)/a,(-b+s)/a}){
  if(v<=.00012f||v>=h.d)continue;
  V q=p+d*v;
  if(q.y<lo||q.y>hi)continue;
  V n(q.x,(q.y-belly)*k,q.z);
  if(q.y>rim-.014)n.y+=(radius==outer?1:-1)*2.8f*sq((q.y-rim+.014)/.014);
  float u=atan2f(q.x,q.z);
  float relief=.0018f*sin(11*q.y+7*u)+.0012f*cos(66*u);
  n=n+V(q.z,0,-q.x)*relief;
  h={v,n.unit(),0};
 }
}
inline void cone(V p,V d,Hit&h,float bottom,float top,float r0,float r1){
 if((p.y<bottom&&d.y<=0)||(p.y>top&&d.y>=0))return;
 float slope=(r1-r0)/(top-bottom),m=slope*d.y,b0=r0+(p.y-bottom)*slope;
 float a=sq(d.x)+sq(d.z)-m*m,b=p.x*d.x+p.z*d.z-b0*m,c=sq(p.x)+sq(p.z)-b0*b0,disc=b*b-a*c;
 if(disc<0)return;
 float s=sqrtf(disc);
 for(float v:{(-b-s)/a,(-b+s)/a}){
  if(v<=.00012f||v>=h.d)continue;
  V q=p+d*v;if(q.y<bottom||q.y>top)continue;
  V n(q.x,-slope*sqrtf(sq(q.x)+sq(q.z)),q.z);
  h={v,n.unit(),0};
 }
}
void glass(V p,V d,Hit& h){
 if(p.y>=low||d.y>0){
  shell(p,d,h,outer,k1,1.503f,belly);
  shell(p,d,h,outer,k2,belly,rim);
  shell(p,d,h,inner,k3,base,belly);
  shell(p,d,h,inner,k4,belly,rim);
  float v=(rim-p.y)/d.y;
  if(v>.00012&&v<h.d){
   V q=p+d*v;float r2=sq(q.x)+sq(q.z);
   if(r2<=radius2(rim,false)&&r2>=radius2(rim))h={v,V(q.x*(r2-.85f)*60,1,q.z*(r2-.85f)*60).unit(),0};
  }
 }
 if(p.y>1.505f&&p.y+d.y*h.d>1.505f)return;
 cone(p,d,h,1.448,1.503,.151,sqrtf(radius2(1.503,false)));
 cone(p,d,h,1.36,1.448,.099,.151);
 cone(p,d,h,1.18,1.36,.081,.099);
 cone(p,d,h,.364,1.18,.078,.081);
 cone(p,d,h,.25,.364,.093,.078);
 cone(p,d,h,.173,.25,.133,.093);
 cone(p,d,h,.124,.173,.225,.133);
 cone(p,d,h,.065,.124,.824,.225);
 cone(p,d,h,.042,.065,.858,.824);
 cone(p,d,h,.008,.042,.855,.858);
 cone(p,d,h,0,.008,.806,.855);
 float v=-p.y/d.y;
 if(v>.00012&&v<h.d){V q=p+d*v;if(sq(q.x)+sq(q.z)<=sq(.806))h={v,V(.036*q.x,1,.036*q.z).unit(),0};}
}
