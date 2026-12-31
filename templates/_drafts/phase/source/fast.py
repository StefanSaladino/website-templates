import numpy as np
from numba import njit,prange
@njit(parallel=True,fastmath=True,cache=True)
def region(n,hx,x0,y0,z0,level,pos,rot,half,r,inn2,belly,k3,k4,base):
    """1 inside the liquid, 0 outside the glass, above the surface and inside the ice."""
    o=np.zeros(n,np.float32)
    for i in prange(n[0]):
        X=x0+(i+.5)*hx
        for j in range(n[1]):
            Y=y0+(j+.5)*hx
            if Y>level+.04 or Y<base-hx:continue
            k=k3 if Y<belly else k4;q=inn2-(Y-belly)**2*k
            if q<=0:continue
            R=q**.5+hx
            for l in range(n[2]):
                Z=z0+(l+.5)*hx
                if X*X+Z*Z>R*R:continue
                m=1.
                for c in range(3):
                    a,b,d=X-pos[c,0],Y-pos[c,1],Z-pos[c,2];s=0.;big=-9.
                    for e in range(3):
                        v=abs(a*rot[c,e,0]+b*rot[c,e,1]+d*rot[c,e,2])-(half[c,e]-r)
                        big=max(big,v)
                        if v>0:s+=v*v
                    w=(s**.5+min(big,0.)-r)/hx+.8;m=min(m,max(0.,min(1.,w)))
                o[i,j,l]=m
    return o
@njit(fastmath=True,cache=True)
def shade(c,hx):
    """Light from the upper left, held back by the juice it has crossed."""
    n0,n1,n2=c.shape;o=np.zeros_like(c)
    for j in range(n1-2,-1,-1):
        di=1 if j%2 else 0;dl=1 if j%3==0 else 0
        for i in range(n0):
            for l in range(n2):
                a,b=i-di,l+dl
                if a>=0 and b<n2:o[i,j,l]=o[a,j+1,b]+c[a,j+1,b]*hx
    return o
@njit(parallel=True,fastmath=True,cache=True)
def capsule(S,lo,st,A,d,r,k,pad):
    L=(d*d).sum()+1e-9;n=S.shape;i0=np.zeros(3,np.int64);i1=np.zeros(3,np.int64)
    for e in range(3):
        a=min(A[e],A[e]+d[e])-r-pad;b=max(A[e],A[e]+d[e])+r+pad;i0[e]=max(0,int((a-lo[e])/st));i1[e]=min(n[e],int((b-lo[e])/st)+2)
    for i in prange(i0[0],max(i0[0],i1[0])):
        x=lo[0]+i*st-A[0]
        for j in range(i0[1],i1[1]):
            y=lo[1]+j*st-A[1]
            for l in range(i0[2],i1[2]):
                z=lo[2]+l*st-A[2];t=max(0.,min(1.,(x*d[0]+y*d[1]+z*d[2])/L));q=((x-t*d[0])**2+(y-t*d[1])**2+(z-t*d[2])**2)**.5-r;s=S[i,j,l];h=max(0.,min(1.,.5+.5*(q-s)/k));S[i,j,l]=q*(1-h)+s*h-k*h*(1-h)
