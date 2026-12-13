"""Unit tests use geometry-only fixtures, never publish them as website footage."""
import hashlib,json,tempfile,unittest
from pathlib import Path
from PIL import Image
from edl import Note,timeline,validate_edl,digest
from overlay import layout,render,intersects
class Tests(unittest.TestCase):
    def note(self,id="S01-A",frame=12,focus=(.58,.23,.22,.39),diagram=None):
        return Note(id,frame,str(frame),focus,"Camera depth","Scroll progress drives the camera.",diagram,4.0)
    def test_timeline(self):
        notes=[self.note(frame=12),self.note("S01-B",40),self.note("S01-C",70)]
        result=timeline(0,179,notes)
        frames=[f for seg in result if seg["type"]=="play" for f in range(seg["source_start"],seg["source_end"]+1)]
        self.assertEqual(frames,list(range(180)))
        self.assertEqual(sum(s["frames"] for s in result),540)
        for s in result:
            if s["type"]=="hold":self.assertEqual(s["resume_at"],s["source_frame"]+1)
    def test_layout_and_retract(self):
        im=Image.new("RGB",(1280,720),(110,120,135));n=self.note()
        f,p,_,_=layout(im,n);self.assertFalse(intersects(f,p))
        self.assertEqual(render(im,n,0).tobytes(),im.tobytes())
        self.assertEqual(render(im,n,119/30).tobytes(),im.tobytes())
        middle=render(im,n,2)
        self.assertNotEqual(middle.tobytes(),im.tobytes())
        self.assertEqual(middle.getpixel((900,300)),im.getpixel((900,300)))
    def test_diagrams(self):
        im=Image.new("RGB",(1280,720),(110,120,135))
        for typ in ("layers","camera","scheduler","cosine","states","events","clock"):
            n=self.note(diagram={"type":typ})
            self.assertNotEqual(render(im,n,2).tobytes(),im.tobytes(),typ)
    def test_unresolved_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);(root/"studio").mkdir()
            f=root/"studio/00000.jpg";Image.new("RGB",(10,10)).save(f)
            (root/"studio/frames.json").write_text(json.dumps([{"frame_id":0}]))
            manifest={"source":{"revision":"abc"},"scenes":[{"notes":[{"id":"S01-A"}]}]}
            n={"id":"S01-A","frame":0,"evidence_sha256":digest(f),"focus":None,"title":"Camera","body":"Depth","diagram":None,"hold":4}
            e={"source_revision":"abc","source_folder":"studio","fps":30,"review_status":"unresolved","notes":[n]}
            with self.assertRaises(ValueError):validate_edl(e,root,manifest)
            e["review_status"]="measured";n["focus"]=[.1,.1,.2,.2]
            self.assertEqual(len(validate_edl(e,root,manifest)[2]),1)
            n["evidence_sha256"]="fake"
            with self.assertRaises(ValueError):validate_edl(e,root,manifest)
if __name__=="__main__":unittest.main()
