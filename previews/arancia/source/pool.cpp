// ARANCIA | A condensation bead hits a lacquered table. The liquid converges
// to a standing wave, taking the profile and print of the can from the foot up.
#define ARANCIA_SHARED
#include "scene.cpp"

constexpr V wine{97,14,19}, gold{255,183,105};
constexpr float floorY=.455f;
struct Pool : Scene {
    using Scene::Scene;
    float clock,gather,grow,release,impact,calm;
    float k(float a,float b){return s(a,b,clock);}
    V project(float r,float a,float h){
        return {r*sinf(a),floorY-h+.185f*r*cosf(a),r*cosf(a)};
    }
    void prepare(float time){
        clock=time;
        impact=k(0,.075f);gather=k(.68f,1.5f);grow=k(1.07f,2.88f);
        release=k(2.68f,3.72f);calm=k(2.12f,3.52f);
        pose(4.32f+1.91f*k(1.13f,3.7f));
        roll=0;turn=inv=Rotation(roll);rise=floorY-.511f;
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            float x=coord(i),y=coord(j),d=y-floorY;
            float vignette=s(.678f,.47f,max(fabsf(x),fabsf(y)));
            float halo=bell((x+.078f)*2.34f)*bell((y-.095f)*1.63f);
            float glow=bell(x*2.14f)*bell(d*6.11f);
            float shadow=(.18f+.45f*gather)*bell(x*4)*bell(d*27);
            float contact=k(1.3f,2.45f)*s(.212f,.137f,fabsf(x))*bell((d+.004f)*104);
            float floor=bell((d-.039f)*21)*bell((x+.19f)*3.1f);
            V c=wine+V{96,22,4}*halo+V{34,6,8}*glow+V{39,21,11}*floor;
            c=c*((1-shadow)*(1-.64f*contact));
            base[j*w+i]=mix(wine,c,vignette);
        }
        if(gather>0){
            auto plate=base;
            package();
            for(int j=0;j<w;j++)for(int i=idx(-.25f);i<=idx(.25f);i++){
                int id=j*w+i;
                if(solid[id]<-1)continue;
                float x=coord(i),h=floorY-coord(j);
                float swing=11*x+7*h-5*clock;
                float line=1.13f*k(1.26f,3.19f)+.035f*sinf(swing*1.6f)+.017f*cosf(4*swing)+.011f*sinf(7*swing+h*21);
                float print=k(1.27f,1.57f)*s(line+.014f,line-.076f,h);
                float edge=s(.11f,.188f,fabsf(x));
                V light=base[id]*V{1,.99f,.95f}+V{55,14,0}*edge+gold*(.21f*bell((x-.172f)*90));
                light=light*(.49f+.51f*s(0,.012f,h));
                base[id]=mix(plate[id],light,print);
                if(print<.02f)solid[id]=-2;
                else solid[id]*=print;
            }
            // The lacquer stays after the water draws in. Its roughness
            // softens the image more with distance from the contact line.
            int foot=idx(floorY),left=idx(-.26f),right=idx(.26f);
            for(int j=foot;j<w;j++)for(int i=left;i<=right;i++){
                float y=coord(j)-floorY,x=coord(i);
                float wobble=sin(135*y+12*x-5*clock)*sin(75*y+38*x-8*clock)*(1-calm);
                plate[j*w+i]=base[idx(floorY-max(.001f,1.15f*y+.013f*wobble))*w+idx(x+.006f*wobble)];
            }
            vector<V> blurred((w-foot)*w);
            for(int j=foot;j<w;j++)for(int i=left;i<=right;i++){
                int radius=max(1,int(scale*(.004f+.22f*(coord(j)-floorY))));
                V mir{};
                for(int tap=-radius;tap<=radius;tap++)
                    mir=mir+plate[j*w+clamp(i+tap,left,right)]*(radius+1-abs(tap));
                blurred[(j-foot)*w+i]=mir*(1/sq(radius+1));
            }
            for(int j=foot;j<w;j++)for(int i=left;i<=right;i++){
                float y=coord(j)-floorY,x=coord(i);
                float key=gather*.36f*bell(y*11.8f)*s(0,.012f,y)*s(.24f,.14f,abs(x));
                int radius=max(1,int(scale*(.006f+.29f*y)));
                V mir{};
                for(int tap=-radius;tap<=radius;tap++)
                    mir=mir+blurred[(clamp(j+tap,foot,w-1)-foot)*w+i]*(radius+1-abs(tap));
                base[j*w+i]=mix(base[j*w+i],mir*V{1,.74f,.63f}*(1/sq(radius+1)),key);
            }
        }
    }
    void pool(){
        if(clock>=3.49f)return;
        float a=min(clock,4.15f);
        // Draw the entire rim into the rising column. The last film runs
        // under the foot and loses its highlights as it thins out.
        float reach=.054f+.49f*(1-expf(-5.2f*a))+.035f*bell((a-.54f)*6)-.36f*k(1.18f,3.3f)-.097f*k(2.93f,3.49f);
        float wave=k(0,.24f)*(1-k(.45f,1.13f));
        float ridge=.133f+.273f*(1-expf(-3.37f*a));
        float settled=1-calm;
        surface(380,116,true,[&](float u,float v)->Vertex{
            float q=tau*u;
            float f=.5f-.5f*cosf(v*pi);
            float ed=.058f*sinf(5*q+1.4f*a)+.035f*sinf(8*q-1.7f*a)+.03f*cosf(3*q-a)+.011f*cosf(17*q+1.21f*a);
            float r=f*reach*(1+ed*sq(f)*(.35f+.65f*settled));
            float y=.011f*(1-.76f*calm)+.006f*bell(36*(f-.965f))-.009f*bell(25*(f-1));
            float d=r-.01f*sinf(4*q+9*r-3*a)*f;
            float rip=sin(60*d-18*a+2*sinf(3*q)*f)*.009f+sin(114*d-28*a+.02f*sinf(7*q))*.003f;
            y+=(.22f+.78f*settled)*f*(1-f)*4.35f*rip;
            y+=.004f*sin(109*d-21*a+4*sinf(3*q+2*r))*f*(1-f)*2.2f*settled;
            y+=.023f*wave*bell(26*(r-ridge+.08f))+.079f*bell((a-.89f)*8)*bell(r*8);
            y+=.044f*sq(1-calm)*gather*bell((r-.19f)*19);
            y+=.045f*(1-k(0,.13f))*bell(22*r);
            float thin=s(3.48f,2.88f,a+.045f*sinf(5*q)+.02f*cosf(q*7));
            return {project(r,q,y*thin),{},.58f,thin};
        });
        // Rim of the ejecta sheet. Each finger stretches and sheds a bead.
        if(a<1.15f){
            auto crown=[&](float u,float v)->Vertex{
                float q=tau*u;
                float seed=.5f+.5f*sinf(13*q+.93f*sinf(6*q)+.62f*sinf(3*q));
                float tip=powf(seed,4);
                float h=.124f+.052f*sinf(3*q)+.033f*sinf(5*q-2*a)+.026f*cosf(8*q)+tip*(.073f+.021f*sinf(5*q));
                float y=wave*(h*v+.012f*sinf(14*q+4*v+2*sinf(7*q+a))*v+.006f*cosf(19*q-7*v+2*a)*v+.003f*sinf(37*q-14*v)*v+.027f*sin(pi*v)+.008f*cosf(12*q+8*v)*v)+.008f;
                float r=(ridge-.085f)*(k(0,.13f))+.034f;
                r+=wave*(.086f*sq(v)+.031f*sinf(6*q-a)*v+.047f*tip*v*v+.008f*cosf(21*q+7*v)+.003f*cosf(13*v+33*q+a));
                return {project(r,q,y),{},.34f};
            };
            surface(492,54,true,crown);
            for(int i=0;i<120;i++){
                float u=float(i)/120;
                V p=crown(u,1).p;
                float finger=powf(.5f+.5f*cosf(i*14.3f),3);
                V v=unit(p-crown(u,.935f).p);
                for(int j=0;j<17;j++){
                    float f=j/16.f;
                    float radius=(.004f+.002f*cosf(tau*f)+.005f*bell(9*(1-f)))*finger*wave;
                    bead(p+v*(wave*finger*.046f*f),radius,0,1);
                }
            }
        }
    }
    void column(){
        if(clock<.71f||release>=1)return;
        float a=min(clock,4.15f);
        float head=.161f*gather+.898f*grow+.011f*bell((a-2.73f)*6);
        float activity=gather*(1-release);
        float front=.057f*k(.77f,1.23f)+1.14f*k(1.27f,3.27f);
        surface(400,156,true,[&](float u,float v)->Vertex{
            float q=tau*u;
            float phase=q+3.3f*v-2.8f*a;
            float crease=.018f*sinf(4*phase)+.022f*cosf(3*q+7*v+a)+.009f*sinf(9*phase+4*v)+.004f*sinf(18*q+13*v+3*a);
            float crest=head+activity*(.043f*sinf(3*q+a*3)+.023f*sinf(7*q-5*a)+.015f*cosf(14*q+a));
            float cap=s(.8f+.128f*grow,1,v);
            float h=v*mix(crest,head,cap);
            h+=activity*(1-cap)*v*(.017f*sinf(6*phase+3*a)+.009f*sinf(11*q+8*v-2*a)+.006f*cosf(23*q-8*v));
            h-=.083f*k(2.79f,3.34f)*v;
            float foot=bell(h*9);
            float cur=s(front+.05f,front-.13f,h);
            float lip=bell(15*(crest-h-.065f))*(1-release);
            float r=.212f+.089f*foot*(1-.63f*grow)+.021f*lip+.017f*bell((h-front+.04f)*16);
            r+=crease*(.8f+.27f*lip)+.023f*sinf(2*q-5*h+2*a)*(1-cur);
            r+=.004f*sinf(15*q+45*h+1.2f*sinf(7*q+13*h-7*a));
            r+=.0017f*sinf(31*q-80*h+2*sinf(6*phase));
            r*=(1-.119f*s(.74f,1.f,h))*gather*(1-.50f*cur*k(1.42f,2.66f))*(1-release);
            r*=sqrtf(max(0.f,1-sq(sat((v-.748f-.185f*grow)/(.252f-.185f*grow)))));
            r+=activity*(1-cap)*v*v*.009f*cosf(27*q+13*v-a);
            return {project(r,q,h),{},.24f+.17f*lip+.22f*cur,1-k(2.42f,2.92f)*(1-s(.02f,.08f,h))};
        });
    }
    void particles(){
        mt19937 rng(910);
        auto randf=[&](){return float(rng())/rng.max();};
        for(int i=0;i<250;i++){
            bool up=i>123;
            float start=up?1.31f+1.53f*randf():.038f+.285f*randf();
            float a=randf()*tau,dt=clock-start;
            float h=up?.034f+.942f*s(1.1f,2.89f,start):.028f+.139f*s(.04f,.34f,start);
            float vy=.22f+1.06f*randf(),vx=.08f+.57f*randf();
            float radius=.002f+.013f*powf(randf(),3.2f);
            if(dt<=0)continue;
            float g=up?2.57f:1.65f;
            if(up)vy*=.61f;
            h+=dt*(vy-g*dt);
            if(h<0)continue;
            V p=project((up?.19f:.14f)+vx*dt,a,h);
            float weight=s(0,.076f,dt)*s(-.002f,.08f,h)*s(.65f,.53f,max(fabsf(p.x),fabsf(p.y)))*(1-calm);
            bead(p,radius*weight,atan2f(2*g*dt-vy,vx*sinf(a)),1+.36f*abs(2*g*dt-vy));
        }
    }
    V water(int i,int j){
        int id=j*w+i;auto ray=wet[id];V n=unit(ray.normal);
        if(n.z<0)n=n*(-1);
        float x=coord(i),y=coord(j);
        V r=n*(2*n.z)-V{0,0,1};
        float flat=s(.37f,.443f,y-.185f*ray.z);
        float glancing=powf(1-n.z,3.f)*(1-.77f*flat);
        float bend=(.021f+.032f*ray.depth);
        V refract=base[idx(y-n.y*bend)*w+idx(x-n.x*bend)];
        float mask=bell((r.x+.62f)*6)*s(.96f,.64f,fabsf(r.y))+.52f*bell((r.x-.71f)*10);
        float box=bell((r.x+.69f)*23)*s(.9f,.54f,fabsf(r.y))+.81f*bell((r.x-.85f)*36)*s(.71f,.42f,fabsf(r.y));
        float light=bell((r.y+.63f+.21f*r.x)*16)+.81f*bell((r.y-.41f)*32)+.32f*bell((r.y+.14f)*75);
        float sun=bell((r.y+.47f)*12)*bell((r.x+.39f)*17);
        float warm=s(-.23f,.92f,r.y);
        V c=mix(refract*V{.74f,.83f,.96f},V{255,76,26},.42f*warm);
        c=mix(c,{39,2,10},.72f*bell((r.y+.1f)*4.1f));
        c=mix(c,{255,145,63},sat(.57f*mask+.36f*bell((r.y-.28f)*7)));
        c=mix(c,cream,.39f*glancing+.27f*s(-.38f,-.95f,r.y));
        if(y<floorY-.045f&&solid[id]>-.01f){
            c=mix(c,refract*.62f+base[id]*.38f,.61f);
        }
        if(flat>0){
            int sky=idx(floorY-abs(y-floorY)*1.53f-.046f*r.y-.02f);
            V bounce=base[sky*w+idx(x+.026f*r.x)];
            float ref=gather*.56f*s(.31f,.1f,abs(x))*s(floorY-.043f,floorY+.03f,y);
            V tint=mix(refract*V{.88f,.73f,.86f},bounce,ref);
            float band=bell((n.z-.31f)*14)*.54f+.55f*bell((n.z-.077f)*27);
            c=mix(c,mix(tint,V{255,151,85},band),.62f*flat);
        }
        float spec=.91f*box+.72f*light+sun+.31f*glancing;
        spec+=flat*(.65f*bell((n.z-.235f)*98)+.63f*bell((n.z-.114f)*132))*s(-.41f,.38f,sinf(70*x+14*y)+.39f);
        c=mix(c,white,sat(spec));
        return mix(base[id],c,ray.coverage*(1-.21f*s(.39f,.11f,y)*(1-s(.26f,.51f,float(ray.depth))))*s(.675f,.60f,max(fabsf(x),fabsf(y))));
    }
    void render(float time,unsigned char *out){
        prepare(max(0.f,time));if(time>=0){pool();column();particles();}
        for(int j=0;j<w;j++)for(int i=0;i<w;i++){
            int id=j*w+i;
            V c=wet[id].z> -1?water(i,j):base[id];
            *out++=clamp(c.x+.5f,0.f,255.f);
            *out++=clamp(c.y+.5f,0.f,255.f);
            *out++=clamp(c.z+.5f,0.f,255.f);
        }
    }
};
int main(int argc,char **argv){
    if(argc<6)return 1;
    int w=atoi(argv[1]),frames=atoi(argv[2]);
    float fps=atof(argv[3]),start=atof(argv[4]);
    can.load(string(argv[5])+"/rossa.rgba",1024,1536);
    #pragma omp parallel
    {
        Pool scene(w);
        vector<unsigned char> frame(w*w*3),buffer(frame.size());
        #pragma omp for ordered schedule(dynamic,1)
        for(int i=0;i<frames;i++){
            float t=start+i/fps;
            scene.render(t,frame.data());
            if(frames>1 && fps>=30 && t<3.9f){
                scene.render(t+.39f/fps,buffer.data());
                for(size_t k=0;k<frame.size();k++)frame[k]=(buffer[k]+frame[k]+1)/2;
            }
            #pragma omp ordered
            fwrite(frame.data(),1,frame.size(),stdout);
        }
    }
}
