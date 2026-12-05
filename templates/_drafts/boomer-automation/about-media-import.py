"""Vendor exactly the three verified CC BY-SA photographs in about-media.json."""
from pathlib import Path
import json, subprocess, tempfile, hashlib
from PIL import Image, ImageOps
root=Path(__file__).resolve().parent
manifest=json.loads((root/'about-media.json').read_text())
for p in manifest['photos']:
    dest=root/p['local']
    if dest.exists():
        with Image.open(dest) as im:
            im.verify()
        print(f"Already vendored: {dest.name}")
        continue
    if not p['original'].startswith('https://upload.wikimedia.org/wikipedia/commons/'):
        raise ValueError('Unexpected photo origin')
    with tempfile.TemporaryDirectory() as tmp:
        source=Path(tmp)/'original.jpg'
        subprocess.run(['curl','--fail','--location','--retry','3','--connect-timeout','20','--max-time','120','--user-agent','BoomerAutomation-Website/1.0 (boomerautomation.com; licensed contextual photography)','--output',str(source),p['original']],check=True)
        with Image.open(source) as original:
            im=ImageOps.exif_transpose(original).convert('RGB')
            im.thumbnail((1600,1600),Image.Resampling.LANCZOS)
            dest.parent.mkdir(exist_ok=True)
            im.save(dest,'WEBP',quality=83,method=6)
        with Image.open(dest) as verify:
            verify.verify()
        print(f"{dest.name}: {dest.stat().st_size} bytes; sha256={hashlib.sha256(dest.read_bytes()).hexdigest()}")
