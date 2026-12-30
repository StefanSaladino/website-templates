"""Measure and pack the depth pictures that `film.py --depth` leaves in depth-tall/ and depth-wide/."""
import bpy, numpy as np, os, sys, io
def load(p):
    im = bpy.data.images.load(os.path.abspath(p)); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*im.channels, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, -1)[::-1, :, :2].copy(); bpy.data.images.remove(im); return a
def shrink(a):
    """a third of the size: every cell keeps the nearest thing in it and just beside it, so thin rails stay whole and carry a rim of what is behind them along"""
    h, w = a.shape[0]//3, a.shape[1]//3; c = a[:h*3, :w*3].reshape(h, 3, w, 3, 2).transpose(0, 2, 1, 3, 4).reshape(h, w, 9, 2); c = np.take_along_axis(c, c[..., :1].argmax(2)[:, :, None], 2)[:, :, 0]
    p = np.pad(c, ((1, 1), (1, 1), (0, 0)), 'edge'); n = np.stack([p[1+y:1+y+h, 1+x:1+x+w] for y in (-1, 0, 1) for x in (-1, 0, 1)], 2); return np.take_along_axis(n, n[..., :1].argmax(2)[:, :, None], 2)[:, :, 0]
def pack(a):
    """red: 1/distance against the nearest thing in the picture; green: the front wall; blue: the steps. Lossless."""
    from PIL import Image
    top = float(a[..., 0].max()); r = np.round(a[..., 0]/top*255); g = (np.abs(a[..., 1]-1) < .1)*255; b = (np.abs(a[..., 1]-2) < .1)*255; f = io.BytesIO(); Image.fromarray(np.dstack([r, g, b]).astype('uint8')).save(f, 'WEBP', lossless=True, quality=100, method=6, exact=True); return f.getvalue(), top
if __name__ == '__main__':
    import glob
    for k in sys.argv[1:] or ('tall', 'wide'):
        part, of = [int(v) for v in os.environ.get('PART', '0/1').split('/')]
        for f in sorted(glob.glob(f'depth-{k}/[0-9]*[0-9].exr'))[part::of]:
            if '.tmp' in f or os.path.exists(f[:-4]+'.webp'): continue
            b, top = pack(shrink(load(f))); open(f[:-4]+'.txt', 'w').write(repr(top)); open(f[:-4]+'.webp.tmp', 'wb').write(b); os.replace(f[:-4]+'.webp.tmp', f[:-4]+'.webp')
