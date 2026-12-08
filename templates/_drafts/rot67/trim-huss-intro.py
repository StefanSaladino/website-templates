"""Preserve the downloaded spoken meme setup, removing trailing HUSS cues if present."""
import sys,json,hashlib,subprocess,math,array
from pathlib import Path
from mutagen.mp3 import MP3
root=Path(sys.argv[1]); raw=Path(sys.argv[2]); out=root/'assets/huss-intro.mp3'
duration=MP3(raw).info.length
assert 2.5<=duration<=15,('unexpected source length',duration)
# Decode to mono for envelope detection; the existing approved HUSS cue stays untouched.
pcm=subprocess.check_output(['ffmpeg','-v','error','-i',str(raw),'-f','s16le','-ac','1','-ar','16000','-'])
samples=array.array('h',pcm); step=240
env=[math.sqrt(sum(x*x for x in samples[i:i+step])/max(1,len(samples[i:i+step]))) for i in range(0,len(samples),step)]
peak=max(env); groups=[]; start=None; end=None
for i,v in enumerate(env):
    if v>peak*.13:
        if start is None:start=i
        elif i-end>8:groups.append((start,end));start=i
        end=i
if start is not None:groups.append((start,end))
valid=[(a*.015,(z+1)*.015) for a,z in groups if (z-a+1)*.015>.10]
# The listed recording includes setup and refrain; identify three short separated final breaths.
tail=valid[-3:]
cut=duration
if len(valid)>=4 and tail[0][0]>2.0 and all(.10<z-a<1.4 for a,z in tail):
    cut=max(2.0,tail[0][0]-.025)
assert 2.0<=cut<=12,('unexpected intro boundary',cut,valid)
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(raw),'-t',str(cut),'-vn','-ac','1','-ar','44100','-b:a','96k',str(out)],check=True)
ledger=root/'ASSET-PROVENANCE.json'; data=json.loads(ledger.read_text())
data['huss_spoken_intro']={'source':'https://www.myinstants.com/media/sounds/in-this-town-huss.mp3','source_page':'https://www.myinstants.com/en/instant/in-this-town-huss-69270/','source_duration':duration,'trim_end':cut,'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'note':'Community soundboard listing matches requested line; exact original voice and automatic trim require listening review. No synthesized speech.'}
ledger.write_text(json.dumps(data,indent=2))
print('PASS intro audio',cut,'source length',duration,'groups',valid)
