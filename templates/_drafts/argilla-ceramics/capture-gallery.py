from pathlib import Path
from PIL import Image
root=Path(__file__).parent
with Image.open('argilla-a04-review/opening-1440x900.png') as im:
    assert im.size==(1440,900)
    im.convert('RGB').resize((960,600),Image.Resampling.LANCZOS).save(root/'gallery-opening.webp','WEBP',quality=88,method=6)
print('Gallery thumbnail derived from actual exact-candidate browser opening capture.')
