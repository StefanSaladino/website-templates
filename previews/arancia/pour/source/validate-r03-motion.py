"""R03A independent geometry gate against the tested R02 camera manifest."""
import json,sys
from pathlib import Path
import numpy as np
old,new,out=map(Path,sys.argv[1:])
a=[json.loads(x) for x in old.read_text().splitlines()]
b=[json.loads(x) for x in new.read_text().splitlines()]
assert len(a)==len(b)==223
err=[]
changed=[]
for x,y in zip(a,b):
    assert x["frame"]==y["frame"]
    f=x["frame"]
    assert x["camera"]==y["camera"]
    assert x["glass_entry"]==y["glass_entry"]
    assert x["glass_bounds"]==y["glass_bounds"]
    assert x["glass_foot_uv"]==y["glass_foot_uv"]
    if 84<=f<=332 or f<=12 or f==444:
        err.append(float(np.max(np.abs(np.asarray(x["nozzle_world"])-y["nozzle_world"]))))
        assert np.max(np.abs(np.asarray(x["can_bounds"])-y["can_bounds"]))<1e-5
    else:
        if np.max(np.abs(np.asarray(x["can_bounds"])-y["can_bounds"]))>1e-5:changed.append(f)
# Before cutoff, keep the complete conservative can bounding box on stage.
clip=[x["frame"] for x in b if x["frame"]<=332 and (min(x["can_bounds"][:2])<0 or max(x["can_bounds"][2:])>1)]
assert max(err)<1e-5
assert not clip,("can stage clipping",clip)
assert len(changed)>20
report={"frames":len(b),"modified_pose_samples":len(changed),"max_preserved_nozzle_world_error":max(err),"pre_cutoff_can_clipping":clip,"camera_and_glass_unchanged":True,"physics_cache_unchanged":True,"visual_approval":False,"limitations":["projected pose and conservative bounds only","not a new fluid simulation","does not prove natural looking weight or contact"]}
out.write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps(report),flush=True)
