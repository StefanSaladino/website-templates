"""Check actual opening screenshot pixels, not merely naturalWidth."""
from pathlib import Path
from PIL import Image,ImageStat
root=Path(__file__).resolve().parents[1]/'evidence'
for engine in ('chromium','webkit'):
    for width in (320,390,768,844,1440):
        f=root/f'{engine}-{width}-opening.png'
        im=Image.open(f).convert('RGB')
        w,h=im.size
        # Sample the middle of the photographic field above the caption.
        crop=im.crop((int(w*.2),int(h*.25),int(w*.8),int(h*.40)))
        spread=max(ImageStat.Stat(crop).stddev)
        assert spread>12,(f.name,'opening photographic field visually blank',spread)
        print('PASS painted opening',f.name,round(spread,1))
