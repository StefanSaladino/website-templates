"""B35: Search & AI second image. A generic search results panel (Boomer navy/ink + gold, no search-engine
branding) over a blurred real Toronto night photo (Pexels). Results are the fictional brands from this
template library, each carrying a 'Built by Boomer Automation' signature."""
import importlib.util, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
spec=importlib.util.spec_from_file_location('c','/home/user/render/b35/city_listings.py')
src=open('/home/user/render/b35/city_listings.py').read().split("base=Image.open")[0]
src2=open('/home/user/render/b35/city_listings.py').read()
logo_src=src2[src2.index("SERIF="):src2.index("L=[")]
g={}; exec(src+logo_src,g)
SS=g['SS']; font=g['font']; logo=g['logo']; INK,GOLD,METAL,PAPER,MUTED,GREEN=g['INK'],g['GOLD'],g['METAL'],g['PAPER'],g['MUTED'],g['GREEN']
W,H=2400,1200
bg=Image.open('/tmp/city/night.jpg').convert('RGB'); bw,bh=bg.size
bg=bg.crop((0,int(bh*0.5),bw,int(bh*0.5)+bw//2)).resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(14))
a=np.asarray(bg).astype(np.float32)*0.62; bg=Image.fromarray(a.clip(0,255).astype(np.uint8))
ov=Image.new('RGBA',(W*SS,H*SS),(0,0,0,0)); d=ImageDraw.Draw(ov)
sh=Image.new('RGBA',(W*SS,H*SS),(0,0,0,0)); ds=ImageDraw.Draw(sh)
P=lambda v:int(v*SS)
px0,py0,px1,py1=380,70,2020,1130
ds.rounded_rectangle((P(px0+10),P(py0+24),P(px1+10),P(py1+24)),P(30),fill=(0,0,0,190))
d.rounded_rectangle((P(px0),P(py0),P(px1),P(py1)),P(30),fill=(10,14,19,240),outline=METAL+(110,),width=P(2))
# search bar
sx0,sy0,sx1,sy1=px0+56,py0+48,px1-56,py0+138
d.rounded_rectangle((P(sx0),P(sy0),P(sx1),P(sy1)),P(45),fill=(22,27,33,255),outline=METAL+(150,),width=P(2))
cx,cy=sx0+52,(sy0+sy1)/2
d.ellipse((P(cx-15),P(cy-17),P(cx+11),P(cy+9)),outline=GOLD+(255,),width=P(4)); d.line((P(cx+7),P(cy+5),P(cx+20),P(cy+18)),fill=GOLD+(255,),width=P(5))
d.text((P(sx0+92),P(cy)),'best local spots near me',font=font('md',33),fill=PAPER,anchor='lm')
d.line((P(sx0+92+ d.textlength('best local spots near me',font=font('md',33))/SS+8),P(cy-20),P(sx0+92+d.textlength('best local spots near me',font=font('md',33))/SS+8),P(cy+20)),fill=GOLD+(255,),width=P(3))
# AI summary
ay0=sy1+40; ay1=ay0+150
d.rounded_rectangle((P(sx0),P(ay0),P(sx1),P(ay1)),P(18),fill=(217,154,29,22),outline=GOLD+(90,),width=P(2))
d.rectangle((P(sx0),P(ay0+18),P(sx0+6),P(ay1-18)),fill=GOLD+(255,))
d.text((P(sx0+34),P(ay0+34)),'AI SUMMARY',font=font('sb',21),fill=GOLD,anchor='lm')
d.text((P(sx0+34),P(ay0+78)),'Locals point to Sticazzi Coffee for espresso, Sera for a long dinner',font=font('rg',29),fill=PAPER,anchor='lm')
d.text((P(sx0+34),P(ay0+116)),'and Dot + Crumb for celebration cakes.',font=font('rg',29),fill=PAPER,anchor='lm')
mark=Image.open('/home/user/website-templates/templates/_drafts/boomer-automation/media/brand-mark.png').convert('RGBA')
R=[('Sticazzi Coffee','Sticazzi Coffee  ›  Roasts','Life’s complicated. Coffee isn’t.','Whole bean espresso and filter roasts, brewed in the city.','4.9','318'),
   ('Sera Supper Club','Sera  ›  Reservations','Dinner moves at a different speed here','A supper club for long dinners. Reserve a table for tonight.','4.8','204'),
   ('Dot + Crumb','Dot + Crumb  ›  Cakes','Something sweet, made especially for your table','Custom cakes and cookies for birthdays, showers and weddings.','4.9','147')]
y=ay1+44; rh=228
star=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',P(24))
for i,(nm,crumb,title,desc,rt,cnt) in enumerate(R):
    if i: d.line((P(sx0),P(y-22),P(sx1),P(y-22)),fill=(255,255,255,22),width=P(1))
    logo(d,nm,P(sx0),P(y+6),P(84))
    tx=sx0+112
    d.text((P(tx),P(y+24)),crumb,font=font('rg',25),fill=MUTED,anchor='lm')
    d.text((P(tx),P(y+70)),title,font=font('sb',38),fill=(236,196,120),anchor='lm')
    d.text((P(tx),P(y+116)),desc,font=font('rg',27),fill=(205,200,190),anchor='lm')
    d.text((P(tx),P(y+158)),rt,font=font('md',25),fill=PAPER,anchor='lm'); x=tx+d.textlength(rt,font=font('md',25))/SS+10
    d.text((P(x),P(y+158)),'★★★★★',font=star,fill=GOLD,anchor='lm'); x+=d.textlength('★★★★★',font=star)/SS+10
    d.text((P(x),P(y+158)),f'({cnt} reviews)',font=font('rg',24),fill=MUTED,anchor='lm')
    # signature badge
    bt='Built by Boomer Automation'; bf=font('sb',22); tw=d.textlength(bt,font=bf)/SS
    bx1=sx1; bx0=bx1-(tw+84); by0=y+4; by1=by0+50
    d.rounded_rectangle((P(bx0),P(by0),P(bx1),P(by1)),P(25),fill=(217,154,29,26),outline=GOLD+(200,),width=P(2))
    m=mark.resize((P(36),P(36)),Image.LANCZOS); ov.alpha_composite(m,(P(bx0+14),P(by0+7)))
    d.text((P(bx0+60),P((by0+by1)/2)),bt,font=bf,fill=GOLD,anchor='lm')
    y+=rh
sh=sh.filter(ImageFilter.GaussianBlur(P(18))).resize((W,H),Image.LANCZOS); ov=ov.resize((W,H),Image.LANCZOS)
out=bg.convert('RGBA'); out.alpha_composite(sh); out.alpha_composite(ov); out.convert('RGB').save('/tmp/city/search-results.jpg',quality=90)
print('ok', y)
