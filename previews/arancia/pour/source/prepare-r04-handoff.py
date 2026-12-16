"""Derive R04 handoff from the actual R03 camera export and final cache.
No render or production change. R03A is provisional until R03B visual review.
Coordinates are normalized within the actual square serving plate (Y down).
"""
from pathlib import Path
import json,sys
import numpy as np
from PIL import Image,ImageDraw
camera,physics,plate,out=map(Path,sys.argv[1:])
out.mkdir(parents=True,exist_ok=True)
rows=[json.loads(x) for x in camera.read_text().splitlines()]
last=rows[-1]
assert last["frame"]==444
trace=json.loads((physics/"trace.json").read_text())
with np.load(physics/"frame0360.npz") as z:
    level=float(z["level"]);volume=float(z["pooled"])/1000
assert abs(level-trace[-1]["level_mm"])<1e-6 and 199<volume<201
left,top,right,bottom=last["glass_bounds"]
fx,fy=last["glass_foot_uv"]
# R01 exports conservative +/-1.045 radii, top 5.05 radii above
# floor and bottom .19 radii below. Physical inner radius = 33mm.
radius=(right-left)/(2*1.045)
assert abs((left+right)*.5-fx)<1e-6
assert abs(fy-5.05*radius-top)<1e-6
assert abs(fy+.19*radius-bottom)<1e-6
meniscus=[fx,fy-level/33*radius]
rim=[fx,fy-4.165*radius]
assert top<rim[1]<meniscus[1]<fy<bottom
legacy=[.705882353,.834558824]
meta={"source_frame":last["frame"],"source_camera":last["camera"],"glass_bounds_uv":last["glass_bounds"],"foot_uv":[fx,fy],"rim_center_uv":rim,"meniscus_center_uv":meniscus,"projected_radius_uv":radius,"liquid_level_mm":level,"retained_ml":volume,"legacy_d3_foot_uv":legacy,"legacy_anchor_error_uv":[fx-legacy[0],fy-legacy[1]],"plate_size":list(Image.open(plate).size),"provisional":True,"note":"R03A plate and camera are provisional; regenerate from final approved R03 media. Meniscus is mean physical height projected in legacy 2.5D camera model, not exact visible front/back rim."}
(out/"handoff.json").write_text(json.dumps(meta,indent=2)+"\n")
im=Image.open(plate).convert("RGB");w,h=im.size
d=ImageDraw.Draw(im)
d.rectangle((left*w,top*h,right*w,bottom*h),outline=(225,205,160),width=1)
for uv,name,c in [(rim,"rim centre",(255,228,181)),(meniscus,"mean liquid level",(255,177,71)),([fx,fy],"foot",(190,238,214)),(legacy,"old D3 anchor",(255,100,110))]:
    x,y=uv[0]*w,uv[1]*h
    d.line((x-8,y,x+8,y),fill=c,width=2);d.line((x,y-8,x,y+8),fill=c,width=2)
    d.text((min(x+12,w-120),y-12),name,fill=c)
im.save(out/"handoff-registration.jpg",quality=94)
print(json.dumps(meta,indent=2))
