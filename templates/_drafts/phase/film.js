/**
 * The film of the glass. It holds no clock of its own: show(f) draws moment f, a fraction included.
 * Between two pictures it melts one into the other; where something falls fast it holds the nearest picture instead, so nothing shows double.
 * Pictures are fetched in small bundles, coarse ones first, and unpacked in two workers. A screen refresh never takes on more than three quarters of a picture.
 */
'use strict';
function openFilm(canvas, map, folder, version) {
 const KEEP = 12, HANDS = 2, QUEUE = 4, PARTS = 4, PER = 3, { at, held: sharp, size: [W, H], skip, banks, span } = map, count = at.length;
 const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
 if (!gl) return null;
 const VERTEX = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
 const FRAGMENT = `precision highp float;varying vec2 v;uniform sampler2D a,b;uniform float w;uniform vec2 topA,topB;
 vec4 take(sampler2D t,vec2 top){float y=v.y-top.x;if(y<0.||y>top.y)return vec4(0.);return texture2D(t,vec2(v.x,y));}
 void main(){vec4 c=take(a,topA);if(w>0.)c=mix(c,take(b,topB),w);gl_FragColor=vec4(min(c.rgb,c.a),c.a);}`;
 let where = {}, slots = []; const ready = new Map(), files = new Map(), asked = new Set(), opening = new Set(), missed = new Map(), waiting = [];
 let busy = null, cost = 14, now = 0, heading = 1, speed = 0, flow = 0, stride = 1, wants = [], changed = () => {}, shown = '';
 function begin() {
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
  gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['a', 'b', 'w', 'topA', 'topB']) where[n] = gl.getUniformLocation(program, n);
  gl.uniform1i(where.a, 0); gl.uniform1i(where.b, 1); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.activeTexture(gl.TEXTURE0);
  slots = Array.from({ length: KEEP }, () => {
   const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
   for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
   gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return { t, i: -1 };
  });
  ready.clear(); shown = ''; return true;
 }
 if (!begin()) return null;
 // where moment f lies among the pictures
 const index = f => { let a = 0, b = count - 1; if (f <= at[0]) return 0; if (f >= at[b]) return b; while (b - a > 1) { const m = a + b >> 1; if (at[m] <= f) a = m; else b = m; } return a + (f - at[a]) / (at[b] - at[a]); };
 // bundle b holds every fourth picture of a run of `span`, so any one of them already covers its stretch coarsely
 const bundle = i => Math.floor(i / span) * 4 + i % 4, place = i => Math.floor(i % span / 4);
 function bytes(i) { const d = files.get(bundle(i)), [, ends] = banks[bundle(i)] || []; if (!d) return null; const n = place(i); return d.slice(ends[n], ends[n + 1]); }
 const canTry = k => !missed.has(k) || performance.now() - missed.get(k) > 3500;
 function fetching() {
  for (const g of wants) {
   if (asked.size >= 4) break;
   if (files.has(g) || asked.has(g) || !canTry('g' + g)) continue;
   asked.add(g);
   fetch(`${folder}/${g}.bin?v=${version}`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(d => { if (d.byteLength !== banks[g][1].at(-1)) throw 0; files.set(g, d); missed.delete('g' + g); })
    .catch(() => { missed.set('g' + g, performance.now()); setTimeout(() => { fetching(); changed(); }, 3700); }).finally(() => { asked.delete(g); fetching(); changed(); });
  }
 }
 // ---- unpacking ----
 let hands = [];
 const taken = ({ data }) => {
  if (data.failed !== undefined) { opening.delete(data.failed); missed.set('f' + data.failed, performance.now()); return; }
  cost += (Math.min(120, data.took) - cost) * .15; waiting.push(data); changed();
 };
 const start = Promise.race([Promise.all(Array.from({ length: HANDS }, () => new Promise(ok => {
  let w; try { w = new Worker(`unpack.js?v=${version}`); } catch { ok(null); return; }
  w.load = 0; w.onmessage = ({ data }) => { if (!data.hello) { ok(null); return; } w.onmessage = e => { w.load--; taken(e); }; ok(w); }; w.onerror = () => ok(null); w.postMessage({ hello: 1 });
 }))), new Promise(ok => setTimeout(ok, 4000, []))]).then(all => { hands = all.length && all.every(Boolean) ? all : null; changed(); });
 // older browsers cannot unpack in a worker: do it here, one at a time
 let sheet = null;
 async function byHand(key, data) {
  const t0 = performance.now(), im = new Image(), url = URL.createObjectURL(new Blob([data], { type: 'image/webp' }));
  try {
   im.src = url; await im.decode(); const w = im.naturalWidth, h = im.naturalHeight; sheet ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
   sheet.canvas.width = w; sheet.canvas.height = h; sheet.drawImage(im, 0, 0); taken({ data: { key, h, dots: unfold(sheet.getImageData(0, 0, w, h).data, w / 2, h), took: performance.now() - t0 } });
  } catch { taken({ data: { failed: key } }); } finally { URL.revokeObjectURL(url); }
 }
 function open(i) {
  if (i < 0 || i >= count || ready.has(i) || opening.has(i) || opening.size >= (hands ? QUEUE : 1) || !canTry('f' + i)) return; const d = bytes(i); if (!d) return;
  opening.add(i); if (!hands) { byHand(i, d); return; }
  const w = hands.reduce((a, b) => b.load < a.load ? b : a); w.load++; w.postMessage({ key: i, data: d }, [d]);
 }
 // the bytes go to the graphics chip a part at a time
 function hand() {
  for (let n = 0; n < PER; n++) {
   if (!busy) {
    busy = waiting.shift(); if (!busy) return;
    const here = index(now), use = s => s.i < 0 ? -1e9 : (s.i - here) * heading < 0 ? 2 * Math.abs(s.i - here) : Math.abs(s.i - here); let s = slots[0];
    for (const x of slots) if (x.i < 0) { s = x; break; } else if (use(x) > use(s)) s = x;
    ready.delete(s.i); s.i = busy.key; busy.slot = s; busy.row = 0;
   }
   const rows = Math.min(Math.ceil(H / PARTS), busy.h - busy.row); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, busy.slot.t);
   gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, busy.row, W, rows, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(busy.dots.buffer, busy.row * W * 4, rows * W * 4)); busy.row += rows;
   if (busy.row >= busy.h) { ready.set(busy.key, busy.slot); opening.delete(busy.key); busy = null; }
  }
 }
 function plan() {
  const here = index(now), lo = Math.floor(here), hi = Math.ceil(here), first = heading > 0 ? hi : lo, near = [lo, hi];
  // quick scrolling cannot show every picture: open every second, fourth or eighth, whatever the workers can keep up with, and only those that arrive in time
  const calm = flow * cost < .5, load = 1.15 * flow * Math.max(cost / (hands?.length || 1), 17 * PARTS / PER), list = [];
  while (load > stride && stride < 32) stride *= 2; while (stride > 1 && load < stride * .4) stride /= 2;
  if (calm) list.push(lo, hi, ...[1, 2, 3, 4].map(n => first + heading * n), lo - heading);
  else {
   const soon = first + heading * Math.min(24, Math.ceil(flow * (cost + 17 * PARTS / PER + 17))), from = heading > 0 ? Math.ceil(soon / stride) : Math.floor(soon / stride);
   for (let n = 0; n < QUEUE; n++) list.push((from + heading * n) * stride); if (heading > 0 ? list.at(-1) >= count - 1 : list.at(-1) <= 0) list.push(heading > 0 ? count - 1 : 0); list.push(first);
  }
  for (const k of list) { const i = clampIndex(k); open(files.has(bundle(i)) ? i : nearestFile(i)); }
  const g = []; for (const i of [lo, hi]) g.push(bundle(i)); const run = Math.floor(here / span), other = [run, run + heading, run + 2 * heading, run - heading];
  for (const r of other) g.push(r * 4); for (const r of other.slice(0, 3)) for (const k of [2, 1, 3]) g.push(r * 4 + k);
  if (eager) { const runs = Math.ceil(count / span); for (const k of [0, 2, 1, 3]) for (let d = 0; d < runs; d++) g.push((run + d) * 4 + k, (run - d) * 4 + k); }
  wants = [...new Set(g)].filter(x => banks[x]); fetching();
 }
 let eager = false; const clampIndex = i => Math.min(count - 1, Math.max(0, i));
 const nearestFile = i => { for (let d = 0; d < span; d++) { if (files.has(bundle(clampIndex(i + d)))) return clampIndex(i + d); if (files.has(bundle(clampIndex(i - d)))) return clampIndex(i - d); } return -1; };
 function draw() {
  const p = index(now); let a = -1, b = -1;
  for (const k of ready.keys()) { if (k <= p && k > a) a = k; if (k >= p && (b < 0 || k < b)) b = k; }
  if (a < 0 && b < 0) return false; if (a < 0) a = b; if (b < 0) b = a;
  // never stand in with a picture from another scene
  if (Math.min(Math.abs(at[a] - now), Math.abs(at[b] - now)) > 14) return false;
  let w = a === b ? 0 : (p - a) / (b - a); let fast = b - a > 5; for (let k = a; k < b && !fast; k++) fast = sharp[k] === '1';
  if (fast) w = w < .5 ? 0 : 1; if (w === 1) { a = b; w = 0; }
  const key = a + '/' + b + '/' + w.toFixed(3); if (key === shown) return true; shown = key;
  const A = ready.get(a), B = ready.get(b); gl.viewport(0, 0, canvas.width, canvas.height);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t);
  gl.uniform1f(where.w, w); gl.uniform2f(where.topA, skip[a] / H, (H - skip[a] - 1.2) / H); gl.uniform2f(where.topB, skip[b] / H, (H - skip[b] - 1.2) / H); gl.drawArrays(gl.TRIANGLES, 0, 3); film.view = [a, b, w]; return true;
 }
 canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { begin(); opening.clear(); waiting.length = 0; busy = null; changed(); });
 const film = {
  start, view: null, ready, files, get cost() { return cost; }, get idle() { return !busy && !waiting.length; },
  onchange(fn) { changed = fn; }, eager() { eager = true; plan(); },
  /** Moment f, and how many film frames pass in a millisecond. Says whether there is a picture for it. */
  show(f, pace) {
   now = f; if (Math.abs(pace) > 1e-5) heading = Math.sign(pace);
   // how close together the pictures lie just ahead
   const p = Math.floor(index(f)), q = clampIndex(p + heading * 8), d = Math.abs(at[q] - at[p]) / Math.abs(q - p) || 1; speed = pace / d; flow += (Math.abs(speed) - flow) * .3;
   if (hands === null || hands.length) { hand(); plan(); } else plan(); return draw();
  },
  can(f) { const p = index(f); return ready.has(Math.floor(p)) && ready.has(Math.ceil(p)); },
  resize(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; shown = ''; } },
 };
 return film;
}
