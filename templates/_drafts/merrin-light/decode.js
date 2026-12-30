// Unpacks pictures away from the page's own thread, so a decode never holds up a refresh.
// A picture file is an ordinary WebP with a second, small WebP after it (how far away everything is) and that one's length in the last four bytes.
const open = async (file) => {
  const size = new DataView(await file.slice(-4).arrayBuffer()).getUint32(0, true), cut = file.size - 4 - size, raw = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' };
  return Promise.all([createImageBitmap(file.slice(0, cut, 'image/webp')), createImageBitmap(file.slice(cut, cut + size, 'image/webp'), raw)]);
};
onmessage = async ({ data: { id, file } }) => { try { const pair = await open(file); postMessage({ id, pair }, pair); } catch { postMessage({ id }); } };
