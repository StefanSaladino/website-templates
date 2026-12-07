"""Create local WebP candidates from the exact archived genuine photographs.
No generative processing, cropping or colour alteration. Run only in the release branch.
"""
import hashlib,json,re
from pathlib import Path
from PIL import Image,ImageOps
root=Path(__file__).parent
ledger=json.loads((root/'sources.json').read_text())
dest=root/'photos';dest.mkdir(exist_ok=True)
sizes={'AG-P01':[1200,1600,1800,2400],'AG-P02':[768,1200],'AG-P03':[1200],'AG-P04':[1800],'AG-P05':[1200]}
manifest=[]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for p in ledger['photos']:
    source=root/'media-review'/f"{p['id']}.jpg"
    assert sha(source)==p['sha256'],p['id']
    with Image.open(source) as im:
        assert im.size==(p['width'],p['height']),p['id']
        im=ImageOps.exif_transpose(im).convert('RGB')
        for width in sizes[p['id']]:
            height=round(im.height*width/im.width)
            name=f"{p['pexelsId']}-{width}.webp"
            out=dest/name
            im.resize((width,height),Image.Resampling.LANCZOS).save(out,'WEBP',quality=83,method=6)
            manifest.append({'file':name,'sourceId':p['id'],'sourcePage':p['sourcePage'],'author':p['author'],'license':p['license'],'originalSha256':p['sha256'],'derivativeSha256':sha(out),'width':width,'height':height,'bytes':out.stat().st_size,'transform':'EXIF orientation, RGB, proportional Lanczos resize, WebP q83; no crop or generative alteration'})
html=root/'index.html'
s=html.read_text()
s,count=re.subn(r'https://images\.pexels\.com/photos/(\d+)/pexels-photo-\1\.jpeg\?auto=compress&amp;w=(\d+)',lambda m:f'photos/{m[1]}-{m[2]}.webp',s)
assert count==10,count
assert 'images.pexels.com/' not in s
assert all((root/p).is_file() for p in re.findall(r'photos/\d+-\d+\.webp',s))
html.write_text(s)
(dest/'provenance.json').write_text(json.dumps({'status':'release-review candidate; commercial and third-party rights review open','sourceArchiveRun':47739871162,'sourceArchiveArtifact':16025127408,'photos':manifest},indent=2)+'\n')
total=sum(p['bytes'] for p in manifest)
assert total<2500000,total
print(f'{len(manifest)} local photo derivatives, {total:,} bytes total; all original hashes verified.')
