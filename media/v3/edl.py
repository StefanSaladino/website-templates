"""R02 evidence-bound edit decision list. Frame indices are source time, not output time."""
from dataclasses import dataclass
import hashlib, json, math
from pathlib import Path

@dataclass(frozen=True)
class Note:
    id: str
    frame: int
    evidence_sha256: str
    focus: tuple
    title: str
    body: str
    diagram: dict | None
    hold: float
    panel: str = "auto"

def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def validate_edl(edl, root, manifest):
    if edl["source_revision"] != manifest["source"]["revision"]:
        raise ValueError("Capture source revision mismatch")
    if edl.get("fps") != 30:
        raise ValueError("R02 expects 30fps source")
    if edl.get("review_status")!="measured":
        raise ValueError("Focus geometry must be measured on the actual evidence frame")
    source=Path(root)/edl["source_folder"]
    rows=json.loads((source/"frames.json").read_text())
    allowed={n["id"] for s in manifest["scenes"] for n in s["notes"]}
    notes=[]; used=set(); last=-1
    for item in edl["notes"]:
        note=Note(**item)
        if note.id not in allowed or note.id in used:raise ValueError("Unknown/duplicate note "+note.id)
        if note.frame<=last or note.frame>=len(rows):raise ValueError("Non-increasing/out-of-range evidence frame")
        last=note.frame;used.add(note.id)
        f=source/f"{note.frame:05d}.jpg"
        if digest(f)!=note.evidence_sha256:raise ValueError("Evidence frame digest mismatch "+note.id)
        if rows[note.frame].get("frame_id")!=note.frame:raise ValueError("Missing frame provenance")
        if len(note.focus)!=4 or not all(isinstance(x,(int,float)) and math.isfinite(x) for x in note.focus):raise ValueError("Unresolved focus")
        x,y,w,h=note.focus
        if min(x,y)<0 or min(w,h)<.025 or x+w>1 or y+h>1 or w*h>.38:raise ValueError("Focus must be bounded and precise")
        if note.hold<max(2.7,len((note.title+" "+note.body).split())/3.3):raise ValueError("Insufficient reading time")
        if note.diagram and note.diagram.get("type") not in {"layers","camera","scheduler","cosine","states","events","clock"}:raise ValueError("Unsupported diagram")
        if note.diagram and note.diagram.get("type")=="camera" and "samples" in note.diagram:
            for sample in note.diagram["samples"]:
                r=rows[sample["frame"]]["stage"]
                if float(r["cameraZ"])!=sample["z"]:raise ValueError("Camera diagram sample is not grounded")
        notes.append(note)
    if len({n.evidence_sha256 for n in notes})!=len(notes):raise ValueError("Repeated evidence still")
    return source,rows,notes

def timeline(start,end,notes,fps=30):
    """Source frames are shown exactly once in order; each hold follows its source frame."""
    if start<0 or end<start:raise ValueError("Bad source range")
    out=[]; offset=0; cursor=start
    for n in notes:
        if not cursor<=n.frame<=end:raise ValueError("Note outside clip")
        length=n.frame-cursor+1
        out.append({"type":"play","source_start":cursor,"source_end":n.frame,"output_start":offset,"frames":length})
        offset+=length;hold=round(n.hold*fps)
        out.append({"type":"hold","note_id":n.id,"source_frame":n.frame,"resume_at":n.frame+1,"output_start":offset,"frames":hold})
        offset+=hold;cursor=n.frame+1
    if cursor<=end:out.append({"type":"play","source_start":cursor,"source_end":end,"output_start":offset,"frames":end-cursor+1})
    return out
