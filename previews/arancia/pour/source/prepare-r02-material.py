"""Export exact calibrated hulls and selected D2b states for offline optics.
No new physical simulation, no generated replacement image.
Blender axes: x right, y away from viewer, z up. Units: metres.
"""
import json,sys,importlib.util
from pathlib import Path
import numpy as np
src,calibration,camera,out=map(Path,sys.argv[1:])
spec=importlib.util.spec_from_file_location("calibration",calibration)
cal=importlib.util.module_from_spec(spec);spec.loader.exec_module(cal)
gates={x["frame"]:x for x in map(json.loads,camera.read_text().splitlines())}
bodies=[]
for name,z,d,poly in cal.ICE:
    v,h=cal.mesh(poly,z,d)
    # Calibration: x right, y up, z toward viewer. Offset is glass foot.
    p=v[:,[0,2,1]].copy();p[:,2]+=.45*33
    center=p.mean(axis=0)
    faces=h.simplices.copy()
    for k,face in enumerate(faces):
        a,b,c=p[face]
        if np.dot(np.cross(b-a,c-a),a-center)<0:faces[k]=face[::-1]
    bodies.append({"name":name,"center_mm":center.tolist(),"vertices_mm":(p-center).tolist(),"faces":faces.tolist()})
shots=[]
for frame in [84,216,444]:
    i=frame-84
    with np.load(src/f"frame{i:04d}.npz") as a:
        centers=a["p"];rot=a["R"]
        assert centers.shape==(6,3) and rot.shape==(6,3,3)
        assert np.isfinite(centers).all() and np.isfinite(rot).all()
        assert np.max(abs(rot@np.swapaxes(rot,1,2)-np.eye(3)))<1e-5
        if i==0:
            assert np.max(abs(centers-np.array([b["center_mm"] for b in bodies])))<.01
        shots.append({"frame":frame,"cache_frame":i,"camera":gates[frame]["camera"],"centers_mm":centers.tolist(),"rotations":rot.tolist(),"level_mm":float(a["level"]),"pooled_mm3":float(a["pooled"])})
out.write_text(json.dumps({"units":"mm","axes":"x right, y toward viewer, z up (physics)","rim_mm":4.165*33,"foot_mm":.45*33,"inner_radius_mm":33,"base_radius_mm":31,"bodies":bodies,"shots":shots},indent=2)+"\n")
print("Exported six calibrated hulls and three exact cache states.")
