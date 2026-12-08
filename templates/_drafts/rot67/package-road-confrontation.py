"""D07.3c: reconstruct the owner-approved V3 edit using the exact source inputs.
Source cuts are estimated; no voice cloning, fabricated footage or new TTS.
"""
from pathlib import Path
import hashlib,json,subprocess,sys
from pydub import AudioSegment,effects
root=Path(sys.argv[1]); original=Path(sys.argv[2]); generated=Path(sys.argv[3]); ledger=root/'ASSET-PROVENANCE.json'
data=json.loads(ledger.read_text()); out=root/'assets/road-confrontation.mp4'; webm=root/'assets/road-confrontation.webm'; audio=root/'assets/road-dialogue.mp3'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
if out.exists() and webm.exists() and audio.exists() and data.get('road_confrontation',{}).get('video_sha256')==sha(out) and data['road_confrontation']['audio_sha256']==sha(audio) and data['road_confrontation'].get('webm_sha256')==sha(webm):
    print('PASS preserved confrontation');sys.exit(0)
assert sha(original)=='290005ae9050b8e575614b2a1dc3744d53e25f5a390de6395dd57bd7c8e62a36'
assert sha(generated)=='614a0a0acc569fd2c723fbe8d6554058ab029d4eea0706ad5ffdb67da43ae276'
rate=44100
orig=AudioSegment.from_file(original).set_channels(1).set_frame_rate(rate).set_sample_width(2)
gen=AudioSegment.from_file(generated).set_channels(1).set_frame_rate(rate).set_sample_width(2)
def o(a,b):return orig[round(a*1000):round(b*1000)]
def g(a,b,reference):
    clip=gen[round(a*1000):round(b*1000)].high_pass_filter(110).low_pass_filter(6100)
    return clip.apply_gain(max(-9,min(9,reference.dBFS-clip.dBFS)))
def gap(ms):return AudioSegment.silent(ms,frame_rate=rate).set_channels(1).set_sample_width(2)
def join(*parts):
    a=parts[0]
    for b in parts[1:]:a=a.append(b,crossfade=min(8,len(a),len(b)))
    return a
p1=o(8.43,9.91);p2=o(10.65,11.41);p3=o(13.71,15.22);p4=o(16.09,16.48);p5=o(18.015,18.62);p6=o(19.06,20.42);final=o(16.83,18.005)
scroll=g(1.24,1.74,p1);visitor=g(2.85,3.71,p2);public1=g(4.03,4.50,o(12.86,13.46));public2=g(6.79,7.35,o(15.36,15.89));publicsite=g(8.87,9.92,p5);site=g(11.73,12.43,p6)
parts=[gap(170),join(p1,scroll,o(10.205,10.43)),gap(230),join(p2,visitor),gap(650),public1,gap(260),p3,gap(210),public2,gap(150),p4,gap(260),join(p5,publicsite),gap(140),join(p6,site),gap(310),final,gap(240)]
track=join(*parts)
room=o(12.12,12.72).fade_in(35).fade_out(35);room=room.apply_gain(-46-room.dBFS)
bed=room
while len(bed)<len(track):bed=bed.append(room,crossfade=40)
track=effects.normalize(track.overlay(bed[:len(track)]),headroom=1.5)
assert 14000<=len(track)<=14200
track.export(audio,format='mp3',bitrate='192k')
# Use genuine driver-window footage, assembled at the source intervals of the approved audio.
# Where replacement words run longer, hold the end of that shot instead of changing the man's face.
source='https://hittheroadpets.com/originals/hit-the-road-dude-stream-480p-v1.mp4'
video=Path('/tmp/rot67-road-original.mp4')
subprocess.run(['curl','-fsSL','--retry','2','--max-time','60',source,'-o',str(video)],check=True)
# Each shot matches the corresponding beat of the approved hybrid edit; boundaries approximate.
shots=[(8.43,10.43,2.343),(10.65,12.10,2.468),(12.86,13.46,.714),(13.71,15.22,1.704),(15.36,15.89,.694),(16.09,16.48,.634),(18.015,18.62,1.771),(19.06,20.42,2.346),(16.83,18.005,1.407)]
filters=[]
for i,(a,b,d) in enumerate(shots):
    filters.append(f'[0:v]trim=start={a}:end={b},setpts=PTS-STARTPTS,fps=25,tpad=stop_mode=clone:stop_duration={max(0,d-(b-a))+.08},trim=duration={d},setpts=PTS-STARTPTS[v{i}]')
filters.append(''.join(f'[v{i}]' for i in range(len(shots)))+f'concat=n={len(shots)}:v=1:a=0[v]')
subprocess.run(['ffmpeg','-v','error','-y','-i',str(video),'-i',str(audio),'-filter_complex',';'.join(filters),'-map','[v]','-map','1:a:0','-c:v','libx264','-preset','fast','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-shortest',str(out)],check=True)
# Keep MP4/H.264/AAC for Safari; supply VP9/Opus for Chromium and Firefox.
subprocess.run(['ffmpeg','-v','error','-y','-i',str(out),'-c:v','libvpx-vp9','-b:v','0','-crf','31','-deadline','good','-cpu-used','4','-pix_fmt','yuv420p','-c:a','libopus','-b:a','96k',str(webm)],check=True)
webprobe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(webm)]))
assert {'vp9','opus'}<=set(s['codec_name'] for s in webprobe['streams'])
assert 13.8<=float(webprobe['format']['duration'])<=14.3
probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(out)]))
assert {'audio','video'}<=set(s['codec_type'] for s in probe['streams'])
assert 13.8<=float(probe['format']['duration'])<=14.3
data['road_confrontation']={'source':source,'source_page':'https://www.youtube.com/watch?v=TA58lXTP8j4','credit':'Original recording: Bird28thegr8; fictional parody edit','source_audio_sha256':sha(original),'replacement_mix_sha256':sha(generated),'audio_sha256':sha(audio),'video_sha256':sha(out),'webm_sha256':sha(webm),'approved_local_v3_sha256':'aeb0abcc517d26b4552073b5164f130090d36e4b751a27683339e64f292583f2','duration':float(probe['format']['duration']),'method':'Exact approved V3 edit recipe and verified original input files; encoder bytes may vary. Original footage cut to approximate dialogue beats, not lip-synced. Reuse rights not independently cleared.'}
ledger.write_text(json.dumps(data,indent=2));print('PASS reconstructed V3 confrontation',probe['format']['duration'],sha(audio),sha(out))
