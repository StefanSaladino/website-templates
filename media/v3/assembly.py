"""Assemble clean clips without inventing real-time source frames."""
import bisect, json, os, shutil, subprocess
from pathlib import Path
from capture import ROOT,FPS,W,H,save_json

def ff(*args):
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",*map(str,args)],check=True)

def assemble(info):
    parts=[]; cadence={}
    for clip in info["clips"]:
        folder=Path(clip["folder"]); rows=json.loads((folder/"frames.json").read_text())
        out=ROOT/(clip["id"]+".mp4")
        if clip["mode"]=="stepped": pattern=folder/"%05d.jpg"
        else:
            times=[r["wall_ms"] for r in rows]
            start=clip["start_wall_ms"];end=clip["end_wall_ms"]
            rate=clip.get('clock_rate',1)
            frame_count=round((end-start)*rate*FPS/1000)
            dest=ROOT/(clip["id"]+"-cfr");dest.mkdir(exist_ok=True)
            selected=[]
            for i in range(frame_count):
                t=start+i*1000/(FPS*rate)
                j=max(0,min(len(times)-1,bisect.bisect_right(times,t)-1))
                selected.append(j)
                source=folder/f"{j:05d}.jpg"; target=dest/f"{i:05d}.jpg"
                if not target.exists(): os.link(source,target)
            pattern=dest/"%05d.jpg"
            gaps=[(b-a)/1000 for a,b in zip(times,times[1:])]
            cadence[clip["id"]]={"observed_source_frames":len(times),"output_frames":frame_count,"unique_selected_frames":len(set(selected)),"max_gap_seconds":max(gaps,default=0)*rate,"mean_source_fps":(len(times)-1)/max(.001,(times[-1]-times[0])/1000*rate),"wall_capture_fps":(len(times)-1)/max(.001,(times[-1]-times[0])/1000),"clock_rate":rate,"resampled_to_cfr":True}
        ff("-framerate",FPS,"-i",pattern,"-an","-vf",f"scale={W}:{H},setsar=1","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-r",FPS,"-preset","fast","-crf","19",out)
        parts.append(out)
    listing=ROOT/"concat.txt";listing.write_text("\n".join("file '"+str(x.resolve())+"'" for x in parts)+"\n")
    target=ROOT/"ROT67-R01-Desktop-Proof.mp4"
    ff("-f","concat","-safe","0","-i",listing,"-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v:0","-map","1:a:0","-c:v","copy","-c:a","aac","-b:a","96k","-shortest","-movflags","+faststart",target)
    save_json(ROOT/"cadence.json",cadence)
    return target
