"""Continuity-only derivatives from existing, verified 1080p footage.
Never overwrite the approved original media. No generated frames, optical
flow, retiming, crops, substitutions or changes to scene order.
"""
import hashlib,json,pathlib,subprocess,statistics,math
root=pathlib.Path(__file__).resolve().parents[1]
assets=root/'assets'; out=assets/'edit'; out.mkdir(exist_ok=True)
plan=json.loads((root/'edit-plan.json').read_text())
provenance=json.loads((assets/'provenance.json').read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run(*a):subprocess.run(a,check=True)
def probe(p):
    return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(p)]))
def cap(x,n):return max(-n,min(n,x))
def sample(p,t):
    raw=subprocess.check_output(['ffmpeg','-v','error','-ss',str(round(t,3)),'-i',str(p),'-frames:v','1','-vf','scale=160:90,format=rgb24','-f','rawvideo','-'])
    assert len(raw)==160*90*3,(p,t,len(raw))
    rgb=list(zip(raw[0::3],raw[1::3],raw[2::3]))
    l=statistics.mean((.2126*r+.7152*g+.0722*b)/255 for r,g,b in rgb)
    c=statistics.mean((max(r,g,b)-min(r,g,b))/255 for r,g,b in rgb)
    return l,c
def stats(p,times):
    values=[sample(p,t) for t in times]
    return tuple(statistics.mean(x[k] for x in values) for k in (0,1))
shots=[]
for spec in plan['shots']:
    slug=spec['slug'];p=assets/(slug+'-1080.mp4')
    # Original source hashes are already recorded; independently check the
    # actual chosen derivative against the manifest, not just its filename.
    original=next(x for x in provenance if x['slug']==slug)
    entry=next(x for x in original['derivatives'] if x['file']==p.name)
    assert sha(p)==entry['sha256'],p
    dur=float(probe(p)['format']['duration'])
    start=spec['head'];end=dur-spec['tail'];length=end-start
    assert length>8 and start+spec['tail']<=.6
    s=dict(spec,source=p,sourceHash=sha(p),duration=length,sourceDuration=dur,
        first=stats(p,[start+.08,start+.24,start+.44]),
        last=stats(p,[end-.48,end-.28,end-.08]),
        inBrightness=0.,outBrightness=0.,inSaturation=0.,outSaturation=0.)
    shots.append(s)
pairs=[]
for a,b in zip(shots,shots[1:]):
    la,ca=a['last'];lb,cb=b['first']
    # Match toward the midpoint of adjacent real frames, not to a universal
    # look. Deliberately cap the correction: different landscapes should
    # remain different. The middle of each shot receives zero correction.
    delta=cap((lb-la)*.25,plan['maxBrightnessDelta'])
    a['outBrightness']=delta;b['inBrightness']=-delta
    a['outSaturation']=cap((cb-ca)*.25/max(ca,.03),plan['maxSaturationDelta'])
    b['inSaturation']=cap((ca-cb)*.25/max(cb,.03),plan['maxSaturationDelta'])
    pairs.append(dict(fromShot=a['slug'],toShot=b['slug'],originalLumaGap=abs(la-lb),originalChromaGap=abs(ca-cb)))
results=[]
for s in shots:
    slug=s['slug'];p=s['source'];dur=s['duration'];edge=plan['edgeSeconds']
    # Ramps are restricted to the first/last 1.2s; never touch the center.
    w0=f'max(0,1-t/{edge})'
    w1=f'max(0,1-({dur:.5f}-t)/{edge})'
    bright=f'{s["inBrightness"]:.7f}*{w0}+{s["outBrightness"]:.7f}*{w1}'
    sat=f'1+{s["inSaturation"]:.7f}*{w0}+{s["outSaturation"]:.7f}*{w1}'
    grade=f"eq=brightness='{bright}':saturation='{sat}':eval=frame"
    files=[]
    for h,codec,ext in [(1080,'libx264','mp4'),(720,'libx264','mp4'),(720,'libvpx-vp9','webm')]:
        dest=out/f'{slug}-{h}.{ext}'
        opts=['-c:v',codec,'-pix_fmt','yuv420p','-g','50']
        if ext=='mp4':opts+=['-preset','fast','-crf','21' if h==1080 else '23','-maxrate','3600k' if h==1080 else '1800k','-bufsize','7200k' if h==1080 else '3600k','-movflags','+faststart']
        else:opts+=['-deadline','good','-cpu-used','5','-row-mt','1','-threads','4','-crf','32','-b:v','0']
        run('ffmpeg','-v','error','-y','-ss',str(s['head']),'-i',str(p),'-t',f'{dur:.5f}','-an','-vf',grade+f',scale=-2:{h}',*opts,str(dest))
        meta=probe(dest);v=next(x for x in meta['streams'] if x['codec_type']=='video')
        assert int(v['height'])==h and abs(float(meta['format']['duration'])-dur)<.15 and not any(x['codec_type']=='audio' for x in meta['streams'])
        assert dest.stat().st_size<10000000
        files.append(dict(file=dest.name,sha256=sha(dest),bytes=dest.stat().st_size))
    edited=out/f'{slug}-1080.mp4';poster=out/f'{slug}.jpg'
    run('ffmpeg','-v','error','-y','-ss','0.08','-i',str(edited),'-frames:v','1','-vf','scale=1600:-2','-q:v','3',str(poster))
    files.append(dict(file=poster.name,sha256=sha(poster),bytes=poster.stat().st_size))
    s['editedFirst']=stats(edited,[.08,.24,.44]);s['editedLast']=stats(edited,[dur-.48,dur-.28,dur-.08])
    results.append({k:v for k,v in s.items() if k!='source'}|{'source':p.name,'derivatives':files})
# True before/after contact sheets: left source tail, right source head,
# then the corresponding edited tail/head. No synthetic footage.
for i,(a,b) in enumerate(zip(shots,shots[1:])):
    images=[]
    for s,which,edited in [(a,'tail',False),(b,'head',False),(a,'tail',True),(b,'head',True)]:
        p=out/f'{s["slug"]}-1080.mp4' if edited else s['source']
        t=(s['duration']-.12 if which=='tail' else .12) if edited else (s['sourceDuration']-.12 if which=='tail' else .12)
        images.append(subprocess.check_output(['ffmpeg','-v','error','-ss',str(t),'-i',str(p),'-frames:v','1','-vf','scale=640:360','-f','image2pipe','-vcodec','png','-']))
    import tempfile
    with tempfile.TemporaryDirectory() as tmp:
        f=[]
        for j,bits in enumerate(images):
            p=pathlib.Path(tmp)/f'{j}.png';p.write_bytes(bits);f.append(p)
        argv=['ffmpeg','-v','error','-y']
        for p in f:argv+=['-i',str(p)]
        run(*argv,'-filter_complex','[0:v][1:v]hstack[top];[2:v][3:v]hstack[bottom];[top][bottom]vstack','-frames:v','1','-q:v','2',str(root/'audit'/f'continuity-{i+1}.jpg'))
    pairs[i]['editedLumaGap']=abs(a['editedLast'][0]-b['editedFirst'][0])
    pairs[i]['editedChromaGap']=abs(a['editedLast'][1]-b['editedFirst'][1])
report={'plan':plan,'shots':results,'boundaries':pairs}
(out/'continuity-provenance.json').write_text(json.dumps(report,indent=2)+'\n')
print('CONTINUITY EDIT VERIFIED',json.dumps(pairs))
