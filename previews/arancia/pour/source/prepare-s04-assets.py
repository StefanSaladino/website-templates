"""Prepare individually sourced optical maps for S04A (offline).
Usage: python prepare-s04-assets.py ICE_DETAIL STREAM_UV LID_REFERENCE RAW_DIR
The input ice/stream maps are the previously approved isolated asset-derived
maps, not full glass or stream silhouettes. Extract a neutral brushed metal
detail strip from the lid's peripheral annulus, not its baked tab or opening.
"""
from pathlib import Path
import hashlib,json,sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
ice,stream,lid,raw=map(Path,sys.argv[1:])
raw.mkdir(parents=True,exist_ok=True)
report={}
for name,source,size in [('ice-detail',ice,(512,512)),('stream-uv',stream,(512,1024))]:
    im=Image.open(source).convert('RGBA')
    assert im.size==size,(name,im.size)
    im.save(raw/(name+'.png'))
    (raw/(name+'.rgba')).write_bytes(im.tobytes())
    report[name]={'source':source.name,'source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'dimensions':size,'role':'body-local material detail' if name=='ice-detail' else 'advected surface detail, not silhouette'}
im=Image.open(lid).convert('RGBA');a=np.asarray(im)
mask=a[:,:,3]>127
ys,xs=np.where(mask)
left,right,top,bottom=xs.min(),xs.max(),ys.min(),ys.max()
cx,cy=(left+right)/2,(top+bottom)/2
rx,ry=(right-left)/2,(bottom-top)/2
# Sample a narrow band of the outer rim, away from the photographed tab.
# High-pass neutral luminance isolates metal texture without baking geometry.
theta=np.linspace(0,2*np.pi,512,endpoint=False)
radius=np.linspace(.80,.91,512)
X=np.clip(np.rint(cx+rx*radius[:,None]*np.cos(theta)).astype(int),0,im.width-1)
Y=np.clip(np.rint(cy+ry*radius[:,None]*np.sin(theta)).astype(int),0,im.height-1)
assert np.mean(mask[Y,X])>.95
lum=(a[Y,X,:3]/255)@np.array([.2126,.7152,.0722])
detail=np.clip(.5+1.7*(lum-gaussian_filter(lum,(8,15),mode=('reflect','wrap'))),0,1)
metal=Image.fromarray(np.uint8(np.stack([detail,detail,detail,np.ones_like(detail)],axis=-1)*255+.5),'RGBA')
metal.save(raw/'metal-detail.png')
(raw/'metal-detail.rgba').write_bytes(metal.tobytes())
report['metal-detail']={'source':lid.name,'source_sha256':hashlib.sha256(lid.read_bytes()).hexdigest(),'dimensions':[512,512],'role':'annular metal high-frequency luminance; no baked tab geometry'}
(raw/'asset-manifest.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
