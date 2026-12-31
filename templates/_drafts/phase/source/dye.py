"""Lemon juice falling through the gin: a three-dimensional flow with the juice carried as millions of points,
so the threads stay as fine as they are drawn out and never blur. Axes x,y,z in model units.
python dye.py LAST   writes dye/NNN.N.npy every half film frame"""
import numpy as np,json,sys,os,time
from numba import njit,prange
from scipy.fft import rfftn,irfftn,fftfreq,rfftfreq
from geo import *
SIM='/home/user/work/sim/';OUT='/home/user/work/dye/';os.makedirs(OUT,exist_ok=True)
NX,NY,NZ=80,72,80;h=2.6/80;Y0=1.42;R=3;hx=h/R;DX=(NX*R,NY*R,NZ*R)
@njit(parallel=True,fastmath=True,cache=True)
def adv(a,u,v,w,k):
    nx,ny,nz=a.shape;out=np.empty_like(a)
    for i in prange(nx):
        for j in range(ny):
            for l in range(nz):
                x=min(max(i-k*u[i,j,l],0.),nx-1.001);y=min(max(j-k*v[i,j,l],0.),ny-1.001);z=min(max(l-k*w[i,j,l],0.),nz-1.001);p=int(x);q=int(y);r=int(z);x-=p;y-=q;z-=r
                out[i,j,l]=((a[p,q,r]*(1-z)+a[p,q,r+1]*z)*(1-y)+(a[p,q+1,r]*(1-z)+a[p,q+1,r+1]*z)*y)*(1-x)+((a[p+1,q,r]*(1-z)+a[p+1,q,r+1]*z)*(1-y)+(a[p+1,q+1,r]*(1-z)+a[p+1,q+1,r+1]*z)*y)*x
    return out
@njit(parallel=True,fastmath=True,cache=True)
def carry(P,n,U,dt,h,Y0):
    """Midpoint step of every point through the flow U[3,...] (model units a frame)."""
    nx,ny,nz=U.shape[1:]
    def at(px,py,pz):
        x=min(max((px+1.3)/h-.5,0.),nx-1.001);y=min(max((py-Y0)/h-.5,0.),ny-1.001);z=min(max((pz+1.3)/h-.5,0.),nz-1.001);p=int(x);q=int(y);r=int(z);x-=p;y-=q;z-=r
        a=(1-x)*(1-y)*(1-z);b=(1-x)*(1-y)*z;c=(1-x)*y*(1-z);d=(1-x)*y*z;e=x*(1-y)*(1-z);f=x*(1-y)*z;g=x*y*(1-z);k=x*y*z
        def s(m):return U[m,p,q,r]*a+U[m,p,q,r+1]*b+U[m,p,q+1,r]*c+U[m,p,q+1,r+1]*d+U[m,p+1,q,r]*e+U[m,p+1,q,r+1]*f+U[m,p+1,q+1,r]*g+U[m,p+1,q+1,r+1]*k
        return s(0),s(1),s(2)
    for i in prange(n):
        a,b,c=at(P[i,0],P[i,1],P[i,2]);a,b,c=at(P[i,0]+.5*dt*a,P[i,1]+.5*dt*b,P[i,2]+.5*dt*c);P[i,0]+=dt*a;P[i,1]+=dt*b;P[i,2]+=dt*c
@njit(fastmath=True,cache=True)
def splat(P,n,G,h,Y0):
    nx,ny,nz=G.shape
    for i in range(n):
        x=(P[i,0]+1.3)/h-.5;y=(P[i,1]-Y0)/h-.5;z=(P[i,2]+1.3)/h-.5
        if x<0 or y<0 or z<0 or x>=nx-1 or y>=ny-1 or z>=nz-1:continue
        p=int(x);q=int(y);r=int(z);x-=p;y-=q;z-=r
        G[p,q,r]+=(1-x)*(1-y)*(1-z);G[p,q,r+1]+=(1-x)*(1-y)*z;G[p,q+1,r]+=(1-x)*y*(1-z);G[p,q+1,r+1]+=(1-x)*y*z
        G[p+1,q,r]+=x*(1-y)*(1-z);G[p+1,q,r+1]+=x*(1-y)*z;G[p+1,q+1,r]+=x*y*(1-z);G[p+1,q+1,r+1]+=x*y*z
def solid(D,X,Y,Z):
    P=np.stack([X,Y,Z],-1);d=np.minimum(rad(np.clip(Y,BASE,RIM))-np.hypot(X,Z),np.minimum(D['level']-Y,Y-BASE))
    for i in range(3):
        q=np.array(D['ice'][i]);d=np.minimum(d,ice_sdf((P-q[:3])@q[3:].reshape(3,3).T,HALF[i]-.012,.10))
    return d
