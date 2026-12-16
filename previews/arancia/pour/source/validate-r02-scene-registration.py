"""Validate legacy scene registration against R01 gates and saved D2b aperture.
This is preparation for a full-scene material proof, not a new rendering engine.
"""
import json,sys,math
from pathlib import Path
import numpy as np
poses,gates,cache,out=map(Path,sys.argv[1:])
p=[json.loads(x) for x in poses.read_text().splitlines()]
g=[json.loads(x) for x in gates.read_text().splitlines()]
assert len(p)==445 and len(g)==223
assert [x["frame"] for x in p]==list(range(445))
projection_errors=[]
for shot in g:
    pose=p[shot["frame"]];x,y,z=shot["camera"]
    lip=np.asarray(pose["lip"]);uv=.5+(lip-[x,y])*z/1.36
    projection_errors.append(float(np.max(abs(uv-shot["nozzle_uv"]))*960))
    foot=.5+(np.array([pose["glass_center_x"],pose["floor_y"]])-[x,y])*z/1.36
    assert np.max(abs(foot-shot["glass_foot_uv"]))*960<.01
assert max(projection_errors)<.01
# During the cached emission, the physical opening must not move.
# The exact pose derives from the legacy renderer and the physical scale
# is anchored to the calibrated 33mm inner radius at the dry boundary.
pose=p[84];mm_per_unit=33/pose["glass_radius"]
lip_mm=np.array([(pose["lip"][0]-pose["glass_center_x"])*mm_per_unit,0,(pose["floor_y"]-pose["lip"][1])*mm_per_unit])
with np.load(cache/"frame0000.npz") as a:
    aperture=np.asarray(a["lip"]).reshape(3)
assert np.max(abs(lip_mm-aperture))<.01,(lip_mm,aperture)
assert max(np.linalg.norm(np.array(s["lip"])-pose["lip"]) for s in p[84:333])<1e-5
report={"frames":len(p),"r01_samples":len(g),"max_nozzle_projection_error_px_at_960":max(projection_errors),"cached_nozzle_mm":aperture.tolist(),"exported_nozzle_mm":lip_mm.tolist(),"source":"legacy 2.5D scene pose; no claim of exact 3D geometry","visual_approval":False}
out.write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps(report,indent=2))
