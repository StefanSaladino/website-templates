from PIL import Image, ImageDraw, ImageFont
W,H=900,1980
im=Image.new('RGB',(W,H),(12,18,26)); d=ImageDraw.Draw(im)
F=lambda s,w='Regular': ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf',s)
# header
d.rectangle([0,0,W,300],fill=(16,23,32))
av=Image.open('../../media/brand-mark.png').convert('RGBA').resize((92,92))
d.ellipse([W//2-70,120,W//2+70,260],fill=(24,32,44),outline=(201,164,92),width=3)
im.paste(av,(W//2-46,144),av)
d.text((W//2,290),'Boomer Automation',font=F(40,'SemiBold'),fill=(240,234,222),anchor='ma')
d.line([(0,360),(W,360)],fill=(40,50,62),width=2)
def wrap(text,font,maxw):
    words=text.split(' '); lines=[]; cur=''
    for w in words:
        t=(cur+' '+w).strip()
        if d.textlength(t,font=font)<=maxw: cur=t
        else: lines.append(cur); cur=w
    lines.append(cur); return lines
def bubble(text,y,sent):
    f=F(58,'Medium' if sent else 'Regular'); lines=wrap(text,f,560); lh=76
    tw=max(d.textlength(l,font=f) for l in lines); bw=tw+76; bh=lh*len(lines)+50
    x=W-80-bw if sent else 70
    fill=(212,185,131) if sent else (31,40,52); col=(26,22,16) if sent else (238,232,220)
    d.rounded_rectangle([x,y,x+bw,y+bh],radius=44,fill=fill)
    for i,l in enumerate(lines): d.text((x+38,y+26+i*lh),l,font=f,fill=col)
    return y+bh+30
y=440
y=bubble('Hi! I run Dot\u00a0+\u00a0Crumb, a little cake studio.',y,True)
y=bubble('Orders keep getting lost in my DMs. Can you help?',y,True)
y+=30
y=bubble("Let's talk. Coffee this week?",y,False)
# input bar
d.rounded_rectangle([50,H-190,W-50,H-90],radius=50,outline=(52,64,78),width=3)
d.text((100,H-140),'Message',font=F(40),fill=(110,122,136),anchor='lm')
im.save('chat.png'); print(y)