def drop(g):return -.13+.10*np.sin(g*2.3),.80+.06*np.cos(g*1.7) # where each drop goes in
PER=230000
if __name__=='__main__':
    ax=[(np.arange(n)+.5)*h for n in (NX,NY,NZ)];X,Y,Z=[a.astype(np.float32) for a in np.meshgrid(ax[0]-1.3,ax[1]+Y0,ax[2]-1.3,indexing='ij')]
    kx,ky,kz=np.meshgrid(fftfreq(NX),fftfreq(NY),rfftfreq(NZ),indexing='ij');sx,sy,sz=[np.sin(2*np.pi*k).astype(np.float32) for k in (kx,ky,kz)];den=sx**2+sy**2+sz**2;den=np.where(den<1e-6,1,den)
    grad=lambda a:np.stack([(np.roll(a,-1,i)-np.roll(a,1,i))*.5 for i in range(3)])
    def curl(A):a,b,c=[grad(A[i]) for i in range(3)];return np.stack([c[1]-b[2],a[2]-c[0],b[0]-a[1]])
    Q=np.stack([X,Y,Z],-1)
    U=np.zeros((3,NX,NY,NZ),np.float32);last=float(sys.argv[1]);SUB=4;t1=time.time();P=np.zeros((PER*10,3),np.float32);n=0;rng=np.random.default_rng(3);born=set()
    A,B=float(os.environ.get('BUOY',.0068)),float(os.environ.get('STIR',1.))
    for f in range(145,int(np.ceil(last))+1):
        D=json.load(open(SIM+f'f{f:03}.json'));m=np.clip(solid(D,X,Y,Z)/(1.4*h)+.45,0,1).astype(np.float32)
        # eddies too small for the flow grid's own forces: they fold the juice into threads
        e=float(sm(147,172,f));psi=np.stack([.62*noise3(Q*3.1+[5*i,f*.011,0],40+i)+.38*noise3(Q*6.2+[0,7*i,f*.019],50+i) for i in range(3)]).astype(np.float32)
        ed=(curl(psi*m)/h*.0044*B*(.35+.65*e)).astype(np.float32)
        for s in range(SUB):
            dt=1./SUB;t=f+s*dt
            if s%2==0:
                G=np.zeros(DX,np.float32);splat(P,n,G,hx,Y0);np.save(OUT+f'{t:.1f}.npy',(G*.055).astype(np.float16))
                if t>=last:break
            for g in range(10):
                a=t-(136+5.6*g+9)
                if 0<=a<3.4:
                    x0,z0=drop(g);y0=D['level']-.05-.05*a;w=np.exp(-((X-x0)**2+(Y-y0)**2+(Z-z0)**2)/.085**2)*m
                    U[1]-=w*.066*dt;U[0]+=w*.034*np.sin(g*2.1+.6)*dt;U[2]+=w*.010*dt
                    k=min(int(PER*dt/3.4),len(P)-n);q=rng.normal(size=(k,3));q/=np.linalg.norm(q,axis=1,keepdims=True);q*=rng.random((k,1))**.45*(.052-.010*a);P[n:n+k]=q+[x0,y0,z0];n+=k
            lo=np.zeros((NX,NY,NZ),np.float32);splat(P,n,lo,h,Y0);lo*=.055/R**3;U[1]-=A*np.minimum(lo*2.5,1)*dt
            amp=.0016*sm(155,185,t);U[0]+=amp*np.sin(2.3*Y+.05*t)*np.cos(1.9*Z-.6)*dt*m;U[2]+=amp*.4*np.sin(2.6*X-.04*t+1)*dt*m;U[1]+=amp*2.0*np.sin(2.7*X+.03*t+.8)*np.cos(1.2*Z-.6)*dt*m
            w=curl(U);mg=np.sqrt((w**2).sum(0));nn=grad(mg);nn/=np.sqrt((nn**2).sum(0))+1e-6;U+=(.24*dt*np.cross(nn,w,axis=0)).astype(np.float32);U*=m*(1-.014*dt)
            F=[rfftn(U[i],workers=4) for i in range(3)];dv=(F[0]*sx+F[1]*sy+F[2]*sz)/den
            for i,k in enumerate((sx,sy,sz)):U[i]=irfftn(F[i]-k*dv,s=(NX,NY,NZ),workers=4)
            U=np.ascontiguousarray(U*m,np.float32);carry(P,n,np.ascontiguousarray(U+ed,np.float32),dt,h,Y0)
            U=np.stack([adv(U[i],U[0],U[1],U[2],dt/h) for i in range(3)])
    print(last,n,float(np.abs(U).max()),round(time.time()-t1,1),flush=True)
