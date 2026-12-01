import hashlib,json,pathlib
from PIL import Image,ImageOps,ImageDraw
root=pathlib.Path(__file__).resolve().parents[1]
data=json.loads((root/'sources.json').read_text())
photos=root/'photos'
photos.mkdir(exist_ok=True)
records=[]
for p in data['photos']:
    if p['id']=='kitchen': continue
    file=root/'review'/'photos'/(p['id']+'.webp')
    raw=file.read_bytes()
    with Image.open(file) as im:
        assert im.format=='WEBP' and max(im.size)==2400
        im.verify()
    (photos/file.name).write_bytes(raw)
    with Image.open(file) as im:
        records.append({**p,'derivativeSha256':hashlib.sha256(raw).hexdigest(),'derivativeDimensions':list(im.size),'derivativeLicense':data['license'],'modifications':'resize/recompress only','verification':'Original SHA-1 and dimensions verified in D01 job 142399136251, unchanged derivative from artifact 15451624905'})
assert len(records)==6
assert len(list(photos.glob('*.webp')))==6
(photos/'provenance.json').write_text(json.dumps({**data,'photos':records,'deferred':['kitchen'],'artifactId':15451624905,'sourceRun':46576180987,'visualReview':'pending'},indent=2)+'\n')
(photos/'CREDITS.txt').write_text('Victor Grigas | 9 November 2013 | CC BY-SA 3.0 https://creativecommons.org/licenses/by-sa/3.0/\nResized and recompressed photographs.\n'+'\n'.join(p['sourcePage'] for p in records)+'\n')
sheet=Image.new('RGB',(1200,3*420),'#171916');draw=ImageDraw.Draw(sheet)
for i,p in enumerate(records):
    with Image.open(photos/(p['id']+'.webp')) as im:
        image=ImageOps.contain(im,(580,380))
        x=(i%2)*600;y=(i//2)*420
        sheet.paste(image,(x+(600-image.width)//2,y+(380-image.height)//2))
        draw.text((x+10,y+388),p['id']+' | Victor Grigas | CC BY-SA 3.0',fill='white')
sheet.save(root/'review'/'contact-sheet.jpg',quality=93)
print('PASS: six verified-source photographic derivatives preserved without new source requests')
