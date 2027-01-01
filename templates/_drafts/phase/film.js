/**
 * Draws the whole picture: the sets, the light on the counter and the film of the glass, all in one WebGL canvas.
 * It holds no clock of its own: show(f, pace, view) draws moment f, a fraction included, with everything placed as `view` says.
 * Between two pictures of the glass it melts one into the other; where something falls fast it holds the nearest picture instead, so nothing shows double.
 * Pictures are fetched in small bundles, coarse ones first, and unpacked in two workers. A screen refresh never takes on more than three quarters of a picture.
 */
'use strict';
function openFilm(canvas, map, folder, version, sets, pools) {
 const KEEP = 12, HANDS = 2, QUEUE = 4, PARTS = 4, PER = 3, { at, held: sharp, size: [W, H], skip, banks, span } = map, count = at.length;
 const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
 if (!gl) return null;
 // every piece is a rectangle on the stage, in screen dots from the top left
 const VERTEX = 'attribute vec2 p;uniform vec4 box;uniform vec2 stage;varying vec2 v,s;void main(){v=p;s=box.xy+p*box.zw;vec2 q=s/stage*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}';
 const GLASS = `precision highp float;varying vec2 v,s;uniform sampler2D a,b;uniform float w;uniform vec2 topA,topB,fade;
 vec4 take(sampler2D t,vec2 top){float y=v.y-top.x;if(y<0.||y>top.y)return vec4(0.);return texture2D(t,vec2(v.x,y));}
 void main(){vec4 c=take(a,topA);if(w>0.)c=mix(c,take(b,topB),w);c.rgb=min(c.rgb,vec3(c.a));gl_FragColor=c*clamp((v.y-fade.x)/(fade.y-fade.x),0.,1.);}`;
 // a set: the photograph, placed and scaled as `put` says, under a soft wash of its own colour
 const SET = `precision highp float;varying vec2 v,s;uniform sampler2D a;uniform vec4 put,wash,stops;uniform vec3 tone;uniform vec2 dir;
 void main(){vec2 u=v*put.zw+put.xy;vec3 c=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?tone:texture2D(a,u).rgb;
 float t=dot(v-.5,dir)+.5,k=t<stops.y?mix(stops.x,stops.z,clamp((t-.01)/(stops.y-.01),0.,1.)):mix(stops.z,0.,clamp((t-stops.y)/(stops.w-stops.y),0.,1.));c=mix(c,wash.rgb,k);
 gl_FragColor=vec4(c,1.);}`;
 const SHINE = 'precision highp float;varying vec2 v,s;uniform float w;void main(){float d=length(v*2.-1.),a=.6*w*max(0.,1.-d);gl_FragColor=vec4(a);}';
 const LIGHT = 'precision highp float;varying vec2 v,s;uniform sampler2D a;uniform float w;void main(){gl_FragColor=texture2D(a,v)*w;}';
 let kit = {}, slots = [], still = []; const ready = new Map(), files = new Map(), asked = new Set(), opening = new Set(), missed = new Map(), waiting = [];
 let busy = null, cost = 14, now = 0, heading = 1, speed = 0, flow = 0, stride = 1, wants = [], changed = () => {}, shown = '', fresh = true;
 const plain = [...sets.map(x => x.file), ...pools.map(x => x.file)];
 function program(fragment, names) {
  const p = gl.createProgram(); for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  const at = { p }; for (const n of ['box', 'stage', ...names]) at[n] = gl.getUniformLocation(p, n); return at;
 }
 function texture(w, h) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t;
 }
 function begin() {
  kit = { glass: program(GLASS, ['a', 'b', 'w', 'topA', 'topB', 'fade']), set: program(SET, ['a', 'put', 'wash', 'stops', 'tone', 'dir']), shine: program(SHINE, ['w']), light: program(LIGHT, ['a', 'w']) };
  if (!kit.glass || !kit.set || !kit.shine || !kit.light) return false;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(kit.glass.p); gl.uniform1i(kit.glass.a, 0); gl.uniform1i(kit.glass.b, 1); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.activeTexture(gl.TEXTURE0);
  slots = Array.from({ length: KEEP }, () => ({ t: texture(W, H), i: -1 })); still = plain.map(() => null); ready.clear(); fresh = true; return true;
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
 // the sets and the counter light: fetched once at the start, the first two scenes ahead of the rest
 async function furnish() {
  const order = [0, 1, sets.length, sets.length + 1, 2, 3, 4, 5, 6]; for (let i = 0; i < plain.length; i++) if (!order.includes(i)) order.push(i);
  for (const i of order) { if (still[i]) continue; for (let n = 0; n < 4; n++) try { const r = await fetch(plain[i]); if (!r.ok) throw 0; pass(-1 - i, await r.arrayBuffer()); break; } catch { await new Promise(ok => setTimeout(ok, 1500 * (n + 1))); } }
 }
 // ---- unpacking ----
 let hands = [];
 const taken = data => {
  if (data.failed !== undefined) { opening.delete(data.failed); missed.set('f' + data.failed, performance.now()); return; }
  if (data.key >= 0) cost += (Math.min(120, data.took) - cost) * .15; waiting.push(data); changed();
 };
 const start = Promise.race([Promise.all(Array.from({ length: HANDS }, () => new Promise(ok => {
  let w; try { w = new Worker(`unpack.js?v=${version}`); } catch { ok(null); return; }
  w.load = 0; w.onmessage = ({ data }) => { if (!data.hello) { ok(null); return; } w.onmessage = e => { w.load--; e.data.from = w; taken(e.data); }; ok(w); }; w.onerror = () => ok(null); w.postMessage({ hello: 1 });
 }))), new Promise(ok => setTimeout(ok, 4000, []))]).then(all => { hands = all.length && all.every(Boolean) ? all : null; furnish(); changed(); });
 // older browsers cannot unpack in a worker: do it here, one at a time
 let sheet = null;
 async function byHand(key, data) {
  const t0 = performance.now(), im = new Image(), url = URL.createObjectURL(new Blob([data], { type: 'image/webp' }));
  try {
   im.src = url; await im.decode(); const w = im.naturalWidth, h = im.naturalHeight; sheet ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
   sheet.canvas.width = w; sheet.canvas.height = h; sheet.drawImage(im, 0, 0); const dots = sheet.getImageData(0, 0, w, h).data; let out = dots.buffer; if (key >= 0) unfold(dots, w / 2, h, out = new ArrayBuffer(w * 2 * h)); else solid(dots);
   taken({ key, w: key >= 0 ? w / 2 : w, h, out, took: performance.now() - t0 });
  } catch { taken({ failed: key }); } finally { URL.revokeObjectURL(url); }
 }
 function pass(key, data) { if (!hands) { byHand(key, data); return; } const w = hands.reduce((a, b) => b.load < a.load ? b : a); w.load++; w.postMessage({ key, data, film: key >= 0, size: H }, [data]); }
 function open(i) {
  if (i < 0 || i >= count || hands && !hands.length || ready.has(i) || opening.has(i) || opening.size >= (hands ? QUEUE : 1) || !canTry('f' + i)) return; const d = bytes(i); if (!d) return;
  opening.add(i); pass(i, d);
 }
 // the bytes go to the graphics chip a part at a time
 function hand() {
  for (let n = 0; n < PER; n++) {
   if (!busy) {
    busy = waiting.shift(); if (!busy) return; busy.row = 0;
    if (busy.key < 0) { gl.activeTexture(gl.TEXTURE0); busy.t = texture(busy.w, busy.h); }
    else {
     const here = index(now), use = s => s.i < 0 ? -1e9 : (s.i - here) * heading < 0 ? 2 * Math.abs(s.i - here) : Math.abs(s.i - here); let s = slots[0];
     for (const x of slots) if (x.i < 0) { s = x; break; } else if (use(x) > use(s)) s = x;
     ready.delete(s.i); s.i = busy.key; busy.slot = s; busy.t = s.t;
    }
   }
   const rows = Math.min(Math.ceil(H / PARTS), busy.h - busy.row), line = busy.w * 4; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, busy.t);
   gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, busy.row, busy.w, rows, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(busy.out, busy.row * line, rows * line)); busy.row += rows;
   if (busy.row >= busy.h) {
    if (busy.key < 0) { still[-1 - busy.key] = { t: busy.t, w: busy.w, h: busy.h }; } else { ready.set(busy.key, busy.slot); opening.delete(busy.key); busy.from?.postMessage({ back: busy.out }, [busy.out]); }
    busy = null; fresh = true;
   }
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
 function piece(k, x, y, w, h) { gl.useProgram(k.p); gl.uniform4f(k.box, x, y, w, h); gl.uniform2f(k.stage, canvas.width, canvas.height); }
 const bind = (n, t) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); }, stamp = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
 function draw(v) {
  const p = index(now); let a = -1, b = -1;
  for (const k of ready.keys()) { if (k <= p && k > a) a = k; if (k >= p && (b < 0 || k < b)) b = k; }
  if (a < 0 && b < 0) return false; if (a < 0) a = b; if (b < 0) b = a;
  // never stand in with a picture from another scene
  if (Math.min(Math.abs(at[a] - now), Math.abs(at[b] - now)) > 14) return false;
  let w = a === b ? 0 : (p - a) / (b - a); let fast = b - a > 5; for (let k = a; k < b && !fast; k++) fast = sharp[k] === '1';
  if (fast) w = w < .5 ? 0 : 1; if (w === 1) { a = b; w = 0; }
  for (const x of v.sets) if (!still[x.i]) return false;
  const key = a + '/' + b + '/' + w.toFixed(3) + '/' + v.key; if (key === shown && !fresh) return true; shown = key; fresh = false;
  const D = v.dots, A = ready.get(a), B = ready.get(b); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND);
  for (const x of v.sets) {
   const k = kit.set, s = still[x.i], q = sets[x.i]; piece(k, 0, x.y * D, canvas.width, x.h * D); bind(0, s.t); const f = v.place(x, s.w, s.h);
   gl.uniform4f(k.put, ...f.put); gl.uniform3f(k.tone, ...q.tone); gl.uniform4f(k.wash, ...f.wash, 1); gl.uniform4f(k.stops, ...f.stops); gl.uniform2f(k.dir, ...f.dir); stamp();
  }
  gl.enable(gl.BLEND);
  if (v.shine.w > 0) { piece(kit.shine, v.shine.x * D, v.shine.y * D, v.shine.wide * D, v.shine.high * D); gl.uniform1f(kit.shine.w, v.shine.w); stamp(); }
  for (const x of v.pools) { const s = still[sets.length + x.i]; if (!s) continue; const n = v.glass.w * 2; piece(kit.light, (v.glass.x - v.glass.w * .5) * D, (v.glass.y + v.glass.w * 2.5 * .74286) * D, n * D, n * s.h / s.w * D); bind(0, s.t); gl.uniform1f(kit.light.w, x.o); stamp(); }
  const g = kit.glass; piece(g, v.glass.x * D, v.glass.y * D, v.glass.w * D, v.glass.w * 2.5 * D); bind(1, B.t); bind(0, A.t);
  gl.uniform1f(g.w, w); gl.uniform2f(g.topA, skip[a] / H, (H - skip[a] - 1.2) / H); gl.uniform2f(g.topB, skip[b] / H, (H - skip[b] - 1.2) / H); gl.uniform2f(g.fade, ...v.glass.fade); stamp(); film.view = [a, b, w]; return true;
 }
 canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { begin(); opening.clear(); waiting.length = 0; busy = null; furnish(); changed(); });
 const film = {
  start, view: null, ready, files, get cost() { return cost; }, get idle() { return !busy && !waiting.length; },
  onchange(fn) { changed = fn; }, eager() { eager = true; plan(); },
  /** Moment f, how many film frames pass in a millisecond, and where everything stands. Says whether it could be drawn. */
  show(f, pace, view) {
   now = f; if (Math.abs(pace) > 1e-5) heading = Math.sign(pace);
   // how close together the pictures lie just ahead
   const p = Math.floor(index(f)), q = clampIndex(p + heading * 8), d = Math.abs(at[q] - at[p]) / Math.abs(q - p) || 1; speed = pace / d; flow += (Math.abs(speed) - flow) * .3;
   if (hands === null || hands.length) { hand(); plan(); } else plan(); return draw(view);
  },
  can(f) { const p = index(f); return ready.has(Math.floor(p)) && ready.has(Math.ceil(p)); },
  resize(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; fresh = true; } },
 };
 return film;
}
