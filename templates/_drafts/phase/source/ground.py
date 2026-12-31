"""Turns the two counter renders (with and without the drink) into one see-through picture for the page."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
from post_set import *
def enc(c):c=np.clip(c,0,None);return np.where(c<.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
def lin(a):return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
Y0,Y1=.60,.97 # part of the shifted frame that was rendered, from the top
def overlay(name,f,strength=1.):
    a,b=[np.load(f'/home/user/work/{name}{s}.npy')[...,:3].astype(float) for s in('','_bare')];h,w=a.shape[:2]
    ppu=w/5.6;j=max(i for i in range(7) if f>=ENTER[i]);b=gf(b,(3,3,0));T=np.clip(a/np.maximum(b,1e-4),0,6)
    top=5.62-Y0*7 # model height of the first row
    S=int(HS*ppu);im=Image.open(f'/home/user/website-templates/templates/_drafts/phase/sets/{j}.webp').convert('RGB');W=int(S*1024/506);im=np.asarray(im.resize((W,S),Image.LANCZOS),float)/255
    x0=int(CENT[j]*W-w/2);y0=int(.872*S-top*ppu);xs=np.clip(np.arange(w)+x0,0,W-1);ys=np.clip(np.arange(h)+y0,0,S-1);B=lin(im[ys][:,xs]);B=gf(B,(14,40,0),mode='nearest')
    # nothing above the counter, and a soft end to every side
    yy=top-np.arange(h)/ppu;xx=(np.arange(w)-w/2)/ppu
    def s(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
    m=(s(-1.0,-.72,yy)*s(.36,.22,yy))[:,None]*(s(-2.7,-1.9,xx)*s(2.75,1.9,xx))[None]
    T=1+(T-1)*(m*strength)[...,None];R=enc(np.minimum(B*T,1.));Bs=enc(B)
    al=np.where(R<Bs,1-R/np.maximum(Bs,1e-3),(R-Bs)/np.maximum(1-Bs,1e-3)).max(-1);al=np.clip(al,0,1);al=np.where(al<.006,0,al)
    C=np.clip((R-Bs*(1-al[...,None]))/np.maximum(al,1e-3)[...,None],0,1);return np.dstack([C,al]),top
def scene_picture(film,f,ground=None,gf_=None,wide=1.9,hi=1.):
    """Whole look: set, counter light, glass. Returns an image `wide` units half-width around the glass."""
    from post import develop
    G=develop(film);h,w=G.shape[:2];ppu=w/2.8;Wd=int(2*wide*ppu);j=max(i for i in range(7) if f>=ENTER[i])
    B=setcrop_wide(f,Wd,h,ppu)
    def put(P,x,y):
        ph,pw=P.shape[:2];x0,y0=max(x,0),max(y,0);x1,y1=min(x+pw,Wd),min(y+ph,h);Q=P[y0-y:y1-y,x0-x:x1-x];a=Q[...,3:];B[y0:y1,x0:x1]=Q[...,:3]*a+B[y0:y1,x0:x1]*(1-a)
    if ground is not None:
        O,top=overlay(ground,gf_ or f);k=ppu/(O.shape[1]/5.6);P=Image.fromarray((O*255).astype(np.uint8),'RGBA') if 0 else None
        pm=np.dstack([O[...,:3]*O[...,3:],O[...,3]]);oh,ow=int(O.shape[0]*k),int(O.shape[1]*k);import cv2;pm=cv2.resize(pm,(ow,oh),interpolation=cv2.INTER_CUBIC);al=np.clip(pm[...,3:],0,1);O=np.dstack([pm[...,:3]/np.maximum(al,1e-4),al]);O=np.clip(O,0,1)
        put(O,Wd//2-ow//2,int((6.62-top)*ppu))
    put(G,Wd//2-w//2,0);return Image.fromarray((np.clip(B,0,1)*255+.5).astype(np.uint8))
def setcrop_wide(f,w,h,ppu):
    j=max(i for i in range(7) if f>=ENTER[i]);S=int(HS*ppu);foot=int(6.40*ppu)
    im=Image.open(f'/home/user/website-templates/templates/_drafts/phase/sets/{j}.webp').convert('RGB');W=int(S*1024/506);a=np.asarray(im.resize((W,S),Image.LANCZOS),float)/255
    ys=np.clip(np.arange(h)+int(.872*S-foot),0,S-1);xs=np.clip(np.arange(w)+int(CENT[j]*W-w/2),0,W-1);return a[ys][:,xs].copy()
