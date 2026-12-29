import numpy as np
from PIL import Image, ImageEnhance
def grade(src,out,br=.72,ct=1.06,sat=.9,warm=(1.04,1.0,.94),vig=.45,box=None):
    im=Image.open(src).convert('RGB')
    if box: im=im.crop(box)
    im=ImageEnhance.Brightness(im).enhance(br); im=ImageEnhance.Contrast(im).enhance(ct); im=ImageEnhance.Color(im).enhance(sat)
    a=np.asarray(im).astype(np.float32)*np.array(warm)
    H,W=a.shape[:2]; y,x=np.mgrid[0:H,0:W]; r=np.hypot((x-W/2)/(W/2),(y-H/2)/(H/2))
    a*= (1-vig*np.clip(r-0.35,0,1)**1.6)[...,None]
    Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(out,quality=95)
if __name__=='__main__':
    grade('/tmp/pc/6372911-L.jpg','/tmp/b46/laptop-graded.jpg',box=(1000,260,2900,1685))
