"""Shapes for the drink. Model units and axes follow the V4 film: y up, z to the camera."""
import numpy as np, math
from scipy.interpolate import PchipInterpolator, CubicSpline
RIM=4.6;BASE=1.565;BELLY=2.84;OUT=1.231;INN=1.202;LOW=1.47
K1=(OUT/(BELLY-LOW))**2;K2=.205;K3=(INN/(BELLY-BASE))**2;K4=.202
HALF=np.array([[.389,.405,.395],[.389,.405,.395],[.511,.457,.48]])
def rad(y,inside=True):
    y=np.asarray(y,float);e=INN if inside else OUT
    k=np.where(y<BELLY,K3 if inside else K1,K4 if inside else K2)
    return np.sqrt(np.maximum(0,e*e-(y-BELLY)**2*k))
def sm(a,b,x):
    t=np.clip((np.asarray(x,float)-a)/(b-a),0,1);return t*t*(3-2*t)
def to_b(p): # model -> blender axes
    p=np.asarray(p);return np.stack([p[...,0],-p[...,2],p[...,1]],-1)
def revolve(pts,n=256,close_ends=True):
    """pts (m,2) of r,y; returns verts,quads. Points with r==0 stay as rings (degenerate)."""
    a=np.arange(n)*2*np.pi/n;m=len(pts)
    v=np.stack([pts[:,0,None]*np.sin(a),np.repeat(pts[:,1,None],n,1),pts[:,0,None]*np.cos(a)],-1).reshape(-1,3)
    i=np.arange(m-1)[:,None]*n;j=np.arange(n)[None];k=(j+1)%n
    q=np.stack([i+j,i+k,i+n+k,i+n+j],-1).reshape(-1,4)
    return v,q
def outer_profile():
    # foot, stem and the flare into the bowl, one smooth curve
    foot=np.array([[0,.022],[.25,.02],[.55,.012],[.74,.003],[.80,0],[.838,.003],[.853,.013],[.857,.026],[.85,.038],[.83,.046]])
    t=np.r_[0,np.cumsum(np.hypot(*np.diff(foot,axis=0).T))]
    s=np.linspace(0,t[-1],90);A=PchipInterpolator(t,foot)(s)
    top=np.array([[.83,.046],[.70,.055],[.52,.069],[.36,.089],[.235,.122],[.155,.176],[.112,.255],[.090,.37],[.0800,.55],[.0775,.80],[.0800,1.02],[.087,1.18],[.101,1.30],[.127,1.40],[.175,1.476]])
    y1=np.linspace(1.53,1.62,4);end=np.stack([rad(y1,False),y1],1)
    c=np.vstack([top,end]);t=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]
    s=np.linspace(0,t[-1],240);B=PchipInterpolator(t,c)(s)
    th=np.linspace(0,1,170)[1:];y=1.62+(RIM-1.62)*(1-np.cos(th*np.pi*.5))**.0*th
    C=np.stack([rad(y,False),y],1)
    ro,ri=C[-1,0],float(rad(RIM));w=(ro-ri)/2;a=np.linspace(0,np.pi,14)[1:]
    R=np.stack([(ro+ri)/2+w*np.cos(a),RIM+w*1.0*np.sin(a)],1)
    return np.vstack([A,B[1:],C,R])
def inner_side(top,rows=120):
    """Grid of the inner wall from per-angle heights `top` (n,) down to the base; cosine spacing."""
    n=len(top);a=np.arange(n)*2*np.pi/n
    s=np.linspace(0,1,rows)[:,None];y=BASE+(top[None]-BASE)*(1-s**1.0)**1.6
    y[-1]=BASE;r=rad(y);r[-1]=0
    v=np.stack([r*np.sin(a),y,r*np.cos(a)],-1)
    return v
def upper_side(bot,rows=60):
    n=len(bot);a=np.arange(n)*2*np.pi/n
    s=np.linspace(0,1,rows)[:,None];y=bot[None]+(RIM-bot[None])*s;r=rad(y)
    return np.stack([r*np.sin(a),y,r*np.cos(a)],-1)
def gridfaces(m,n,off=0):
    i=np.arange(m-1)[:,None]*n;j=np.arange(n)[None];k=(j+1)%n
    return np.stack([i+j,i+k,i+n+k,i+n+j],-1).reshape(-1,4)+off
# -- value noise, vectorised, smooth
def _h(i,j,k,s):
    n=(i*73856093)^(j*19349663)^(k*83492791)^(s*2654435761&0x7fffffff);n&=0xffffffff
    n^=n>>16;n=(n*0x7feb352d)&0xffffffff;n^=n>>15;n=(n*0x846ca68b)&0xffffffff;n^=n>>16
    return (n&0xffffff)/16777216.
def noise3(p,s=0):
    p=np.asarray(p,float);f=np.floor(p);u=p-f;f=f.astype(np.int64);u=u*u*u*(u*(u*6-15)+10)
    o=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1):
                w=(u[...,0] if a else 1-u[...,0])*(u[...,1] if b else 1-u[...,1])*(u[...,2] if c else 1-u[...,2])
                o=o+w*_h(f[...,0]+a,f[...,1]+b,f[...,2]+c,s)
    return o*2-1
def ice_sdf(q,h,r=.085):
    e=np.abs(q)-(h-r);return np.linalg.norm(np.maximum(e,0),axis=-1)+np.minimum(e.max(-1),0)-r
def ice_mesh(i,n=90,seed=0):
    """Hand-cut block: rounded unevenly, faces dished and rippled by melting."""
    h=HALF[i];V=[];F=[];g=np.linspace(-1,1,n);
    g=np.sign(g)*np.abs(g)**.8 # more rows near the corners
    A,B=np.meshgrid(g,g,indexing='ij')
    for ax in range(3):
        for sg in (-1,1):
            p=np.zeros((n,n,3));p[...,ax]=sg;p[...,(ax+1)%3]=A;p[...,(ax+2)%3]=B
            b=len(V)*n*n;V.append(p.reshape(-1,3))
            i0=(np.arange(n-1)[:,None]*n+np.arange(n-1)[None]).ravel()+b
            q=np.stack([i0,i0+n,i0+n+1,i0+1],-1);F.append(q if sg>0 else q[:,::-1])
    p=np.vstack(V);F=np.vstack(F)
    key=np.round(p*1e5).astype(np.int64);_,idx,inv=np.unique(key,axis=0,return_index=True,return_inverse=True)
    p=p[idx];F=inv.ravel()[F]
    r=.10+.035*noise3(p*1.3+i*7,seed+5)
    inner=h-r[:,None];x=p*h;c=np.clip(x,-inner,inner);d=x-c;L=np.linalg.norm(d,axis=1,keepdims=True)
    nrm=d/np.maximum(L,1e-9);x=c+nrm*r[:,None]
    w=.028*noise3(x*2.1+i*11,seed+1)+.0125*noise3(x*4.6+i*3,seed+2)+.0022*noise3(x*13+i,seed+3)+.0006*noise3(x*31,seed+4)
    # dished centres of the faces
    f=np.abs(p);s=np.sort(f,1);dish=(1-s[:,1]**2)*(1-s[:,0]**2)
    x=x+nrm*(w-.016*dish-.012)[:,None]
    return x,F
def normals(v,f):
    a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]];n=np.cross(b-a,c-a)
    if f.shape[1]==4:
        d=v[f[:,3]];n=np.cross(c-a,d-b)
    o=np.zeros_like(v)
    for k in range(f.shape[1]):np.add.at(o,f[:,k],n)
    return o/np.maximum(np.linalg.norm(o,axis=1,keepdims=True),1e-12)
