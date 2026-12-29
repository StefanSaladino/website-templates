"""Put transparent renders on the page's ground colour: python ground.py RAW_DIR READY_DIR ['#b9472f'] [full]
Softens the ground shadow and fades it out before the edge of the picture, so the frame has no visible border
(add "full" for a picture that fills its box and keeps its whole shadow). Needs numpy and pillow."""
import os, sys
import numpy as np
from PIL import Image
src, dst = sys.argv[1:3]
hexed = (sys.argv[3] if len(sys.argv) > 3 else '#b9472f').lstrip('#')
BG = np.array([int(hexed[i:i+2], 16) for i in (0, 2, 4)], float)
os.makedirs(dst, exist_ok=True)
for name in sorted(os.listdir(src)):
    if not name.endswith('.png') or os.path.exists(f'{dst}/{name}'): continue
    im = np.asarray(Image.open(f'{src}/{name}').convert('RGBA'), float)
    h, w, _ = im.shape; a = im[..., 3:]/255
    x = np.abs(np.linspace(-1, 1, w)); y = np.abs(np.linspace(-1, 1, h))
    d = np.cbrt(np.add.outer(y**3, x**3))                             # 0 in the middle, 1 at the middle of each side
    m = np.clip((1-d)/.28, 0, 1); m = (m*m*(3-2*m))[..., None]
    if sys.argv[4:] == ['full']: m = 1
    shade = np.clip(1-im[..., :3].max(-1, keepdims=True)/14, 0, 1)   # ground shadow only, never the wood
    a = a*(m*shade+(1-shade))
    out = im[..., :3]*a+BG*(1-a)+BG*.16*shade*a                      # shadows keep some of the ground's colour
    Image.fromarray(np.clip(out+.5, 0, 255).astype('uint8')).save(f'{dst}/{name}', compress_level=1)
