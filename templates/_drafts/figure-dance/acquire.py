from PIL import Image, ImageOps, ImageDraw
from pathlib import Path
import hashlib, json, subprocess, concurrent.futures
root=Path('templates/_drafts/figure-dance/'); out=Path('figure-f00-review'); originals=out/'originals'; derivatives=out/'photos'
for p in (originals,derivatives): p.mkdir(parents=True,exist_ok=True)
ledger=json.loads((root/'sources.json').read_text())
def acquire(a):
    p=originals/(str(a['id'])+'.jpg')
    subprocess.run(['curl','--fail','--location','--retry','2','--max-time','75','-A','Mozilla/5.0','-o',str(p),a['download']],check=True)
    b=p.read_bytes()
    with Image.open(p) as source:
        im=ImageOps.exif_transpose(source).convert('RGB')
        size=im.size
        assert min(size)>=1800,(a['id'],size)
        if a.get('width'): assert sorted(size)==sorted([a['width'],a['height']]),(a['id'],size)
        im.thumbnail((2600,2600),Image.Resampling.LANCZOS)
        dest=derivatives/(str(a['id'])+'.webp')
        im.save(dest,'WEBP',quality=87,method=6)
    return dict(a,actualDimensions=size,originalSha256=hashlib.sha256(b).hexdigest(),originalBytes=len(b),derivativeSha256=hashlib.sha256(dest.read_bytes()).hexdigest(),derivativeBytes=dest.stat().st_size,derivative='EXIF orientation and proportional resizing only',status='downloaded and decoded; visual inspection pending')
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool: records=list(pool.map(acquire,ledger['photos']))
sheet=Image.new('RGB',(1600,4*620),'#e6e0d7'); draw=ImageDraw.Draw(sheet)
for i,a in enumerate(records):
    x=(i%2)*800; y=(i//2)*620
    with Image.open(derivatives/(str(a['id'])+'.webp')) as im:
        im.thumbnail((776,570),Image.Resampling.LANCZOS);sheet.paste(im,(x+(800-im.width)//2,y+5+(570-im.height)//2))
    draw.text((x+15,y+585),str(a['id'])+'  /  '+a['role'],fill='#171615')
sheet.save(out/'contact-sheet.jpg',quality=92)
(out/'acquisition.json').write_text(json.dumps(records,indent=2))
print('Acquired',len(records),'real original photographs with verified dimensions and hash ledger.')
