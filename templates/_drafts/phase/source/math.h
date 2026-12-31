#pragma once
struct V{
 float x,y,z;
 V(float a=0):x(a),y(a),z(a){} V(float a,float b,float c):x(a),y(b),z(c){}
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
 V operator*(float s)const{return {x*s,y*s,z*s};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V unit()const{return *this*(1/sqrtf(dot(*this)+1e-14f));}
};
float sat(float x){return clamp(x,0.f,1.f);}
constexpr float sq(float x){return x*x;}
float sm(float a,float b,float x){float t=sat((x-a)/(b-a));return t*t*(3-2*t);}
V lerp(V a,V b,float x){return a+(b-a)*x;}
float randf(unsigned i){i^=i>>16;i*=0x7feb352du;i^=i>>15;i*=0x846ca68bu;i^=i>>16;return (i>>8)*(1.f/16777216);}
float grain(V p){return randf(int(p.x*1213)+int(p.y*1137)*12763u+int(p.z*937)*5621u);}
V mn(V p,V q){return {min(p.x,q.x),min(p.y,q.y),min(p.z,q.z)};}
V mx(V p,V q){return {max(p.x,q.x),max(p.y,q.y),max(p.z,q.z)};}
struct Rot{V x,y,z;
 Rot(float a=0,float b=0,float c=0){
 float s=sin(a),t=cos(a),u=sin(b),v=cos(b),w=sin(c),r=cos(c);
 x={r*v,w*v,-u};y={r*u*s-w*t,w*u*s+r*t,v*s};z={r*u*t+w*s,w*u*t-r*s,v*t};}
 V local(V a)const{return {a.dot(x),a.dot(y),a.dot(z)};}
 V world(V a)const{return x*a.x+y*a.y+z*a.z;}
};
constexpr float rim=4.6,base=1.565;
struct Ice{V pos;Rot r;};
