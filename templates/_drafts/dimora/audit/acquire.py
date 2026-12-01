"""Fetch and verify authentic photographic originals; never generate imagery."""
import hashlib,json,pathlib,urllib.request,urllib.parse,os,time
from PIL import Image,ImageOps,ImageDraw
root=pathlib.Path(__file__).resolve().parents[1]
data=json.loads((root/'sources.json').read_text())
out=root/'review'; originals=out/'originals'; web=out/'photos'
for d in [originals,web]: d.mkdir(parents=True,exist_ok=True)
records=[]
for p in data['photos']:
    name=p['filename'].replace(' ','_'); md5=hashlib.md5(name.encode()).hexdigest()
    url='https://upload.wikimedia.org/wikipedia/commons/'+md5[0]+'/'+md5[:2]+'/'+urllib.parse.quote(name)
    req=urllib.request.Request(url,headers={'User-Agent':'BoomerAutomation-DIMORA-source-review/1.0 (github.com/StefanSaladino/website-templates)'})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req,timeout=60) as response:
                raw=response.read(30*1024*1024+1)
            break
        except Exception:
            if attempt==2: raise
            time.sleep(5*(attempt+1))
    assert len(raw)<30*1024*1024
    assert hashlib.sha1(raw).hexdigest()==p['sha1'],p['id']+' source hash mismatch'
    original=originals/(p['id']+'.jpg'); original.write_bytes(raw)
    with Image.open(original) as im:
        assert im.format=='JPEG' and im.size==(p['width'],p['height']),p['id']+' original mismatch'
        photo=ImageOps.exif_transpose(im).convert('RGB')
        photo.thumbnail((2400,2400),Image.Resampling.LANCZOS)
        target=web/(p['id']+'.webp');photo.save(target,'WEBP',quality=89,method=6)
        records.append({**p,'originalUrl':url,'originalSha256':hashlib.sha256(raw).hexdigest(),'derivativeSha256':hashlib.sha256(target.read_bytes()).hexdigest(),'derivativeDimensions':list(photo.size),'derivativeLicense':data['license'],'modifications':'resize/recompress only'})
    print('VERIFIED',p['id'],flush=True)
sheet=Image.new('RGB',(1200,4*434),'#161815'); draw=ImageDraw.Draw(sheet)
for i,p in enumerate(records):
    x=(i%2)*600;y=(i//2)*434
    with Image.open(web/(p['id']+'.webp')) as im:
        photo=ImageOps.contain(im,(570,375),Image.Resampling.LANCZOS)
        sheet.paste(photo,(x+(600-photo.width)//2,y+(375-photo.height)//2))
    draw.text((x+15,y+382),p['id']+' | Victor Grigas | CC BY-SA 3.0',fill='white')
    draw.text((x+15,y+400),'Edith Farnsworth House | 2013-11-09',fill='white')
sheet.save(out/'contact-sheet.jpg',quality=93)
(out/'provenance.json').write_text(json.dumps({**data,'photos':records,'visualReview':'pending'},indent=2)+'\n')
(out/'CREDITS.txt').write_text('Photographs: Victor Grigas, 9 November 2013. CC BY-SA 3.0 https://creativecommons.org/licenses/by-sa/3.0/\nWeb copies resized and recompressed; sheet is a labelled arrangement of original photographs.\n'+'\n'.join(p['sourcePage'] for p in records)+'\n')
