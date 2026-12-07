import hashlib,json,re
from pathlib import Path
from PIL import Image
root=Path(__file__).parent
manifest=json.loads((root/'photos/provenance.json').read_text())['photos']
ledger={x['id']:x for x in json.loads((root/'sources.json').read_text())['photos']}
html=(root/'index.html').read_text()
assert 'images.pexels.com/' not in html
refs=set(re.findall(r'photos/(\d+-\d+\.webp)',html))
assert refs=={x['file'] for x in manifest}
for p in manifest:
    f=root/'photos'/p['file']
    assert hashlib.sha256(f.read_bytes()).hexdigest()==p['derivativeSha256']
    assert p['originalSha256']==ledger[p['sourceId']]['sha256']
    with Image.open(f) as im:assert im.format=='WEBP' and im.size==(p['width'],p['height'])
print('All local photo references, hashes, dimensions and original provenance verified.')
