"""Export exact calibrated hulls and selected D2b states for offline optics.
No new physical simulation, no generated replacement image.
Blender axes: x right, y away from viewer, z up. Units: metres.
"""
import json,sys,importlib.util
from pathlib import Path
import numpy as np
from scipy.spatial import ConvexHull
from skimage.measure import marching_cubes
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
# Build a closed, resolution-controlled static liquid mesh from the same
# glass/ice volume as the cache. No Blender Boolean dependency. A small
# clearance keeps dielectric boundaries separated for this optical test.
for shot in shots:
    level=shot["level_mm"];base=.45*33;rim=4.165*33
    if shot["pooled_mm3"]<50:continue
    step=.6
    xs=np.arange(-35,35+step,step);ys=xs.copy()
    zs=np.arange(base-2,level+2+step,step)
    X,Y,Z=np.meshgrid(xs,ys,zs,indexing="ij")
    pts=np.stack([X,Y,Z],axis=-1)
    r=31+2*np.clip((Z-base)/(rim-base),0,1)-.18
    # Positive inside the liquid, negative outside.
    field=np.minimum(np.minimum(r-np.hypot(X,Y),Z-(base+.15)),level-Z)
    for body,c,R in zip(bodies,shot["centers_mm"],shot["rotations"]):
        local=np.array(body["vertices_mm"]);verts=local@np.array(R).T+np.array(c)
        eq=ConvexHull(verts).equations
        # Convex signed halfspace maximum (approximate near corners).
        flat=pts.reshape(-1,3)
        outside=np.full(len(flat),-np.inf)
        for plane in eq:outside=np.maximum(outside,flat@plane[:3]+plane[3])
        field=np.minimum(field,outside.reshape(field.shape)-.12)
    # marching cubes returns the interpolated zero boundary in physics axes.
    v,faces,_,_=marching_cubes(field.astype(np.float32),level=0,spacing=(step,step,step),allow_degenerate=False)
    v+=np.array([xs[0],ys[0],zs[0]])
    triangles=v[faces]
    vol=abs(np.einsum("ij,ij->i",triangles[:,0],np.cross(triangles[:,1],triangles[:,2])).sum()/6)
    expected=shot["pooled_mm3"]
    ratio=vol/expected
    assert .85<ratio<1.15,("liquid mesh volume mismatch",shot["frame"],vol,expected)
    # OBJ is already Blender axes/metres; conversion reverses handedness.
    obj=out.parent/f"liquid-{shot['frame']}.obj"
    with obj.open("w") as stream:
        for x,y,z in v:stream.write(f"v {x*.001:.8f} {-y*.001:.8f} {z*.001:.8f}\n")
        for a,b,c in faces:stream.write(f"f {c+1} {b+1} {a+1}\n")
    shot["liquid_mesh"]=obj.name
    shot["liquid_mesh_mm3"]=float(vol)
    print("R02 static volume",shot["frame"],"mesh mL",vol/1000,"cache mL",expected/1000,flush=True)
out.write_text(json.dumps({"units":"mm","axes":"x right, y toward viewer, z up (physics)","rim_mm":4.165*33,"foot_mm":.45*33,"inner_radius_mm":33,"base_radius_mm":31,"bodies":bodies,"shots":shots},indent=2)+"\n")
print("Exported six calibrated hulls and three exact cache states.")
