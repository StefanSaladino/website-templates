"""B47 Process hero: two coffees on a dark café table (Pexels 36964585) with our first-chat notes card for Dot + Crumb."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance
LION='../../media/brand-mark.png'
import os
if not os.path.exists(LION): LION='../../media/brand-mark.png'
src=Image.open('/tmp/pc/36964585-L.jpg').convert('RGB')
a=np.asarray(src).astype(np.float32)
H=2000
# paint out the QR stand at bottom-left with the dark table around it
def patch(x0,y0,x1,y1,dx,dy,feather=40):
    global a
    m=np.zeros(a.shape[:2],np.float32); m[y0:y1,x0:x1]=1
    m=np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(feather))).astype(np.float32)/255
    sh=np.roll(np.roll(a,dy,0),dx,1)
    a=a*(1-m[...,None])+sh*m[...,None]
patch(370,1480,880,2000,0,-560)
# dim the napkin holder at the top right so the card leads
m=np.zeros(a.shape[:2],np.float32); m[0:560,1950:3000]=1
m=np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(90))).astype(np.float32)/255
a=a*(1-0.78*m[...,None])
src=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
# grade warm and a touch darker
src=ImageEnhance.Brightness(src).enhance(.82); src=ImageEnhance.Color(src).enhance(.92)
s=np.asarray(src).astype(np.float32)*np.array([1.05,1.0,.9])
src=Image.fromarray(np.clip(s,0,255).astype(np.uint8))
# notes card
F=lambda n,w='Regular': ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf',n)
CW,CH=1040,640
card=Image.new('RGBA',(CW,CH),(0,0,0,0)); d=ImageDraw.Draw(card)
d.rounded_rectangle([0,0,CW-1,CH-1],radius=26,fill=(14,21,30,255),outline=(173,141,85,255),width=3)
lion=Image.open(LION).convert('RGBA').resize((64,64)); card.alpha_composite(lion,(52,46))
d.text((132,58),'BOOMER AUTOMATION',font=F(26,'SemiBold'),fill=(212,185,131))
d.text((52,148),'First chat: Dot + Crumb',font=F(58,'SemiBold'),fill=(244,241,233))
d.line([(52,240),(CW-52,240)],fill=(173,141,85,140),width=2)
for i,t in enumerate(['Orders arrive by DM and get lost','Wants cake requests online','Pickup Thursday to Saturday']):
    y=290+i*96
    d.ellipse([56,y+16,72,y+32],fill=(212,185,131))
    d.text((100,y),t,font=F(42),fill=(222,216,204))
# place card: slight rotation, slight perspective (camera looks down at a small angle, so far edge a bit narrower)
card=card.rotate(-7,resample=Image.BICUBIC,expand=True)
cw,ch=card.size
def coeffs(dst,srcp):
    A=[];B=[]
    for (x,y),(u,v) in zip(dst,srcp):
        A.append([x,y,1,0,0,0,-u*x,-u*y]);B.append(u); A.append([0,0,0,x,y,1,-v*x,-v*y]);B.append(v)
    return np.linalg.solve(np.array(A,float),np.array(B,float)).tolist()
k=0.06
dst=[(cw*k,0),(cw*(1-k),0),(cw,ch),(0,ch)]
card=card.transform((cw,ch),Image.PERSPECTIVE,coeffs(dst,[(0,0),(cw,0),(cw,ch),(0,ch)]),Image.BICUBIC)
card=card.resize((int(cw*.86),int(ch*.86)),Image.LANCZOS)
cw,ch=card.size
# lighting: warm overhead pool, darker toward the bottom-left, soft focus to match the table
c=np.asarray(card).astype(np.float32)
yy,xx=np.mgrid[0:ch,0:cw]; g=1.04-0.22*((yy/ch)*0.6+(1-xx/cw)*0.4)
c[...,:3]*=g[...,None]*np.array([1.03,1.0,.94])
card=Image.fromarray(np.clip(c,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
px,py=1020,120
shadow=Image.new('L',src.size,0); sm=card.split()[3].point(lambda v:200 if v>10 else 0)
shadow.paste(sm,(px+22,py+30)); shadow=shadow.filter(ImageFilter.GaussianBlur(26))
base=src.convert('RGBA'); dark=Image.new('RGBA',src.size,(0,0,0,255))
base=Image.composite(dark,base,shadow.point(lambda v:int(v*.75)))
base.alpha_composite(card,(px,py))
src=base.convert('RGB')
# wide 2:1 canvas: dark table extended to the left under the text
W=4000; canvas=Image.new('RGB',(W,H),(10,9,8))
crop=src.crop((200,0,3000,2000)); ox=900
canvas.paste(crop,(ox,0))
m=np.zeros((H,W),np.float32); m[:,ox:]=1
x=np.arange(W); ramp=np.clip((x-ox)/700,0,1)*np.clip((ox+2800-x)/360,0,1); m=m*ramp[None,:]
cv=np.asarray(canvas).astype(np.float32); bg=np.full_like(cv,0); bg[...]=np.array([12,11,10])
out=bg*(1-m[...,None])+cv*m[...,None]
# gentle vignette
yy,xx=np.mgrid[0:H,0:W]; r=np.hypot((xx-2700)/2200,(yy-900)/1300); out*=(1-0.35*np.clip(r-0.6,0,1))[...,None]
Image.fromarray(np.clip(out,0,255).astype(np.uint8)).save('/tmp/b47/process-hero.jpg',quality=94)
src.save('/tmp/b47/process-scene.jpg',quality=94)
print('ok')
