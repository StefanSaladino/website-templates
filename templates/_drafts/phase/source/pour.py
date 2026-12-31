"""The pour: one skin over the falling stream, the run-off across the ice and the splash."""
import bpy,numpy as np
from geo import *
from scene import mesh,dielectric,N,AIR,LIQ
import dye,fast
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def skin(D,F,lev):
    flow,tonic=D['flow'],D['tonic'];amt=flow+tonic
    if amt<=.02:return None
    st=.0135;lo=np.array([-1.22,max(BASE,lev-.10),-1.22]);hi=np.array([1.22,6.95,1.22]);n=np.ceil((hi-lo)/st).astype(int);S=np.full(n,.3,np.float32)
    ax=[lo[i]+np.arange(n[i])*st for i in range(3)]
    def put(a,b,fn,k):
        i0=np.clip(np.floor((np.minimum(a,b)-lo)/st).astype(int),0,n);i1=np.clip(np.ceil((np.maximum(a,b)-lo)/st).astype(int)+1,0,n)
        if (i1<=i0).any():return
        s=tuple(slice(p,q) for p,q in zip(i0,i1));X,Y,Z=np.meshgrid(*[ax[i][s[i]] for i in range(3)],indexing='ij',sparse=True)
        S[s]=smin(S[s],fn(X,Y,Z).astype(np.float32),k)
    con=np.array(D['contact']);jx,jz=D['jet'];age=F-277 if tonic>0 else F-66;out=-1 if tonic>0 else 1;top=6.9
    tip=top-age*.93-.051*age*age;yb=max(con[1]-.02,tip);r0=.066*flow+.050*tonic;thin=1-min(1,amt)
    if yb<top:
        def jet(X,Y,Z):
            a=np.maximum(Y-con[1],0);cx=jx+out*(.123*a+.018*a*a)+.006*np.sin(Y*2.1+F*.31);cz=jz+.004*np.sin(Y*2.7+F*.23)
            fall=Y*3.1+F*.62
            r=r0*(.78+.115*a+.055*np.sin(fall)+.035*np.sin(2.3*fall+1.)+thin*.75*np.sin(Y*9+F*1.3)+.75*np.exp(-a/.045))
            dx,dz=X-cx,Z-cz;th=np.arctan2(dz,dx);tw=.9*Y+.11*F
            rim_=1+.17*np.cos(2*(th-tw))*np.exp(-a*.12)+.05*np.cos(3*th+1.7*Y+F*.2)
            d=np.hypot(dx,dz)-r*rim_
            if tip>con[1]-.02:d=np.maximum(d,-(np.hypot(np.hypot(dx,dz),0)*0+Y-tip-r*1.4)*.9)
            return d*.9
        a1=top-con[1];x1=jx+out*(.123*a1+.018*a1*a1);put(np.array([min(jx,x1)-.24,yb,jz-.24]),np.array([max(jx,x1)+.24,7.1,jz+.24]),jet,.03)
    for ax_,ay,az,dx,dy,dz,r in D['run']:
        A=np.array([ax_,ay,az]);d=np.array([dx,dy,dz]);L=d@d+1e-9;r=r*.92
        fast.capsule(S,lo,st,A,d,float(r),.045,.10)
    if D['hit']>.02: # thrown droplets
        for i in range(70):
            g=np.random.default_rng(500+i);T=7.25;ph=F+g.random()*T;dt=ph%T;g=np.random.default_rng(9000+i*37+int(ph//T));az=g.random()*6.283;v=.032+.087*g.random()
            p=con+np.array([dt*v*np.cos(az),dt*(.061+.093*g.random()-.022*dt),dt*v*np.sin(az)]);r=(.006+.020*g.random()**2.5)*np.sqrt(min(1,D['hit']))
            if p[1]<lev+r or np.hypot(p[0],p[2])>float(rad(min(p[1],RIM)))-.05:continue
            s=1+.5*g.random();put(p-r*2,p+r*2,lambda X,Y,Z:np.sqrt((X-p[0])**2+((Y-p[1])/s)**2+(Z-p[2])**2)-r,.02)
    # keep it inside the bowl
    yy=ax[1];R=np.where(yy<RIM,rad(np.clip(yy,BASE,RIM))-.012,9.);X,Z=np.meshgrid(ax[0],ax[2],indexing='ij');q=np.hypot(X,Z);S=np.maximum(S,(q[:,None,:]-R[None,:,None]).astype(np.float32))
    S[0]=S[-1]=.3;S[:,0]=S[:,-1]=.3;S[:,:,0]=S[:,:,-1]=.3
    bpy.utils.expose_bundled_modules();import openvdb
    gr=openvdb.FloatGrid(.3);gr.copyFromArray(np.ascontiguousarray(S));p,q=gr.convertToQuads(0.)
    if not len(p):return None
    v=np.asarray(p,float)*st+lo;f=np.asarray(q).astype(np.int64);nr=normals(v,f)
    from scipy.ndimage import map_coordinates
    e=.6;c=(v-lo)/st;G=np.stack([map_coordinates(S,(c+np.eye(3)[i]*e).T,order=1)-map_coordinates(S,(c-np.eye(3)[i]*e).T,order=1) for i in range(3)],1)
    if (nr*G).sum()<0:f=f[:,::-1];nr=-nr
    return v,f,nr
def drops(F,lev):
    from extras import balls
    P=[];R=[]
    for g in range(10):
        dt=F-(136+5.6*g)
        if dt<0:continue
        y=6.82-.038*dt*dt
        if y<lev:continue
        x0,z0=dye.drop(g);r=.052+.018*np.sin(g*2.15+1)**2;P.append([x0,y,z0]);R.append([r,r*1.12,r])
    if not P:return
    v,f,n=balls(np.array(P),np.array(R),20,28);k=len(v)//len(P);c=np.repeat(np.array(P),k,0);u=(v[:,1]-c[:,1])/np.repeat(np.array(R)[:,1],k);v[:,1]+=np.repeat(np.array(R)[:,1],k)*.45*np.clip(u,0,1)**3;s=1-.35*np.clip(u,0,1)**2;v[:,0]=c[:,0]+(v[:,0]-c[:,0])*s;v[:,2]=c[:,2]+(v[:,2]-c[:,2])*s
    m=dielectric('juice',AIR,1.345,tint=(1,.95,.66));b=[x for x in m.t.nodes if x.type=='BSDF_GLASS'][0];mx=[x for x in m.t.nodes if x.type=='MIX_SHADER'][0]
    m.t.links.new(m.n('MixShader',{0:.22,1:b.outputs[0],2:m.n('BsdfTranslucent',{'Color':(1,.92,.5,1)}).outputs[0]}).outputs[0],mx.inputs[1]);mesh('juice',v,f,m.m,normals(v,f))
