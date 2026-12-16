"""Package a completed S03 motion artifact into the isolated review page.
Usage: python package-s03-review.py ARTIFACT_DIR OUTPUT_DIR
Uses the first/last decoded frames of the actual delivered movie so the
resting glass matches playback; no substituted still or fabricated media.
"""
from pathlib import Path
import subprocess,shutil,json,sys
src,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
html=Path(__file__).resolve().parents[1]/'s03.html'
shutil.copy2(html,out/'s03.html')
report={}
for gate in ('wide','tall'):
    name='s03-'+gate
    for ext in ('mp4','webm'):
        f=src/(name+'.'+ext)
        assert f.is_file() and f.stat().st_size>0, f
        shutil.copy2(f,out/f.name)
    movie=out/(name+'.mp4')
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-count_frames','-show_streams','-of','json',str(movie)]))['streams'][0]
    count=int(info['nb_read_frames'])
    assert count>=258 and 8.5<=float(info['duration'])<=8.8
    for state,index in [('first',0),('last',count-1)]:
        dest=out/(name+'-'+state+'.webp')
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(movie),'-vf',f'select=eq(n\\,{index})','-frames:v','1','-c:v','libwebp','-lossless','1',str(dest)],check=True)
        assert dest.is_file() and dest.stat().st_size>0
    report[gate]={'decoded_frames':count,'duration_seconds':float(info['duration']),'dimensions':[info['width'],info['height']],'first_frame':0,'last_frame':count-1}
(out/'review-package.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
