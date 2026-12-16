// S02 continuous shot proxy. Original native can + tessellated stream.
// Same world for every sample; orthographic camera translates in world space.
// Provisional ballistic-style jet and fill; no claims of solved fluid or final materials.
#define ARANCIA_DRY_LIBRARY
#include "dry-lift.cpp"
struct Gate{float x,y,z;};
float smooth(float a,float b,float t){float q=sat((t-a)/(b-a));return q*q*q*(q*(6*q-15)+10);}
constexpr float GX=1.48f,GR=.20714286f, FLOOR=.455f;
constexpr float FLOW=1.85f,STOP=7.0f, END=8.6f;
struct Shot{
    float t,ang,opening,seal,lidView,flow,fill,front,tail;
    V canCenter,mouth,contact;
    Gate g;
};
V localToWorld(V p,const Shot &q){
    // Lid is tipped toward viewer as opening is featured. Retain planar
    // artwork projection for can body; aperture projection uses same lid.
    return q.canCenter+Rotation(q.ang)(V{p.x,p.y+p.z*q.lidView,p.z});
}
V trajectory(V a,V b,float u){
    V p=mix(a,b,u);p.x+=.04f*sin(pi*u);p.y-=.045f*sin(pi*u);
    return p;
}
// Match the projected upper hull used by Dry::highball, rather than aiming
// at the empty glass center. This is a screen-projected collision cue for
// choreography, NOT the world-space fluid contact solve required by S03.
V projectedIceContact(){
    static const V contact=[](){
        const float x=.18f;const auto& hull=dryHulls[0];
        V ray={0,-.12f,-1};
        for(float y=5.05f;y>=rimH;y-=.001f){
            V o={x*.965f,y+.12f,1.15f};float near=0,far=4;bool hit=true;
            for(int i=0;i<hull.count;i++){
                const auto&p=hull.planes[i];V n={p[0],p[1],p[2]};
                float side=dot(n,o)+p[3],den=dot(n,ray);
                if(fabsf(den)<1e-7f){if(side>0){hit=false;break;}continue;}
                float t=-side/den;
                if(den<0)near=max(near,t);else far=min(far,t);
                if(near>far){hit=false;break;}
            }
            if(hit&&near<=far&&far>=0)
                return V{GX+x*GR,FLOOR-(y-.018f)*GR,0};
        }
        fprintf(stderr,"S02: projected upper ice target missing\n");
        abort();
    }();
    return contact;
}
Gate gate(float t,const Shot&q){
    // One uninterrupted camera path. Widen briefly for the turn, then track
    // a moving point down the attached stream; no stop at an intermediate key.
    Gate start={0,0,1};
    Gate tab={.015f,-.505f,2.03f};
    Gate tilt={q.canCenter.x+.045f,q.canCenter.y-.012f,.90f};
    Gate pour={q.mouth.x-.045f,q.mouth.y+.10f,1.72f};
    Gate arrive={GX,q.contact.y+.14f,1.98f};
    Gate fill={GX,FLOOR-2.48f*GR,1.08f};
    auto blend=[](Gate a,Gate b,float k){return Gate{mix(a.x,b.x,k),mix(a.y,b.y,k),mix(a.z,b.z,k)};};
    if(t<=.90f)return blend(start,tab,smooth(.15f,.90f,t));
    if(t<=1.37f)return blend(tab,tilt,smooth(.92f,1.37f,t));
    if(t<=2.25f)return blend(tilt,pour,smooth(1.37f,2.12f,t));
    if(t<=3.65f){
        float u=smooth(2.25f,3.65f,t);
        V target=trajectory(q.mouth,q.contact,u);
        return {target.x+mix(-.045f,GX-q.contact.x,u),
                target.y+mix(.10f,.14f,u),
                mix(1.72f,1.98f,u)+.22f*sin(pi*u)};
    }
    return blend(arrive,fill,smooth(3.65f,4.60f,t));
}
Shot shot(float t){
    Shot q{};q.t=t;
    q.opening=1.10f*smooth(.24f,.65f,t)-.78f*smooth(.68f,.91f,t);
    q.seal=1.25f*smooth(.44f,.85f,t);
    q.lidView=.31f*smooth(.15f,.65f,t);
    float tip=smooth(.96f,1.84f,t), lift=smooth(.92f,1.60f,t);
    float withdraw=smooth(7.18f,8.25f,t);
    q.ang=1.98f*tip-.64f*withdraw;
    V target={GX-.105f,-1.09f,0};
    V pivot=target-Rotation(q.ang)(V{.096f,-.49f,0});
    q.canCenter=mix(V{0,-.056f,0},pivot,lift)+V{-.65f*withdraw,-.88f*withdraw,0};
    q.mouth=localToWorld({.096f,-.49f,0},q);
    q.contact=projectedIceContact();
    q.flow=smooth(FLOW,FLOW+.20f,t)*(1-smooth(STOP-.25f,STOP,t));
    q.front=sat((t-FLOW)/.32f);
    q.tail=sat((t-STOP)/.32f);
    // Placeholder fill follows the same timing; actual volume solved S03.
    q.fill=.45f+(123.509f/33.f-.45f)*smooth(FLOW+.32f,STOP+.32f,t);
    q.g=gate(t,q);return q;
}
struct Blocking:Dry{
    Shot q{}; float aspect=1;
    Blocking(int w,float a):Dry(w),aspect(a){}
    Shot sample(float t){Shot b=shot(t);if(aspect>1)b.g.z/=aspect;return b;}
    V world(V p)const{return {(p.x-q.g.x)*q.g.z,(p.y-q.g.y)*q.g.z,p.z};}
    V unproject(int i,int j)const{return {q.g.x+coord(i)/q.g.z,q.g.y+coord(j)/q.g.z,0};}
    void pose(float t){
        q=sample(t);time=t;ex=q.canCenter.x;ey=q.canCenter.y;angle=q.ang;
        rot=Rotation(angle);rev=Rotation(-angle);cs=1;glassX=GX;glassRadius=GR;enterGlass=1;
        V foot=q.canCenter+rot({0,.511f,0});footX=foot.x;footY=foot.y;air=max(0.f,ground-footY);
    }
    V body(V bg,V w,float& z){
        V p=rev(w-q.canCenter);
        if(fabsf(p.x)>.194f||p.y<-.517f||p.y>.511f)return bg;
        // Match native package's original profile and direct texture sampling.
        const float profile[][3]={{-.517f,-.017f,.025f},{-.514f,-.081f,.084f},{-.507f,-.139f,.143f},{-.5f,-.162f,.164f},{-.494f,-.167f,.169f},{-.48f,-.167f,.169f},{-.476f,-.163f,.165f},{-.464f,-.167f,.168f},{-.438f,-.18f,.182f},{-.424f,-.183f,.184f},{-.4f,-.183f,.184f},{.42f,-.188f,.187f},{.456f,-.188f,.187f},{.466f,-.185f,.184f},{.48f,-.177f,.176f},{.495f,-.169f,.168f},{.50f,-.165f,.161f},{.505f,-.143f,.132f},{.51f,-.074f,.066f},{.511f,-.04f,.021f}};
        int k=1;while(k<19&&profile[k][0]<p.y)k++;
        const auto &a=profile[k-1],&b=profile[k];
        float f=(p.y-a[0])/(b[0]-a[0]),l=mix(a[1],b[1],f),r=mix(a[2],b[2],f);
        float x=p.x+.005f;if(x<l||x>r)return bg;
        float u=(2*x-l-r)/(r-l);z=.181f*sqrtf(max(0.f,1-u*u));
        V uv=Rotation(.115f)({p.x,p.y,0});
        V c=can.sample(512+(uv.x-.005f)*1204.706f,727+uv.y*1204.706f);
        float nearFoot=.49f+.51f*s(0,.012f,.511f-p.y);
        return c*V{1,.99f,.95f}*mix(nearFoot,1.f,s(0,.08f,air));
    }
    V glass(V bg,V w){
        float x=(w.x-GX)/GR,h=(FLOOR-w.y)/GR;
        V c=highball(x,h,bg);float r=.95f+.035f*s(footH,rimH,h);
        if(fabsf(x)<r&&h>footH-.12f&&h<rimH+.17f&&q.fill>footH+.001f){
            float z=sqrtf(max(0.f,r*r-x*x));
            float path=max(0.f,min(z,(q.fill-h)/.17f)-max(-z,(footH-h)/.17f));
            if(path>0){
                V tr={expf(-.24f*path),expf(-1.18f*path),expf(-2.6f*path)};
                c=c*tr+V{181,43,8}*(V{1,1,1}-tr);
                c=c+keyLight*(.13f*bell((h-(q.fill-.17f*z))*92));
            }
        }
        return c;
    }
    void applySurface(V color,bool depthTest=true){
        for(int k=0;k<w*w;k++)if(wet[k].z>-1){
            V n=unit(wet[k].normal);float lit=.58f+.30f*fabsf(n.z)+.12f*n.x;
            base[k]=color*lit+keyLight*(.12f*bell((n.x+.47f)*8));
            if(depthTest)solid[k]=max(solid[k],wet[k].z);
        }
        fill(wet.begin(),wet.end(),Ray{});
    }
    void lid(){
        if(q.lidView<.001f)return;
        // Recessed lid with actual aperture cutout; annular tessellation
        // from elliptical aperture to circular outer rim. Panel and tab
        // are separate moving geometric surfaces around fixed pivots.
        auto proj=[&](V p){V v=world(localToWorld(p,q));v.z+=.21f;return v;};
        constexpr float cx=.096f,rx=.049f,rz=.047f,R=.165f,Y=-.49f;
        surface(100,8,true,[&](float a,float v)->Vertex{
            float b=tau*a,dx=rx*cosf(b),dz=rz*sinf(b);
            float A=dx*dx+dz*dz,B=2*cx*dx,C=cx*cx-R*R;
            float e=(-B+sqrtf(B*B-4*A*C))/(2*A);
            float f=mix(1.f,e,v);
            return {proj({cx+f*dx,Y,f*dz}),{},.2f,1};
        });applySurface({170,165,153});
        // Hole floor lies behind the panel; dark volume, not moving oval.
        surface(80,6,true,[&](float a,float v)->Vertex{
            float b=tau*a;return {proj({cx+rx*cosf(b)*v,Y+.014f,rz*sinf(b)*v}),{},.1f,1};
        });applySurface({28,17,12});
        // Seal pivots into the can about its far edge.
        surface(80,8,true,[&](float a,float v)->Vertex{
            float b=tau*a;float x=cx+(rx-.0014f)*cosf(b)*v-(cx+rx);
            return {proj({cx+rx+x*cosf(q.seal),Y-x*sinf(q.seal),(rz-.0014f)*sinf(b)*v}),{},.2f,1};
        });applySurface({190,185,177});
        // Pull tab ring rotates up around the fixed rivet. Its opening is
        // a true hole in the tessellated annulus, not a painted ellipse.
        surface(100,8,true,[&](float a,float v)->Vertex{
            float b=tau*a,x=mix(-.045f+.039f*cosf(b),-.030f+.073f*cosf(b),v)-.012f;
            float z=mix(.025f,.041f,v)*sinf(b);
            return {proj({.012f+x*cosf(q.opening),Y-.009f+x*sinf(q.opening),z+.005f}),{},.2f,1};
        });applySurface({222,216,204});
        surface(48,6,true,[&](float a,float v)->Vertex{
            float b=tau*a;V p={.012f+.011f*cosf(b)*v,Y-.012f,.011f*sinf(b)*v};
            V pos=proj(p);pos.z+=.012f;return {pos,{},.2f,1};
        });applySurface({197,191,181});
    }
    void jet(){
        if(q.front<=q.tail||q.t<FLOW||q.t>=STOP+.32f)return;
        surface(72,116,true,[&](float a,float v)->Vertex{
            float u=mix(q.tail,q.front,v),ph=tau*a;
            V p=trajectory(q.mouth,q.contact,u);
            V d=unit(trajectory(q.mouth,q.contact,min(1.f,u+.001f))-trajectory(q.mouth,q.contact,max(0.f,u-.001f)));
            V n={-d.y,d.x,0};
            float radius=.024f/sqrtf(1+2*u)*(1+.075f*sin(3*ph+u*27-q.t*20));
            radius*=mix(.40f,1.f,smooth(FLOW,FLOW+.15f,q.t))*(1-.72f*smooth(STOP-.24f,STOP,q.t));
            return {world(p+(n*cosf(ph)+V{0,0,sinf(ph)})*radius),{},.32f+.12f*(1-u),1};
        });
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            int k=j*w+i;if(wet[k].z<=-1)continue;
            V n=unit(wet[k].normal);if(n.z<0)n=n*(-1);
            V p=unproject(i,j);float u=sat((p.y-q.mouth.y)/(q.contact.y-q.mouth.y));
            float alpha=0;V tex=atlas.sample(640+390*sinf(8*u-q.t*3.8f+4*n.x),970+55*cosf(u*22-q.t*9),&alpha);
            float d=wet[k].depth;V behind=base[k];
            V tr={expf(-.6f*d),expf(-2.9f*d),expf(-5.8f*d)};
            V c=behind*tr+V{204,62,8}*(V{1,1,1}-tr);
            c=mix(c,tex,.32f*alpha);
            c=mix(c,white,sat(.38f*bell((n.x+.48f)*7)+.22f*powf(1-n.z,3)));
            base[k]=c;
        }
    }
    void render(float t,unsigned char*out){
        // Exact established opening via original dry renderer, prior to motion.
        if(t<=.15f&&aspect==1){Dry::renderDry(0,out);return;}
        pose(t);fill(solid.begin(),solid.end(),-2);fill(wet.begin(),wet.end(),Ray{});
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            int k=j*w+i;V p=unproject(i,j);V bg=lighting(p.x,p.y);float z=-2;
            V c=body(bg,p,z);solid[k]=z;
            if(fabsf(p.x-GX)<1.045f*GR)c=glass(c,p);
            base[k]=c;
        }
        // Lid uses depth-tested geometry. This proxy's body is native
        // orthographic artwork projection, not full perspective cylinder.
        lid();jet();
        // Reflect the currently evaluated world, including camera travel.
        int floorIndex=idx((FLOOR-q.g.y)*q.g.z);
        for(int j=floorIndex;j<w;j++)for(int i=0;i<w;i++){
            float d=max(0.f,unproject(i,j).y-FLOOR);int src=idx((FLOOR-1.15f*d-q.g.y)*q.g.z);
            int r=min(48,max(1,int(scale*q.g.z*(.004f+.22f*d))));V sum{};
            for(int k=-r;k<=r;k++)sum=sum+base[src*w+clamp(i+k,0,w-1)]*(r+1-abs(k));
            reflection[j*w+i]=sum*(1/sq(r+1));
        }
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            V p=unproject(i,j),c=base[j*w+i];float d=p.y-FLOOR;
            if(j>=floorIndex&&d>0){float mask=max(s(.24f,.14f,fabsf(p.x-footX)),s(GR*1.4f,GR*.85f,fabsf(p.x-GX)));c=mix(c,reflection[j*w+i]*V{1,.74f,.63f},.36f*bell(d*11.8f)*s(0,.012f,d)*mask);}
            *out++=clamp(c.x+.5f,0.f,255.f);*out++=clamp(c.y+.5f,0.f,255.f);*out++=clamp(c.z+.5f,0.f,255.f);
        }
    }
};
int main(int argc,char**argv){
    if(argc==2&&string(argv[1])=="--geometry"){
        for(int i=0;i<=516;i++){
            Shot a=shot(i/60.f);V mid=trajectory(a.mouth,a.contact,.53f); V tracked=trajectory(a.mouth,a.contact,smooth(2.25f,3.65f,a.t));
            printf("{\"frame\":%d,\"t\":%.9g,\"camera\":[%.9g,%.9g,%.9g],\"can\":[%.9g,%.9g,%.9g],\"tab\":%.9g,\"seal\":%.9g,\"mouth\":[%.9g,%.9g],\"contact\":[%.9g,%.9g],\"stream_mid\":[%.9g,%.9g],\"tracked\":[%.9g,%.9g],\"front\":%.9g,\"tail\":%.9g,\"flow\":%.9g,\"level_mm\":%.9g,\"glass\":[%.9g,%.9g,%.9g]}\n",i,a.t,a.g.x,a.g.y,a.g.z,a.canCenter.x,a.canCenter.y,a.ang,a.opening,a.seal,a.mouth.x,a.mouth.y,a.contact.x,a.contact.y,mid.x,mid.y,tracked.x,tracked.y,a.front,a.tail,a.flow,a.fill*33,GX,FLOOR,GR);
        }return 0;
    }
    if(argc!=7)return 2;
    int size=atoi(argv[1]),n=atoi(argv[2]);float fps=atof(argv[3]),start=atof(argv[4]);
    string dir=argv[5];float aspect=atof(argv[6]);if(size<64||n<1||fps<=0||aspect<=0)return 2;
    can.load(dir+"/rossa.rgba",1024,1536);atlas.load(dir+"/splash.rgba",1254,1254);
    #pragma omp parallel
    {
      Blocking b(size,aspect);vector<unsigned char> rgb(size*size*3);
      #pragma omp for ordered schedule(dynamic,1)
      for(int i=0;i<n;i++){
        b.render(start+i/fps,rgb.data());
        #pragma omp ordered
        fwrite(rgb.data(),1,rgb.size(),stdout);
      }
    }
}
