from pathlib import Path
from urllib.request import Request,urlopen
import json,hashlib
from PIL import Image,ImageOps,ImageDraw
root=Path(__file__).resolve().parents[1]
out=root/'audit'/'photo-evidence';out.mkdir(parents=True,exist_ok=True)
manifest=json.loads((root/'assets'/'candidates.json').read_text())
report=[];sheet=Image.new('RGB',(1200,900),'#eee');d=ImageDraw.Draw(sheet)
for i,c in enumerate(manifest['candidates']):
 id=c['id'];url=f'https://images.pexels.com/photos/{id}/pexels-photo-{id}.jpeg?auto=compress&cs=tinysrgb&w=1600'
 try:
  with urlopen(Request(url,headers={'User-Agent':'Mozilla/5.0 (Aether source review)'}),timeout=30) as r: data=r.read(20_000_000)
  f=out/(id+'.jpg');f.write_bytes(data);im=ImageOps.exif_transpose(Image.open(f)).convert('RGB')
  assert min(im.size)>500
  report.append({**c,'download':url,'sha256':hashlib.sha256(data).hexdigest(),'dimensions':im.size,'bytes':len(data)})
  im.thumbnail((570,395));x=(i%2)*600;y=(i//2)*450;sheet.paste(im,(x+(600-im.width)//2,y+10));d.text((x+15,y+420),id+' | '+c['creator'],fill='#111')
 except Exception as e:
  report.append({**c,'error':str(e)})
sheet.save(out/'contact-sheet.jpg',quality=92)
(out/'report.json').write_text(json.dumps(report,indent=2))
assert any('sha256' in c for c in report),'no source candidates retrieved'
