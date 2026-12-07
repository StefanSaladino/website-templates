"""D06.2: trace the existing 500px Tralalero artwork; no new generated image."""
import pathlib,sys,json,hashlib
import numpy as np
from refine_character import refine
from PIL import Image,ImageDraw,ImageFilter
root=pathlib.Path(sys.argv[1]); assets=root/'assets'; src=assets/'tralalero.webp'
im=Image.open(src).convert('RGB')
assert im.size==(500,500),im.size
# Separate the original shark and three sneakers from the baked beach.
# Manual source-space outline, with subpixel antialiasing.
outline=[(41,232),(44,226),(61,217),(89,206),(116,198),(146,190),(177,183),(209,174),(224,170),(240,147),(253,130),(265,123),(264,133),(261,153),(257,175),(265,188),(290,206),(316,226),(340,244),(355,247),(361,240),(365,239),(361,252),(382,252),(399,231),(420,201),(442,170),(457,154),(452,166),(439,199),(424,230),(411,259),(404,276),(405,287),(411,300),(401,295),(393,285),(389,276),(374,279),(365,287),(364,300),(374,310),(377,324),(377,337),(365,344),(344,350),(329,348),(322,343),(324,333),(336,323),(340,312),(343,300),(326,297),(319,310),(310,311),(305,300),(288,297),(285,312),(293,337),(293,349),(304,358),(310,370),(316,390),(319,420),(304,429),(282,438),(252,444),(224,449),(191,452),(174,448),(167,441),(167,433),(180,417),(199,404),(217,388),(238,370),(250,355),(266,347),(269,341),(260,315),(248,298),(223,289),(203,280),(187,280),(182,294),(177,315),(179,321),(189,324),(195,337),(198,354),(192,363),(176,371),(152,377),(118,381),(91,378),(81,373),(80,367),(90,354),(111,343),(132,329),(143,318),(153,316),(157,308),(162,281),(147,275),(125,268),(103,259),(85,251),(65,244),(48,240)]
m=Image.new('L',(1000,1000));ImageDraw.Draw(m).polygon([(x*2,y*2) for x,y in outline],fill=255)
# Negative space between front leg and torso, retain the actual legs/shoes.
draw=ImageDraw.Draw(m)
draw.polygon([(x*2,y*2) for x,y in [(184,289),(202,299),(226,306),(248,327),(254,341),(237,350),(220,365),(200,380),(186,392),(179,392),(195,369),(200,356),(197,335),(188,322),(180,319)]],fill=0)
mask=m.resize((500,500),Image.Resampling.LANCZOS)
im,mask=refine(im,mask,'tralalero')
rgba=im.convert('RGBA');rgba.putalpha(mask)
box=mask.getbbox();rgba=rgba.crop(box);out=assets/'tralalero-cutout.webp';rgba.save(out,lossless=True,method=6)
assert np.asarray(mask)[224,170]>200 and np.asarray(mask)[430,230]>200 and np.asarray(mask)[10,10]==0
ledger=root/'ASSET-PROVENANCE.json';data=json.loads(ledger.read_text())
data['tralalero_cutout']={'source':'assets/tralalero.webp; existing acquired meme artwork','method':'trace-initialized GrabCut, explicit negative spaces, edge alpha and RGB decontamination; source-derived lossless WebP','source_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'size':list(rgba.size),'limits':'approximate source silhouette; rigid photographic cutout, not an articulated 3D model'}
ledger.write_text(json.dumps(data,indent=2))
print('PASS: isolated Tralalero',rgba.size)

# D06.3: derive a small articulated photographic rig, all layers share the
# original cutout dimensions/pivot. Preserve the original full cutout as rest.
def segment(points):
    layer=Image.new('L',(1000,1000))
    ImageDraw.Draw(layer).polygon([(x*2,y*2) for x,y in points],fill=255)
    return np.asarray(layer.resize((500,500),Image.Resampling.LANCZOS),dtype=np.float32)/255.
# Draw boundaries inside the existing source silhouette; overlap at the hip
# stays behind the body. No invented feet or replacement character artwork.
regions=[
 ('far',[(343,271),(363,275),(380,302),(390,353),(312,359),(311,330),(329,310)]),
 ('near',[(220,235),(247,233),(276,259),(290,298),(308,340),(332,378),(332,464),(158,464),(158,405),(240,344),(255,322),(239,289),(223,266)]),
 ('front',[(158,274),(187,274),(197,299),(204,320),(210,386),(73,391),(65,349),(140,312)])]
used=np.zeros((500,500),dtype=np.float32)
alpha=np.asarray(mask,dtype=np.float32)
layers={}
for name,points in regions:
    weight=segment(points)*(1-used)
    used=np.clip(used+weight,0,1)
    layer=im.convert('RGBA')
    layer.putalpha(Image.fromarray(np.uint8(np.clip(alpha*weight,0,255))))
    file=assets/('tralalero-rig-'+name+'.webp')
    layer.crop(box).save(file,lossless=True,method=6)
    layers[name]=file
body_layer=im.convert('RGBA')
body_layer.putalpha(Image.fromarray(np.uint8(np.clip(alpha*(1-used),0,255))))
file=assets/'tralalero-rig-body.webp'
body_layer.crop(box).save(file,lossless=True,method=6)
layers['body']=file
# All transparent layers share an identical coordinate frame.
for file in layers.values():
    layer=Image.open(file)
    assert layer.size==rgba.size and layer.mode=='RGBA'
data['tralalero_cutout']['rig']={'method':'four source-derived transparent layers; modest timed leg rotations, original complete silhouette at rest','layers':{name:{'path':'assets/'+file.name,'sha256':hashlib.sha256(file.read_bytes()).hexdigest()} for name,file in layers.items()}}
ledger.write_text(json.dumps(data,indent=2))
print('PASS: source-derived four-layer walk rig')
