"""R01 evidence and media validation; a failed gate still retains diagnostics."""
import json, subprocess, hashlib
from pathlib import Path
from capture import ROOT,FPS,save_json

def validate(info,target):
    tests=[]
    def check(name,ok,detail=None): tests.append({"name":name,"pass":bool(ok),"detail":detail})
    check("pinned source",bool(info.get("source_revision")) and info.get("source_mode")=="pinned local checkout",info["source_revision"])
    check("capture complete",info.get("capture_complete"))
    check("no runtime page errors",not info["page_errors"],info["page_errors"])
    local=[x for x in info["request_failures"] if x["url"].startswith(info["capture_url"].split("/templates/")[0]+"/templates/")]
    check("no local asset errors",not local,local)
    events=json.loads((ROOT/"events.json").read_text())
    states=[x["actor"].get("state") for x in events]
    check("normal entrance states in order","entering" in states and "settled" in states and states.index("entering")<states.index("settled"),states)
    final=info["final_state"]["actor"]
    check("normal completion",final.get("completion")=="complete",final)
    check("entrance duration",abs(float(final.get("elapsed",0))-3200)<500,final.get("elapsed"))
    for name in ("studio","pupil","coast"):
        rows=json.loads((ROOT/name/"frames.json").read_text())
        check(name+" monotonic scroll",all(b["scroll_y"]>=a["scroll_y"] for a,b in zip(rows,rows[1:])),len(rows))
        check(name+" target tolerance",max(abs(x["scroll_y"]-x["target_scroll_y"]) for x in rows)<=3)
    p=json.loads((ROOT/"pupil/frames.json").read_text())
    check("pupil and exhibition captured",{"pupil","exhibition"}.issubset({x["stage"].get("crossing") for x in p}))
    lifts=json.loads((ROOT/"exhibition-state.json").read_text())
    deltas=[float(x["stage"].get("lift6",0))-float(x["stage"].get("lift7",0)) for x in lifts]
    check("both numeral channels alternate",min(deltas,default=0)<-.05 and max(deltas,default=0)>.05,{"min":min(deltas,default=0),"max":max(deltas,default=0)})
    cadence=json.loads((ROOT/"cadence.json").read_text())
    for name,m in cadence.items():
        check(name+" realtime cadence",m["mean_source_fps"]>=18 and m["max_gap_seconds"]<=.30,m)
    if "entering" in states and "settled" in states:
        a=events[states.index("entering")]["wall_ms"];b=next(x["wall_ms"] for x in events if x["actor"].get("state")=="settled" and x["wall_ms"]>=a)
        frames=json.loads((ROOT/"entrance/frames.json").read_text()); times=[x["wall_ms"] for x in frames if a<=x["wall_ms"]<=b]
        gaps=[(y-x)/1000 for x,y in zip(times,times[1:])]
        actual=len(times)/max(.001,(b-a)/1000)
        check("active entrance source cadence",actual>=18 and max(gaps,default=999)<=.30,{"source_fps":actual,"source_frames":len(times),"max_gap":max(gaps,default=None)})
    media=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(target)]))
    streams=media["streams"];v=next(s for s in streams if s["codec_type"]=="video");a=next(s for s in streams if s["codec_type"]=="audio")
    check("compatible video",v["codec_name"]=="h264" and v["pix_fmt"]=="yuv420p" and v["avg_frame_rate"]=="30/1" and [v["width"],v["height"]]==info["viewport"])
    check("AAC audio",a["codec_name"]=="aac")
    decode=subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(target),"-f","null","-"],capture_output=True)
    check("full decode",decode.returncode==0,decode.stderr.decode()[-1000:])
    report={"passed":all(x["pass"] for x in tests),"checks":tests,"media":{"duration":media["format"]["duration"],"resolution":[v["width"],v["height"]],"sha256":hashlib.sha256(target.read_bytes()).hexdigest()},"visual_approval":"pending","audio":"silent review; site audio not captured"}
    save_json(ROOT/"qa.json",report)
    return report
