"""Constrained ice pose approximation driven by earlier liquid cache; not two-way rigid body coupling. Units mm, radians."""
import numpy as np,json
from pathlib import Path

def poses(geometry,cache):
 ice=geometry['ice']; c=np.array([np.mean(o['vertices_mm'],axis=0) for o in ice]); f=np.load(cache);p=f['positions'];off=f['offsets'];n=len(off)-1
 out=np.zeros((n,len(ice),3));v=np.zeros((len(ice),3));state=v.copy();dt=1/30
 limits=np.array([[1.1,2.2,.025],[.7,1.5,.018],[.5,.85,.012],[.6,1.1,.015],[.65,1.4,.018],[0,0,0]])
 for k in range(n):
  a=p[off[k]:off[k+1]];target=np.zeros_like(state)
  for i,o in enumerate(ice):
   if not len(a):continue
   verts=np.array(o['vertices_mm']);lo=verts.min(0);hi=verts.max(0)
   local=a[(abs(a[:,0]-c[i,0])<30)&(abs(a[:,2]-c[i,2])<27)&(a[:,1]>lo[1]-6)&(a[:,1]<hi[1]+8)]
   wet=min(1,len(local)*.064/max(o['volume_ml']*.70,1));target[i,1]=limits[i,1]*wet
   if i==0:
    incoming=a[(a[:,1]>hi[1]-13)&(a[:,1]<hi[1]+13)&(abs(a[:,0]-c[i,0])<23)];force=min(1,len(incoming)/22);target[i,0]=limits[i,0]*force;target[i,2]=-limits[i,2]*force
   else:target[i,0]=(-1 if i%2 else 1)*limits[i,0]*wet*.4;target[i,2]=(-1 if i%2 else 1)*limits[i,2]*wet*.5
  v+=(target-state)*dt*65-v*dt*13;state+=v*dt;state=np.clip(state,-limits,limits);out[k]=state
 return out,c

def geometry_at(planes,bounds,counts,vertices,centers,pose):
 P=planes.copy();B=bounds.copy()
 for i,(dx,dy,angle) in enumerate(pose):
  co=np.cos(angle);si=np.sin(angle);R=np.array([[co,-si,0],[si,co,0],[0,0,1.]])
  shift=centers[i]+np.array([dx,dy,0])-R@centers[i]
  n=planes[i,:counts[i],:3]@R.T;P[i,:counts[i],:3]=n;P[i,:counts[i],3]=planes[i,:counts[i],3]-n@shift
  vv=vertices[i]@R.T+shift;B[i]=[vv.min(0),vv.max(0)]
 return P,B
if __name__=='__main__':
 import sys
 j=json.loads(Path(sys.argv[1]).read_text());p,c=poses(j,sys.argv[2]);np.savez(sys.argv[3],pose=p,centers=c);print('max abs pose per cube:',np.max(abs(p),axis=0))
