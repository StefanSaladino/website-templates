from pathlib import Path
from urllib.request import Request,urlopen
from PIL import Image,ImageOps
import hashlib,io,json
root=Path(__file__).resolve().parents[1]
sources=[
 ('13415391','bicycle','Mathias Reding','https://www.pexels.com/photo/close-up-shot-of-a-bicycle-13415391/','60163d58bfec6f082474616bd432f0fa15df77956247d79465a6ec59cb8d08c8',(1600,1067)),
 ('31312269','road','Tiago Espindola de Oliveira','https://www.pexels.com/photo/cyclist-riding-on-scenic-mountain-road-31312269/','41f4d5fbfe8f6d267f39fb4e4caf97d314d675c3b63301c497fd750acddb6cd6',(1200,1800))
]
report=[]
for id,name,creator,page,expected,limit in sources:
 url=f'https://images.pexels.com/photos/{id}/pexels-photo-{id}.jpeg?auto=compress&cs=tinysrgb&w=1600'
 with urlopen(Request(url,headers={'User-Agent':'Mozilla/5.0 (Cadenza source review)'}),timeout=30) as r:raw=r.read(20000000)
 assert hashlib.sha256(raw).hexdigest()==expected,'source bytes changed: inspect again'
 im=ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB');im.thumbnail(limit)
 out=root/'assets'/(name+'.webp');im.save(out,'WEBP',quality=88,method=6)
 report.append({'name':name,'creator':creator,'page':page,'license':'https://www.pexels.com/license/','source':url,'source_sha256':expected,'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'size':im.size,'bytes':out.stat().st_size,'edits':'Proportional resize and WebP encoding only.'})
(root/'assets'/'provenance.json').write_text(json.dumps(report,indent=2)+'\n')
