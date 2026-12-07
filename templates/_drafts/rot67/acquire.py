from pathlib import Path
import json,hashlib,subprocess,sys
from PIL import Image,ImageOps,ImageDraw
src=Path('templates/_drafts/rot67/'); out=Path(sys.argv[1]); out.mkdir(parents=True,exist_ok=True); assets=out/'assets';assets.mkdir(exist_ok=True)
ledger=json.loads((src/'sources.json').read_text()); records=[]
for a in ledger['art']:
 p=Path('/tmp/rot67-'+a['name']+'.png')
 subprocess.run(['curl','--fail','--location','--retry','3','--retry-delay','3','--max-time','60','--user-agent','ROT67 design-study provenance review (https://github.com/StefanSaladino/website-templates)','-o',str(p),a['url']],check=True)
 b=p.read_bytes()
 with Image.open(p) as im:
  im=ImageOps.exif_transpose(im).convert('RGB')
  assert im.size==(a['width'],a['height']),(a['name'],im.size)
  rec=dict(a,originalSha256=hashlib.sha256(b).hexdigest(),derivatives=[])
  images={'tung':im} if a['name']=='tung' else {'tralalero':im.crop((0,0,500,500)),'patapim':im.crop((0,500,500,1000)),'bombardiro':im.crop((500,500,1000,1000))}
  for name,picture in images.items():
   dest=assets/(name+'.webp');picture.save(dest,'WEBP',quality=90,method=6)
   rec['derivatives'].append(dict(path='assets/'+name+'.webp',sha256=hashlib.sha256(dest.read_bytes()).hexdigest(),bytes=dest.stat().st_size,dimensions=picture.size,method='Original pixels; WebP conversion' if name=='tung' else 'Exact quadrant crop from verified existing compilation; WebP conversion'))
  records.append(rec)
ledger['acquired']=records
(out/'ASSET-PROVENANCE.json').write_text(json.dumps(ledger,indent=2))
print('Acquired, decoded and recorded original-source artwork and 3 exact quadrant crops')
