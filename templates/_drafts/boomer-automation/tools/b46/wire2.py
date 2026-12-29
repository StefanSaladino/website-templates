"""Dot + Crumb homepage captures for the Process page: finished, and half built (right side as a navy/gold wireframe)."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SHOT='/mnt/project-files/screenshots/page-2026-12-29T20-51-02-698Z.png'
src=np.asarray(Image.open(SHOT).convert('RGB'))
a=np.concatenate([src[32:110],src[154:]])          # drop the two preview notice bars
a=a.copy()
# paint the intro paragraph out with the page's own dot pattern (period 68px), taken from the clear band beside the heading
for x in range(30,660):
    sx=624+((x-624)%136)
    a[742:812,x]=a[742:812,sx]
a=a[:790,0:1264]                                    # full width so the page's own right margin shows; 16:10
real=Image.fromarray(a); W,H=real.size; real.save('/tmp/b46/screen-finished.png')
OX=0
S=3
wf=Image.new('RGB',(W*S,H*S),(14,20,28)); d=ImageDraw.Draw(wf)
G=(201,164,92); G2=(120,100,62); L=3*S
def P(x,y): return ((x+OX)*S,y*S)
def box(x0,y0,x1,y1,r=0,w=L,c=G): d.rounded_rectangle([*P(x0,y0),*P(x1,y1)],radius=r*S,outline=c,width=w)
def bar(x0,y0,x1,h,c=G2): d.rounded_rectangle([*P(x0,y0),*P(x1,y0+h)],radius=h*S//2,fill=c)
for x in range(0,W,40): d.line([(x*S,0),(x*S,H*S)],fill=(22,30,40),width=S)
for y in range(0,H,40): d.line([(0,y*S),(W*S,y*S)],fill=(22,30,40),width=S)
bar(722,35,768,8); box(1066,16,1213,61,22)
d.line([(0,78*S),(W*S,78*S)],fill=G2,width=2*S)
for x0 in (632,948): box(x0+3,82,x0+155,168,0,2*S,G2)
d.line([(0,171*S),(W*S,171*S)],fill=G2,width=2*S)
# outer card and arch placeholder
d.arc([*P(808,224),*P(1200,616)],180,360,fill=G2,width=2*S)
d.line([P(809,420),P(809,H+5)],fill=G2,width=2*S); d.line([P(1199,420),P(1199,H+5)],fill=G2,width=2*S)
x0,y0,x1=838,248,1170; r=(x1-x0)/2
d.arc([*P(x0,y0),*P(x1,y0+2*r)],180,360,fill=G,width=L)
d.line([P(x0+1,y0+r),P(x0+1,H+5)],fill=G,width=L); d.line([P(x1-1,y0+r),P(x1-1,H+5)],fill=G,width=L)
d.line([P(x0+30,y0+110),P(x1-30,H+5)],fill=G2,width=2*S); d.line([P(x1-30,y0+110),P(x0+30,H+5)],fill=G2,width=2*S)
box(914,191,1093,232,20,2*S)
wf=wf.resize((W,H),Image.LANCZOS)
split=706+OX
m=np.zeros((H,W),np.float32); m[:,split:]=1
mimg=Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))
out=Image.composite(wf,real,mimg)
ImageDraw.Draw(out).line([(split,0),(split,H)],fill=(212,185,131),width=3)
out.save('/tmp/b46/screen-split.png'); print(W,H)
