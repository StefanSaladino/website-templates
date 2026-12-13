"""R03: retain R02 opening, add optical targeting and paired numeral evidence."""
import argparse,bisect,json,subprocess,hashlib
from pathlib import Path
from PIL import Image
from edl import Note,digest,timeline
from overlay import render,layout

def ff(*args):
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",*map(str,args)],check=True)

def main():
    p=argparse.ArgumentParser();p.add_argument("--capture",required=True);p.add_argument("--opening",required=True);p.add_argument("--out",required=True);a=p.parse_args()
    root=Path(a.capture);opening=Path(a.opening);out=Path(a.out);out.mkdir(exist_ok=True,parents=True)
    plan=json.loads(Path(__file__).with_name("r03-optical-edl.json").read_text())
    info=json.loads((root/"capture.json").read_text())
    assert json.loads((root/"qa.json").read_text())["passed"] and info["source_revision"]==plan["source_revision"]
    proof=json.loads((opening/"proof.json").read_text());original=opening/"ROT67-R02-Annotation-Proof.mp4"
    assert proof["source_revision"]==plan["source_revision"] and digest(original)==proof["sha256"]
    fps=plan["fps"];frames=out/"frames";frames.mkdir(exist_ok=True);pos=0;evidence=[];segments_all=[]
    def put(im):
        nonlocal pos
        im.save(frames/f"{pos:05d}.jpg",quality=94,subsampling=0);pos+=1
    for scene in plan["scenes"]:
        name=scene["folder"];folder=root/name;rows=json.loads((folder/"frames.json").read_text());clip=next(c for c in info["clips"] if c["id"]==name)
        if clip["mode"]=="stepped": selected=list(range(len(rows)))
        else:
            times=[r["wall_ms"] for r in rows];rate=clip["clock_rate"]
            selected=[max(0,min(len(times)-1,bisect.bisect_right(times,clip["start_wall_ms"]+i*1000/(fps*rate))-1)) for i in range(round(clip["duration"]*fps))]
        notes=[];last=-1
        for item in scene["notes"]:
            raw=item.copy();active=raw.pop("expected_active",None);src=raw["frame"];image=folder/f"{src:05d}.jpg"
            assert digest(image)==raw["evidence_sha256"],"Evidence digest mismatch"
            indices=[i for i,k in enumerate(selected) if k==src];assert indices,"Evidence not in playback"
            raw["frame"]=indices[len(indices)//2];assert raw["frame"]>last;last=raw["frame"]
            n=Note(**raw);x,y,w,h=n.focus;assert min(x,y)>=0 and min(w,h)>=.025 and x+w<=1 and y+h<=1 and w*h<=.38
            assert n.hold>=max(2.7,len((n.title+" "+n.body).split())/3.3)
            detail={"id":n.id,"raw_frame":src,"playback_frame":n.frame,"sha256":raw["evidence_sha256"],"focus":n.focus}
            if active:
                states=json.loads((root/"exhibition-state.json").read_text());state=min(states,key=lambda r:abs(r["wall_ms"]-rows[src]["wall_ms"]));delta=abs(state["wall_ms"]-rows[src]["wall_ms"])*clip["clock_rate"]
                assert delta<=50,"State sample too far from evidence frame"
                d=state["stage"];other="6" if active=="7" else "7";assert float(d["lift"+active])>.035 and abs(float(d["lift"+other]))<.001
                detail.update({"nearest_state_delta_source_ms":delta,"lift6":d["lift6"],"lift7":d["lift7"]})
            else:
                state=rows[src]["stage"];assert state["crossing"]=="pupil";detail.update({"eye_ndc":[state["eyeX"],state["eyeY"]]})
            im=Image.open(image).convert("RGB");layout(im,n);render(im,n,n.hold/2,fps).save(out/(n.id+".jpg"),quality=95)
            notes.append(n);evidence.append(detail)
        segments=timeline(0,len(selected)-1,notes,fps);by_id={n.id:n for n in notes}
        for seg in segments:
            seg["clip"]=name;seg["global_output_frame"]=pos;segments_all.append(seg)
            if seg["type"]=="play":
                for k in range(seg["source_start"],seg["source_end"]+1):put(Image.open(folder/f"{selected[k]:05d}.jpg").convert("RGB"))
            else:
                n=by_id[seg["note_id"]];im=Image.open(folder/f"{selected[n.frame]:05d}.jpg").convert("RGB")
                for i in range(seg["frames"]):put(render(im,n,i/fps,fps))
    ext=out/"optical-extension.mp4"
    ff("-framerate",fps,"-i",frames/"%05d.jpg","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v","-map","1:a","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-r",fps,"-crf","19","-c:a","aac","-shortest","-movflags","+faststart",ext)
    target=out/"ROT67-R03-Opening-and-Optical-Transition.mp4"
    # Decode/re-encode at the join for a single clean timestamp sequence; keep all approved opening frames.
    ff("-i",original,"-i",ext,"-filter_complex","[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]","-map","[v]","-map","[a]","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-r",fps,"-crf","18","-c:a","aac","-movflags","+faststart",target)
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(target),"-f","null","-"],check=True)
    (out/"r03-evidence.json").write_text(json.dumps({"source_revision":plan["source_revision"],"r02_sha256":proof["sha256"],"extension_frames":pos,"notes":evidence,"timeline":segments_all,"sha256":digest(target),"visual_approval":"pending","audio":"silent review"},indent=2))
if __name__=="__main__":main()
