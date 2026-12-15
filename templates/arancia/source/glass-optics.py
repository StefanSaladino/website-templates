from PIL import Image, ImageFilter, ImageDraw
import numpy as np
from pathlib import Path
import sys,json
src=Path(sys.argv[1]); out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
im=Image.open(src).convert('RGBA'); a=im.getchannel('A');bbox=a.point(lambda v:255 if v>80 else 0).getbbox();im=im.crop(bbox);im.thumbnail((900,1600),Image.Resampling.LANCZOS);im.save(out/'glass-cutout.png',optimize=True)
W,H=im.size; arr=np.asarray(im,dtype=np.float32)/255; alpha=arr[:,:,3]; l=arr[:,:,:3]@np.array([.2126,.7152,.0722],dtype=np.float32)
polys=[[(.40,.15),(.57,.005),(.70,.065),(.91,.145),(.96,.23),(.87,.29),(.62,.30),(.30,.24)],[(.31,.25),(.52,.24),(.79,.32),(.78,.40),(.64,.46),(.18,.44),(.14,.39),(.19,.31)],[(.44,.40),(.60,.44),(.67,.51),(.49,.62),(.25,.60),(.13,.51),(.16,.45)],[(.66,.44),(.92,.40),(.95,.53),(.86,.66),(.71,.64),(.55,.57),(.49,.51)],[(.15,.50),(.39,.48),(.54,.58),(.53,.66),(.28,.68),(.13,.63),(.07,.57)],[(.25,.65),(.63,.64),(.85,.73),(.91,.83),(.77,.88),(.23,.88),(.10,.84),(.13,.75)]]
mask=Image.new('L',(W,H));d=ImageDraw.Draw(mask)
for p in polys:d.polygon([(round(x*W),round(y*H)) for x,y in p],fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(max(1,W*.012))); ice=np.asarray(mask,dtype=np.float32)/255*alpha
blur=np.asarray(Image.fromarray(np.uint8(l*255)).filter(ImageFilter.GaussianBlur(max(2,W*.025))),dtype=np.float32)/255
tex=l-blur
y,x=np.mgrid[0:H,0:W];y=y/(H-1);x=x/(W-1)
edge=np.exp(-((x-.035)/.04)**2)+np.exp(-((x-.965)/.04)**2);foot=np.clip((y-.88)/.10,0,1)
reflect=np.clip(.025+.74*np.maximum(tex,0)+.35*np.maximum(l-.82,0)+.22*ice+.22*edge+.18*foot,0,.82)*alpha
absorb=np.clip(.05+.78*np.maximum(.84-l,0)+.35*np.maximum(-tex,0)+.17*ice+.19*edge+.21*foot,0,.80)*alpha
for name,mat in [('glass-transmission',1-absorb),('glass-reflection',reflect),('glass-ice-mask',ice),('glass-absorption',absorb)]:Image.fromarray(np.uint8(np.clip(mat,0,1)*255),'L').save(out/(name+'.png'),optimize=True)
N=960; yy,xx=np.mgrid[0:N,0:N]/N; halo=np.exp(-((xx-.49)*3.3)**2-((yy-.53)*3.2)**2); glow=np.exp(-((xx-.5)*4)**2-((yy-.86)*25)**2)
bg=np.stack([97+76*halo+30*glow,14+17*halo+8*glow,19+6*halo+4*glow],-1)
ph=645;pw=round(W*ph/H);left=(N-pw)//2;top=180
shadow=np.exp(-((xx-.5)*11)**2-((yy-(top+ph)/N)*65)**2);bg*=1-.45*shadow[:,:,None]
base=bg[top:top+ph,left:left+pw]
def resize(mat):return np.asarray(Image.fromarray(np.uint8(np.clip(mat,0,1)*255),'L').resize((pw,ph),Image.Resampling.LANCZOS),dtype=np.float32)/255
r=resize(reflect)[:,:,None];t=resize(1-absorb)[:,:,None];i=resize(ice)[:,:,None]
key=np.array([255,234,213],dtype=np.float32); col=base*t+key*r*(.75+.25*i);bg[top:top+ph,left:left+pw]=np.clip(col,0,255)
Image.fromarray(np.uint8(np.clip(bg,0,255))).save(out/'glass-studio-proof.jpg',quality=94)
(out/'glass-collision.json').write_text(json.dumps({'coordinateSystem':'normalized cropped cutout, x right y down','glassInterior':{'left':.055,'right':.945,'rim':.13,'floor':.88},'iceSilhouettes':polys,'note':'2D reference outlines, not yet a calibrated 3D fluid collider.'},indent=2)+'\n')
