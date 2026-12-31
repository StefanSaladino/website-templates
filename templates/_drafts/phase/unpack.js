// Opens pictures away from the page's own thread.
// Each one is an ordinary WebP: the colours on the left, how solid every point is on the right.
self.unfold = (dots, w, h) => {
 const out = new Uint8Array(w * h * 4), from = new Uint32Array(dots.buffer, dots.byteOffset, w * 2 * h), to = new Uint32Array(out.buffer);
 for (let y = 0; y < h; y++) {
  const row = y * w * 2, at = y * w;
  for (let x = 0; x < w; x++) {
   // near-black noise around the glass is cut off, so the set behind stays clean
   let a = from[row + w + x] >>> 8 & 255; a = a < 5 ? 0 : a > 250 ? 255 : a;
   to[at + x] = a ? from[row + x] & 16777215 | a << 24 : 0;
  }
 }
 return out;
};
if (typeof document === 'undefined') {
 const ready = 'createImageBitmap' in self && 'OffscreenCanvas' in self; let sheet = null;
 async function open({ key, data }) {
  const t0 = performance.now(), picture = await createImageBitmap(new Blob([data], { type: 'image/webp' })), w = picture.width, h = picture.height;
  if (sheet?.canvas.width !== w || sheet.canvas.height !== h) sheet = new OffscreenCanvas(w, h).getContext('2d', { alpha: false, willReadFrequently: true });
  sheet.drawImage(picture, 0, 0); picture.close();
  // plain bytes: picture objects handed over from a worker arrive black in Safari's engine
  const dots = unfold(sheet.getImageData(0, 0, w, h).data, w / 2, h);
  postMessage({ key, dots, h, took: performance.now() - t0 }, [dots.buffer]);
 }
 onmessage = ({ data }) => { if (data.hello) postMessage({ hello: ready && !!new OffscreenCanvas(1, 1).getContext('2d') }); else open(data).catch(() => postMessage({ failed: data.key })); };
}
