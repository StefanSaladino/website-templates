// Evolving beads in angular coordinates on the outside of the bowl.
// Rebuild the same history for a partial render and for a full render.
struct Bead{float angle,y,r,rate,birth,speed;};
constexpr int beads=1260,columns=56,rows=56;
Bead dew[frames][beads];
int mergers=0,sliding=0;
void growDew(){
 Bead b[beads];
 for(int i=0;i<beads;i++){
  float a=randf(11*i+23),s=randf(11*i+14);
  b[i]={(a-.5f)*2.98f,1.89f+randf(11*i+37)*2.62f,0,
        .004f+.0135f*sq(s)+.016f*powf(s,19),33+285*randf(11*i+51),0};
 }
 int cell[columns*rows],next[beads];
 for(int f=0;f<frames;f++){
  fill_n(cell,columns*rows,-1);
  for(int i=0;i<beads;i++){
   auto& d=b[i];if(f<=d.birth)continue;
   d.r=max(d.r,d.rate*sqrtf(sat((f-d.birth)/129.f)));
   if(d.r>.032f||d.speed>0){
    d.speed=min(.033f,d.speed*.87f+max(.0008f,(d.r-.028f)*.42f));
    d.y-=d.speed;d.angle+=.12f*d.speed*sinf(d.y*15+d.birth);
    d.r-=.000106f;
    if(d.r<.025)d.speed=0;
    if(d.y<1.75){d.r=0;d.birth=999;continue;}
    sliding++;
   }
   int x=int((d.angle+1.8f)*15),y=int((d.y-1.5f)*15);
   for(int k=-1;k<=1;k++)for(int l=-1;l<=1;l++){
    for(int j=cell[(y+k)*columns+x+l];j>=0;j=next[j]){
     auto &a=b[j];if(!a.r)continue;
     if(sq(d.angle-a.angle)+sq(d.y-a.y)>sq((d.r+a.r)*.89f))continue;
     float v=d.r*d.r*d.r,w=a.r*a.r*a.r,q=w/(v+w);
     d.angle+=(a.angle-d.angle)*q;d.y+=(a.y-d.y)*q;
     d.speed=max(d.speed,a.speed);d.r=cbrtf(v+w);d.rate=max(a.rate,d.rate);
     a.r=0;a.birth=999;mergers++;
    }
   }
   next[i]=cell[y*columns+x];cell[y*columns+x]=i;
  }
  copy_n(b,beads,dew[f]);
 }
 fprintf(stderr,"Dew: %d coalescences, %d moving bead-frames\n",mergers,sliding);
}
void bead(V p,float r,float wide,float tall,float power,bool exterior=false){
 float den=sqrtf(1+oblique*oblique),dist=22-((p.y-2.3)*oblique+p.z)/den;
 float u=W*.5+p.x*160*22/dist,v=160*(6.62-2.3-(p.y-2.3-oblique*p.z)/den*22/dist);
 float rx=160*r*wide,ry=160*r*tall;
 if(min(rx,ry)<.36)return;
 for(int b=v-ry-1;b<=v+ry+1;b++)for(int a=u-rx-1;a<=u+rx+1;a++){
  if(a<0||a>=W||b<0||b>=H)continue;
  float x=(a+.5-u)/rx,y=(b+.5-v)/ry,mag=x*x+y*y;
  if(mag>1.08)continue;
  auto px=pixels[b][a];if(px[3]<220)continue;
  float alpha=power*sm(1.08,.82,mag);
  float lit=.94f*sm(.18,0,sq(x+.31)+sq(y+.45))+.67f*sm(.39,.94,mag)*sat(y+.32f);
  float dark=.63f*sm(.15,.94,mag)*sat(.8-y);
  int A=clamp(int(u-x*rx*.62),0,W-1),B=clamp(int(v-y*ry*.72),0,H-1);
  for(int c=0;c<3;c++){
   float value=px[c]+(pixels[B][A][c]-px[c])*(exterior?.33:.12);
   px[c]=clamp(int(px[c]+alpha*(value*(1-dark)+lit*239-px[c])),0,255);
  }
 }
}
void condensation(int frame){
 for(auto &d:dew[frame])if(d.r>.0025){
  float rad=sqrtf(radius2(d.y,false)),z=cosf(d.angle);
  V p(rad*sinf(d.angle),d.y,rad*z);
  float s=d.speed*17;
  bead(p,d.r,.31+.64*z,1+s,.87,true);
  if(d.speed>0)bead(p+V(0,d.r*.9,0),d.r*.34,.5+z*.4,2.6,.43,true);
 }
}
