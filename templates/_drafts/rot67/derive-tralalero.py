"""D06.2: trace the existing 500px Tralalero artwork; no new generated image."""
import pathlib,sys,json,hashlib
import numpy as np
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
mask=m.resize((500,500),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.45))
rgba=im.convert('RGBA');rgba.putalpha(mask)
box=mask.getbbox();rgba=rgba.crop(box);out=assets/'tralalero-cutout.webp';rgba.save(out,lossless=True,method=6)
assert np.asarray(mask)[224,170]>200 and np.asarray(mask)[430,230]>200 and np.asarray(mask)[10,10]==0
ledger=root/'ASSET-PROVENANCE.json';data=json.loads(ledger.read_text())
data['tralalero_cutout']={'source':'assets/tralalero.webp; existing acquired meme artwork','method':'manual traced contour and antialiased alpha; lossless WebP crop, no generative image','source_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'size':list(rgba.size),'limits':'approximate source silhouette; rigid photographic cutout, not an articulated 3D model'}
ledger.write_text(json.dumps(data,indent=2))
print('PASS: isolated Tralalero',rgba.size)
