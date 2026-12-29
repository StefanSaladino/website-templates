"""B37b: two more Automation alternates in the approved warm, dark look. Real Pexels photos with one Boomer
navy/gold card and two small lines. A: family dinner by candlelight (Pexels 5791658). B: morning coffee in a
warm room (Pexels 6531851)."""
import sys, numpy as np
sys.path.insert(0,'/home/user/render/b36'); sys.path.insert(0,'/home/user/render/b37')
from PIL import Image
from automation_overlays import Layer, font, PAPER, MUTED, W, H, check
from automation_v4 import vignette, notif
def lines(L,x,y,w,items):
    for t,s in items:
        L.card(x,y,x+w,y+96,r=18,alpha=225); check(L,x+42,y+48,16); L.t(x+76,y+48,t,font('sb',27),PAPER); L.t(x+w-30,y+48,s,font('rg',21),MUTED,'rm'); y+=114
def grade(path,y0,k=0.9,warm=True,vig=0.5):
    im=Image.open(path).convert('RGB').crop((0,y0,2400,y0+1200)).resize((W,H),Image.LANCZOS)
    a=np.asarray(im).astype(np.float32)/255; a=a**1.12
    if warm: a[...,0]*=1.04; a[...,2]*=0.9
    a*=k; a=vignette(a,vig); return Image.fromarray((a.clip(0,1)*255).astype(np.uint8))
def opt_c(out):
    bg=grade('/tmp/alt/5791658-L.jpg',120,0.88); L=Layer()
    notif(L,1500,46,820,'WHILE YOU WERE AT DINNER','4 inquiries answered','Each one got a reply within a minute','7:48 PM')
    L.done(bg,out)
def opt_d(out):
    bg=grade('/tmp/alt/6531851-L.jpg',200,0.9,vig=0.45); L=Layer()
    notif(L,140,110,840,'OVERNIGHT','Your day is already planned','6 leads sorted and 3 quotes sent','7:02 AM')
    lines(L,180,320,800,[('Calendar updated','4 site visits today'),('Crew schedule sent','To the whole team')])
    L.done(bg,out)
if __name__=='__main__':
    import os; D='/tmp/alt/out'; os.makedirs(D,exist_ok=True)
    opt_c(D+'/3-dinner.jpg'); opt_d(D+'/4-morning-coffee.jpg')
