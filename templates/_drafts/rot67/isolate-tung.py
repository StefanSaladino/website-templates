from pathlib import Path
import sys,json,hashlib
from PIL import Image,ImageDraw,ImageFilter
p=Path(sys.argv[1]); source=p/'assets/tung.webp'; im=Image.open(source).convert('RGBA')
assert im.size==(1170,1180)
# Manually traced against the 793x800 review of the original meme. Preserve original RGB, only modify alpha.
outline=[(365,108),(365,77),(368,66),(380,56),(405,49),(437,45),(466,47),(490,54),(506,65),(513,78),(515,107),(515,191),(514,232),(515,313),(520,357),(523,391),(515,424),(506,455),(497,476),(487,489),(481,505),(484,542),(486,567),(490,585),(490,616),(489,679),(489,712),(495,739),(504,763),(510,779),(508,789),(497,793),(486,794),(474,794),(461,793),(448,797),(435,797),(425,794),(420,788),(425,774),(434,755),(449,734),(458,709),(461,685),(459,632),(456,593),(450,576),(449,553),(451,509),(426,509),(425,541),(421,567),(428,596),(429,627),(429,681),(433,708),(444,728),(445,743),(436,752),(408,758),(382,765),(360,775),(346,781),(332,780),(320,775),(309,769),(307,760),(313,753),(330,746),(350,738),(373,725),(389,714),(400,697),(402,675),(398,634),(393,607),(392,580),(393,564),(390,546),(389,509),(385,498),(365,532),(343,570),(316,617),(289,667),(266,710),(245,752),(234,765),(219,767),(208,762),(203,754),(205,743),(228,704),(263,646),(296,590),(331,533),(357,491),(365,480),(361,468),(361,449),(366,429),(367,391),(371,352),(370,316),(367,279),(364,255),(356,239),(345,224),(342,212),(342,195),(348,180),(348,148),(352,131),(361,117)]
def scale(points): return [(round(x*im.width/793),round(y*im.height/800)) for x,y in points]
alpha=Image.new('L',im.size); d=ImageDraw.Draw(alpha);d.polygon(scale(outline),fill=255)
# Actual visible gap between left arm and torso.
d.polygon(scale([(374,331),(377,340),(382,383),(385,422),(385,454),(379,465),(373,457),(374,437),(374,400),(375,375)]),fill=0)
alpha=alpha.filter(ImageFilter.GaussianBlur(.65));im.putalpha(alpha)
# Retain transparent cutout in original framing so the camera target has source coordinates.
dest=p/'assets/tung-cutout.webp';im.save(dest,'WEBP',lossless=True,method=6)
ledger=json.loads((p/'ASSET-PROVENANCE.json').read_text())
ledger['checkpoint']='R02S1';ledger['spatialDerivatives']=[{'path':'assets/tung-cutout.webp','source':'assets/tung.webp','sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'method':'Manual silhouette trace; original RGB pixels and alpha only, lossless WebP. No generated character.'}]
(p/'ASSET-PROVENANCE.json').write_text(json.dumps(ledger,indent=2))
print('Original artwork isolated with alpha, provenance recorded.')
