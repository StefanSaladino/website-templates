"""D06.6a: use an existing full-body Bombardiro image. No geometry synthesis."""
from pathlib import Path
import sys,json,hashlib
import cv2,numpy as np
from PIL import Image
root=Path(sys.argv[1]); assets=root/'assets'; src=assets/'bombardiro-full-source.webp'
# Source already depicts the complete aircraft, from nose to tail.
im=Image.open(src).convert('RGBA')
assert im.width>=300 and im.height>=180,im.size
im.thumbnail((1200,1200),Image.Resampling.LANCZOS)
pixels=np.array(im)
alpha=pixels[:,:,3]
if not np.any(alpha<128):
    # Remove only the existing white matte. Retain source aircraft pixels.
    rgb=pixels[:,:,:3].copy()
    low=rgb.min(axis=2); high=rgb.max(axis=2)
    white=(low>=235)&((high.astype(np.int16)-low.astype(np.int16))<=20)
    n,labels,stats,_=cv2.connectedComponentsWithStats(white.astype(np.uint8),8)
    outer=set(np.unique(np.concatenate([labels[0],labels[-1],labels[:,0],labels[:,-1]])))
    background=np.zeros(white.shape,bool)
    for i in range(1,n):
        if i in outer or stats[i,cv2.CC_STAT_AREA]>=max(60,im.width*im.height*.0007):
            background|=labels==i
    assert background.mean()>.10,'source has no removable white matte'
    fg=(~background).astype(np.uint8)
    distance=cv2.distanceTransform(fg,cv2.DIST_L2,5)
    alpha=np.uint8(np.clip((distance-.5)*1.5,0,1)*255)
    # Decontaminate the immediate antialiased fringe without altering the body.
    opaque=(alpha>245).astype(np.uint8)
    if opaque.any():
        _,nearest=cv2.distanceTransformWithLabels(1-opaque,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
        palette=np.zeros((int(nearest.max())+1,3),np.uint8)
        palette[nearest[opaque>0]]=rgb[opaque>0]
        fringe=(alpha>0)&(alpha<245)
        rgb[fringe]=palette[nearest[fringe]]
    pixels[:,:,:3]=rgb
    pixels[:,:,3]=alpha
    im=Image.fromarray(pixels,'RGBA')
bbox=im.getchannel('A').getbbox()
assert bbox,'source is empty'
im=im.crop(bbox)
assert im.width>=300 and im.width/im.height>=1.25,('unexpected full aircraft silhouette',im.size)
# Transparent padding ensures both wingtip and tail stay inside the exported file.
pad=max(3,round(im.width*.012))
final=Image.new('RGBA',(im.width+2*pad,im.height+2*pad))
final.alpha_composite(im,(pad,pad))
out=assets/'bombardiro-cutout.webp';final.save(out,lossless=True,method=6)
assert final.getpixel((0,0))[3]==0
ledger=root/'ASSET-PROVENANCE.json';data=json.loads(ledger.read_text())
data['bombardiro_cutout']={'source':'https://cdn.sprunki.com/img/bombardiro-crocodilo.webp','source_page':'https://www.sprunky.org/blog/italian-brainrot-characters-games','source_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'size':list(final.size),'method':'existing full-body web image; preserve source geometry, remove white matte if present, crop and pad only','rights':'Third-party meme artwork found on public site; reuse rights not independently verified; unlisted fan preview only, verify before commercial release'}
ledger.write_text(json.dumps(data,indent=2))
print('PASS: existing full-body Bombardiro cutout',final.size)
