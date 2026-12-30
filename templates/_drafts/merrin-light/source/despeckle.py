"""Take single bright grains out of a baked room. python despeckle.py N"""
import bpy, sys, numpy as np; from scipy.ndimage import median_filter
p = f'baked/full{sys.argv[1]}.exr'; im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; n = im.size[0]; ch = im.channels; a = np.empty(n*n*ch, np.float32); im.pixels.foreach_get(a); a = a.reshape(n, n, ch); L = a[..., :3].sum(-1); m = median_filter(L, 7); bad = (L > m*1.22+.004) & (m > .01); from scipy.ndimage import label, sum_labels, binary_dilation
lb, k = label(bad, np.ones((3, 3))); sz = sum_labels(bad, lb, np.arange(k+1)); bad = (sz[lb] < 26) & bad; bad = binary_dilation(bad, np.ones((3, 3)))
for c in range(3): a[..., c] = np.where(bad, median_filter(a[..., c], 7), a[..., c])
im.pixels.foreach_set(a.ravel()); im.update(); s = bpy.context.scene; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '16'; s.view_settings.view_transform = 'Raw'; s.view_settings.look = 'None'; im.save_render(p, scene=s)
