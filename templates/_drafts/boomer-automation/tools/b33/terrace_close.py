"""B33: real laptop photo (Pexels 6372938) placed on a real Italian terrace (Pexels 34647374), Arancia on screen."""
import numpy as np, os
from PIL import Image, ImageFilter, ImageDraw
LAP='/tmp/beach/6372938-full.jpg'; BG='/tmp/beach/34647374-full.jpg'
SITE='/mnt/project-files/boomer-image-options/website-design/tpl-arancia.png'
OUT='/tmp/b33'; os.makedirs(OUT,exist_ok=True)
def coeffs(dst,src):
    A=[];B=[]
    for (x,y),(u,v) in zip(dst,src):
        A.append([x,y,1,0,0,0,-u*x,-u*y]);B.append(u)
        A.append([0,0,0,x,y,1,-v*x,-v*y]);B.append(v)
    return np.linalg.solve(np.array(A,float),np.array(B,float)).tolist()
lap=Image.open(LAP).convert('RGB'); LW,LH=lap.size
site=Image.open(SITE).convert('RGB'); sw,sh=site.size
screen=[(1200,440),(2050,460),(1940,1090),(1070,980)]
c=coeffs(screen,[(0,0),(sw,0),(sw,sh),(0,sh)])
warp=site.transform((LW,LH),Image.PERSPECTIVE,c,Image.BICUBIC)
m=Image.new('L',(sw,sh),255).transform((LW,LH),Image.PERSPECTIVE,c,Image.BILINEAR).filter(ImageFilter.GaussianBlur(1))
w=np.asarray(warp).astype(np.float32)*0.93+6
lap.paste(Image.fromarray(np.clip(w,0,255).astype(np.uint8)),(0,0),m)
poly=[(1194,404),(2076,424),(1972,1096),(1956,1152),(1618,1334),(1558,1330),(594,1174),(582,1144),(818,1030),(1052,992)]
mask=Image.new('L',(LW,LH),0); ImageDraw.Draw(mask).polygon(poly,fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(2.2))
x0,y0,x1,y1=580,400,2080,1340
lap=lap.crop((x0,y0,x1,y1)); mask=mask.crop((x0,y0,x1,y1))
# daylight grade for the laptop: brighter, warmer, more contrast
a=np.asarray(lap).astype(np.float32)
a=(a-128)*1.12+128+18; a[...,0]*=1.05; a[...,1]*=1.01; a[...,2]*=0.94
lap=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
s=0.38; nw,nh=int(lap.width*s),int(lap.height*s)
lapU,maskU=lap,mask
bg=Image.open(BG).convert('RGB')
# B33b: close crop so the screen is the focus; background softened like a shallow-focus lens
CX0,CY0,CX1,CY1=1000,1880,2200,2480; Z=2
bgc=bg.crop((CX0,CY0,CX1,CY1)).resize(((CX1-CX0)*Z,(CY1-CY0)*Z),Image.LANCZOS)
yy=np.linspace(0,1,bgc.height)[:,None]
blur=bgc.filter(ImageFilter.GaussianBlur(9))
wgt=np.clip((0.62-yy)/0.25,0,1)[...,None]   # top (sea, town, plant) blurred, table front stays sharper
bgc=Image.fromarray((np.asarray(bgc).astype(np.float32)*(1-wgt)+np.asarray(blur).astype(np.float32)*wgt).astype(np.uint8))
S=s*Z; lapL=Image.open(LAP)  # unused
lapZ=lapU.resize((int(lapU.width*S),int(lapU.height*S)),Image.LANCZOS); maskZ=maskU.resize(lapZ.size,Image.LANCZOS)
ox,oy=(1330-CX0)*Z,(1969-CY0)*Z
sh_=Image.new('L',bgc.size,0); d=ImageDraw.Draw(sh_)
base=[(ox+int((p[0]-x0)*S)+18,oy+int((p[1]-y0)*S)+14) for p in [(582,1144),(1618,1334),(1956,1152),(1052,992)]]
d.polygon(base,fill=160); sh_=sh_.filter(ImageFilter.GaussianBlur(26))
b=np.asarray(bgc).astype(np.float32); k=np.asarray(sh_).astype(np.float32)[...,None]/255
bgc=Image.fromarray(np.clip(b*(1-0.55*k),0,255).astype(np.uint8))
bgc.paste(lapZ,(ox,oy),maskZ)
bgc.save(f'{OUT}/terrace-arancia-close.jpg',quality=90)
print(bgc.size)
