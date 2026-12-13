"""R07 editorial assembly. Preserve the source-scored road sequence and native departure."""
import argparse,json,subprocess,bisect,math
from pathlib import Path
from PIL import Image
from edl import Note,digest,timeline
from overlay import layout,render
from run_r03 import ff
from run_r04 import need,read

FPS=30
PHASES=("pond","approach","confrontation","caption","departure")
def selection(clip,rows):
    ts=[r["wall_ms"] for r in rows];rate=clip["clock_rate"]
    need(ts==sorted(ts),"Unordered capture timestamps")
    return [max(0,min(len(ts)-1,bisect.bisect_right(ts,clip["start_wall_ms"]+i*1000/(FPS*rate))-1)) for i in range(round(clip["duration"]*FPS))]
def main():
    p=argparse.ArgumentParser()
    for arg in ("capture","opening","edl","out"):p.add_argument("--"+arg,required=True)
    a=p.parse_args();root=Path(a.capture);opening=Path(a.opening);out=Path(a.out);out.mkdir(exist_ok=True,parents=True)
    qa=read(root/"road-qa.json");info=read(root/"road-capture.json");plan=read(Path(a.edl));copy=read(Path(__file__).with_name("r07-road-note-plan.json"))
    rev=plan["source_revision"];need(plan["review_status"]=="measured" and qa["passed"],"Capture/visual measurement gate failed")
    need(all(x["source_revision"]==rev for x in (qa,info,copy)),"Source revision mismatch")
    need(abs(qa["pond_ms"]-2350)<250 and abs(qa["approach_ms"]-1250)<250 and qa["media_duration"]>13,"Road source timing failed")
    prior=read(opening/"r06-evidence.json");original=opening/"ROT67-R06-Through-John-Pork.mp4"
    need(prior["source_revision"]==rev and digest(original)==prior["sha256"],"R06 integrity mismatch")
    folder=root/"road";rows=read(folder/"frames.json");samples=read(folder/"samples.json");clip=info["clip"];sel=selection(clip,rows)[qa["trim_start"]:]
    expected={x["id"]:x["phase"] for x in copy["notes"]};seen=set();notes=[];evidence=[];last=-1
    need([x["phase"] for x in plan["notes"]]==list(PHASES),"Incorrect narrative sequence")
    for item in plan["notes"]:
        raw=item.copy();phase=raw.pop("phase");src=raw["frame"]
        need(raw["id"] in expected and expected[raw["id"]]==phase and raw["id"] not in seen,"Invalid note identity")
        seen.add(raw["id"]);need(0<=src<len(rows),"Invalid raw frame")
        f=folder/f"{src:05d}.jpg";need(digest(f)==raw["evidence_sha256"],"Evidence hash mismatch")
        indexes=[i for i,k in enumerate(sel) if k==src];need(indexes,"Evidence not present in playback")
        raw["frame"]=indexes[len(indexes)//2];need(raw["frame"]>last,"Nonchronological annotation");last=raw["frame"]
        stamp=rows[src]["wall_ms"];s=min(samples,key=lambda r:abs(r["wall_ms"]-stamp));offset=abs(s["wall_ms"]-stamp)*clip["clock_rate"]
        need(offset<=65,"State sample too far from evidence")
        road=s["road"];video=s["video"]
        if phase=="pond":need(road.get("phase")=="calm" and road.get("truckState")=="waiting" and s["confrontationHidden"] and int(road.get("rippleFrames",0))>0,"Pond state missing")
        if phase=="approach":need(road.get("truckState")=="approaching" and .35<float(road.get("truckProgress",0))<.9 and s["confrontationHidden"],"Off-screen arrival state missing")
        if phase in ("confrontation","caption"):
            need(road.get("dialogue")=="playing" and not s["confrontationHidden"] and not video["paused"] and video["src"]==qa["media_src"] and video["width"]>0,"Source media not playing")
            need(not s["captionHidden"] and bool(s["caption"]),"Missing actual caption")
        if phase=="departure":need(s["expulsion"].get("phase")=="departing" and .45<float(s["expulsion"].get("departureProgress",0))<.78 and not s["photo"]["fallback"] and s["viewed"]=="1","Not genuine departure")
        n=Note(**raw);x,y,w,h=n.focus
        need(min(x,y)>=0 and min(w,h)>=.025 and x+w<=1 and y+h<=1 and w*h<=.38,"Invalid focus")
        need(n.hold>=max(2.7,len((n.title+" "+n.body).split())/3.3),"Insufficient reading time")
        im=Image.open(f).convert("RGB");need(im.size==(1280,720),"Invalid viewport")
        focus,panel,_,_=layout(im,n);render(im,n,n.hold/2,FPS).save(out/(n.id+".jpg"),quality=95)
        evidence.append({"note":n.id,"phase":phase,"raw_frame":src,"playback_frame":n.frame,"sha256":n.evidence_sha256,"focus_px":focus,"panel_px":panel,"state_offset_source_ms":offset,"state":s})
        notes.append(n)
    need(seen==set(expected),"Missing road annotations")
    # Full media and departure chronology retained. Editorial holds do not advance source time.
    frames=out/"frames";frames.mkdir(exist_ok=True);pos=0
    def put(im):
        nonlocal pos
        im.save(frames/f"{pos:05d}.jpg",quality=94,subsampling=0);pos+=1
    edits=timeline(0,len(sel)-1,notes,FPS);by_id={n.id:n for n in notes}
    for seg in edits:
        if seg["type"]=="play":
            for i in range(seg["source_start"],seg["source_end"]+1):put(Image.open(folder/f"{sel[i]:05d}.jpg").convert("RGB"))
        else:
            n=by_id[seg["note_id"]];im=Image.open(folder/f"{sel[n.frame]:05d}.jpg").convert("RGB")
            for i in range(seg["frames"]):put(render(im,n,i/FPS,FPS))
    ext=out/"ROT67-R07-Road-Chapter.mp4"
    ff("-framerate",FPS,"-i",frames/"%05d.jpg","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v","-map","1:a","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-r",FPS,"-crf","19","-c:a","aac","-shortest","-movflags","+faststart",ext)
    target=out/"ROT67-R07-Through-the-Road.mp4"
    ff("-i",original,"-i",ext,"-filter_complex","[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]","-map","[v]","-map","[a]","-c:v","libx264","-profile:v","main","-level:v","3.1","-pix_fmt","yuv420p","-r",FPS,"-crf","18","-c:a","aac","-movflags","+faststart",target)
    for f in (ext,target):subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(f),"-f","null","-"],check=True)
    sheet=Image.new("RGB",(1280,1080),(10,13,18))
    for i,n in enumerate(evidence):
        im=Image.open(out/(n["note"]+".jpg"));im.thumbnail((640,360));sheet.paste(im,((i%2)*640,(i//2)*360))
    sheet.save(out/"r07-annotation-contact.jpg",quality=94)
    (out/"r07-evidence.json").write_text(json.dumps({"source_revision":rev,"opening_sha256":prior["sha256"],"notes":evidence,"timeline":edits,"extension_frames":pos,"sha256":digest(target),"chapter_sha256":digest(ext),"pond_ms":qa["pond_ms"],"approach_ms":qa["approach_ms"],"media_duration":qa["media_duration"],"trim_start":qa["trim_start"],"visual_approval":"pending","audio":"silent internal review; source-media rights pending"},indent=2))
if __name__=="__main__":main()
