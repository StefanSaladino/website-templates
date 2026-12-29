import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
src=Image.open('/mnt/project-files/screenshots/page-2026-12-29T20-43-30-624Z.png').convert('RGB')
a=np.asarray(src)
a=np.concatenate([a[30:101],a[141:]])[:780,:1316]
real=Image.fromarray(a); W,H=real.size
S=3  # supersample
wf=Image.new('RGB',(W*S,H*S),(14,20,28)); d=ImageDraw.Draw(wf)
G=(201,164,92); G2=(120,100,62); L=3*S
def box(x0,y0,x1,y1,r=0,w=L,c=G): d.rounded_rectangle([x0*S,y0*S,x1*S,y1*S],radius=r*S,outline=c,width=w)
def bar(x0,y0,x1,h,c=G2): d.rounded_rectangle([x0*S,y0*S,x1*S,(y0+h)*S],radius=h*S//2,fill=c)
# faint grid like a sketch board
for x in range(0,W,40): d.line([(x*S,0),(x*S,H*S)],fill=(22,30,40),width=S)
for y in range(0,H,40): d.line([(0,y*S),(W*S,y*S)],fill=(22,30,40),width=S)
# header (right part)
bar(533,30,603,8); bar(631,30,713,8); bar(741,30,784,8); box(1132,15,1266,56,21)
d.line([(0,71*S),(W*S,71*S)],fill=G2,width=2*S)
for i in range(0,8):
    x=i*165
    if i%2==0: box(x+4,76,x+160,152,0,2*S,G2)
d.line([(0,157*S),(W*S,157*S)],fill=G2,width=2*S)
# card + arch image placeholder
d.arc([886*S,206*S,1250*S,570*S],180,360,fill=G2,width=2*S); d.line([(887*S,388*S),(887*S,H*S)],fill=G2,width=2*S); d.line([(1249*S,388*S),(1249*S,H*S)],fill=G2,width=2*S)
x0,y0,x1,y1=915,228,1222,774
r=(x1-x0)/2
d.arc([x0*S,y0*S,x1*S,(y0+2*r)*S],180,360,fill=G,width=L)
d.line([(x0*S+L//2,(y0+r)*S),(x0*S+L//2,(y1-14)*S)],fill=G,width=L)
d.line([(x1*S-L//2,(y0+r)*S),(x1*S-L//2,(y1-14)*S)],fill=G,width=L)
d.line([((x0+14)*S,y1*S-L//2),((x1-14)*S,y1*S-L//2)],fill=G,width=L)
d.arc([x0*S,(y1-28)*S,(x0+28)*S,y1*S],90,180,fill=G,width=L)
d.arc([(x1-28)*S,(y1-28)*S,x1*S,y1*S],0,90,fill=G,width=L)
d.line([(x0*S+30*S,y0*S+120*S),(x1*S-30*S,y1*S-30*S)],fill=G2,width=2*S)
d.line([(x1*S-30*S,y0*S+120*S),(x0*S+30*S,y1*S-30*S)],fill=G2,width=2*S)
box(986,176,1151,214,19,2*S)
wf=wf.resize((W,H),Image.LANCZOS)
split=724
m=np.zeros((H,W),np.float32); m[:,split:]=1
mimg=Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))
out=Image.composite(wf,real,mimg)
dd=ImageDraw.Draw(out); dd.line([(split,0),(split,H)],fill=(212,185,131),width=3)
out.save('screen-split.png'); print(out.size)
