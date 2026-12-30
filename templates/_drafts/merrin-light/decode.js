// Unpacks the pictures away from the page's own thread.
// A picture file is an ordinary WebP, then a small packed map of how far away everything is, then the map's length in four bytes.
const ready = 'DecompressionStream' in self && 'createImageBitmap' in self && 'OffscreenCanvas' in self; let sheet = null;
async function distances(blob, [w, h]) {
  const from = new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), n = w * h, bits = Math.ceil(n / 8), out = new Uint8Array(n * 4); if (from.length !== n + bits * 2) throw 0;
  for (let i = 0, o = 0, y = 0; y < h; y++) for (let x = 0; x < w; x++, i++, o += 4) {       // each distance is kept as its difference from what the ones above and to the left suggest
    const up = y ? out[o - w * 4] : 0, left = x ? out[o - 4] : 0, both = x && y ? out[o - w * 4 - 4] : 0, lo = up < left ? up : left, hi = up < left ? left : up, bit = 128 >> (i & 7);
    out[o] = from[i] + (both >= hi ? lo : both <= lo ? hi : up + left - both); out[o + 1] = from[n + (i >> 3)] & bit ? 255 : 0; out[o + 2] = from[n + bits + (i >> 3)] & bit ? 255 : 0; out[o + 3] = 255;
  }
  return out;
}
async function open({ key, file, wide, map }) {
  const t0 = performance.now(), size = new DataView(await file.slice(-4).arrayBuffer()).getUint32(0, true), cut = file.size - 4 - size;
  const [picture, far] = await Promise.all([createImageBitmap(file.slice(0, cut, 'image/webp')), distances(file.slice(cut, cut + size), map)]), [w, h] = wide; if (picture.width !== w || picture.height !== h) throw 0;
  if (sheet?.canvas.width !== w || sheet.canvas.height !== h) sheet = new OffscreenCanvas(w, h).getContext('2d', { alpha: false, willReadFrequently: true });
  sheet.drawImage(picture, 0, 0); picture.close(); const dots = sheet.getImageData(0, 0, w, h).data;       // plain bytes: picture objects passed on from here reached the page black, or as the picture before, in Safari's engine
  postMessage({ key, far, dots, took: performance.now() - t0 }, [far.buffer, dots.buffer]);
}
onmessage = ({ data }) => { if (data.do === 'hello') postMessage({ hello: ready }); else open(data).catch(() => postMessage({ failed: data.key })); };
