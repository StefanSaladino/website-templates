from PIL import Image, ImageFilter, ImageDraw, ImageChops, ImageEnhance
import numpy as np, sys
D='/tmp/b49/'
base=Image.open(D+'p5827831.jpg').convert('RGB')
W,H=base.size
def fix_cover(p):
    im=Image.open(p).convert('RGB'); px=im.copy()
    seg=im.crop((473,1066,524,1090)); d=ImageDraw.Draw(px); d.rectangle((209,1066,530,1090),fill=im.getpixel((300,1100)))
    px.paste(seg,(215,1066)); return px
def fix_page2(p):
    im=Image.open(p).convert('RGB'); d=ImageDraw.Draw(im); d.rectangle((250,107,430,125),fill=im.getpixel((600,116))); return im
web=fix_cover(D+'c-website-strategy-pricing-01.png')
gads=fix_cover(D+'c-google-ads-strategy-pricing-1.png')
price=fix_page2(D+'w2-02.png')
def paper(im,width,shade,warm):
    h=int(width*im.height/im.width); im=im.resize((width,h),Image.LANCZOS)
    a=np.asarray(im).astype(float)/255
    yy,xx=np.mgrid[0:h,0:width]
    g=1-0.42*((xx/width-0.35)**2+(yy/h-0.3)**2)  # gentle light falloff
    a=a*shade*g[...,None]
    a[...,0]*=1+warm; a[...,2]*=1-warm*1.2
    a+=np.random.normal(0,0.008,a.shape)
    return Image.fromarray((np.clip(a,0,1)*255).astype('uint8'))
def place(canvas,im,cx,cy,angle,shadow=0.55):
    rgba=im.convert('RGBA'); r=rgba.rotate(angle,resample=Image.BICUBIC,expand=True)
    m=r.split()[3]
    # shadow
    sh=Image.new('L',canvas.size,0); sh.paste(m,(int(cx-r.width/2+14),int(cy-r.height/2+22)))
    sh=sh.filter(ImageFilter.GaussianBlur(26)).point(lambda v:int(v*shadow))
    dark=Image.new('RGB',canvas.size,(4,3,2)); canvas=Image.composite(dark,canvas,sh)
    # contact shadow
    sh2=Image.new('L',canvas.size,0); sh2.paste(m,(int(cx-r.width/2+3),int(cy-r.height/2+5)))
    sh2=sh2.filter(ImageFilter.GaussianBlur(5)).point(lambda v:int(v*0.6)); canvas=Image.composite(dark,canvas,sh2)
    m2=m.filter(ImageFilter.GaussianBlur(0.8))
    canvas.paste(r.convert('RGB'),(int(cx-r.width/2),int(cy-r.height/2)),m2); return canvas
c=base.copy()

blank=Image.new('RGB',(935,1210),(14,15,17))
c=place(c,paper(blank,1100,1.0,0.02),1860,1330,-13)
c=place(c,paper(price,900,0.72,0.06),1250,990,-4)
c=place(c,paper(web,820,0.92,0.03),2115,1000,6)
c.save(D+'scene_raw.jpg',quality=92)
t=c.copy(); t.thumbnail((1200,1200)); t.save(D+'scene_view.jpg')
