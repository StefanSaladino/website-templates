"""Download the visually identified, unaltered original castle portrait."""
import sys,subprocess,json,hashlib
from pathlib import Path
from PIL import Image
root=Path(sys.argv[1]); raw=Path('/tmp/john-pork-original.jpg')
candidates=[
 ('https://i.kym-cdn.com/photos/images/newsfeed/002/556/928/aa4.jpg','https://knowyourmeme.com/photos/2556928-john-pork-john-pork-is-calling'),
 ('https://uploads.dailydot.com/2024/11/john-pork-meme-.jpg','https://www.dailydot.com/memes/john-pork-memes/'),
]
im=None
for url,page in candidates:
    try:
        raw.unlink(missing_ok=True)
        subprocess.run(['curl','--fail','--location','--retry','1','--max-time','25','--user-agent','Mozilla/5.0',url,'-o',str(raw)],check=True)
        candidate=Image.open(raw).convert('RGB')
        assert candidate.width>=300 and candidate.height>=300 and .8<=candidate.width/candidate.height<=1.25,candidate.size
        im=candidate
        break
    except (subprocess.CalledProcessError,OSError,AssertionError) as exc:
        print('Portrait source failed:',url,exc,flush=True)
assert im is not None,'No valid original Doune Castle portrait downloaded'
im.thumbnail((1100,1100),Image.Resampling.LANCZOS)
out=root/'assets/john-pork.webp';im.save(out,quality=90,method=6)
ledger=root/'ASSET-PROVENANCE.json';data=json.loads(ledger.read_text())
data['john_pork']={'source':url,'source_page':page,'source_sha256':hashlib.sha256(raw.read_bytes()).hexdigest(),'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'size':list(im.size),'method':'Original Doune Castle selfie, resize and WebP encode only; no character reconstruction.','rights':'Original virtual-influencer artwork; reuse rights not independently cleared. Unlisted fan preview.'}
ledger.write_text(json.dumps(data,indent=2))
print('PASS John Pork original portrait',im.size)
