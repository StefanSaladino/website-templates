"""B37c: storefront at blue hour before opening (Pexels 5845673), the shop's brand name painted out of its
awnings and window, with the 'day already planned' card in Boomer navy/gold."""
import sys, numpy as np
sys.path.insert(0,'/home/user/render/b36'); sys.path.insert(0,'/home/user/render/b37')
from PIL import Image, ImageFilter, ImageDraw
from automation_overlays import Layer, W, H
from automation_v4 import vignette, notif
from automation_v5 import lines
im=Image.open('/tmp/store/5845673-L.jpg').convert('RGB')
# paint out the brand on both awnings and the window decal (full-res coords)
for (x0,y0,x1,y1) in [(370,560,500,612),(1840,560,1990,612),(1520,950,1610,990)]:
    sample=im.crop((x0,y0-40,x1,y0-6)).resize((x1-x0,y1-y0)).filter(ImageFilter.GaussianBlur(6))
    im.paste(sample,(x0,y0))
im=im.crop((0,160,2400,1360)).resize((W,H),Image.LANCZOS)
a=np.asarray(im).astype(np.float32)/255; a=a**1.12; a*=0.9; a[...,0]*=1.02; a=vignette(a,0.45)
bg=Image.fromarray((a.clip(0,1)*255).astype(np.uint8)); L=Layer()
notif(L,1400,30,860,'BEFORE YOU OPEN','Your day is already planned','9 appointments booked, reminders sent','7:30 AM')
lines(L,1440,240,820,[('Staff schedule sent','To the whole team'),('Pickup orders ready','List printed at the till')])
L.done(bg,'/tmp/store/5-storefront-morning.jpg')
