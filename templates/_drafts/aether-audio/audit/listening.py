from pathlib import Path
from urllib.request import Request,urlopen
from PIL import Image,ImageOps
import hashlib,io,json
root=Path(__file__).resolve().parents[1]
url='https://images.pexels.com/photos/7193474/pexels-photo-7193474.jpeg?auto=compress&cs=tinysrgb&h=1600'
with urlopen(Request(url,headers={'User-Agent':'Mozilla/5.0 (Aether editorial review)'}),timeout=30) as r:raw=r.read(20_000_000)
im=ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB')
assert im.height>=1200 and .64<im.width/im.height<.70
im.thumbnail((1067,1600));im=ImageOps.grayscale(im).convert('RGB')
dest=root/'assets'/'listening.webp';im.save(dest,'WEBP',quality=86,method=6)
assert dest.stat().st_size<400000
report={'source':url,'publisher':'https://www.pexels.com/photo/a-woman-with-eyes-closed-listening-to-music-on-a-headphone-7193474/','creator':'Darina Belonogova','source_sha256':hashlib.sha256(raw).hexdigest(),'dimensions':im.size,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'bytes':dest.stat().st_size,'edits':'Conventional grayscale, proportional resize, WebP encoding only.'}
(root/'assets'/'listening-provenance.json').write_text(json.dumps(report,indent=2)+'\n')
