"""Package the preview-only truck cutout; preserve alpha and trim empty edges."""
import hashlib,json,subprocess,sys
from pathlib import Path
from PIL import Image
root=Path(sys.argv[1]); out=root/'assets/road-truck.webp'; ledger=root/'ASSET-PROVENANCE.json'; data=json.loads(ledger.read_text())
if out.exists() and data.get('road_truck',{}).get('sha256')==hashlib.sha256(out.read_bytes()).hexdigest():
    print('PASS preserved truck');sys.exit(0)
raw=Path('/tmp/rot67-road-truck.png')
url='https://pngimg.com/d/pickup_truck_PNG16307.png'
subprocess.run(['curl','--fail','--location','--retry','2','--max-time','45','--user-agent','Mozilla/5.0',url,'-o',str(raw)],check=True)
im=Image.open(raw).convert('RGBA');a=im.getchannel('A');assert a.getextrema()[0]==0 and a.getextrema()[1]>240
box=a.point(lambda x: 255 if x>24 else 0).getbbox();assert box
im=im.crop(box);assert im.width>=300 and im.height>=150
im.save(out,'WEBP',lossless=True,method=6)
data['road_truck']={'source':url,'source_page':'https://pngimg.com/image/16307','license':'CC BY-NC 4.0 (site-listed; underlying rights not independently verified)','sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'source_sha256':hashlib.sha256(raw.read_bytes()).hexdigest(),'size':list(im.size),'changes':'Alpha crop, WebP encode, perspective-scale animation. Noncommercial fan preview only; replace or clear rights before commercial use.'}
ledger.write_text(json.dumps(data,indent=2));print('PASS transparent truck',im.size)
