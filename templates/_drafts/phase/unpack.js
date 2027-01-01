// Opens pictures away from the page's own thread.
// A film picture is an ordinary WebP: the colours on the left, how solid every point is on the right. Sets and counter light come as they are.
self.unfold = (dots, w, h, out) => {
 const from = new Uint32Array(dots.buffer, dots.byteOffset, w * 2 * h), to = new Uint32Array(out, 0, w * h);
 for (let y = 0; y < h; y++) {
  const row = y * w * 2, at = y * w;
  for (let x = 0; x < w; x++) {
   // near-black noise around the glass is cut off, so the set behind stays clean
   let a = from[row + w + x] >>> 8 & 255; a = a < 5 ? 0 : a > 250 ? 255 : a;
   to[at + x] = a ? from[row + x] & 16777215 | a << 24 : 0;
  }
 }
};
// colours of see-through pictures are stored already dimmed, which keeps their soft edges clean
self.solid = dots => { for (let i = 0; i < dots.length; i += 4) { const a = dots[i + 3]; if (a < 255) { dots[i] *= a / 255; dots[i + 1] *= a / 255; dots[i + 2] *= a / 255; } } };
if (typeof document === 'undefined') {
 const ready = 'createImageBitmap' in self && 'OffscreenCanvas' in self, spare = []; let sheet = null;
 async function open({ key, data, film, size }) {
  const t0 = performance.now(), picture = await createImageBitmap(new Blob([data], { type: 'image/webp' })), w = picture.width, h = picture.height;
  let board = sheet;
  if (film) { if (!sheet) sheet = new OffscreenCanvas(w, size).getContext('2d', { alpha: false, willReadFrequently: true }); board = sheet; }
  else board = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
  board.drawImage(picture, 0, 0); picture.close();
  // plain bytes: picture objects handed over from a worker arrive black in Safari's engine
  const dots = board.getImageData(0, 0, w, h).data; let out;
  // the same few blocks of memory go round and round, so nothing has to be cleared away while someone scrolls
  if (film) { out = spare.pop() || new ArrayBuffer(w / 2 * size * 4); unfold(dots, w / 2, h, out); } else { solid(dots); out = dots.buffer; }
  postMessage({ key, out, w: film ? w / 2 : w, h, took: performance.now() - t0 }, [out]);
 }
 onmessage = ({ data }) => {
  if (data.hello) postMessage({ hello: ready && !!new OffscreenCanvas(1, 1).getContext('2d') });
  else if (data.back) spare.push(data.back);
  else open(data).catch(() => postMessage({ failed: data.key }));
 };
}
