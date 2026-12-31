// Two local material atlases. The ice is sampled in the moving local
// coordinates of each block. The moisture stays in glass coordinates.
struct Texel{unsigned char r,g,b,a;V color() const{return V(r,g,b)*(1/255.f);}};
template<int W,int H> struct Atlas{
 Texel data[H][W];
 void load(const char*path){
 auto in=fopen(path,"rb");if(!in||fread(data,1,sizeof data,in)!=sizeof data)abort();fclose(in);
 }
 V sample(float x,float y) const{
 x=clamp(x,.01f,W-1.01f);y=clamp(y,.01f,H-1.01f);
 int i=x,j=y;x-=i;y-=j;
 return lerp(lerp(data[j][i].color(),data[j][i+1].color(),x),lerp(data[j+1][i].color(),data[j+1][i+1].color(),x),y);
 }
};
Atlas<830,1894> bloom;
Atlas<818,1922> frost;
float luma(V c){return c.x*.27+c.y*.6+c.z*.13;}
float gauss(float x){return expf(-x*x);}
float noise(float x,float y){
 int a=floorf(x),b=floorf(y);
 x=sm(0,1,x-a);y=sm(0,1,y-b);
 unsigned i=a+b*17391;
 return (randf(i)*(1-x)+randf(i+1)*x)*(1-y)+(randf(i+17391)*(1-x)+randf(i+17392)*x)*y;
}
// Mapping the three different fracture networks to their respective ice faces
// lets them foreshorten, refract through the sides and catch light in motion.
V iceMap(int id,V pos,V normal){
 V n=ice[id-1].r.local(normal),p=ice[id-1].r.local(pos-ice[id-1].pos);
 float x=p.x/(id==3?.532f:.385f),y=p.y/.421f;
 if(abs(n.x)>.72f)x= -p.z*2.01f;
 if(abs(n.y)>.72f)y= -p.z*2.04f;
 if(id==3)return frost.sample(404+x*256,278-y*206+x*4);
 if(id==2)return frost.sample(414+x*248-y*55,739-y*167-x*69);
 return frost.sample(410+x*256+y*26,1171-y*178+x*33);
}
// Sample the same lighting plates the browser scrolls behind the glass.
Atlas<512,256> plates[7];
const int enter[]={0,4,61,125,262,319,373},land[]={0,22,79,151,287,343,403};
const float centers[]={.674,.327,.646,.36,.648,.36,.672};
void readPlates(){
 for(int j=0;j<7;j++){char name[40];sprintf(name,"plate%d.rgba",j);plates[j].load(name);}
}
V through(V p,V d){
 int j=0;while(j<6&&t>enter[j+1])j++;
 float x=.168f*p.x+.34f*d.x,y=.51f-.165f*(p.y-2.3)-.34f*(d.y+oblique);
 auto at=[=](int n){return plates[n].sample((centers[n]+x)*511,y*255);};
 if(j&&t<land[j])return lerp(at(j-1),at(j),sm(enter[j],land[j],t));
 return at(j);
}
V studio(V d,V p){
 float u=d.x+.018*p.x,v=d.y+.035*(p.y-2.3f);
 float a=abs(u);
 V env=lerp(bg,V(.99,.964,.94),.235f);
 V c=env*(.91+.20*v+.14*sin(u*4+v*3));
 if(d.z<-.28f)c=lerp(c,through(p,d),.76f-.36f*sm(375,407,t));
 if(d.z>0)c=env*(.078+.15*sm(.22,.87,v));
 if(a>.42)c=lerp(c,env*(.14+.28*sm(-.4,.9,v)),sm(.42,.72,a));
 if(v<-.39)c=lerp(c,env*(.2+.15*cosf(u*4)),sm(-.39,-.52,v));
 if(v<-.84)c=V(1.48);
 if(d.z>0){
  c=c+lerp(V(4.7,4.67,4.59),V(7.2,4.6,2.9),sm(377,403,t))*(sm(.29,.343,u)*sm(.45,.42,u)*sm(-.38,.18,v+.27));
  c=c+V(2.3)*gauss((u+.254)/.018f)+V(1.3,1.34,1.58)*gauss((u+.44)/.075f);
 }else{
  c=c+V(1.1,1.16,1.23)*gauss((u+.61)/.055f)+V(1.48)*gauss((u-.58)/.032f);
 }
 c=c+V(2.2,2.1,2)*gauss((a-.971)/.018f);
 c=c+V(1.6,1.56,1.46)*gauss((u+.81f+.22f*v)/.034f)*sm(-.32,.11,v);return lerp(c,V(2.4),sm(.58,.73,v));
}
