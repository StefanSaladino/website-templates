"""B36: Automation Systems options. Real Pexels photos with workflow overlays drawn in code in the Boomer
navy/ink + gold. No third-party app logos; the only mark is Boomer's own lion."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
SS=2; W,H=2400,1200
F='/usr/share/fonts/opentype/inter/'
def font(w,s): return ImageFont.truetype(F+{'sb':'Inter-SemiBold.otf','md':'Inter-Medium.otf','rg':'Inter-Regular.otf','bd':'InterDisplay-Bold.otf'}[w],int(s*SS))
INK=(10,14,19); GOLD=(217,154,29); METAL=(203,165,104); PAPER=(244,241,233); MUTED=(185,180,169); GREEN=(132,204,150)
MARK=Image.open('/home/user/website-templates/templates/_drafts/boomer-automation/media/brand-mark.png').convert('RGBA')
P=lambda v:int(round(v*SS))
def base(path,yf=0.5,blur=0,dark=0.75,xf=0.5):
    im=Image.open(path).convert('RGB'); w,h=im.size
    if w/h>2: nw=2*h; x=int((w-nw)*xf); im=im.crop((x,0,x+nw,h))
    else: nh=w//2; y=int((h-nh)*yf); im=im.crop((0,y,w,y+nh))
    im=im.resize((W,H),Image.LANCZOS)
    if blur: im=im.filter(ImageFilter.GaussianBlur(blur))
    a=np.asarray(im).astype(np.float32)*dark; return Image.fromarray(a.clip(0,255).astype(np.uint8))
class Layer:
    def __init__(s):
        s.ov=Image.new('RGBA',(W*SS,H*SS),(0,0,0,0)); s.d=ImageDraw.Draw(s.ov)
        s.sh=Image.new('RGBA',(W*SS,H*SS),(0,0,0,0)); s.ds=ImageDraw.Draw(s.sh)
    def card(s,x0,y0,x1,y1,r=22,hi=False,alpha=236):
        s.ds.rounded_rectangle((P(x0+6),P(y0+14),P(x1+6),P(y1+14)),P(r),fill=(0,0,0,170))
        s.d.rounded_rectangle((P(x0),P(y0),P(x1),P(y1)),P(r),fill=INK+(alpha,),outline=(GOLD+(255,)) if hi else (METAL+(115,)),width=P(3 if hi else 2))
    def mark(s,x,y,size,ring=True):
        if ring: s.d.ellipse((P(x),P(y),P(x+size),P(y+size)),fill=(20,24,30,255),outline=GOLD+(200,),width=P(2))
        m=MARK.resize((P(size*0.78),P(size*0.78)),Image.LANCZOS); s.ov.alpha_composite(m,(P(x+size*0.11),P(y+size*0.11)))
    def t(s,x,y,txt,f,c,anchor='lm'): s.d.text((P(x),P(y)),txt,font=f,fill=c,anchor=anchor)
    def done(s,bg,out):
        sh=s.sh.filter(ImageFilter.GaussianBlur(P(16))).resize((W,H),Image.LANCZOS); ov=s.ov.resize((W,H),Image.LANCZOS)
        o=bg.convert('RGBA'); o.alpha_composite(sh); o.alpha_composite(ov); o.convert('RGB').save(out,quality=90)
def arrow(L,x0,y,x1,c=GOLD):
    L.d.line((P(x0),P(y),P(x1-12),P(y)),fill=c+(230,),width=P(3)); L.d.polygon([(P(x1),P(y)),(P(x1-16),P(y-9)),(P(x1-16),P(y+9))],fill=c+(255,))
def check(L,cx,cy,r=15):
    L.d.ellipse((P(cx-r),P(cy-r),P(cx+r),P(cy+r)),fill=(132,204,150,40),outline=GREEN+(255,),width=P(2))
    L.d.line([(P(cx-7),P(cy)),(P(cx-2),P(cy+6)),(P(cx+8),P(cy-6))],fill=GREEN+(255,),width=P(3))

# A: one inquiry flowing through five steps, over a lit shopfront at night
def opt_a(out):
    bg=base('/tmp/seo2/5763195-L.jpg',yf=0.45,dark=0.7); L=Layer()
    steps=[('New inquiry','Website form, after hours','9:41 PM'),('Saved to CRM','Contact and request logged','9:41 PM'),
           ('Auto-reply sent','“We’ll confirm by 10 AM”','9:41 PM'),('Booked','Tasting, Thu 10:00 AM','9:42 PM'),('Deposit request','Sent by email','9:42 PM')]
    cw,ch,gap=388,176,58; x=(W-(5*cw+4*gap))/2; y=H-ch-140
    L.d.rounded_rectangle((P(x),P(y-92),P(x+330),P(y-44)),P(24),fill=GOLD+(255,))
    L.t(x+24,y-68,'ONE INQUIRY, HANDLED',font('sb',22),INK)
    for i,(a,b,tm) in enumerate(steps):
        x0=x+i*(cw+gap); L.card(x0,y,x0+cw,y+ch,hi=(i==0))
        L.mark(x0+22,y+22,52)
        L.t(x0+90,y+36,f'STEP {i+1}',font('sb',18),GOLD); L.t(x0+cw-22,y+36,tm,font('rg',19),MUTED,'rm')
        L.t(x0+90,y+64,a,font('sb',29),PAPER)
        L.t(x0+24,y+122,b,font('rg',22),(210,205,195))
        check(L,x0+cw-36,y+ch-34,13)
        if i<4: arrow(L,x0+cw+8,y+ch/2,x0+cw+gap-8)
    L.done(bg,out)

# B: after-hours notifications stacking up over a closed barber shop
def opt_b(out):
    bg=base('/tmp/auto/17027433-L.jpg',yf=0.52,dark=0.85); L=Layer()
    x0,x1=1330,2190; y=150
    L.d.rounded_rectangle((P(x0),P(y),P(x0+380),P(y+52)),P(26),fill=GOLD+(255,))
    L.t(x0+26,y+26,'WHILE THE SHOP WAS CLOSED',font('sb',21),INK)
    y+=82
    N=[('New booking request','Fade and beard trim, Saturday 2:00 PM','11:42 PM'),
       ('Confirmation texted','The client has their time and address','11:42 PM'),
       ('Added to the shop calendar','Chair 2 is held for Saturday','11:42 PM'),
       ('Reminder scheduled','Goes out Friday at 6:00 PM','11:43 PM')]
    for i,(a,b,tm) in enumerate(N):
        L.card(x0,y,x1,y+164,hi=(i==0)); L.mark(x0+26,y+30,66)
        L.t(x0+116,y+40,'BOOMER AUTOMATION',font('sb',17),GOLD); L.t(x1-26,y+40,tm,font('rg',20),MUTED,'rm')
        L.t(x0+116,y+82,a,font('sb',31),PAPER); L.t(x0+116,y+124,b,font('rg',24),(210,205,195))
        y+=184
    L.done(bg,out)

# C: leads from every channel merging into one record, then routed, over a job site
def opt_c(out):
    bg=base('/tmp/auto/17410735-L.jpg',blur=9,dark=0.55); L=Layer()
    ins=['Website form','Phone call','Email','Social message']
    outs=[('Assigned to Sam','Crew lead, East end'),('Follow-up in 2 days','If no reply by Thursday'),('Added to the weekly report','Source: website')]
    cx0,cx1,cy0,cy1=880,1520,330,870
    # inputs
    iy=[300,480,660,840]
    for txt,y in zip(ins,iy):
        L.card(170,y-46,620,y+46,r=46)
        L.d.ellipse((P(200),P(y-16),P(232),P(y+16)),outline=GOLD+(255,),width=P(3))
        L.t(256,y,txt,font('md',30),PAPER)
        pts=[(620+ (cx0-620)*t, y+((cy0+cy1)/2-y)*(3*t*t-2*t*t*t)) for t in np.linspace(0,1,40)]
        L.d.line([(P(a),P(b)) for a,b in pts],fill=GOLD+(200,),width=P(3))
    # record
    L.card(cx0,cy0,cx1,cy1,r=26,hi=True)
    L.mark(cx0+34,cy0+32,78)
    L.t(cx0+132,cy0+56,'ONE ORGANIZED RECORD',font('sb',19),GOLD); L.t(cx0+132,cy0+92,'New lead: deck rebuild',font('sb',33),PAPER)
    rows=[('Name','Jordan M.'),('Service','Deck rebuild'),('Timing','This spring'),('Source','Website form'),('Status','Ready to quote')]
    for k,(a,b) in enumerate(rows):
        yy=cy0+178+k*68
        L.d.line((P(cx0+34),P(yy-34),P(cx1-34),P(yy-34)),fill=(255,255,255,26),width=P(1))
        L.t(cx0+34,yy,a,font('rg',25),MUTED); L.t(cx1-34,yy,b,font('md',26),GREEN if a=='Status' else PAPER,'rm')
    # outputs
    oy=[360,600,840]
    for (a,b),y in zip(outs,oy):
        pts=[(cx1+(1780-cx1)*t, (cy0+cy1)/2+(y-(cy0+cy1)/2)*(3*t*t-2*t*t*t)) for t in np.linspace(0,1,40)]
        L.d.line([(P(p),P(q)) for p,q in pts],fill=GOLD+(200,),width=P(3))
        L.card(1780,y-72,2250,y+72)
        check(L,1822,y,16)
        L.t(1856,y-20,a,font('sb',28),PAPER); L.t(1856,y+22,b,font('rg',22),(210,205,195))
    L.done(bg,out)

if __name__=='__main__':
    import os; D='/tmp/auto/out'; os.makedirs(D,exist_ok=True)
    opt_a(D+'/a-flow-shopfront.jpg'); opt_b(D+'/b-afterhours-barber.jpg'); opt_c(D+'/c-routing-jobsite.jpg')
