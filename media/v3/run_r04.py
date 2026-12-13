"""R04 editorial assembly from R01 coast, R03 opening and validated R04 raw clips.
The measured EDL is separate from candidate copy. No unreviewed focus is allowed.
"""
import argparse,bisect,json,subprocess
from pathlib import Path
from PIL import Image,ImageDraw
from edl import Note,digest,timeline
from overlay import render,layout
from run_r03 import ff

FPS=30
ACTORS=("tralalero","patapim","bombardiro")
def read(p):return json.loads(p.read_text())
def need(ok,msg):
    if not ok:raise ValueError(msg)
def selected(clip,rows):
    ts=[r["wall_ms"] for r in rows];rate=clip["clock_rate"]
    need(ts==sorted(ts),"Unordered frame timestamps")
    return [max(0,min(len(ts)-1,bisect.bisect_right(ts,clip["start_wall_ms"]+i*1000/(FPS*rate))-1)) for i in range(round(clip["duration"]*FPS))]

def main():
    p=argparse.ArgumentParser()
    for arg in ("capture","coast","opening","edl","out"):p.add_argument("--"+arg,required=True)
    a=p.parse_args();root=Path(a.capture);coast=Path(a.coast);opening=Path(a.opening);out=Path(a.out);out.mkdir(exist_ok=True,parents=True)
    qa=read(root/"coastal-qa.json");info=read(root/"coastal-capture.json");plan=read(Path(a.edl));copy=read(Path(__file__).with_name("r04-coastal-note-plan.json"))
    rev=plan["source_revision"];need(plan["review_status"]=="measured","Measured visual review required")
    need(qa["passed"] and all(x["source_revision"]==rev for x in (qa,info,copy)),"Capture QA or source mismatch")
    need(read(coast/"qa.json")["passed"] and read(coast/"capture.json")["source_revision"]==rev,"R01 coast source mismatch")
    prior=read(opening/"r03-evidence.json");original=opening/"ROT67-R03-Opening-and-Optical-Transition.mp4"
    need(prior["source_revision"]==rev and digest(original)==prior["sha256"],"R03 opening integrity mismatch")
    need(tuple(s["actor"] for s in plan["scenes"])==ACTORS,"Actor sequence mismatch")
    evidence=[];prepared=[];used=set()
    for scene,source_copy in zip(plan["scenes"],copy["scenes"]):
        name=scene["actor"];idx=ACTORS.index(name);folder=root/name;rows=read(folder/"frames.json");samples=read(folder/"samples.json")
        clip=next(x for x in info["clips"] if x["id"]==name);sel=selected(clip,rows)
        expected={n["id"]:n for n in source_copy["notes"]};notes=[];last=-1
        need(len(scene["notes"])==2,"Exactly two distinct notes required for "+name)
        for item in scene["notes"]:
            raw=item.copy();phase=raw.pop("phase");src=raw["frame"];f=folder/f"{src:05d}.jpg"
            need(raw["id"] in expected and raw["id"] not in used,"Unexpected or repeated note")
            used.add(raw["id"]);need(phase==expected[raw["id"]]["phase"],"Note phase mismatch")
            need(0<=src<len(rows) and digest(f)==raw["evidence_sha256"],"Evidence hash mismatch")
            indexes=[i for i,j in enumerate(sel) if j==src];need(indexes,"Evidence frame not present in playback")
            raw["frame"]=indexes[len(indexes)//2];need(raw["frame"]>last,"Evidence out of order");last=raw["frame"]
            st=min(samples,key=lambda x:abs(x["wall_ms"]-rows[src]["wall_ms"]));delta=abs(st["wall_ms"]-rows[src]["wall_ms"])*clip["clock_rate"]
            actor=st["actors"][idx];need(delta<=60 and actor["encounter"]==name,"State timestamp/actor mismatch")
            if phase=="arrival":
                need(actor["state"]=="entering" and st["locked"] and actor["disabled"],"Not an entering/locked frame")
            elif phase=="settled-card":
                need(actor["state"]=="settled" and actor["card"]=="open" and not actor["disabled"] and not actor["card_inert"] and not st["locked"],"Not a settled interactive card")
            else:raise ValueError("Unknown evidence phase")
            n=Note(**raw);x,y,w,h=n.focus
            need(min(x,y)>=0 and min(w,h)>=.025 and x+w<=1 and y+h<=1 and w*h<=.38,"Invalid focus")
            need(n.hold>=max(2.7,len((n.title+" "+n.body).split())/3.3),"Insufficient reading time")
            im=Image.open(f).convert("RGB");need(im.size==(1280,720),"Unexpected source resolution")
            focus,panel,_,_=layout(im,n)
            render(im,n,n.hold/2,FPS).save(out/(n.id+".jpg"),quality=95)
            evidence.append({"note":n.id,"actor":name,"phase":phase,"raw_frame":src,"playback_frame":n.frame,"sha256":raw["evidence_sha256"],"focus_px":focus,"panel_px":panel,"nearest_state_offset_ms":delta,"state":actor,"locked":st["locked"]})
            notes.append(n)
        prepared.append((name,folder,sel,notes))
    # Preserve R01's entire unannotated warm-light/coastal reveal.
    frames=out/"frames";frames.mkdir(exist_ok=True);pos=0;edits=[]
    def put(im):
        nonlocal pos
        im.save(frames/f"{pos:05d}.jpg",quality=94,subsampling=0);pos+=1
    reveal=coast/"coast";rr=read(reveal/"frames.json")
    for i,r in enumerate(rr):
        need(r["frame_id"]==i,"Coast frame mismatch");put(Image.open(reveal/f"{i:05d}.jpg").convert("RGB"))
    edits.append({"clip":"coastal-reveal","type":"play","global_output_frame":0,"frames":len(rr)})
    for name,folder,sel,notes in prepared:
        by={n.id:n for n in notes}
        for seg in timeline(0,len(sel)-1,notes,FPS):
            seg["clip"]=name;seg["global_output_frame"]=pos;edits.append(seg)
            if seg["type"]=="play":
                for k in range(seg["source_start"],seg["source_end"]+1):put(Image.open(folder/f"{sel[k]:05d}.jpg").convert("RGB"))
            else:
                n=by[seg["note_id"]];im=Image.open(folder/f"{sel[n.frame]:05d}.jpg").convert("RGB")
                for i in range(seg["frames"]):put(render(im,n,i/FPS,FPS))
    ext=out/"ROT67-R04-Coastal-Chapter.mp4"
    ff("-framerate",FPS,"-i",frames/"%05d.jpg","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v","-map","1:a","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-r",FPS,"-crf","19","-c:a","aac","-shortest","-movflags","+faststart",ext)
    target=out/"ROT67-R04-Through-the-Coastal-Collection.mp4"
    ff("-i",original,"-i",ext,"-filter_complex","[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]","-map","[v]","-map","[a]","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-r",FPS,"-crf","18","-c:a","aac","-movflags","+faststart",target)
    for f in (ext,target):subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(f),"-f","null","-"],check=True)
    sheet=Image.new("RGB",(1280,3*360))
    for i,n in enumerate(evidence):
        im=Image.open(out/(n["note"]+".jpg"));im.thumbnail((640,360));sheet.paste(im,((i%2)*640,(i//2)*360))
    sheet.save(out/"r04-annotation-contact.jpg",quality=94)
    (out/"r04-evidence.json").write_text(json.dumps({"source_revision":rev,"opening_sha256":prior["sha256"],"notes":evidence,"timeline":edits,"extension_frames":pos,"sha256":digest(target),"chapter_sha256":digest(ext),"visual_approval":"pending","audio":"silent review"},indent=2))
if __name__=="__main__":main()
