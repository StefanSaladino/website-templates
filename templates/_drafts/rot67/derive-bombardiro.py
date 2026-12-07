"""D06.5: source-derived Bombardiro aircraft silhouette, no new generated art."""
from pathlib import Path
import sys,json,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
root=Path(sys.argv[1]); assets=root/'assets'; src=assets/'bombardiro.webp'
im=Image.open(src).convert('RGB'); assert im.size==(500,500),im.size
# Trace the visible crocodile, fuselage, wings and both propellers.
# The existing photograph ends at the right edge; gently feather that edge.
# The hanging accessory is omitted from this aerial silhouette.
outline=[(17,144),(22,134),(36,125),(53,119),(66,120),(79,129),(98,136),(127,135),(152,129),(165,120),(177,116),(192,122),(211,114),(225,111),(229,103),(246,99),(265,96),(284,99),(306,107),(322,116),(330,130),(355,135),(380,143),(399,148),(395,135),(377,115),(361,98),(344,87),(341,80),(347,75),(359,81),(378,99),(393,118),(408,137),(420,134),(437,110),(456,84),(480,64),(495,53),(499,56),(499,76),(488,91),(477,111),(462,136),(450,150),(474,148),(499,148),(499,331),(481,327),(454,319),(423,315),(399,316),(371,325),(344,337),(318,348),(289,357),(259,365),(230,374),(200,380),(164,388),(137,397),(101,404),(66,408),(35,407),(10,404),(8,400),(26,389),(47,377),(55,359),(68,335),(75,318),(66,307),(53,300),(43,311),(29,340),(26,360),(30,373),(28,380),(22,378),(19,363),(22,347),(30,324),(40,303),(46,290),(42,280),(29,268),(20,254),(17,243),(21,233),(28,235),(40,245),(53,260),(62,277),(71,269),(83,260),(95,255),(94,250),(74,245),(55,237),(44,227),(39,217),(40,205),(49,210),(59,212),(67,219),(80,219),(89,216),(101,219),(109,214),(120,217),(127,209),(145,209),(153,203),(160,195),(168,191),(152,190),(143,194),(132,190),(123,184),(113,190),(103,185),(92,189),(82,183),(74,185),(65,176),(54,180),(45,176),(35,168),(25,162),(19,154)]
m=Image.new('L',(1000,1000));ImageDraw.Draw(m).polygon([(x*2,y*2) for x,y in outline],fill=255)
mask=m.resize((500,500),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.5))
alpha=np.asarray(mask,dtype=np.float32).copy()
# D06.6: reconstruct the missing rear airframe behind the original foreground.
# The photographic source is preserved, not stretched or replaced. Render a
# complete tapering fuselage, stabilizer and tailplane using its sampled metal.
W,H=810,500
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
rng=np.random.default_rng(67)
source=np.asarray(im,dtype=np.float32)
noise=rng.normal(0,1.8,(H,W))
canvas=Image.new('RGBA',(W,H))
def metal(points,shade,lines=()):
    high=Image.new('L',(W*3,H*3))
    ImageDraw.Draw(high).polygon([(int(x*3),int(y*3)) for x,y in points],fill=255)
    a=high.resize((W,H),Image.Resampling.LANCZOS)
    # Silver/brown highlights from the existing artwork's metal palette.
    tone=np.clip(shade+noise,0,255)
    rgb=np.stack([np.clip(tone*1.05+3,0,255),np.clip(tone,0,255),np.clip(tone*.91-2,0,255)],axis=-1).astype(np.uint8)
    layer=Image.fromarray(rgb).convert('RGBA')
    detail=ImageDraw.Draw(layer)
    for path in lines:
        detail.line(path,fill=(72,66,58,255),width=1)
    layer.putalpha(a)
    canvas.alpha_composite(layer)
# Far tailplane, vertical fin, then curved rear fuselage and near stabilizer.
metal([(625,218),(683,184),(793,174),(805,181),(757,203),(690,231)],118+30*np.exp(-((Y-185)/18)**2),[[(670,214),(790,181)]])
metal([(650,214),(665,133),(690,80),(710,74),(723,87),(725,151),(750,214),(714,236)],111+57*np.exp(-((X-691)/30)**2)-.15*(Y-110),[[(709,84),(710,151),(736,215)],[(661,165),(721,159)]])
# Curved tubular surface; the front overlaps the original cropped seam.
center=247-0.082*(X-490)
radius=np.maximum(19,87-0.23*(X-490))
v=np.clip((Y-center)/radius,-1,1)
light=101+60*np.sqrt(np.maximum(0,1-v*v))+36*np.exp(-((v+.49)/.33)**2)-32*np.maximum(v,0)
# Match the source's final few columns along the seam, fading into rear shading.
strip=np.median(source[:,470:483],axis=1)
seam=np.clip((575-X)/95,0,1)
rgbtone=strip.mean(axis=1)[:,None]
light=light*(1-seam)+rgbtone*seam
metal([(438,143),(491,146),(548,159),(611,181),(674,202),(725,216),(758,228),(777,239),(778,246),(763,257),(722,269),(671,281),(606,302),(548,321),(493,333),(438,321)],light,[[(551,162),(546,205),(551,265),(552,319)],[(610,181),(607,224),(615,298)],[(672,202),(669,245),(676,279)],[(732,219),(733,263)],[(485,177),(555,183),(615,205),(674,224),(742,239)],[(491,304),(551,297),(613,277),(674,260),(748,252)]])
metal([(664,250),(706,239),(792,264),(804,277),(794,282),(736,271),(683,264)],138+25*np.exp(-((Y-254)/10)**2),[[(688,254),(786,273)]])
# Add a narrow continuation of the cropped wing root, seamlessly underneath.
metal([(475,194),(500,190),(566,207),(585,231),(565,254),(501,253),(474,248)],122+33*np.exp(-((Y-215)/25)**2),[[(502,199),(565,215)],[(505,244),(568,239)]])
# Keep original propellers, cockpit and crocodile face in the foreground.
# Only feather the seam where it meets the new rear fuselage.
alpha[:,475:]*=np.linspace(1,0,25,dtype=np.float32)[None,:]
mask=Image.fromarray(np.uint8(alpha))
front=im.convert('RGBA');front.putalpha(mask)
canvas.alpha_composite(front,(0,0))
# All edges, including the tail, remain inside a transparent padded frame.
box=canvas.getbbox();rgba=canvas.crop(box)
out=assets/'bombardiro-cutout.webp';rgba.save(out,lossless=True,method=6)
assert rgba.width>690 and rgba.height>300 and rgba.width/rgba.height>1.8,rgba.size
assert alpha[160,215]>200 and alpha[300,220]>200 and alpha[460,100]==0
ledger=root/'ASSET-PROVENANCE.json';data=json.loads(ledger.read_text())
data['bombardiro_cutout']={'source':'assets/bombardiro.webp, existing acquired artwork','method':'original foreground silhouette plus custom shaded source-colour rear fuselage, stabilizers and tail; source accessory excluded','source_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'size':list(rgba.size),'limits':'missing rear body reconstructed procedurally rather than claimed original photography; complete 2D aircraft silhouette'}
ledger.write_text(json.dumps(data,indent=2))
print('PASS: Bombardiro aerial cutout',rgba.size)
