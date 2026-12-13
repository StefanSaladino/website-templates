"""R02 proof assembler: original frames with editorial holds inserted; no recapture."""
import argparse,json,subprocess,os,hashlib
from pathlib import Path
from PIL import Image
from edl import validate_edl,timeline
from overlay import render,layout

def main():
    p=argparse.ArgumentParser();p.add_argument("--capture",required=True);p.add_argument("--edl",required=True);p.add_argument("--out",required=True);args=p.parse_args()
    root=Path(args.capture);out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
    report=json.loads((root/"qa.json").read_text())
    if not report["passed"]:raise SystemExit("R01 QA failed; R02 proof blocked")
    info=json.loads((root/"capture.json").read_text())
    manifest=json.loads(Path(__file__).with_name("shot-manifest.json").read_text())
    edl=json.loads(Path(args.edl).read_text())
    if info["source_revision"]!=edl["source_revision"]:raise SystemExit("Source identity mismatch")
    source,rows,notes=validate_edl(edl,root,manifest)
    if len(notes)!=3:raise ValueError("R02 proof requires three distinct moments")
    fps=edl["fps"];segments=timeline(edl["start"],edl["end"],notes,fps)
    total=sum(s["frames"] for s in segments)
    if not 15<=total/fps<=25:raise ValueError("Proof duration outside 15–25s")
    by_id={n.id:n for n in notes};size=Image.open(source/f"{edl['start']:05d}.jpg").size
    W,H=size;frames=out/"frames";frames.mkdir(exist_ok=True);pos=0
    def put(im):
        nonlocal pos
        im.save(frames/f"{pos:05d}.png");pos+=1
    for segment in segments:
        if segment["type"]=="play":
            for idx in range(segment["source_start"],segment["source_end"]+1):
                put(Image.open(source/f"{idx:05d}.jpg").convert("RGB"))
        else:
            n=by_id[segment["note_id"]];im=Image.open(source/f"{n.frame:05d}.jpg").convert("RGB")
            layout(im,n)
            render(im,n,n.hold/2,fps).save(out/(n.id+".jpg"),quality=95)
            for i in range(segment["frames"]):put(render(im,n,i/fps,fps))
    (out/"timeline.json").write_text(json.dumps(segments,indent=2))
    target=out/"ROT67-R02-Annotation-Proof.mp4"
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-framerate",str(fps),"-i",str(frames/"%05d.png"),"-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v:0","-map","1:a:0","-c:v","libx264","-pix_fmt","yuv420p","-profile:v","main","-level:v","3.1","-r",str(fps),"-crf","19","-c:a","aac","-shortest","-movflags","+faststart",str(target)],check=True)
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(target),"-f","null","-"],check=True)
    sheet=Image.new("RGB",(W,H*3))
    for i,n in enumerate(notes):sheet.paste(Image.open(out/(n.id+".jpg")),(0,i*H))
    sheet.thumbnail((960,1620));sheet.save(out/"contact.jpg",quality=94)
    (out/"proof.json").write_text(json.dumps({"source_revision":edl["source_revision"],"frames":total,"duration":total/fps,"sha256":hashlib.sha256(target.read_bytes()).hexdigest(),"visual_approval":"pending","audio":"silent review"},indent=2))
if __name__=="__main__":main()
