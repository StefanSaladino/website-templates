"""Derive photographic layers solely from the owner-approved 1672x941 artwork.
Manual contours are approximate; inpaint is deterministic, not generative imagery.
The hidden background is a reconstructed plate, not an alternate photograph."""
import sys, pathlib, hashlib, json
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
root=pathlib.Path(sys.argv[1]); assets=root/'assets'
source=assets/'exhibition-67.webp'
assert hashlib.sha256(source.read_bytes()).hexdigest()=='cbe2c70889afe1312fe3a6d98ff94b73ac3ed48e1ca00015d49778c61f58f32f'
art=Image.open(source).convert('RGB'); assert art.size==(1672,941)
W,H=art.size
def mask(points,holes=()):
    im=Image.new('L',(W*2,H*2)); draw=ImageDraw.Draw(im)
    draw.polygon([(x*2,y*2) for x,y in points],fill=255)
    for hole in holes: draw.polygon([(x*2,y*2) for x,y in hole],fill=0)
    return im.resize((W,H),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.65))
six=mask([(1018,186),(1007,179),(978,172),(947,173),(906,181),(865,194),(813,217),(755,252),(696,300),(646,350),(605,402),(573,455),(553,504),(545,551),(549,596),(561,636),(582,673),(611,700),(636,705),(880,705),(909,689),(940,661),(966,625),(985,585),(998,544),(1002,502),(996,462),(981,420),(957,389),(925,367),(893,354),(865,348),(831,348),(807,357),(829,330),(856,303),(891,277),(925,260),(949,250),(970,223),(1007,200)], [[(775,453),(801,444),(827,447),(844,463),(853,487),(853,515),(845,548),(830,580),(810,618),(787,641),(763,656),(742,661),(726,654),(714,638),(708,615),(708,589),(718,551),(735,516),(757,477)]])
seven=mask([(1111,226),(1504,174),(1515,173),(1542,261),(1511,295),(1476,338),(1443,384),(1410,433),(1380,488),(1354,548),(1334,613),(1309,703),(1151,705),(1180,635),(1219,558),(1257,490),(1296,426),(1337,362),(1384,296),(1351,306),(1321,315),(1282,317),(1245,325),(1208,338),(1170,353),(1131,373),(1092,392),(1075,398),(1067,391),(1066,379)])
body=mask([(1030,651),(1035,647),(1040,650),(1043,657),(1041,665),(1050,670),(1055,682),(1061,727),(1057,736),(1051,732),(1049,753),(1050,775),(1044,778),(1044,792),(1047,799),(1037,800),(1034,786),(1031,799),(1026,802),(1024,795),(1027,777),(1006,778),(1000,774),(987,771),(1002,752),(1010,736),(1009,728),(1012,700),(1017,675),(1029,667)])
left=mask([(1017,675),(1023,677),(1021,699),(1016,726),(1015,736),(1010,737),(1009,730),(1010,705),(1013,687)])
right=mask([(1048,673),(1054,678),(1058,698),(1061,726),(1059,736),(1053,735),(1052,724),(1051,698)])
# The arm layer is separate from the coat; keep a few pixels of shoulder overlap.
body_arr=np.asarray(body).astype(np.float32)
arms=np.maximum(np.asarray(left),np.asarray(right)).astype(np.float32)
body_only=Image.fromarray(np.uint8(np.clip(body_arr*(1-arms/255),0,255)))
Image.merge('RGB',(six,seven,body_only)).save(assets/'exhibition-layer-mask.png',optimize=True)
Image.merge('RGB',(left,right,Image.new('L',(W,H)))).save(assets/'exhibition-arm-mask.png',optimize=True)
union=np.maximum.reduce([np.asarray(six),np.asarray(seven),np.asarray(body)])
repair=cv2.dilate(np.uint8(union>40)*255,np.ones((7,7),np.uint8))
# Reconstruct only hidden areas; downsample for smooth architectural texture.
rgb=np.asarray(art)
small=(W//2,H//2)
filled=cv2.inpaint(cv2.resize(rgb,small,interpolation=cv2.INTER_AREA),cv2.resize(repair,small,interpolation=cv2.INTER_NEAREST),5,cv2.INPAINT_TELEA)
filled=cv2.resize(filled,(W,H),interpolation=cv2.INTER_CUBIC)
alpha=cv2.GaussianBlur(repair.astype(np.float32)/255,(0,0),1.1)[...,None]
clean=np.uint8(np.clip(rgb*(1-alpha)+filled*alpha,0,255))
Image.fromarray(clean).save(assets/'exhibition-clean.webp',quality=90,method=6)
# Preserve source and provenance; derivative checks are recorded by the preview build.
provenance=root/'ASSET-PROVENANCE.json'
data=json.loads(provenance.read_text())
data['exhibition_layers']={'source':'exact approved exhibition-67.webp','method':'hand-traced contour and arm masks; deterministic OpenCV Telea inpaint of occluded pixels; no new generated artwork','limitations':'approximate silhouettes, reconstructed occluded background and rigid 2D arm segments; not articulated 3D','files':{n:hashlib.sha256((assets/n).read_bytes()).hexdigest() for n in ['exhibition-layer-mask.png','exhibition-arm-mask.png','exhibition-clean.webp']}}
provenance.write_text(json.dumps(data,indent=2))
assert np.asarray(six)[550,790]<20, 'The six centre must remain open'
assert np.asarray(six)[550,600]>200 and np.asarray(seven)[250,1300]>200, 'Digit masks must include sculpture'
print('PASS: source hash, separate masks, open numeral aperture, reconstructed plate')
