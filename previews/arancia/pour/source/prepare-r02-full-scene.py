"""Prepare the registered can and parcel-derived stream for three offline stills.
Reuses the static pool meshes from the material study. No new simulation.
"""
import json,sys
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes

geometry,poses,cache=map(Path,sys.argv[1:])
data=json.loads(geometry.read_text())
p={r["frame"]:r for r in map(json.loads,poses.read_text().splitlines())}
for shot in data["shots"]:
    pose=p[shot["frame"]]
    shot["can_pose"]=pose
    with np.load(cache/f"frame{shot['cache_frame']:04d}.npz") as a:
        xyz=a["x"];weights=a["w"]
    assert xyz.shape==(len(weights),3) and np.isfinite(xyz).all() and np.isfinite(weights).all()
    assert (weights>=0).all()
    shot["parcel_volume_ml"]=float(weights.sum()/1000)
    if weights.sum()<.1:continue
    # Conservative trilinear mass deposition followed by a compact Gaussian
    # optical reconstruction. The isosurface is a preview of resolved parcel
    # positions, not an exact free-surface or a second fluid simulation.
    step=.8;origin=np.floor((xyz.min(axis=0)-5)/step)*step
    shape=np.ceil((xyz.max(axis=0)+5-origin)/step).astype(int)+1
    assert np.prod(shape)<15000000
    u=(xyz-origin)/step;lo=np.floor(u).astype(int);frac=u-lo
    grid=np.zeros(tuple(shape),np.float32)
    for i in [0,1]:
        for j in [0,1]:
            for k in [0,1]:
                offset=np.array([i,j,k]);q=lo+offset
                mass=weights*np.prod(np.where(offset,frac,1-frac),axis=1)
                np.add.at(grid,tuple(q.T),mass)
    assert abs(float(grid.sum())-weights.sum())<max(.01,.0001*weights.sum())
    density=gaussian_filter(grid,.85,mode="constant")/step**3
    level=min(.18,float(density.max())*.45)
    v,faces,_,_=marching_cubes(density,level,spacing=(step,)*3,allow_degenerate=False)
    v+=origin
    obj=geometry.parent/f"stream-{shot['frame']}.obj"
    with obj.open("w") as f:
        for x,y,z in v:f.write(f"v {x*.001:.8f} {-y*.001:.8f} {z*.001:.8f}\n")
        for a,b,c in faces:f.write(f"f {c+1} {b+1} {a+1}\n")
    shot["stream_mesh"]=obj.name
    shot["stream_iso_density"]=level
    print("Parcel mesh",shot["frame"],len(xyz),"cached mL",shot["parcel_volume_ml"],"triangles",len(faces),flush=True)
geometry.write_text(json.dumps(data,indent=2)+"\n")
