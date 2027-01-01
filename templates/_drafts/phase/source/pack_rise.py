"""python pack_rise.py RISE.npz SITE   the paths of the loose bubbles at the end, as the camera sees them: rise.bin"""
import sys,struct,numpy as np
from scipy.ndimage import gaussian_filter1d as G
Z=np.load(sys.argv[1]);site=sys.argv[2];out=[];n=0;STEP=2;START=396;leaps=0
for j,(k,w,c) in enumerate(zip(Z['kind'],Z['wait'],Z['cycle'])):
    a,b=Z['at'][j],Z['at'][j+1];q=slice(a,b);ice=Z['ice'][q];m=b-a;x,y=Z['x'][q],Z['y'][q]
    see=Z['ok'][q]*np.where(Z['gar'][q],0,1)*np.choose(np.minimum(ice,2),[1.,.40,.22])
    see=see*np.clip((m-np.arange(m))/3,0,1)*(np.clip((np.arange(m)+1)/8,0,1) if k==2 else 1)
    if see.max()<.05:continue
    i=np.minimum(np.arange(0,m+STEP-1,STEP),m-1);R=np.clip(Z['rx'][q][i],0,.0125);f=np.clip(np.where(R>0,Z['ry'][q][i]*2.5/np.maximum(Z['rx'][q][i],1e-9),1),.3,2.6)
    A=np.zeros(len(i),[('x','<u2'),('y','<u2'),('r','u1'),('f','u1'),('a','u1'),('d','u1')]);A['x'],A['y']=np.clip(x[i],0,1)*65535+.5,np.clip(y[i],0,1)*65535+.5
    # the top bit: seen elsewhere from the next one on, through another face of the ice
    A['r']=np.clip(R*20000,0,255);step_=np.abs(np.diff(x[i]))+2.5*np.abs(np.diff(y[i]));leap=np.r_[step_>.02+2.2*np.median(step_),False] if len(i)>1 else np.zeros(len(i),bool);leaps+=leap.sum();A['f']=np.clip(f*48,0,127).astype(int)+128*leap;A['a']=see[i]*255;A['d']=np.where(ice[i]>0,255,np.clip(Z['depth'][q][i]*100,0,200))
    out.append(struct.pack('<BBHHH',int(k),int(c),int(w),len(i),0)+A.tobytes());n+=1
d=struct.pack('<HHHH',n,STEP,START,0)+b''.join(out);open(site+'/rise.bin','wb').write(d);print(n,'paths',len(d),'bytes, leaps',leaps)
