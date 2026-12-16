"""Verify the unchanged geometry and original D2b physics trace for R03B."""
import json,sys
from pathlib import Path
import numpy as np
base,new,cache,out=map(Path,sys.argv[1:])
a=[json.loads(x) for x in base.read_text().splitlines()]
b=[json.loads(x) for x in new.read_text().splitlines()]
assert len(a)==len(b)==223 and a==b,"R03B may not alter geometry or timing"
trace=json.loads((cache/"trace.json").read_text())
assert len(trace)==361
residual=max(abs(r["emitted_ml"]-r["pool_ml"]-r["airborne_or_runoff_ml"]-r["escaped_ml"]) for r in trace)
assert residual<1e-6 and 199<trace[-1]["pool_ml"]<201 and trace[-1]["escaped_ml"]<1e-6
wet_counts=[];wet_volumes=[]
for k in range(361):
    with np.load(cache/f"frame{k:04d}.npz") as z:
        w=z["w"];wet=z["wet"]
        assert wet.shape==w.shape and np.all((wet==0)|(wet==1))
        assert np.isfinite(w).all() and (w>=0).all()
        assert abs(float(w.sum())/1000-trace[k]["airborne_or_runoff_ml"])<1e-6
        wet_counts.append(int(np.count_nonzero(wet)))
        wet_volumes.append(float(w[wet.astype(bool)].sum()/1000))
assert max(wet_counts)>0 and wet_counts[0]==wet_counts[-1]==0
report={"geometry_manifest_exact":True,"cache_frames":361,"max_contact_parcels":max(wet_counts),"max_contact_parcel_volume_ml":max(wet_volumes),"final_pool_ml":trace[-1]["pool_ml"],"escaped_ml":trace[-1]["escaped_ml"],"max_mass_balance_error_ml":residual,"limitations":["contact includes ice and wall encounters","optical wetness is projected and local, not a persistent solved liquid film","no new collision or fluid dynamics","visual approval pending"]}
out.write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps(report),flush=True)
