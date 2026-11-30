from pathlib import Path
from PIL import Image,ImageFilter,ImageOps
import numpy as np
from scipy import ndimage as nd
import hashlib,sys
source=Path(sys.argv[1]);dest=Path(__file__).resolve().parents[1]/'assets'/'headphones.webp'
assert hashlib.sha256(source.read_bytes()).hexdigest()=='c68d2c247b5b7301cc3e6eb7c705a04acb301a59f7bce4579117fb95a1eb9842'
a=np.asarray(ImageOps.exif_transpose(Image.open(source)).convert('RGB'))
distance=255-a.astype(np.int16).min(axis=2)
l,n=nd.label(distance>9);counts=np.bincount(l.ravel());counts[0]=0
mask=nd.binary_fill_holes(l==counts.argmax());mask=nd.binary_closing(mask,iterations=1)
inside=nd.distance_transform_edt(mask);core=inside>=4
alpha=np.array(Image.fromarray((inside>1).astype('uint8')*255).filter(ImageFilter.GaussianBlur(.6)));alpha[alpha<3]=0
idx=nd.distance_transform_edt(~core,return_distances=False,return_indices=True)
near=a[idx[0],idx[1]];weight=np.clip((4-inside)/3,0,1)[...,None]
rgb=np.rint(a*(1-weight)+near*weight).astype('uint8');rgb[alpha==0]=0
rgba=np.dstack([rgb,alpha]);assert np.array_equal(rgba[core,:3],a[core])
im=Image.fromarray(rgba,'RGBA');b=im.getbbox();im=im.crop((b[0]-8,b[1]-8,b[2]+8,b[3]+8));assert im.size==(941,673)
im.save(dest,lossless=True,method=6)
with Image.open(dest) as decoded:
 assert hashlib.sha256(decoded.tobytes()).hexdigest()=='943b92bc31e7ef4efede5dd71bfca09455f82b5e32e49e22e14442ddad32588d'
print('Verified original source and exact reviewed photographic pixel buffer:',dest.stat().st_size)
