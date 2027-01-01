"""python pack_rise.py RISE.npz CALM.npy SITE   the moving bubbles of the last picture (rise.bin) and the picture under them (sharp/724.webp)"""
import sys,re,json,struct,numpy as np
from scipy.ndimage import gaussian_filter1d as G
calm=sys.argv[2];Z=np.load(sys.argv[1]);site=sys.argv[3];out=[];n=0;STEP=2
for j,(k,w,c) in enumerate(zip(Z['kind'],Z['wait'],Z['cycle'])):
    a,b=Z['at'][j],Z['at'][j+1];q=slice(a,b);see=Z['ok'][q]*np.where(Z['gar'][q],0,1)*np.where(Z['ice'][q],.27,1.);see=G(see.astype(float),1.3)
    m=b-a;see=see*np.clip((m-np.arange(m))/3,0,1)*(1 if k==0 else np.clip((np.arange(m)+1)/(3 if k==1 else 8),0,1))
    if see.max()<.05:continue
    i=np.minimum(np.arange(0,m+STEP-1,STEP),m-1);R=Z['rx'][q][i];f=np.clip(np.where(R>0,Z['ry'][q][i]*2.5/np.maximum(R,1e-9),1),.55,1.6)
    x=np.clip(Z['x'][q][i],0,1)*65535;y=np.clip(Z['y'][q][i],0,1)*65535;A=np.zeros(len(i),[('x','<u2'),('y','<u2'),('r','u1'),('f','u1'),('a','u1'),('d','u1')])
    A['x'],A['y']=x+.5,y+.5;A['r']=np.clip(R*12000,0,255);A['f']=f*128;A['a']=see[i]*255;A['d']=np.clip((Z['depth'][q]+.55*Z['ice'][q])[i]*100,0,255)
    out.append(struct.pack('<BBHHH',int(k),int(c),int(w),len(i),0)+A.tobytes());n+=1
d=struct.pack('<HH',n,STEP)+b''.join(out);open(site+'/rise.bin','wb').write(d);print(n,'paths',len(d),'bytes')
sys.argv=['x','/home/user/work/hi',site,'72']
import pack_fine as F
from PIL import Image
a=F.develop(calm);Image.fromarray(F.crisp(a)[F.M['skip'][724]*3//2:]).save(site+'/sharp/724.webp','WEBP',quality=78,method=6,use_sharp_yuv=True)
