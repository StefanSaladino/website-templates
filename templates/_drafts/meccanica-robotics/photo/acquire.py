import hashlib,json,sys,pathlib,subprocess
from PIL import Image,ImageOps,ImageDraw
src=pathlib.Path('templates/_drafts/meccanica-robotics/photo/'); archive=pathlib.Path(sys.argv[1]); out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
media=json.loads((src/'media.json').read_text()); records=[]; sheet=Image.new('RGB',(1440,620*len(media)), '#141414');draw=ImageDraw.Draw(sheet)
for i,m in enumerate(media):
 p=archive/m.get('archive',str(m['id'])+'.jpg')
 if 'archive' not in m:
  p.parent.mkdir(parents=True,exist_ok=True)
  subprocess.run(['curl','--fail','--location','--retry','3','--max-time','70','-A','Mozilla/5.0','-o',str(p),'https://images.pexels.com/photos/'+str(m['id'])+'/pexels-photo-'+str(m['id'])+'.jpeg'],check=True)
 digest=hashlib.sha256(p.read_bytes()).hexdigest()
 if m.get('sha256'): assert digest==m['sha256'],m['route']
 with Image.open(p) as source:
  im=ImageOps.exif_transpose(source).convert('RGB');assert min(im.size)>=1500,(m['route'],im.size);original=im.size;im.thumbnail((2400,2400),Image.Resampling.LANCZOS);dest=out/(m['route']+'.webp');im.save(dest,'WEBP',quality=84,method=6)
  im.thumbnail((1420,580));sheet.paste(im,((1440-im.width)//2,i*620));draw.text((15,i*620+590),m['route']+' / '+m['author']+' / '+str(original),fill='white')
 records.append(dict(m,originalSha256=digest,originalDimensions=original,localSha256=hashlib.sha256(dest.read_bytes()).hexdigest(),localBytes=dest.stat().st_size,license='https://www.pexels.com/license/',derivative='EXIF orientation and proportional WebP resizing only; CSS framing and colour grading.'))
(out/'acquisition.json').write_text(json.dumps(records,indent=2));sheet.save('meccanica-m06-photo-review.jpg',quality=87)
