"""Verify S04/S05 frame counts, source-to-delivery alignment and duration offline.
Optionally pass the native PNG directory to compare the 30 fps fallback and MP4.
"""
from pathlib import Path
import json,subprocess,sys
import numpy as np
from PIL import Image
p=Path(__file__).resolve().parents[1]
def probe(path):
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-of','json','-select_streams','v:0','-show_entries','stream=codec_name,width,height,avg_frame_rate,nb_read_frames:format=duration',str(path)]))
    row=info['streams'][0]
    row['seconds']=float(info['format']['duration'])
    return row
def frame(path,index):
    return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-vf',f'select=eq(n\\,{index})','-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-']),np.uint8)
def rgb(im,size):
    return np.asarray(im.convert('RGB').resize(size,Image.Resampling.LANCZOS)).astype(float)
def mae(im,reference):
    return round(float(np.abs(im-reference).mean()),3)
report={}
for f in [p/'s04/serve.mp4',*sorted(p.glob('s05-*.*'))]:
    if f.suffix not in ['.mp4','.webm']: continue
    row=probe(f)
    report[f.name]=row
    assert row['codec_name']==('h264' if f.suffix=='.mp4' else 'vp9')
    serving=f.name=='serve.mp4'
    assert int(row['nb_read_frames'])==(517 if serving else 162)
    assert row['avg_frame_rate']==('60/1' if serving else '30/1')
    assert abs(row['seconds']-(517/60 if serving else 162/30))<.005
    if serving:
        assert (row['width'],row['height'])==(1728,960)
    else:
        assert (row['width'],row['height'])==((576,1152) if 'tall' in f.name else (1152,720))
assert len(report)==5
states=[json.loads(r) for r in (p/'source/s04-assets/camera.ndjson').read_text().splitlines()]
assert len(states)==517 and abs(states[-1]['level_mm']-123.05128)<.001
glass=Image.open(p/'s04-glass.webp')
assert glass.size==(1792,1792)
assert len(list((p/'s04').glob('frames-*.webp')))==17
for n in range(17):
    with Image.open(p/f's04/frames-{n}.webp') as tiles:
        assert tiles.size==(4032,2240)
        tiles.load()
def sample(f):
    n=f//2
    assert f%2==0
    x=1008*(n%4)+448;y=560*((n%16)//4)
    return rgb(Image.open(p/f's04/frames-{n//16}.webp').crop((x,y,x+560,y+560)),(560,560))
final=frame(p/'s04/serve.mp4',516).reshape(960,1728,3)[:,768:,:]
report['held_mae_rgb8']={'video':mae(final,rgb(glass,(960,960))),'tiles':mae(sample(516),rgb(glass,(560,560)))}
assert max(report['held_mae_rgb8'].values())<5
if len(sys.argv)>1:
    for i in [0,38,120,178,218,312,426,516]:
        ref=Image.open(Path(sys.argv[1])/f'{i:04}.png')
        error=mae(sample(i),rgb(ref,(560,560)))
        assert error<6,(i,error)
        report.setdefault('fallback_mae_rgb8',{})[i]=error
print(json.dumps(report,indent=2))
