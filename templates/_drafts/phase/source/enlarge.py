"""Enlarges a set photograph, twice each way: finds the sharper picture that would give this one when made small again, keeps contours clean, and puts fine grain back.
python enlarge.py IN OUT [sharp] [grain]"""
import sys,numpy as np,cv2
from PIL import Image
def up(y,S=2,blur=.45,lam=.0011,n=120):
    H,W=y.shape;s=blur*S
    # shrink = blur and take every second dot; grow = its mirror image
    k=cv2.getGaussianKernel(int(6*s)|1,s)
    A=lambda x:cv2.resize(cv2.sepFilter2D(x,-1,k,k,borderType=cv2.BORDER_REFLECT),(W,H),interpolation=cv2.INTER_AREA)
    AT=lambda r:cv2.sepFilter2D(np.repeat(np.repeat(r,S,0),S,1)/S**2,-1,k,k,borderType=cv2.BORDER_REFLECT)
    x=cv2.resize(y,(W*S,H*S),interpolation=cv2.INTER_CUBIC);x0=x.copy();z=x.copy();t=1.;L=.28;px=np.zeros_like(x);py=np.zeros_like(x)
    def prox(v,w):
        # total variation with a soft corner (Huber), a few dual steps, warm started
        nonlocal px,py
        for _ in range(6):
            d=np.diff(px,axis=1,prepend=0)+np.diff(py,axis=0,prepend=0);q=v+w*d
            gx=np.diff(q,axis=1,append=q[:,-1:]);gy=np.diff(q,axis=0,append=q[-1:]);px=(px+gx/(8*w));py=(py+gy/(8*w));px/=1.012;py/=1.012;m=np.maximum(1,np.hypot(px,py));px/=m;py/=m
        return v+w*(np.diff(px,axis=1,prepend=0)+np.diff(py,axis=0,prepend=0))
    for i in range(n):
        xn=prox(z-AT(A(z)-y)/L*1.,lam/L);tn=(1+(1+4*t*t)**.5)/2;z=xn+(t-1)/tn*(xn-x);x,t=xn,tn
    return x,x0
def enlarge(path,share=.8,grain=.010,S=2,seed=7,**o):
    im=Image.open(path).convert('YCbCr');a=np.asarray(im).astype(np.float32)/255;h,w=a.shape[:2];Y,Y0=up(a[...,0],S,**o)
    Y=Y0+(Y-Y0)*share;g=np.random.default_rng(seed).normal(size=Y.shape).astype(np.float32);g=cv2.GaussianBlur(g,(0,0),.7);g/=g.std();Y=Y+g*grain*(.12+1.5*np.sqrt(np.clip(Y*(1-Y),0,1)))
    C=[cv2.resize(a[...,k],(w*S,h*S),interpolation=cv2.INTER_CUBIC) for k in(1,2)]
    return Image.fromarray((np.clip(np.stack([Y,*C],-1),0,1)*255+.5).astype(np.uint8),'YCbCr').convert('RGB')
if __name__=='__main__':
    enlarge(sys.argv[1],*(float(x) for x in sys.argv[3:])).save(sys.argv[2],'WEBP',quality=90,method=6,use_sharp_yuv=True)
