"""B34: put template mobile screens onto real phone photos with blank screens (Pexels)."""
import numpy as np, os, sys
from PIL import Image, ImageFilter
from scipy import ndimage
S='/mnt/project-files/screenshots/'
OUT='/tmp/b34'; os.makedirs(OUT,exist_ok=True)
def coeffs(dst,src):
    A=[];B=[]
    for (x,y),(u,v) in zip(dst,src):
        A.append([x,y,1,0,0,0,-u*x,-u*y]);B.append(u)
        A.append([0,0,0,x,y,1,-v*x,-v*y]);B.append(v)
    return np.linalg.solve(np.array(A,float),np.array(B,float)).tolist()
def screen_region(im,thr,sat=38):
    a=np.asarray(im).astype(np.float32)
    mx=a.max(2); mn=a.min(2)
    m=(mn>thr)&((mx-mn)<sat)
    m=ndimage.binary_opening(m,iterations=2)
    lab,n=ndimage.label(m)
    sizes=ndimage.sum(m,lab,range(1,n+1)); k=1+int(np.argmax(sizes))
    reg=ndimage.binary_fill_holes(lab==k)
    # grow to the whole screen: everything brighter than the black bezel that is connected to the first guess
    cy,cx=[int(v) for v in ndimage.center_of_mass(reg)]
    lum=a.mean(2); m2=ndimage.binary_opening(lum>105,iterations=1)
    lab2,_=ndimage.label(m2); reg2=ndimage.binary_fill_holes(lab2==lab2[cy,cx])
    if reg2.sum()<reg.sum()*2.2: reg=reg2
    reg=ndimage.binary_erosion(reg,iterations=1)
    ys,xs=np.nonzero(reg)
    s=xs+ys; d=xs-ys
    tl=(xs[s.argmin()],ys[s.argmin()]); br=(xs[s.argmax()],ys[s.argmax()])
    tr=(xs[d.argmax()],ys[d.argmax()]); bl=(xs[d.argmin()],ys[d.argmin()])
    return reg,[tl,tr,br,bl]
def build(photo,shot,name,thr=200,strip=None,grow=1.0,sat=38):
    im=Image.open(photo).convert('RGB'); W,H=im.size
    reg,q=screen_region(im,thr,sat)
    # corners from extreme points sit on rounded corners: push them slightly outward from the centre
    c=np.mean(q,0); q=[tuple(c+(np.array(p)-c)*1.075*grow) for p in q]
    site=Image.open(shot).convert('RGB')
    if strip:  # remove a band of rows (e.g. a disclaimer bar) and close the gap
        a=np.asarray(site); a=np.concatenate([a[:strip[0]],a[strip[1]:]]); site=Image.fromarray(a)
    sw,sh=site.size
    # keep the screen's aspect: crop the capture to the screen quad's aspect
    wq=np.hypot(*(np.array(q[1])-q[0])); hq=np.hypot(*(np.array(q[3])-q[0]))
    tgt=wq/hq
    if sw/sh>tgt:
        keep=max(int(sh*tgt),int(sw*0.95)); site=site.crop((0,0,keep,sh)).resize((int(sh*tgt),sh),Image.LANCZOS)
    else: nh=int(sw/tgt); site=site.crop((0,0,sw,nh))
    sw,sh=site.size
    cf=coeffs(q,[(0,0),(sw,0),(sw,sh),(0,sh)])
    warp=site.transform((W,H),Image.PERSPECTIVE,cf,Image.BICUBIC)
    m=Image.fromarray((ndimage.binary_dilation(reg,iterations=2)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
    w=np.asarray(warp).astype(np.float32)*0.95+6
    im.paste(Image.fromarray(np.clip(w,0,255).astype(np.uint8)),(0,0),m)
    im.save(f'{OUT}/{name}.jpg',quality=90); print(name,[tuple(map(int,p)) for p in q])
if __name__=='__main__':
    build('/tmp/ads/6279115-L.jpg',S+'page-2026-12-29T00-39-45-468Z.png','ads-sera-amber',thr=185,strip=(64,96))
    build('/tmp/ads/27413499-L.jpg',S+'page-2026-12-29T00-40-05-188Z.png','ads-offcut-warm',thr=185)
    build('/tmp/ads/27487608-L.jpg',S+'page-2026-12-29T00-40-13-641Z.png','ads-apex-green',thr=170,sat=60)
