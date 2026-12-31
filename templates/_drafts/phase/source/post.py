"""EXR to the picture the page shows: straight alpha, soft shoulder."""
import os;os.environ["OPENCV_IO_ENABLE_OPENEXR"]="1"
import sys,numpy as np
from PIL import Image
def develop(path):
    a=np.load(path).astype(np.float64)
    c=np.maximum(np.nan_to_num(a[...,:3]),0);al=np.clip(a[...,3],0,1)
    # the see-through amount keeps some sampling noise: smooth it wherever the picture itself is smooth
    from scipy.ndimage import gaussian_filter as G,maximum_filter as MX
    k=im_scale=a.shape[1]/448;lum=c.mean(-1);gr=np.hypot(*np.gradient(G(lum,.6)))*k;ga=np.hypot(*np.gradient(G(al,2.*k)))*k
    w=np.exp(-(MX(gr,5)/.035)**2)*np.exp(-(ga/.03)**2);w=G(w,1.);al=al*(1-w)+G(al,2.2*k)*w
    c=np.where(c>.7,.7+.3*(1-np.exp(-(c-.7)/.3)),c) # premultiplied, highlights roll off
    al=np.maximum(al,c.max(-1));al=np.where(al<.004,0,al)
    s=c/np.maximum(al,1e-6)[...,None]
    s=np.where(s<=.0031308,s*12.92,1.055*np.clip(s,1e-9,None)**(1/2.4)-.055)
    return np.dstack([np.clip(s,0,1),al])
def over(path,f):
    """Puts a developed frame on its set, for looking at."""
    import sys;sys.path.insert(0,'/home/user/work/kit')
    from post_set import setcrop
    im=develop(path);h,w=im.shape[:2];B=setcrop(f,w,h);al=im[...,3:]
    return Image.fromarray((255*np.clip(im[...,:3]*al+B*(1-al),0,1)+.5).astype(np.uint8))
