"""R05A: derive a conservative optical palette from the original Cefalu photo.
This is image-space color calibration, not measured underwater lighting.
Sample only the lower water region; bright warm reflections estimate a
screen-space light direction, not a real solar azimuth.
"""
from pathlib import Path
import json,sys
import numpy as np
from PIL import Image,ImageDraw
photo,out=map(Path,sys.argv[1:])
out.mkdir(parents=True,exist_ok=True)
im=Image.open(photo).convert("RGB")
small=im.resize((663,433),Image.Resampling.LANCZOS)
rgb=np.asarray(small,dtype=float)/255
h,w=rgb.shape[:2]
yy,xx=np.mgrid[:h,:w]
u=(xx+.5)/w;v=(yy+.5)/h
region=(v>.76)&(v<.97)&(u>.08)&(u<.92)
lum=rgb@np.array([.2126,.7152,.0722])
sample=lum[region]
dark=region&(lum<=np.quantile(sample,.25))
mid=region&(lum>=np.quantile(sample,.40))&(lum<=np.quantile(sample,.65))
light=region&(lum>=np.quantile(sample,.92))
def color(mask):
    assert mask.sum()>200
    return np.median(rgb[mask],axis=0).tolist()
# Reflected bright areas may include swimmers and foam, so estimate only
# a robust highlight centroid; no claim to locate the actual sun.
weights=np.where(light,np.maximum(0,lum-np.quantile(sample,.92)),0)
cx=float((weights*u).sum()/weights.sum())
assert .08<cx<.92
meta={"photo_size":list(im.size),"water_roi_uv":[.08,.76,.92,.97],"dark_rgb":color(dark),"mid_rgb":color(mid),"highlight_rgb":color(light),"highlight_centroid_x":cx,"sample_count":int(region.sum()),"limitations":["Lower-photo water ROI selected from existing scene framing","Image-space tonal calibration, not physically measured absorption","Highlight centroid is not solar position"]}
(out/"r05-lighting.json").write_text(json.dumps(meta,indent=2)+"\n")
board=Image.new("RGB",(663,530),(25,25,25));board.paste(small,(0,0))
d=ImageDraw.Draw(board);d.rectangle((.08*w,.76*h,.92*w,.97*h),outline=(255,220,120),width=2)
for i,(label,key) in enumerate([("Water shadows","dark_rgb"),("Water midtones","mid_rgb"),("Reflected highlights","highlight_rgb")]):
    x=12+i*220;c=tuple(round(n*255) for n in meta[key]);d.rectangle((x,448,x+200,482),fill=c);d.text((x,490),label,fill="white")
board.save(out/"r05-photo-calibration.jpg",quality=94)
print(json.dumps(meta,indent=2))
