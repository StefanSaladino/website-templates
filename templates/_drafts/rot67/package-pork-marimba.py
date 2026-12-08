"""Package the publicly listed classic iPhone Marimba recording, not a synthesized replacement."""
import hashlib,json,subprocess,sys
from pathlib import Path
from mutagen.mp3 import MP3
root=Path(sys.argv[1]); out=root/'assets/pork-marimba.mp3'; ledger=root/'ASSET-PROVENANCE.json'; data=json.loads(ledger.read_text())
if out.exists() and data.get('pork_marimba',{}).get('sha256')==hashlib.sha256(out.read_bytes()).hexdigest():
    print('PASS preserved Marimba',MP3(out).info.length);sys.exit(0)
raw=Path('/tmp/pork-marimba.mp3')
url='https://www.myinstants.com/media/sounds/marimba.mp3'
subprocess.run(['curl','--fail','--location','--retry','2','--max-time','30','--user-agent','Mozilla/5.0',url,'-o',str(raw)],check=True)
duration=MP3(raw).info.length
assert 2<=duration<=60,('unexpected ringtone duration',duration)
out.write_bytes(raw.read_bytes())
data['pork_marimba']={'source':url,'source_page':'https://www.myinstants.com/en/instant/marimba-classics-iphonesios/','duration':duration,'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'note':'Community-uploaded recording labeled classic iPhone Marimba. No synthesized replacement. Apple ringtone rights not independently cleared; review before public or commercial release.'}
ledger.write_text(json.dumps(data,indent=2));print('PASS Marimba download',duration)
