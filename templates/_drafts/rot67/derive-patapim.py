"""D06.4: isolate Patapim from existing artwork; no replacement generation."""
from pathlib import Path
import sys,json,hashlib
import cv2,numpy as np
from refine_character import refine
from PIL import Image,ImageDraw,ImageFilter
root=Path(sys.argv[1]); assets=root/'assets'; src=assets/'patapim.webp'
im=Image.open(src).convert('RGB'); assert im.size==(500,500)
# Remove baked subtitle from the original feet using local deterministic inpainting.
rgb=np.array(im); region=rgb[422:441,119:381]
white=(region.min(axis=2)>180)&((region.max(axis=2)-region.min(axis=2))<65)
repair=np.zeros((500,500),np.uint8); repair[422:441,119:381]=white.astype(np.uint8)*255
repair=cv2.dilate(repair,np.ones((3,3),np.uint8))
rgb=cv2.inpaint(rgb,repair,3,cv2.INPAINT_TELEA); im=Image.fromarray(rgb)
def polygon(points):
    m=Image.new('L',(1000,1000)); ImageDraw.Draw(m).polygon([(x*2,y*2) for x,y in points],fill=255)
    return m.resize((500,500),Image.Resampling.LANCZOS)
outline=[(116,52),(121,32),(145,14),(168,4),(210,0),(249,2),(279,11),(302,27),(309,47),(309,67),(299,79),(277,71),(274,90),(275,110),(282,131),(287,151),(287,165),(282,178),(269,186),(257,183),(243,170),(234,174),(225,183),(243,188),(255,200),(262,217),(261,242),(273,257),(280,279),(289,294),(300,312),(303,329),(299,338),(292,334),(284,320),(275,313),(267,306),(270,326),(287,345),(310,364),(338,382),(372,397),(415,408),(440,419),(448,428),(448,441),(438,452),(420,458),(396,457),(371,449),(348,443),(332,434),(326,441),(342,453),(345,465),(337,476),(318,482),(293,479),(281,474),(277,482),(266,491),(248,491),(234,484),(225,491),(205,491),(190,486),(181,491),(164,490),(151,481),(143,463),(126,461),(101,460),(79,453),(61,445),(45,435),(34,421),(31,406),(35,389),(43,365),(50,345),(60,325),(58,309),(43,320),(35,310),(29,290),(42,270),(56,256),(65,242),(68,226),(69,212),(77,188),(79,164),(84,141),(91,116),(102,95),(110,76)]
mask=polygon(outline)
# Negative space between the legs, and gap under the long nose.
holes=Image.new('L',(1000,1000)); draw=ImageDraw.Draw(holes)
draw.polygon([(x*2,y*2) for x,y in [(159,235),(174,222),(187,223),(196,235),(196,252),(183,270),(180,290),(173,309),(168,327),(156,316),(152,297),(153,281),(151,264)]],fill=255)
alpha=np.asarray(mask,dtype=np.float32)*(1-np.asarray(holes.resize((500,500),Image.Resampling.LANCZOS),dtype=np.float32)/255.)
mask=Image.fromarray(np.uint8(alpha)); im,mask=refine(im,mask,'patapim'); box=mask.getbbox(); alpha=np.asarray(mask,dtype=np.float32)
rest=im.convert('RGBA'); rest.putalpha(mask); rest=rest.crop(box); out=assets/'patapim-cutout.webp';rest.save(out,lossless=True,method=6)
# Short, modest foot rotations around their photographed root/ankle joins.
near=np.asarray(polygon([(31,350),(78,315),(113,310),(149,331),(175,354),(214,391),(254,418),(312,436),(352,461),(352,499),(24,499)]),dtype=np.float32)/255
far=np.asarray(polygon([(176,320),(220,294),(261,319),(302,352),(352,382),(453,408),(462,463),(328,465),(265,421),(217,392),(177,350)]),dtype=np.float32)/255*(1-near)
weights={'near':near,'far':far,'body':np.clip(1-near-far,0,1)}
files={}
for name,weight in weights.items():
    layer=im.convert('RGBA');layer.putalpha(Image.fromarray(np.uint8(np.clip(alpha*weight,0,255))))
    file=assets/('patapim-rig-'+name+'.webp');layer.crop(box).save(file,lossless=True,method=6)
    assert Image.open(file).size==rest.size
    files[name]={'path':'assets/'+file.name,'sha256':hashlib.sha256(file.read_bytes()).hexdigest()}
ledger=root/'ASSET-PROVENANCE.json'; data=json.loads(ledger.read_text())
data['patapim_cutout']={'source':'assets/patapim.webp, existing acquired artwork','method':'trace-initialized GrabCut, cyan matte/negative-space cleanup, edge RGB decontamination, localized subtitle inpainting and aligned photographic foot/body layers','sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'rig':files,'limits':'approximate 2D silhouette and localized reconstruction, no generated replacement'}
ledger.write_text(json.dumps(data,indent=2))
assert alpha[110,220]>200 and alpha[450,190]>200 and alpha[100,480]==0
print('PASS: Patapim cutout and aligned three-layer rig',rest.size)
