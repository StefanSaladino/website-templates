from pathlib import Path
from urllib.request import Request,urlopen
from PIL import Image,ImageOps,ImageDraw
import json,hashlib
root=Path(__file__).resolve().parents[1]
out=root/'audit'/'photo-evidence';out.mkdir(parents=True,exist_ok=True)
candidates=json.loads((root/'assets'/'candidates.json').read_text())
sheet=Image.new('RGB',(1440,1200),'#e9e6e0');d=ImageDraw.Draw(sheet);report=[]
for i,c in enumerate(candidates):
 id=c['id'];url=f'https://images.pexels.com/photos/{id}/pexels-photo-{id}.jpeg?auto=compress&cs=tinysrgb&w=1600'
 try:
  with urlopen(Request(url,headers={'User-Agent':'Mozilla/5.0 (Cadenza source review)'}),timeout=30) as r:raw=r.read(20000000)
  f=out/(id+'.jpg');f.write_bytes(raw);im=ImageOps.exif_transpose(Image.open(f)).convert('RGB')
  assert min(im.size)>500
  report.append({**c,'url':url,'size':im.size,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()})
  im.thumbnail((455,535));x=(i%3)*480;y=(i//3)*600;sheet.paste(im,(x+(480-im.width)//2,y+10));d.text((x+15,y+555),id+' | '+c['role'][:43],fill='#151515')
 except Exception as e:report.append({**c,'error':str(e)})
sheet.save(out/'contact-sheet.jpg',quality=92)
(out/'report.json').write_text(json.dumps(report,indent=2))
assert any('sha256' in c and 'bicycle' in c['role'] for c in report)
assert any('sha256' in c and 'road scene' in c['role'] for c in report)
