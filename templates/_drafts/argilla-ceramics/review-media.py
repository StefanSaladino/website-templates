"""Create a contact sheet from acquired source photographs; verify original bytes."""
from pathlib import Path
import hashlib,json
from PIL import Image, ImageOps, ImageDraw
root=Path(__file__).parent
ledger=json.loads((root/'sources.json').read_text())
out=Path('argilla-a04-review');out.mkdir(exist_ok=True)
sheet=Image.new('RGB',(1440,1100),'#ede9e0');draw=ImageDraw.Draw(sheet)
for i,p in enumerate(ledger['photos']):
    f=root/'media-review'/f"{p['id']}.jpg"
    assert hashlib.sha256(f.read_bytes()).hexdigest()==p['sha256'],p['id']
    with Image.open(f) as im:
        assert im.size==(p['width'],p['height'])
        im=ImageOps.exif_transpose(im).convert('RGB');im.thumbnail((450,470))
        x=(i%3)*480+(480-im.width)//2;y=(i//3)*550+20
        sheet.paste(im,(x,y))
        draw.text(((i%3)*480+15,(i//3)*550+500),p['id']+' / '+str(p['pexelsId']),fill='#24241f')
        draw.text(((i%3)*480+15,(i//3)*550+518),p['author'],fill='#24241f')
sheet.save(out/'source-contact-sheet.jpg',quality=90)
print('5 originals match recorded SHA-256 and dimensions; contact sheet written.')
