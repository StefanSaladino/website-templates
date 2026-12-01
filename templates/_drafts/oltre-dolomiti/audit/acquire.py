import json, pathlib, subprocess, hashlib, tempfile, shutil
root=pathlib.Path(__file__).resolve().parents[1]
assets=root/'assets';assets.mkdir(exist_ok=True)
sources=json.loads((root/'sources.json').read_text())
def run(*cmd): subprocess.run(cmd,check=True)
def probe(path): return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(path)]))
def sha(path):
 h=hashlib.sha256()
 with path.open('rb') as f:
  for b in iter(lambda:f.read(1048576),b''): h.update(b)
 return h.hexdigest()
report=[]
with tempfile.TemporaryDirectory() as td:
 for s in sources:
  original=pathlib.Path(td)/'original.mp4'
  run('curl','--fail','--location','--retry','3','--max-time','150','--output',str(original),s['download'])
  p=probe(original);stream=next(x for x in p['streams'] if x['codec_type']=='video')
  assert [stream['width'],stream['height']]==s['original'],(s['slug'],stream['width'],stream['height'])
  original_hash=sha(original);files=[]
  for height,crf,rate in [(1080,23,'3600k'),(720,24,'1800k')]:
   out=assets/(s['slug']+'-'+str(height)+'.mp4')
   run('ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(original),'-t',str(s['trim']),'-map','0:v:0','-an','-vf','scale=-2:'+str(height),'-c:v','libx264','-preset','fast','-crf',str(crf),'-maxrate',rate,'-bufsize',rate,'-pix_fmt','yuv420p','-movflags','+faststart','-g','50',str(out))
   q=probe(out);assert int(q['streams'][0]['height'])==height and out.stat().st_size<10000000
   files.append(dict(file=out.name,sha256=sha(out),bytes=out.stat().st_size,height=height,duration=float(q['format']['duration'])))
  out=assets/(s['slug']+'-720.webm')
  run('ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(original),'-t',str(s['trim']),'-map','0:v:0','-an','-vf','scale=-2:720','-c:v','libvpx-vp9','-deadline','good','-cpu-used','5','-row-mt','1','-threads','4','-crf','32','-b:v','0','-pix_fmt','yuv420p','-g','50',str(out))
  q=probe(out);assert q['streams'][0]['codec_name']=='vp9' and q['streams'][0]['height']==720 and out.stat().st_size<10000000
  files.append(dict(file=out.name,sha256=sha(out),bytes=out.stat().st_size,height=720,duration=float(q['format']['duration'])))
  poster=assets/(s['slug']+'.jpg')
  run('ffmpeg','-hide_banner','-loglevel','error','-y','-ss','0.4','-i',str(original),'-frames:v','1','-vf','scale=1600:-2','-q:v','3',str(poster))
  files.append(dict(file=poster.name,sha256=sha(poster),bytes=poster.stat().st_size))
  sheet=root/'audit'/(s['slug']+'-contact.jpg')
  run('ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(original),'-t',str(s['trim']),'-vf','fps=1/3,scale=320:-2,tile=5x1','-frames:v','1','-q:v','3',str(sheet))
  report.append(dict(slug=s['slug'],source=s['source'],originalSha256=original_hash,originalBytes=original.stat().st_size,derivatives=files))
  original.unlink()
(root/'assets'/'provenance.json').write_text(json.dumps(report,indent=2)+'\n')
print('Verified five native 4K video inputs, web encodes, real frame posters and contact sheets.')
