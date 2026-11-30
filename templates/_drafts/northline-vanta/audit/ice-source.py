from pathlib import Path
from PIL import Image
import hashlib, json, sys
root=Path(sys.argv[1]); source=root/'source.jpg'
with Image.open(source) as im:
    im.load()
    if im.width<800 or im.height<400: raise ValueError('Source too small')
    preview=im.convert('RGB')
    preview.thumbnail((900,900))
    preview.save(root/'source-review.jpg',quality=85,optimize=True)
    info={'source':'https://www.pexels.com/photo/a-person-ice-skating-on-ice-rink-6468935/','author':'Tony Schnagl','license':'https://www.pexels.com/license/','source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'dimensions':[im.width,im.height],'review':'unapproved source only; no texture extraction or publication'}
(root/'source-review.json').write_text(json.dumps(info,indent=2)+'\n')
print(json.dumps(info))
