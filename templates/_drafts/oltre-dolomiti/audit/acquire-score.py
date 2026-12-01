import hashlib,json,pathlib,subprocess,tempfile
root=pathlib.Path(__file__).resolve().parents[1]
source=json.loads((root/'score-source.json').read_text())
def run(*args):subprocess.run(args,check=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def probe(p):return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(p)]))
with tempfile.TemporaryDirectory() as temp:
 p=pathlib.Path(temp)/'original.mp3'
 run('curl','--fail','--location','--retry','3','--max-time','120','--output',str(p),source['download'])
 info=probe(p)
 assert any(x['codec_type']=='audio' for x in info['streams'])
 duration=float(info['format']['duration'])
 assert 240<duration<280,duration
 out=root/'assets'/'skyward.mp3'
 run('ffmpeg','-v','error','-y','-i',str(p),'-map','0:a:0','-vn','-c:a','libmp3lame','-b:a','128k','-ar','44100','-ac','2',str(out))
 derived=probe(out)
 assert abs(float(derived['format']['duration'])-duration)<1
 (root/'assets'/'score-provenance.json').write_text(json.dumps(dict(source=source,originalSha256=sha(p),duration=duration,file=out.name,sha256=sha(out),bytes=out.stat().st_size),indent=2)+'\n')
 print('SCORE VERIFIED',duration,out.stat().st_size)
