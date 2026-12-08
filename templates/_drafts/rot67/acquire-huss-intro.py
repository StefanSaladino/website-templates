"""Acquire publicly offered downloadable audio; preserve known HUSS rep asset."""
import sys,subprocess
from pathlib import Path
ROOT=Path(sys.argv[1])
URL='https://husshusshuss.app/static/huss/gym-soundboard-v1.mp3'
PAGE='https://husshusshuss.app/sound/'
raw=Path('/tmp/huss-intro-candidate.mp3')
subprocess.run(['curl','--fail','--location','--retry','1','--max-time','25','--user-agent','Mozilla/5.0','--referer',PAGE,URL,'-o',str(raw)],check=True)
duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(raw)],text=True).strip())
assert 12<=duration<=18,('unexpected 15-second reference clip duration',duration)
subprocess.run([sys.executable,str(Path(__file__).with_name('trim-huss-intro.py')),str(ROOT),str(raw),URL,PAGE],check=True)
