"""Conservative 3-D voxel-flow prototype, not a Navier-Stokes solver.
Usage: python fluid-transport.py colliders.json output_directory
Units mm, s, mL. Requires numpy and numba.
"""
import json,sys
from pathlib import Path
import numpy as np
from numba import njit
D=2.5; DT=1/180; VOL=D**3/1000
@njit(cache=True)
def step(a,solid,head,reverse):
    nx,ny,nz=a.shape
    for y in range(1,ny):
        for x in range(nx):
            for z in range(nz):
                if not solid[x,y-1,z] and a[x,y,z]>0:
                    q=min(.90*a[x,y,z],1-a[x,y-1,z]);a[x,y,z]-=q;a[x,y-1,z]+=q
    for x in range(nx):
        for z in range(nz):
            h=0.
            for y in range(ny-1,-1,-1):
                if solid[x,y,z] or a[x,y,z]<.01:h=0.
                else:h+=a[x,y,z]
                head[x,y,z]=h
    for axis in range(2):
        for parity in range(2):
            for x in range(nx-(axis==0)):
                for z in range(nz-(axis==1)):
                    if ((x if axis==0 else z)+reverse)%2!=parity:continue
                    xx=x+(axis==0);zz=z+(axis==1)
                    for y in range(ny):
                        if solid[x,y,z] or solid[xx,y,zz]:continue
                        u=a[x,y,z];v=a[xx,y,zz]
                        q=.18*(u-v)+.035*(head[x,y,z]-head[xx,y,zz]);q=max(-min(v,1-u),min(min(u,1-v),q))
                        a[x,y,z]-=q;a[xx,y,zz]+=q
    lost=0.
    for x in range(nx):
        for z in range(nz):
            if not solid[x,0,z]:lost+=a[x,0,z];a[x,0,z]=0.
    return lost
def main(src,out):
    out.mkdir(parents=True,exist_ok=True);j=json.loads(src.read_text());g=j['glass'];rim=g['rim_height_mm'];base=g['base_radius_mm'];top=g['rim_radius_mm']
    xs=np.arange(-50,50.01,D);ys=np.arange(-10,190.01,D);zs=xs.copy();X,Y,Z=np.meshgrid(xs,ys,zs,indexing='ij');R=np.hypot(X,Z);r=base+(top-base)*np.clip(Y/rim,0,1)
    solid=((Y>=-D)&(Y<0)&(R<=base+D))|((Y>=0)&(Y<rim)&(R>=r)&(R<r+D*1.35))
    ice=np.zeros_like(solid)
    for obj in j['ice']:
        hit=np.ones_like(solid)
        for a,b,c,d in obj['planes']:hit&=(a*X+b*Y+c*Z+d<=0)
        ice|=hit
    solid|=ice;inside=(Y>=0)&(Y<rim)&(R<r)&~solid
    inlet=np.argwhere((abs(Y-(rim+47))<=D/2)&((X+7)**2+Z**2<=5.5**2)&~solid)
    a=np.zeros(solid.shape,np.float32);head=a.copy();emitted=lost=0.;pending=0.;frames=[];stats=[]
    for k in range(180*7):
        t=k*DT;rate=42*min(1,t/.45)*min(1,max(0,(5.35-t)/.48));pending+=rate*DT/VOL
        for p in inlet:
            i=tuple(p);q=min(pending,1-a[i]);a[i]+=q;pending-=float(q);emitted+=float(q)
        lost+=step(a,solid,head,k%2)
        if k%6==0:
            frames.append(a.astype(np.float16));total=float(a.sum(dtype=np.float64));ret=float(a[inside].sum(dtype=np.float64));stats.append(dict(t=round(t,3),emitted_ml=round(emitted*VOL,3),inside_ml=round(ret*VOL,3),outside_or_airborne_ml=round((total-ret)*VOL,3),drained_ml=round(lost*VOL,3),ice_overlap_ml=round(float(a[ice].sum())*VOL,6),mass_error_ml=round((emitted-lost-total)*VOL,5)))
    np.savez_compressed(out/'flow.npz',frames=np.stack(frames),ice=ice,solid=solid,x=xs,y=ys,z=zs)
    (out/'metrics.json').write_text(json.dumps({'model':'3-D conservative voxel transport, approximate pressure, no momentum or surface tension, static ice','cell_mm':D,'fps':30,'frames':stats,'final':stats[-1]},indent=2,default=float));print(stats[-1]);print('max mass error',max(abs(s['mass_error_ml']) for s in stats))
if __name__=='__main__':main(Path(sys.argv[1]),Path(sys.argv[2]))
