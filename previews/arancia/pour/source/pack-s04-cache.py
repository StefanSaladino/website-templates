"""Convert the validated S03 cache into a compact renderer-native binary.

Physics axes (X right,Y toward viewer,Z up) become renderer axes (X,Y up,Z
toward viewer). Positions are normalized by 33 mm, velocities by the same
radius per second; rotations are conjugated by the axis permutation.
"""
import sys,struct
from pathlib import Path
import numpy as np

src=Path(sys.argv[1]);out=Path(sys.argv[2])
files=sorted(src.glob("frame*.npz"))
assert len(files)==517 and files[0].name=="frame0000.npz"
P=np.eye(3)[[0,2,1]]
with out.open("wb") as f:
    f.write(struct.pack("<II",0x41324334,len(files)))
    for i,path in enumerate(files):
        assert path.name==f"frame{i:04d}.npz"
        with np.load(path) as a:
            p=a["p"]@P.T/33
            R=P@a["R"]@P.T
            x=a["x"]@P.T/33
            v=a["v"]@P.T/33
            w=a["w"];wet=a["wet"]
            assert wet.shape==w.shape
            assert p.shape==(6,3) and R.shape==(6,3,3)
            assert len(x)==len(v)==len(w)
            assert np.isfinite(p).all() and np.isfinite(R).all() and np.isfinite(x).all()
            assert np.max(np.abs(R@np.swapaxes(R,1,2)-np.eye(3)))<1e-5
            assert (w>=0).all()
            f.write(struct.pack("<ffI",float(a["level"])/33,float(a["pooled"])/1000,len(x)))
            f.write(np.asarray(p,dtype="<f4").tobytes())
            f.write(np.asarray(R,dtype="<f4").tobytes())
            f.write(np.asarray(np.column_stack([x,v,w,wet.astype(np.float32)]),dtype="<f4").tobytes())
print(f"Packed {len(files)} states into {out.stat().st_size} bytes")
