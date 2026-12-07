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
alpha[:,484:]*=np.linspace(1,0,16,dtype=np.float32)[None,:]
mask=Image.fromarray(np.uint8(alpha)); box=mask.getbbox()
rgba=im.convert('RGBA');rgba.putalpha(mask);rgba=rgba.crop(box)
out=assets/'bombardiro-cutout.webp';rgba.save(out,lossless=True,method=6)
assert alpha[160,215]>200 and alpha[300,220]>200 and alpha[460,100]==0
ledger=root/'ASSET-PROVENANCE.json';data=json.loads(ledger.read_text())
data['bombardiro_cutout']={'source':'assets/bombardiro.webp, existing acquired artwork','method':'manual antialiased silhouette, cropped trailing edge feather, source accessory excluded','source_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'size':list(rgba.size),'limits':'source aircraft is cropped on right; approximate 2D silhouette and CSS atmospheric effects'}
ledger.write_text(json.dumps(data,indent=2))
print('PASS: Bombardiro aerial cutout',rgba.size)
