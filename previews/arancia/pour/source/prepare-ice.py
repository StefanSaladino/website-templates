"""Generate the six 3D dry-ice hulls directly from the approved highball calibration."""
import importlib.util
import sys
from pathlib import Path
import numpy as np

calibration = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2])
spec = importlib.util.spec_from_file_location("calibrated_highball", calibration)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
lines = ["#pragma once", "struct DryHull { const float (*planes)[4]; int count; V center; };"]
def f(value):
    return f"{float(value):.9f}f"
centers = []
for i, (_, z, depth, polygon) in enumerate(module.ICE):
    verts, hull = module.mesh(polygon,z,depth)
    # X and Z are normalized by the 33 mm inner radius, Y starts at the
    # interior floor above the glass foot. All coordinates stay in one space.
    center = verts.mean(axis=0)/module.R
    center[1] += .45
    centers.append(center)
    planes = hull.equations.copy()
    planes[:,3] = planes[:,3]/module.R - planes[:,1]*.45
    lines.append(f"static constexpr float dryPlanes{i}[][4] = {{")
    lines.extend("    {"+",".join(map(f,p))+"}," for p in planes)
    lines.append("};")
lines.append("static constexpr DryHull dryHulls[] = {")
for i, center in enumerate(centers):
    lines.append(f"    {{dryPlanes{i},int(sizeof(dryPlanes{i})/sizeof(dryPlanes{i}[0])),{{{','.join(map(f,center))}}}}},")
lines += ["};","static constexpr int dryHullCount = sizeof(dryHulls)/sizeof(dryHulls[0]);"]
out.write_text("\n".join(lines)+"\n")
assert len(centers)==6
