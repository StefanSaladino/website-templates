import numpy as np
from PIL import Image
ENTER=[0,4,61,125,262,319,373];LAND=[0,22,79,151,287,343,403];CENT=[.674,.327,.646,.36,.648,.36,.672];HS=7.6
def setcrop(f,w,h):
    """The part of the set behind a full film frame (448 x 1120 shape)."""
    j=max(i for i in range(7) if f>=ENTER[i]);x=(f-ENTER[j])/max(1,LAND[j]-ENTER[j]);x=min(1,x);s=x*x*(3-2*x) if j else 1
    ppu=w/2.8;S=int(HS*ppu);foot=int(6.40*ppu) # y of the foot on the film
    def one(i):
        im=Image.open(f'/home/user/website-templates/templates/_drafts/phase/sets/{i}.webp').convert('RGB');W=int(S*1024/506);im=im.resize((W,S),Image.LANCZOS)
        x0=int(CENT[i]*W-w/2);y0=int(.872*S-foot);o=im.crop((x0,y0,x0+w,y0+h));a=np.asarray(o,float)/255
        if y0<0:a[:-y0]=a[-y0]
        return a
    A=one(j)
    if s<1:P=one(j-1);k=int(s*S);A=np.vstack([P[k:],A[:k]])[:h]
    return A
