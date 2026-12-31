"""python pools.py   the counter pictures for the page, from st/nF.npy and its bare twin"""
import os,glob,numpy as np
from PIL import Image
from ground import overlay
o='/home/user/work/counter'
for p in sorted(glob.glob('/home/user/work/st/n*_bare.npy')):
    n=os.path.basename(p)[:-9];f=float(n[1:]);a,_=overlay('st/'+n,f,1.35);h,w=a.shape[:2]
    pm=np.dstack([a[...,:3]*a[...,3:],a[...,3]]).astype(np.float32);k=3;c=[np.asarray(Image.fromarray(pm[...,i]).resize((w*k,h*k),Image.BICUBIC)) for i in range(4)]
    al=np.clip(c[3],0,1);im=np.dstack([np.clip(c[i]/np.maximum(al,1e-3),0,1) for i in range(3)]+[al]);Image.fromarray((im*255+.5).astype(np.uint8)).save(f'{o}/{round(f)}.webp',quality=82,method=6);print(round(f),im.shape,round(os.path.getsize(f'{o}/{round(f)}.webp')/1e3),'KB',round(float(al.max()),2))
