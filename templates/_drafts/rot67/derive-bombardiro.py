"""Use the complete source artwork, never synthesize the missing fuselage."""
from pathlib import Path
import sys,json,hashlib
from PIL import Image
root=Path(sys.argv[1]); assets=root/'assets'; src=Path(sys.argv[2]) if len(sys.argv)>2 else assets/'bombardiro-full-source.webp'
im=Image.open(src).convert('RGBA')
assert im.width>=300 and im.height>=180,im.size
alpha=im.getchannel('A')
assert alpha.getextrema()[0]==0 and alpha.getextrema()[1]==255,'source must have genuine transparency'
bbox=alpha.getbbox(); assert bbox
im=im.crop(bbox)
assert im.width/im.height>=1.4,('unexpected aspect',im.size)
im.thumbnail((1200,1200),Image.Resampling.LANCZOS)
pad=max(4,round(im.width*.012))
final=Image.new('RGBA',(im.width+pad*2,im.height+pad*2))
final.alpha_composite(im,(pad,pad))
out=assets/'bombardiro-cutout.webp';final.save(out,lossless=True,method=6)
assert final.getpixel((0,0))[3]==0
ledger=root/'ASSET-PROVENANCE.json';data=json.loads(ledger.read_text())
data['bombardiro_cutout']={'source':'https://robcrea.com/images/robdown.php?cat=italian-brainrot&file=bombardiro-crocodilo-2-cocodrilo-robnei.png','source_page':'https://robcrea.com/images/italian-brainrot/bombardiro-crocodilo-2-cocodrilo-robnei','source_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'size':list(final.size),'method':'Complete existing aircraft image, preserve geometry and alpha; crop transparent margins and pad only','rights':'Publicly downloadable artwork; web redistribution rights not independently verified. Review before commercial release.'}
ledger.write_text(json.dumps(data,indent=2))
print('PASS existing full-aircraft source',final.size,data['bombardiro_cutout']['sha256'])
