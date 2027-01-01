// Opens pictures away from the page's own thread, with Google's WebP decoder (open.wasm, made from source/webp) in one small, fixed piece of memory.
// A film picture is an ordinary WebP: the colours on the left, how solid every point is on the right. It is handed over the way it is stored,
// brightness first and then colour at half the size, which is under half the bytes of finished dots; the graphics chip does the rest.
// A set comes the same way, without the right half. The counter light comes as finished dots.
'use strict';
self.opener = async address => {
 const { instance: { exports: x } } = await WebAssembly.instantiate(await (await fetch(address)).arrayBuffer(), {}), spare = {};
 return {
  open(data, kind) {
   const film = kind === 'film', set = kind === 'set';
   const from = x.room(data.byteLength); new Uint8Array(x.memory.buffer).set(new Uint8Array(data), from);
   const at = film || set ? x.planes(from, data.byteLength, set) : x.colours(from, data.byteLength); if (!at) throw Error('not a picture');
   const w = x.wide(), h = x.high(), size = film ? w * h + Math.ceil(w / 4) * 2 * Math.ceil(h / 2) : set ? w * h + Math.ceil(w / 2) * 2 * Math.ceil(h / 2) : w * h * 4;
   // the same few blocks of memory go round and round, so nothing has to be cleared away while someone scrolls
   const room = film ? w * w * 1.5625 + 4 * w : size, out = film && spare[w]?.pop() || new ArrayBuffer(Math.ceil(room)); new Uint8Array(out).set(new Uint8Array(x.memory.buffer, at, size)); return { out, w, h };
  },
  back(block, w) { const pile = spare[w] ||= []; if (pile.length < 3) pile.push(block); },
 };
};
if (typeof document === 'undefined') {
 let made = null;
 onmessage = async ({ data }) => {
  if (data.hello) { try { made = await opener(data.hello); postMessage({ hello: true }); } catch { postMessage({ hello: false }); } return; }
  if (data.back) { made.back(data.back, data.w); return; }
  const t0 = performance.now(); try { const p = made.open(data.data, data.what); postMessage({ key: data.key, ...p, took: performance.now() - t0 }, [p.out]); } catch { postMessage({ failed: data.key }); }
 };
}
