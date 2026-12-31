// Transfer only the high-frequency glints of droplets to the curved
// outside wall. Underlying glass, ice, drink and backgrounds stay live.
V finishGlass(V c,V eye,V d){
 if(t<31)return c;
 Hit h;shell(eye,d,h,outer,k1,low,belly);shell(eye,d,h,outer,k2,belly,rim);
 if(h.id<0)return c;
 V q=eye+d*h.d;
 if(q.z<0)return c;
 float y=q.y,u=q.x/sqrtf(max(.001f,radius2(y,false)));
 float wetness=sm(31,139,t)*sm(1.62,2.24,y)*sm(4.59,4.21,y);
 if(wetness>0){
  float x=410+u*284,j=415+(4.55-y)*338+q.z*22;
  V drop=bloom.sample(x,j);
  V around=(bloom.sample(x-4,j-3)+bloom.sample(x+4,j+3)+bloom.sample(x-2,j+4)+bloom.sample(x+2,j-4))*.25;
  float high=luma(drop-around);
  c=c+V(high*wetness*(.18+.61*sm(.04,.23,abs(high))))+V(.04)*wetness;
 }
 float rose=finish*sm(278,336,t)*sm(1.61,1.94,y)*sm(level+.02,level-.16,y);
 c=c+lerp(V(.125,.08,.065),V(.29,.144,.219),sm(373,407,t))*rose*(.84f+.26f*q.x);
 float occlusion=sm(343,362,t)*gauss((y-4.6)/.31)*gauss((u-.76)/.29)
    +sm(352,372,t)*gauss((y-4.57)/.37)*gauss((u+.64)/.47);
 return c*(1-.42*occlusion);
}
