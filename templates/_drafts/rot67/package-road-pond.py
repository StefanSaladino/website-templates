"""Locally package the licensed pond photograph; no runtime network dependency."""
import hashlib,json,subprocess,sys
from pathlib import Path
from PIL import Image,ImageOps
root=Path(sys.argv[1]); out=root/'assets/road-pond.webp'; ledger=root/'ASSET-PROVENANCE.json'; data=json.loads(ledger.read_text())
if out.exists() and data.get('road_pond',{}).get('sha256')==hashlib.sha256(out.read_bytes()).hexdigest():
    print('PASS preserved pond photograph');sys.exit(0)
raw=Path('/tmp/rot67-road-pond.jpg')
url='https://upload.wikimedia.org/wikipedia/commons/e/e3/Fishing_Pond_Lake_Tawakoni_State_Park_Texas_2023.jpg'
subprocess.run(['curl','--fail','--location','--retry','2','--max-time','50','--user-agent','ROT67 fan preview contact github.com/StefanSaladino/website-templates',url,'-o',str(raw)],check=True)
assert hashlib.sha1(raw.read_bytes()).hexdigest()=='55b571c1dcaf871f48b1001c1989bec4c8d94f5d','Original Commons image checksum mismatch'
im=ImageOps.exif_transpose(Image.open(raw)).convert('RGB')
assert im.width>=1920 and im.height>=1000
im.thumbnail((1920,1080),Image.Resampling.LANCZOS);im.save(out,'WEBP',quality=88,method=6)
data['road_pond']={'source':url,'source_page':'https://commons.wikimedia.org/wiki/File:Fishing_Pond_Lake_Tawakoni_State_Park_Texas_2023.jpg','creator':'Larry D. Moore, 2023','license':'CC BY 4.0','license_url':'https://creativecommons.org/licenses/by/4.0/','sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'source_sha1':'55b571c1dcaf871f48b1001c1989bec4c8d94f5d','size':list(im.size),'changes':'Resized and encoded to WebP; localized animated reflection layer in browser. Used as fictional setting, not the original meme location.'}
ledger.write_text(json.dumps(data,indent=2));print('PASS pond photograph',im.size)
