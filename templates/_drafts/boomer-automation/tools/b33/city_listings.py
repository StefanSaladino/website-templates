"""B35: Search & AI image. Real Toronto aerial at dusk (Pexels) with invented local listing cards over buildings.
Cards use the Boomer navy/ink + gold style, no search-engine logo or UI. Business names are the fictional brands
from this template library."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
import numpy as np
SS=2
F='/usr/share/fonts/opentype/inter/'
def font(w,s): return ImageFont.truetype(F+{'sb':'Inter-SemiBold.otf','md':'Inter-Medium.otf','rg':'Inter-Regular.otf','bd':'InterDisplay-Bold.otf'}[w],s*SS)
INK=(8,11,14); GOLD=(217,154,29); METAL=(203,165,104); PAPER=(244,241,233); MUTED=(185,180,169); GREEN=(132,204,150)
base=Image.open('/tmp/city/base.jpg').convert('RGB')
# grade: a touch darker and warmer in the lights, so the cards read
a=np.asarray(base).astype(np.float32)/255
a=a**1.08; a[...,0]*=1.03; a[...,2]*=0.97
base=Image.fromarray(np.clip(a*255,0,255).astype(np.uint8))
W,H=base.size
SERIF='/usr/share/fonts/truetype/crosextra/Caladea-Regular.ttf'
SERIFI='/usr/share/fonts/truetype/crosextra/Caladea-Italic.ttf'
def logo(d,name,x,y,s):
    def T(t,f,c,dx,dy,anchor='mm'): d.text((x+s*dx,y+s*dy),t,font=f,fill=c,anchor=anchor)
    R=int(s*0.16)
    if name.startswith('Sticazzi'):
        d.rounded_rectangle((x,y,x+s,y+s),R,fill=(38,22,14,255))
        T('STICAZZI',font('bd',int(s/SS*0.2)),PAPER,.5,.46); T('C O F F E E',font('sb',int(s/SS*0.085)),(232,196,150),.5,.64)
    elif name.startswith('Sera'):
        d.rounded_rectangle((x,y,x+s,y+s),R,fill=(34,12,12,255))
        T('Sera',ImageFont.truetype(SERIFI,int(s*0.36)),PAPER,.46,.5); d.line((x+s*.74,y+s*.64,x+s*.84,y+s*.34),fill=(206,58,48),width=max(2,int(s*0.035)))
    elif name.startswith('Current'):
        d.rounded_rectangle((x,y,x+s,y+s),R,fill=(14,48,40,255))
        T('CURRENT',font('bd',int(s/SS*0.17)),PAPER,.5,.42)
        for k,c in enumerate([(108,170,170),(70,130,135)]):
            pts=[(x+s*(0.14+i*0.018),y+s*(0.62+k*0.08)+s*0.035*np.sin(i*0.42+k)) for i in range(41)]
            d.line(pts,fill=c,width=max(2,int(s*0.03)))
    else:
        d.rounded_rectangle((x,y,x+s,y+s),R,fill=(251,239,234,255))
        T('Dot',ImageFont.truetype(SERIF,int(s*0.3)),(110,44,64),.5,.36); d.ellipse((x+s*.45,y+s*.52,x+s*.55,y+s*.62),fill=(222,140,160))
        T('Crumb',ImageFont.truetype(SERIF,int(s*0.24)),(110,44,64),.5,.76)
L=[  # name, initial, rating, count, kind, status, anchor(x,y), card centre x, top result
 ('Sticazzi Coffee','S','4.9','318','Café','Open now',(1440,805),1440,True),
 ('Sera Supper Club','S','4.8','204','Restaurant','Reserve tonight',(462,880),520,False),
 ('Current Lakehouse Realty','C','4.7','96','Real estate','Open now',(2180,672),2190,False),
 ('Dot + Crumb','D','4.9','147','Bakery','Open until 6 PM',(1282,1385),1282,False),
]
ov=Image.new('RGBA',(W*SS,H*SS),(0,0,0,0)); d=ImageDraw.Draw(ov)
sh=Image.new('RGBA',(W*SS,H*SS),(0,0,0,0)); ds=ImageDraw.Draw(sh)
CW,CH,R=640,190,24
for name,ini,rt,cnt,kind,st,(ax,ay),cx,top in L:
    ax*=SS;ay*=SS;cx*=SS; cw,ch=CW*SS,CH*SS
    bottom=ay-80*SS; topy=bottom-ch; x0=cx-cw//2
    # rooftop glow + dot
    for r,al in [(46,28),(30,48),(16,90)]:
        d.ellipse((ax-r*SS,ay-r*SS*0.55,ax+r*SS,ay+r*SS*0.55),fill=GOLD+(al,))
    d.ellipse((ax-7*SS,ay-7*SS,ax+7*SS,ay+7*SS),fill=GOLD+(255,),outline=INK+(255,),width=2*SS)
    # stem
    d.line((ax,ay-8*SS,ax,bottom+14*SS),fill=METAL+(220,),width=3*SS)
    # shadow
    ds.rounded_rectangle((x0+6*SS,topy+14*SS,x0+cw+6*SS,bottom+14*SS),R*SS,fill=(0,0,0,170))
    # card
    d.rounded_rectangle((x0,topy,x0+cw,bottom),R*SS,fill=INK+(232,),outline=(GOLD+(255,)) if top else (METAL+(120,)),width=(3 if top else 2)*SS)
    d.polygon([(ax-14*SS,bottom-1),(ax+14*SS,bottom-1),(ax,bottom+16*SS)],fill=INK+(232,))
    if top:
        d.line((ax-14*SS,bottom+1*SS,ax,bottom+16*SS),fill=GOLD+(255,),width=3*SS); d.line((ax+14*SS,bottom+1*SS,ax,bottom+16*SS),fill=GOLD+(255,),width=3*SS)
        tf=font('sb',21); tw=d.textlength('TOP RESULT',font=tf)
        d.rounded_rectangle((x0+22*SS,topy-20*SS,x0+22*SS+tw+32*SS,topy+18*SS),19*SS,fill=GOLD+(255,))
        d.text((x0+38*SS,topy-1*SS),'TOP RESULT',font=tf,fill=INK,anchor='lm')
    # logo tile
    ix,iy=x0+28*SS,topy+29*SS; isz=132*SS
    logo(d,name,ix,iy,isz)
    tx=ix+isz+28*SS
    nf=font('sb',38 if len(name)<20 else 32)
    d.text((tx,topy+56*SS),name,font=nf,fill=PAPER,anchor='lm')
    sf=font('md',28); y2=topy+104*SS
    d.text((tx,y2),rt,font=sf,fill=PAPER,anchor='lm'); x=tx+d.textlength(rt,font=sf)+10*SS
    d.text((x,y2),'★★★★★',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',27*SS),fill=GOLD,anchor='lm')
    x+=d.textlength('★★★★★',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',27*SS))+12*SS
    d.text((x,y2),f'({cnt})',font=font('rg',27),fill=MUTED,anchor='lm')
    y3=topy+146*SS; rf=font('rg',27)
    d.text((tx,y3),kind+'  ·  ',font=rf,fill=MUTED,anchor='lm'); x=tx+d.textlength(kind+'  ·  ',font=rf)
    d.text((x,y3),st,font=font('md',27),fill=GREEN if st.startswith('Open') else GOLD,anchor='lm')
sh=sh.filter(ImageFilter.GaussianBlur(14*SS)).resize((W,H),Image.LANCZOS)
ov=ov.resize((W,H),Image.LANCZOS)
out=base.convert('RGBA'); out.alpha_composite(sh); out.alpha_composite(ov); out=out.convert('RGB')
out=out.crop((0,230,W,230+H//2+456))  # 2738 x ~1368, about 2:1
out=out.resize((2400,1200),Image.LANCZOS)
out.save('/tmp/city/city-listings.jpg',quality=90); print(out.size)
