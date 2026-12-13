"""R08 standalone climax proof. Never append to the documentary without explicit approval."""
import argparse,json,math,subprocess,os
from pathlib import Path
from PIL import Image
from edl import Note,digest,timeline
from overlay import layout,render
from run_r03 import ff
from run_r04 import need,read
FPS=30
PHASES=["initial-fracture","cumulative-fracture","breach","approach","reach"]
def main():
    p=argparse.ArgumentParser()
    for name in ("capture","model","edl","out"):p.add_argument("--"+name,required=True)
    a=p.parse_args();root=Path(a.capture);out=Path(a.out);out.mkdir(exist_ok=True,parents=True)
    qa=read(root/"finale-qa.json");model=read(Path(a.model));plan=read(Path(a.edl));rev=plan["source_revision"]
    need(qa["passed"] and model["passed"] and plan["review_status"]=="measured","R08 evidence gate failed")
    need(qa["source_revision"]==model["sourceRevision"]==rev,"Source revision mismatch")
    need(qa["frames"]==414 and qa["reset"]["overlay_removed"] and qa["reset"]["scroll_y"]==0 and len(qa["comparison"])==5 and all(x["mean_roi_rgb_error"]<=8 for x in qa["comparison"]),"Live comparison or reset not verified")
    folder=root/"deterministic";rows=read(folder/"frames.json");need(len(rows)==414,"Incomplete source sequence")
    need(all(r["frame_id"]==i and abs(r["playback"]-i/FPS)<1e-8 for i,r in enumerate(rows)),"Source frame clock mismatch")
    need(rows[-1]["blackout"]==1 and rows[-1]["source"]>13.86,"Blackout absent")
    need([x["phase"] for x in plan["notes"]]==PHASES,"Wrong editorial order")
    candidates={x["label"]:x for x in qa["candidates"]};notes=[];evidence=[];last=-1
    for item in plan["notes"]:
        raw=item.copy();phase=raw.pop("phase");n=Note(**raw);i=n.frame;r=rows[i];c=candidates[phase]
        need(last<i<math.ceil(qa["grab_playback"]*FPS),"Annotation overlaps grab or not chronological");last=i
        path=folder/f"{i:05d}.jpg"
        need(c["frame"]==i and digest(path)==n.evidence_sha256==c["sha256"],"Measured frame integrity failed")
        need(r==c["state"],"Candidate state mismatch")
        if phase=="initial-fracture":need(r["stage"]==1 and r["cracks"]==17 and not r["released"],"Initial crack mismatch")
        if phase=="cumulative-fracture":need(r["stage"]==2 and r["cracks"]==37 and not r["released"],"Cumulative crack mismatch")
        if phase=="breach":need(r["stage"]==3 and r["complete"] and r["released"]==model["geometry"]["fragments"]==259 and abs(r["apertureArea"]-model["geometry"]["apertureArea"])<1e-8,"Aperture mismatch")
        if phase=="approach":need(r["complete"] and r["model"]["armRoot"][2]>3 and r["foreground"]=="hidden","Approach not verified")
        if phase=="reach":need(r["complete"] and r["foreground"]=="visible" and r["blackout"]==0,"Foreground not verified")
        x,y,w,h=n.focus;need(min(x,y)>=0 and min(w,h)>=.025 and x+w<=1 and y+h<=1 and w*h<=.38,"Invalid focus")
        need(n.hold>=max(2.7,len((n.title+" "+n.body).split())/3.3),"Insufficient reading time")
        im=Image.open(path).convert("RGB");need(im.size==(1280,720),"Viewport changed")
        focus,panel,_,_=layout(im,n);render(im,n,n.hold/2,FPS).save(out/(n.id+".jpg"),quality=95)
        evidence.append({"id":n.id,"phase":phase,"frame":i,"sha256":n.evidence_sha256,"focus_px":focus,"panel_px":panel,"state":r});notes.append(n)
    edits=timeline(0,len(rows)-1,notes,FPS)
    need(edits[-1]["type"]=="play" and edits[-1]["source_start"]==notes[-1].frame+1 and edits[-1]["source_end"]==413,"Final grab interrupted")
    frames=out/"frames";frames.mkdir(exist_ok=True);pos=0;by={n.id:n for n in notes}
    for seg in edits:
        if seg["type"]=="play":
            for i in range(seg["source_start"],seg["source_end"]+1):
                os.link(folder/f"{i:05d}.jpg",frames/f"{pos:05d}.jpg");pos+=1
        else:
            n=by[seg["note_id"]];im=Image.open(folder/f"{n.frame:05d}.jpg").convert("RGB")
            for i in range(seg["frames"]):
                render(im,n,i/FPS,FPS).save(frames/f"{pos:05d}.jpg",quality=94,subsampling=0);pos+=1
    target=out/"ROT67-R08-Annotated-Finale.mp4"
    ff("-framerate",FPS,"-i",frames/"%05d.jpg","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v","-map","1:a","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-r",FPS,"-crf","18","-c:a","aac","-shortest","-movflags","+faststart",target)
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(target),"-f","null","-"],check=True)
    sheet=Image.new("RGB",(1280,1080),(10,13,18))
    for i,n in enumerate(notes):
        im=Image.open(out/(n.id+".jpg"));im.thumbnail((640,360));sheet.paste(im,((i%2)*640,(i//2)*360))
    sheet.save(out/"r08-annotation-contact.jpg",quality=94)
    (out/"r08-evidence.json").write_text(json.dumps({"source_revision":rev,"capture_run":plan["capture_run"],"notes":evidence,"timeline":edits,"frames":pos,"source_frames":len(rows),"grab_source_playback":qa["grab_playback"],"sha256":digest(target),"visual_approval":"pending mandatory explicit user approval","audio":"silent standalone visual review"},indent=2))
if __name__=="__main__":main()
