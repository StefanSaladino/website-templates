"""Validate the exact downloaded MP3, not a synthesized substitute."""
import sys,json,hashlib
from pathlib import Path
from mutagen.mp3 import MP3
root=Path(sys.argv[1]); sound=root/'assets/huss-original.mp3'
a=MP3(sound)
assert .3<=a.info.length<=8,('unexpected clip duration',a.info.length)
ledger=root/'ASSET-PROVENANCE.json';d=json.loads(ledger.read_text())
d['huss_original_cue']={'source':sys.argv[2],'source_page':'https://www.myinstants.com/en/instant/huss-huss-huss-534/','duration':round(a.info.length,3),'sha256':hashlib.sha256(sound.read_bytes()).hexdigest(),'note':'Community-uploaded chant attributed to the meme; original recording identity and reuse rights require review. No synthetic audio.'}
ledger.write_text(json.dumps(d,indent=2))
print('PASS source MP3',round(a.info.length,3),d['huss_original_cue']['sha256'])
