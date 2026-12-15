"""Register the actual last Cycles frame to the existing coast shader's glass gate.
Preview only: no website asset writes, no synthetic glass.
"""
import json,sys
from pathlib import Path
import numpy as np
from PIL import Image
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
report=json.loads((src/'render-review.json').read_text())
assert report['frames_rendered']==list(range(1,91)) and report['source_gate_pass']
last=report['framing'][-1];assert last['frame']==90
x0,y0,x1,y1=last['glass_bounds_uv'] # Blender camera UV, +Y up
assert 0<x0<x1<1 and 0<y0<y1<1
im=Image.open(src/'frames'/'090.png').convert('RGB')
assert im.width==im.height
n=768
height=y1-y0;scale=.6/height
anchor=(.5,.83456)
cx=(x0+x1)/2;foot=1-y0
# Uniform resampling about the actual glass foot, preserving aspect ratio.
# Edge extension is only for the background outside the source photograph.
u=(np.arange(n)+.5)/n;v=u.copy()
xs=((u-anchor[0])/scale+cx)*im.width-.5
ys=((v-anchor[1])/scale+foot)*im.height-.5
xlo=max(0,int(np.ceil(-xs.min()))+3);xhi=max(0,int(np.ceil(xs.max()-im.width+1))+3)
ylo=max(0,int(np.ceil(-ys.min()))+3);yhi=max(0,int(np.ceil(ys.max()-im.height+1))+3)
padded=Image.fromarray(np.pad(np.asarray(im),((ylo,yhi),(xlo,xhi),(0,0)),mode='edge'))
a=im.width/(n*scale);c=(cx-anchor[0]/scale)*im.width+xlo
e=im.height/(n*scale);f=(foot-anchor[1]/scale)*im.height+ylo
plate=padded.transform((n,n),Image.Transform.AFFINE,(a,0,c,0,e,f),resample=Image.Resampling.BICUBIC)
plate.save(out/'registered-plate.png')
width=(x1-x0)*scale
assert .1<width<.65,width
meta={'source':'actual extended frame 90','source_bounds_uv_blender':[x0,y0,x1,y1],'normalized_glass_bounds_top_left':[.5-width/2,.23456,.5+width/2,.83456],'uniform_scale':scale,'width_factor':width/.402,'plate_size':n,'edge_extension_pixels':[xlo,ylo,xhi,yhi],'production':False}
(out/'registration.json').write_text(json.dumps(meta,indent=2));print(json.dumps(meta,indent=2))
