"""Animated editorial callouts; visual evidence is always the original source frame."""
import math
from PIL import Image,ImageDraw,ImageFont
from edl import Note
GOLD=(229,194,126)
WHITE=(244,242,237)
MUTED=(184,190,199)
PANEL=(17,20,25)
FONTROOT="/usr/share/fonts/truetype/dejavu/"
def font(size,bold=False,mono=False):
    return ImageFont.truetype(FONTROOT+("DejaVuSansMono.ttf" if mono else "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"),max(1,round(size)))
def smooth(t):
    t=max(0,min(1,t));return t*t*(3-2*t)
def intersects(a,b):
    return a[0]<b[2] and a[2]>b[0] and a[1]<b[3] and a[3]>b[1]
def wrap(draw,text,f,maxwidth):
    lines=[];line=""
    for word in text.split():
        candidate=(line+" "+word).strip()
        if draw.textlength(candidate,font=f)>maxwidth:
            if not line:raise ValueError("Unbreakable text exceeds safe area")
            lines.append(line);line=word
        else:line=candidate
    if line:lines.append(line)
    if any(draw.textlength(l,font=f)>maxwidth for l in lines):raise ValueError("Text overflow")
    return lines
def layout(im,n):
    W,H=im.size;s=H/720; margin=round(32*s);gap=round(18*s)
    x,y,w,h=n.focus;focus=(round(x*W),round(y*H),round((x+w)*W),round((y+h)*H))
    protected=(focus[0]-gap,focus[1]-gap,focus[2]+gap,focus[3]+gap)
    d=ImageDraw.Draw(im); choices=[]
    requested=n.panel.removesuffix("-top") if n.panel in ("left-top","right-top") else n.panel
    for side,region in [("left",(margin,margin,focus[0]-gap,H-margin)),("right",(focus[2]+gap,margin,W-margin,H-margin)),("top",(margin,margin,W-margin,focus[1]-gap)),("bottom",(margin,focus[3]+gap,W-margin,H-margin))]:
        if requested!="auto" and requested!=side:continue
        a,b,c,e=region;pw=min(c-a,round(590*s));ph=e-b
        if pw<round(320*s):continue
        pad=round(22*s); title=wrap(d,n.title,font(36*s,True),pw-2*pad);body=wrap(d,n.body,font(27*s),pw-2*pad)
        if len(title)>2 or len(body)>3:continue
        diagram_height=round(138*s) if n.diagram else 0
        need=round((76+42*len(title)+34*len(body))*s)+diagram_height
        if need>ph:continue
        px=c-pw if side=="right" else a
        py=e-need if side=="bottom" else b+(ph-need)//2 if side in ("left","right") and not n.panel.endswith("-top") else b
        panel=(px,py,px+pw,py+need)
        if intersects(panel,protected):continue
        choices.append((len(body)+len(title),-pw,panel,title,body))
    if not choices:raise ValueError("No readable non-overlapping annotation layout for "+n.id)
    _,_,panel,title,body=min(choices,key=lambda z:(z[0],z[1]))
    return focus,panel,title,body
