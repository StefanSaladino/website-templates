"""R05: append verified Huss takeover and all three scroll-driven repetitions."""
import argparse,json,math,subprocess
from pathlib import Path
from PIL import Image
from edl import Note,digest,timeline
from overlay import layout,render
from run_r03 import ff
from run_r04 import need,read
FPS=30
def main():
    p=argparse.ArgumentParser()
    for name in ("capture","opening","edl","out"):p.add_argument("--"+name,required=True)
    a=p.parse_args();root=Path(a.capture);opening=Path(a.opening);out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
    qa=read(root/"huss-qa.json");info=read(root/"huss-capture.json");plan=read(Path(a.edl));rev=plan["source_revision"]
    need(plan["review_status"]=="measured" and qa["passed"] and qa["forward_reps"]==3 and qa["reverse_reps"]==0,"Huss capture gate failed")
    need(all(x["source_revision"]==rev for x in (qa,info)),"Capture revision mismatch")
    prior=read(opening/"r04-evidence.json");original=opening/"ROT67-R04-Through-the-Coastal-Collection.mp4"
    need(prior["source_revision"]==rev and digest(original)==prior["sha256"],"Opening artifact mismatch")
    need([s["folder"] for s in plan["scenes"]]==["bridge","exercise"],"Incorrect clip order")
    expected={"S06-H","S06-T","S06-B","S06-A","S06-C"};used=set();prepared=[];evidence=[]
    for scene in plan["scenes"]:
        name=scene["folder"];folder=root/name;rows=read(folder/"frames.json");notes=[];last=-1
        for item in scene["notes"]:
            n=Note(**item);need(n.id in expected and n.id not in used,"Repeated/unknown note");used.add(n.id)
            need(last<n.frame<len(rows),"Invalid note chronology");last=n.frame
            f=folder/f"{n.frame:05d}.jpg";r=rows[n.frame];d=r["feed"]
            need(r["frame_id"]==n.frame and digest(f)==n.evidence_sha256,"Evidence integrity failure")
            x,y,w,h=n.focus;need(min(x,y)>=0 and min(w,h)>=.025 and x+w<=1 and y+h<=1 and w*h<=.38,"Invalid focus region")
            need(n.hold>=max(2.7,len((n.title+" "+n.body).split())/3.3),"Insufficient reading time")
            if n.id=="S06-H":
                need(name=="bridge" and d["hijack"]=="interference" and r["hijack"]["snapshot"] and len(r["hijack"]["actors"])==3 and all(x["state"]=="settled" for x in r["hijack"]["actors"]),"No interference/snapshot evidence")
            else:
                need(name=="exercise" and d["hussRig"]=="ready" and d["hijack"]=="inactive" and float(d["hussHandY"])==148,"Incorrect visible rig state")
                push=r["expected_push"]
                if n.id=="S06-T":need(push<.001 and float(d["hussShoulderY"])==103,"Not a top pose")
                if n.id=="S06-B":need(push>.99 and float(d["hussShoulderY"])>112,"Not a bottom pose")
                if n.id=="S06-A":
                    need(int(d["hussRep"])==1 and sum(x["done"]=="true" for x in r["reps"])==1,"Rep counter mismatch")
                    need(n.diagram["type"]=="cosine" and abs(n.diagram["cycle"]-r["cycle"])<1e-8 and abs(n.diagram["push"]-push)<1e-8,"Curve marker not grounded")
                if n.id=="S06-C":
                    need(push>.99 and abs(float(r["variables"]["--camera-scale"])-(1+push*.045))<1e-5 and abs(float(r["variables"]["--room-scale"])-(1+push*.034))<1e-5,"Shared scale mismatch")
            im=Image.open(f).convert("RGB");need(im.size==(1280,720),"Unexpected viewport")
            focus,panel,_,_=layout(im,n);render(im,n,n.hold/2,FPS).save(out/(n.id+".jpg"),quality=95)
            evidence.append({"id":n.id,"folder":name,"frame":n.frame,"sha256":n.evidence_sha256,"focus_px":focus,"panel_px":panel,"state":r});notes.append(n)
        prepared.append((name,folder,rows,notes))
    need(used==expected,"Missing annotations")
    # Rep three is completely uninterrupted; no extra hold at the punchline.
    need(all(n.frame<next(r["frame_id"] for r in rows if r["cycle"]>=2) for name,folder,rows,notes in prepared if name=="exercise" for n in notes),"Final repetition must remain uninterrupted")
    frames=out/"frames";frames.mkdir(exist_ok=True);pos=0;edits=[]
    def put(im):
        nonlocal pos
        im.save(frames/f"{pos:05d}.jpg",quality=94,subsampling=0);pos+=1
    for name,folder,rows,notes in prepared:
        by={n.id:n for n in notes}
        for seg in timeline(0,len(rows)-1,notes,FPS):
            seg["clip"]=name;seg["global_output_frame"]=pos;edits.append(seg)
            if seg["type"]=="play":
                for i in range(seg["source_start"],seg["source_end"]+1):put(Image.open(folder/f"{i:05d}.jpg").convert("RGB"))
            else:
                n=by[seg["note_id"]];im=Image.open(folder/f"{n.frame:05d}.jpg").convert("RGB")
                for i in range(seg["frames"]):put(render(im,n,i/FPS,FPS))
    ext=out/"ROT67-R05-Huss-Chapter.mp4"
    ff("-framerate",FPS,"-i",frames/"%05d.jpg","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v","-map","1:a","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-r",FPS,"-crf","19","-c:a","aac","-shortest","-movflags","+faststart",ext)
    target=out/"ROT67-R05-Through-Huss.mp4"
    ff("-i",original,"-i",ext,"-filter_complex","[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]","-map","[v]","-map","[a]","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-r",FPS,"-crf","18","-c:a","aac","-movflags","+faststart",target)
    for f in (ext,target):subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(f),"-f","null","-"],check=True)
    sheet=Image.new("RGB",(1280,1080))
    for i,n in enumerate(evidence):
        im=Image.open(out/(n["id"]+".jpg"));im.thumbnail((640,360));sheet.paste(im,((i%2)*640,(i//2)*360))
    sheet.save(out/"r05-annotation-contact.jpg",quality=94)
    (out/"r05-evidence.json").write_text(json.dumps({"source_revision":rev,"opening_sha256":prior["sha256"],"notes":evidence,"timeline":edits,"extension_frames":pos,"sha256":digest(target),"chapter_sha256":digest(ext),"visual_approval":"pending","audio":"silent review"},indent=2))
if __name__=="__main__":main()
