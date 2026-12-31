// Depth-tested parametric surfaces for the petals and lemon peel.
float depths[H][W];
void deposit(V p,V color,float sz){
 float den=sqrtf(1+oblique*oblique),dist=22-((p.y-2.3f)*oblique+p.z)/den;
 float x=W*.5+p.x*160*22/dist,y=160*(6.62-2.3-(p.y-2.3-oblique*p.z)/den*22/dist);
 if(p.y<4.60&&sq(p.x)+sq(p.z)<.97&&p.z<.23)return;
 for(int j=ceilf(y-sz);j<=y+sz;j++)for(int i=ceilf(x-sz);i<=x+sz;i++){
 if(i<0||j<0||i>=W||j>=H||dist>=depths[j][i])continue;
 depths[j][i]=dist;auto px=pixels[j][i];px[0]=tonemap(color.x);px[1]=tonemap(color.y);px[2]=tonemap(color.z);px[3]=255;
 }}
// Wrapped peel and cupped petals. Depth determines the visible surface at
// overlaps during each landing. The two ingredients have separate pivots.
void garnish(float t){
 if(t<334)return;
 fill(&depths[0][0],&depths[0][0]+W*H,100.f);
 for(int k=0;k<2;k++){
 bool flower=k==1;if(flower&&t<342)continue;
 float fall=flower?1-sm(342,372,t):1-sm(334,360,t);
 float settle=flower?pulse(366,380):pulse(355,369);
 Rot rot(fall*.63f,fall*(flower?-.82:.47),fall*(flower?1.18:-.69)+settle*.035);
 V pivot=flower?V(-.601,4.765,.824):V(.515,4.633,.78);
 pivot.y+=2.54*fall+.018*settle;
 for(int j=flower?0:137;j<(flower?370:413);j++)
 for(int i=flower?16:400;i<(flower?426:808);i++){
  Texel tex=bloom.data[j][i];if(tex.a<145)continue;
  V c=tex.color(),p;
  if(flower){
   if(j>235&&i>102&&!(i<195&&j<312)&&!(c.z>c.x*1.06&&c.z>c.y*1.12)&&!(i>201&&i<302&&j<275&&c.y>.81*c.x&&c.y>c.z*1.12))continue;
   float x=(i-205)/323.f,y=(212-j)/323.f;
   float angle=atan2f(y,x);
   p=V(x,y,.22f*sq(y)-.32f*sq(x)+(.12f*cosf(5*angle)+.035f*cosf(15*angle))*sqrtf(x*x+y*y));
   c=c*V(1.13,1.13,1.19)+V(.017);
  }else{
   if(c.x<1.115*c.z||c.y<1.12*c.z||c.y<c.x*.44||c.x<.47||c.y>c.x*1.05)continue;
   if(j>273&&i<657+(j-274)*.49)continue;
   if(j>223&&j<293&&i>557-(j-223)*.66&&i<613+(j-223)*.835)continue;
   if(j>225){
    int inside=0;
    for(int m=-6;m<=6;m+=3)for(int n=-6;n<=6;n+=3){
     auto texel=bloom.data[j+m][i+n];V a=texel.color();
     inside+=texel.a>145&&a.x>1.115*a.z&&a.y>1.12*a.z&&a.y>a.x*.44&&a.x>.47;
    }
    if(inside<12)continue;
   }
   float x=(i-586)/319.f,y=(248-j)/319.f;
   p=V(x,y,.23f*sinf(6*x+.6f)-.43f*sq(x)+.071f*sinf(12*y));
  }
  deposit(pivot+rot.world(p),c*(1-.12*fall),.57f);
 }
 }}