def diagram(draw,box,config,s):
    x,y,X,Y=box;w=X-x;h=Y-y
    t=config["type"];small=font(16*s,mono=True)
    def txt(p,v,col=MUTED):draw.text(p,str(v),font=small,fill=col)
    def line(points,col=GOLD):draw.line(points,fill=col,width=max(1,round(2*s)))
    txt((x,y),"SCHEMATIC" if t not in ("cosine",) and not config.get("samples") else "SOURCE-DERIVED")
    y+=round(25*s);h=Y-y
    if t=="cosine":
        points=[(x+i*w/180,y+h-18*s-(h-26*s)*(.5-.5*math.cos(6*math.pi*i/180))**.8) for i in range(181)]
        line([(x,y+h-18*s),(X,y+h-18*s)],MUTED);line(points)
        if "cycle" in config:
            c=config["cycle"];push=config["push"];cx=x+w*c/3;cy=y+h-18*s-(h-26*s)*push
            draw.line((cx,y,cx,y+h-18*s),fill=MUTED,width=max(1,round(s)))
            rr=4*s;draw.ellipse((cx-rr,cy-rr,cx+rr,cy+rr),fill=WHITE)
        for i in range(3):txt((x+(i+.3)*w/3,Y-18*s),"REP "+str(i+1))
    elif t=="camera" and config.get("samples"):
        vals=config["samples"];lo=min(a["z"] for a in vals);hi=max(a["z"] for a in vals)
        pts=[(x+i*w/max(1,len(vals)-1),y+(h-22*s)*(1-(a["z"]-lo)/max(.001,hi-lo))) for i,a in enumerate(vals)]
        line(pts);txt((x,Y-18*s),"CAMERA Z  /  CAPTURED SAMPLES")
    else:
        labels=config.get("labels") or {"layers":["BACKGROUND","SUBJECT","TEXT"],"camera":["CAMERA","SUBJECT"],"scheduler":["VISIBLE","RAF","RENDER"],"states":["WAITING","ENTERING","SETTLED"],"events":["TRIGGER","ACTION","COMPLETE"],"clock":["CLOCK","TIME","FRAME"]}[t]
        if len(labels)>4:raise ValueError("Too many diagram labels")
        cell=w/len(labels)
        for i,label in enumerate(labels):
            l=x+i*cell;right=l+cell-10*s
            if draw.textlength(label,font=small)>right-l-8*s:raise ValueError("Diagram label overflow")
            draw.rounded_rectangle((l,y+10*s,right,y+55*s),radius=5*s,outline=GOLD if i==config.get("active",0) else MUTED,width=max(1,round(s)))
            txt((l+4*s,y+21*s),label,WHITE)
            if i<len(labels)-1:line([(right,y+32*s),(right+8*s,y+32*s)])
        txt((x,Y-18*s),config.get("caption",""))
def render(im,n,elapsed,fps=30):
    im=im.convert("RGB");W,H=im.size;s=H/720
    focus,panel,title,body=layout(im,n)
    total=round(n.hold*fps);i=round(elapsed*fps)
    a=min(smooth(i/max(1,round(.32*fps))),smooth((total-1-i)/max(1,round(.32*fps))))
    if a<=0:return im
    # Entire focus crop remains untouched; all other pixels dim gently.
    dim=Image.blend(im,Image.new("RGB",im.size,(0,0,0)),.28*a)
    dim.paste(im.crop(focus),(focus[0],focus[1]))
    layer=Image.new("RGBA",im.size,(0,0,0,0));d=ImageDraw.Draw(layer)
    x,y,X,Y=focus;alpha=round(a*255);g=GOLD+(alpha,)
    length=min((X-x)/3,(Y-y)/3,25*s)*a
    for xx,yy,dx,dy in [(x,y,1,1),(X,y,-1,1),(x,Y,1,-1),(X,Y,-1,-1)]:
        d.line((xx,yy,xx+dx*length,yy),fill=g,width=max(1,round(2.5*s)))
        d.line((xx,yy,xx,yy+dy*length),fill=g,width=max(1,round(2.5*s)))
    px,py,PX,PY=panel
    # Text fades independently after bracket starts; no shifting of source geometry.
    ta=min(a,smooth((i-round(.08*fps))/max(1,round(.25*fps))));T=round(255*ta)
    if T:
        d.rounded_rectangle(panel,radius=7*s,fill=PANEL+(round(T*.97),),outline=(117,105,85,T),width=max(1,round(s)))
        left=px+round(22*s);top=py+round(19*s)
        d.text((left,top),"ROT / 67  /  ENGINEERING REVIEW",font=font(16*s,mono=True),fill=GOLD+(T,))
        top+=round(32*s)
        for l in title:d.text((left,top),l,font=font(36*s,True),fill=WHITE+(T,));top+=round(42*s)
        top+=round(6*s)
        for l in body:d.text((left,top),l,font=font(27*s),fill=WHITE+(T,));top+=round(34*s)
        if n.diagram:
            dl=Image.new("RGBA",im.size,(0,0,0,0));dd=ImageDraw.Draw(dl)
            diagram(dd,(left,top+8*s,PX-22*s,PY-16*s),n.diagram,s)
            dl.putalpha(dl.getchannel("A").point(lambda x:round(x*ta)))
            layer=Image.alpha_composite(layer,dl)
    return Image.alpha_composite(dim.convert("RGBA"),layer).convert("RGB")
