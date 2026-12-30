import sys, numpy as np
sys.path.insert(0,'/home/user/website-templates/templates/_drafts/boomer-automation/tools/b33')
from phone_screens import coeffs, screen_region
from PIL import Image, ImageFilter, ImageEnhance
from scipy import ndimage
def place(photo, shot, out, thr=200, sat=38, grow=1.0, q=None, glow=0.93, detect=None, quad_mask=False):
    im=Image.open(photo).convert('RGB'); W,H=im.size
    reg,q0=screen_region(Image.open(detect).convert('RGB') if detect else im,thr,sat)
    if q is None:
        c=np.mean(q0,0); q=[tuple(c+(np.array(p)-c)*grow) for p in q0]
    site=Image.open(shot).convert('RGB'); sw,sh=site.size
    wq=np.hypot(*(np.array(q[1])-q[0])); hq=np.hypot(*(np.array(q[3])-q[0])); tgt=wq/hq
    if sw/sh>tgt: nw=int(sh*tgt); site=site.crop((0,0,nw,sh))
    else: site=site.crop((0,0,sw,int(sw/tgt)))
    sw,sh=site.size
    cf=coeffs(q,[(0,0),(sw,0),(sw,sh),(0,sh)])
    warp=site.transform((W,H),Image.PERSPECTIVE,cf,Image.BICUBIC)
    m=Image.fromarray((ndimage.binary_dilation(reg,iterations=3)*255).astype(np.uint8))
    if quad_mask:
        from PIL import ImageDraw
        m=Image.new('L',(W,H),0)
        ImageDraw.Draw(m).polygon([tuple(p) for p in q],fill=255)
    m=m.filter(ImageFilter.GaussianBlur(1.0))
    w=np.asarray(warp).astype(np.float32)*glow+5
    im.paste(Image.fromarray(np.clip(w,0,255).astype(np.uint8)),(0,0),m)
    im.save(out,quality=92); print([tuple(int(v) for v in p) for p in q]); return im
if __name__=='__main__':
    place('/tmp/pc/6372911-L.jpg','/tmp/b46/screen-split.png','/tmp/b46/design-raw.jpg',thr=200)
