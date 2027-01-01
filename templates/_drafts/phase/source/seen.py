"""Where the camera sees a point in the drink, through the glass, the drink and any ice in between. Snell's law at every surface, then a search for the place on the picture."""
import numpy as np,numba as nb,math
from geo import RIM,BASE,BELLY,OUT,INN,K1,K2,K3,K4,HALF
GLS,LIQ,ICE=1.51,1.335,1.225 # as in scene.py
HF=HALF-.012;RND=.10
@nb.njit(cache=True)
def _R(y,inside):
    e=INN if inside else OUT;k=(K3 if inside else K1) if y<BELLY else (K4 if inside else K2);return math.sqrt(max(0.,e*e-(y-BELLY)**2*k))
@nb.njit(cache=True)
def _wall(o,d,inside,t0,t1):
    n=160;a=t0;ok=False;b=t1
    for i in range(n+1):
        t=t0+(t1-t0)*i/n;x,y,z=o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t
        if math.hypot(x,z)<_R(y,inside):b=t;ok=True;break
        a=t
    if not ok:return False,o,o
    for _ in range(36):
        t=(a+b)/2;x,y,z=o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t
        if math.hypot(x,z)<_R(y,inside):b=t
        else:a=t
    p=o+d*b;k=(K3 if inside else K1) if p[1]<BELLY else (K4 if inside else K2);n_=np.array([p[0],(p[1]-BELLY)*k,p[2]]);return True,p,n_/np.sqrt((n_*n_).sum())
@nb.njit(cache=True)
def _bend(d,n,eta):
    c=-(d*n).sum()
    if c<0:n=-n;c=-c
    k=1-eta*eta*(1-c*c)
    if k<0:return False,d
    v=eta*d+(eta*c-math.sqrt(k))*n;return True,v/np.sqrt((v*v).sum())
@nb.njit(cache=True)
def _sdf(p,pos,rot):
    m=9.
    for i in range(3):
        g=-9.;s=0.
        for a in range(3):
            q=rot[i,a,0]*(p[0]-pos[i,0])+rot[i,a,1]*(p[1]-pos[i,1])+rot[i,a,2]*(p[2]-pos[i,2]);e=abs(q)-(HF[i,a]-RND);g=max(g,e);s+=max(e,0.)**2
        m=min(m,math.sqrt(s)+min(g,0.)-RND)
    return m
@nb.njit(cache=True)
def _march(o,d,pos,rot,inside):
    t=.002
    for _ in range(90):
        v=_sdf(o+d*t,pos,rot);v=-v if inside else v
        if v<.0004:return True,t
        t+=max(v,.0004)
        if t>3.2:break
    return False,3.2
@nb.njit(cache=True)
def _near(o,d,L,P):
    w=P-o;t=min(max((w*d).sum(),0.),L);m=w-d*t;return m,t
@nb.njit(cache=True)
def _miss(qx,qy,P,eye,a,up,pos,rot):
    """Shortest way from the ray to P; also the length in the drink, the steps through ice and whether the ray got in."""
    best=np.array([9.,9.,9.]);B=9.;wet=0.;wetb=0.;ib=0
    d=-a*22+up*qy;d[0]+=qx;d=d/np.sqrt((d*d).sum());ok,p,n=_wall(eye,d,False,18.,26.)
    if not ok:return best,0.,0,False
    _,d=_bend(d,n,1/GLS);ok,p,n=_wall(p,d,True,0.,.6)
    if not ok:return best,0.,0,False
    _,d=_bend(d,n,GLS/LIQ);inside=False;ice=0
    for s in range(7):
        h,t=_march(p,d,pos,rot,inside)
        if not inside:
            m,u=_near(p,d,t,P);r=math.sqrt((m*m).sum())
            if r<B:B=r;best=m;wetb=wet+u;ib=ice
            wet+=t
        if not h:break
        p=p+d*t;e=2e-3;n=np.array([_sdf(p+np.array([e,0.,0.]),pos,rot)-_sdf(p-np.array([e,0.,0.]),pos,rot),_sdf(p+np.array([0.,e,0.]),pos,rot)-_sdf(p-np.array([0.,e,0.]),pos,rot),_sdf(p+np.array([0.,0.,e]),pos,rot)-_sdf(p-np.array([0.,0.,e]),pos,rot)]);n=n/np.sqrt((n*n).sum()+1e-18)
        k,d=_bend(d,n,ICE/LIQ if inside else LIQ/ICE)
        if k:inside=not inside;ice+=0 if inside else 1
        else:d=d-2*(d*n).sum()*n # mirrored inside
        p=p+d*.003
    return best,wetb,ib,True
@nb.njit(cache=True)
def see(P,eye,a,up,pos,rot,guess):
    """guess (n,2) or nan; returns place (n,2), miss, length in the drink, blocks of ice in front"""
    n=len(P);Q=np.zeros((n,2));E=np.full(n,9.);W=np.zeros(n);I=np.zeros(n,np.int64);off=np.array([[0.,0.],[.05,0.],[-.05,0.],[0.,.05],[0.,-.05],[.1,0.],[-.1,0.]])
    for i in range(n):
        D=P[i]-eye;z=-(D*a).sum();q0=np.array([D[0]*22/z*1.05,(D*up).sum()*22/z])
        for s in range(8):
            if s==0:
                if np.isnan(guess[i,0]):continue
                q=guess[i].copy()
            else:q=q0+off[s-1]
            for it in range(14):
                m,w,ic,ok=_miss(q[0],q[1],P[i],eye,a,up,pos,rot)
                if not ok:q=q*np.array([.985,1.]);continue
                r=math.sqrt((m*m).sum())
                if r<E[i]:E[i]=r;Q[i]=q;W[i]=w;I[i]=ic
                if r<2e-4:break
                h=1.5e-3;mx,_,_,o1=_miss(q[0]+h,q[1],P[i],eye,a,up,pos,rot);my,_,_,o2=_miss(q[0],q[1]+h,P[i],eye,a,up,pos,rot)
                if not(o1 and o2):q=q*np.array([.985,1.]);continue
                A=(mx-m)/h;C=(my-m)/h;aa=(A*A).sum()+1e-6;cc=(C*C).sum()+1e-6;ac=(A*C).sum();b1=-(A*m).sum();b2=-(C*m).sum();det=aa*cc-ac*ac
                if abs(det)<1e-9:break
                sx=(b1*cc-b2*ac)/det;sy=(aa*b2-ac*b1)/det;l=max(abs(sx),abs(sy));g=min(1.,.12/l if l>0 else 1.);q=q+np.array([sx*g,sy*g])
            if E[i]<1e-3:break
    return Q,E,W,I
