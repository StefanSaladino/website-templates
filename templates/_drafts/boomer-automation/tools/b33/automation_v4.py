"""B37: Automation Systems, two ideas in the look of the approved images (warm, dark, real photos, one light
touch of Boomer navy/gold UI). A: manager stacking chairs at closing (Pexels 3771124), graded to evening, one card.
B: Toronto King West aerial at dusk (Pexels 37227826, different crop from the Search image), gold route from a
home to a shop with stops."""
import sys, numpy as np
sys.path.insert(0,'/home/user/render/b36')
from PIL import Image, ImageFilter
from automation_overlays import Layer, font, P, INK, GOLD, METAL, PAPER, MUTED, GREEN, W, H, check
def vignette(a,k=0.55):
    yy,xx=np.mgrid[0:H,0:W]; r=np.sqrt(((xx-W/2)/(W/2))**2+((yy-H/2)/(H/2))**2)
    return a*(1-k*np.clip(r-0.35,0,1)**1.6)[...,None]
def notif(L,x,y,w,kicker,title,sub,tm,hi=True):
    h=176; L.card(x,y,x+w,y+h,r=22,hi=hi); L.mark(x+26,y+34,72)
    L.t(x+120,y+46,kicker,font('sb',19),GOLD); L.t(x+w-26,y+46,tm,font('rg',20),MUTED,'rm')
    L.t(x+120,y+92,title,font('sb',36),PAPER); L.t(x+120,y+136,sub,font('rg',24),(210,205,195))

def opt_a(out):
    im=Image.open('/tmp/close/close-L.jpg').convert('RGB').crop((0,300,2400,1500)).resize((W,H),Image.LANCZOS)
    a=np.asarray(im).astype(np.float32)/255
    lum=a.mean(2); win=np.clip((lum-0.72)/0.2,0,1); win=np.asarray(Image.fromarray((win*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(18))).astype(np.float32)/255
    dusk=np.array([0.16,0.2,0.3]); a=a*(1-win[...,None]*0.85)+dusk*win[...,None]*0.85
    a=a**1.25; a[...,0]*=1.06; a[...,1]*=0.98; a[...,2]*=0.84; a*=0.86
    a=vignette(a,0.6); bg=Image.fromarray((a.clip(0,1)*255).astype(np.uint8))
    L=Layer(); notif(L,180,190,820,'WHILE YOU CLOSED UP','3 bookings confirmed','Reminders and deposit requests sent','9:58 PM')
    # two quieter lines under it
    y=400
    for t,s in [('Review request sent','Table for four, Saturday'),('Tomorrow’s prep list ready','Shared with the morning team')]:
        L.card(220,y,1000,y+96,r=18,alpha=225); check(L,262,y+48,16); L.t(296,y+48,t,font('sb',27),PAPER); L.t(970,y+48,s,font('rg',21),MUTED,'rm'); y+=114
    L.done(bg,out)

def opt_b(out):
    im=Image.open('/tmp/city/base.jpg').convert('RGB').crop((0,880,1890,1825)).resize((W,H),Image.LANCZOS)
    a=np.asarray(im).astype(np.float32)/255; a=a**1.1; a[...,2]*=0.97; a=vignette(a,0.45)
    bg=Image.fromarray((a.clip(0,1)*255).astype(np.uint8)); L=Layer()
    p0=np.array([1267,705.]); p2=np.array([2230,948.]); c=np.array([1750,1060.])
    ts=np.linspace(0,1,120); pts=[(1-t)**2*p0+2*(1-t)*t*c+t*t*p2 for t in ts]
    for wdt,al in [(18,30),(9,70),(4,255)]:
        L.d.line([(P(x),P(y)) for x,y in pts],fill=GOLD+(al,),width=P(wdt),joint='curve')
    for t in [0.32,0.42,0.68,0.78]:
        x,y=(1-t)**2*p0+2*(1-t)*t*c+t*t*p2; L.d.ellipse((P(x-7),P(y-7),P(x+7),P(y+7)),fill=PAPER+(255,))
    for (x,y) in [p0,p2]:
        for r,al in [(44,40),(26,80)]: L.d.ellipse((P(x-r),P(y-r*0.6),P(x+r),P(y+r*0.6)),fill=GOLD+(al,))
        L.d.ellipse((P(x-9),P(y-9),P(x+9),P(y+9)),fill=GOLD+(255,),outline=INK+(255,),width=P(3))
    notif(L,540,617,640,'FROM A HOME NEARBY','New inquiry','Deck rebuild, this spring','8:02 PM',hi=False)
    L.d.line((P(1180),P(705),P(1245),P(705)),fill=METAL+(220,),width=P(3))
    mx,my=(0.25*p0+0.5*c+0.25*p2)
    notif(L,mx-330,560,660,'HANDLED AUTOMATICALLY','Reply sent, saved to CRM','Assigned to the crew lead','8:02 PM',hi=False)
    L.d.line((P(mx),P(736),P(mx),P(my-14)),fill=METAL+(220,),width=P(3))
    notif(L,1590,986,620,'AT THE SHOP','Booked for Thursday','Site visit 10 AM, deposit invoice sent','8:03 PM',hi=True)
    L.done(bg,out)

if __name__=='__main__':
    import os; D='/tmp/close/out'; os.makedirs(D,exist_ok=True)
    opt_a(D+'/1-closing-up.jpg'); opt_b(D+'/2-toronto-connected.jpg')
