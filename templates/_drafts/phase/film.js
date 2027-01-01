/**
 * Draws the whole picture: the sets, the light on the counter and the film of the glass, all in one WebGL canvas.
 * It holds no clock of its own: show(f, pace, view) draws moment f, a fraction included, with everything placed as `view` says.
 * Between two pictures of the glass it melts one into the other; where something falls fast it holds the nearest picture instead, so nothing shows double.
 * Pictures are fetched in small bundles, coarse ones first, and unpacked in two workers. A screen refresh never takes on more than three quarters of a picture.
 * Pictures stay in the form they are stored in, brightness and half-size colour, all the way to the graphics chip: five eighths of the memory of finished dots.
 * At the end the drink goes on sparkling. From picture `loose` on the film is without its loose bubbles: they are drawn one by one on top, from exactly where the film had them.
 * They take the film's pace over while Serve is still arriving, never fall below their own, and so never stop with the scroll.
 * When the scroll slows down or rests, a finer copy of the picture on show is fetched and fades in over it.
 */
'use strict';
function openFilm(canvas, map, folder, version, sets, pools) {
 const KEEP = 9, HANDS = 2, QUEUE = 4, PARTS = 4, BITE = 540000, PER = 3, FINE = 3, AHEAD = 5, BEHIND = 3, { at, held: sharp, size: [W, H], skip, banks, span, fine = null, each = 1, loose = 1e9 } = map, count = at.length;
 const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
 if (!gl) return null;
 // every piece is a rectangle on the stage, in screen dots from the top left
 const VERTEX = 'attribute vec2 p;uniform vec4 box;uniform vec2 stage;varying vec2 v,s;void main(){v=p;s=box.xy+p*box.zw;vec2 q=s/stage*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}';
 const GLASS = `precision highp float;varying vec2 v,s;uniform sampler2D a,b,fa,fb,ac,bc,fac,fbc;uniform float w;uniform vec2 topA,topB,fade,crisp;
 // brightness on the left, how solid on the right, colour in a picture of its own; near-black noise around the glass is cut off
 vec4 take(sampler2D t,sampler2D k,vec2 top,float e){float y=v.y-top.x;if(y<0.||y>top.y)return vec4(0.);float x=clamp(v.x,e,1.-e);
 float l=1.164*(texture2D(t,vec2(x*.5,y)).r-.0627),s=1.164*(texture2D(t,vec2(x*.5+.5,y)).r-.0627);vec2 q=texture2D(k,vec2(x,y)).ra-.502;s=s*smoothstep(.01,.022,s);s=mix(s,1.,smoothstep(.97,.983,s));
 return vec4(clamp(vec3(l+1.596*q.y,l-.391*q.x-.813*q.y,l+2.018*q.x),0.,s),s);}
 void main(){vec4 c=crisp.x<1.?take(a,ac,topA,EDGE):vec4(0.);if(crisp.x>0.)c=mix(c,take(fa,fac,topA,EDGE),crisp.x);if(w>0.){vec4 d=crisp.y<1.?take(b,bc,topB,EDGE):vec4(0.);if(crisp.y>0.)d=mix(d,take(fb,fbc,topB,EDGE),crisp.y);c=mix(c,d,w);}gl_FragColor=c*clamp((v.y-fade.x)/(fade.y-fade.x),0.,1.);}`.replace(/EDGE/g, (.5 / W).toFixed(7));
 // a set: the photograph, placed and scaled as `put` says, under a soft wash of its own colour
 const SET = `precision highp float;varying vec2 v,s;uniform sampler2D a,ac;uniform vec4 put,wash,stops;uniform vec3 tone;uniform vec2 dir;
 void main(){vec2 u=v*put.zw+put.xy;float l=1.164*(texture2D(a,u).r-.0627);vec2 q=texture2D(ac,u).ra-.502;vec3 c=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?tone:clamp(vec3(l+1.596*q.y,l-.391*q.x-.813*q.y,l+2.018*q.x),0.,1.);
 float t=dot(v-.5,dir)+.5,k=t<stops.y?mix(stops.x,stops.z,clamp((t-.01)/(stops.y-.01),0.,1.)):mix(stops.z,0.,clamp((t-stops.y)/(stops.w-stops.y),0.,1.));c=mix(c,wash.rgb,k);
 gl_FragColor=vec4(c,1.);}`;
 const SHINE = 'precision highp float;varying vec2 v,s;uniform float w;void main(){float d=length(v*2.-1.),a=.6*w*max(0.,1.-d);gl_FragColor=vec4(a);}';
 const LIGHT = 'precision highp float;varying vec2 v,s;uniform sampler2D a;uniform float w;void main(){gl_FragColor=texture2D(a,v)*w;}';
 // a loose bubble: a small pale disc, pinker the deeper it sits in the drink, lost in the bright reflections on the glass in front of it
 const BEAD = 'attribute vec2 at;attribute vec4 how;uniform vec4 box;uniform vec2 stage;uniform float blur;varying vec4 h;varying vec3 u;void main(){u=vec3(at,how.x);h=how;h.x=how.x*box.z;vec2 q=(box.xy+at*box.zw)/stage*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);gl_PointSize=2.*h.x*max(1.,h.y)+2.5+2.*blur;}';
 const PALE = `precision highp float;varying vec4 h;varying vec3 u;uniform sampler2D a;uniform float w,top,blur,bright;void main(){
 float size=2.*h.x*max(1.,h.y)+2.5+2.*blur;vec2 p=(gl_PointCoord-.5)*size;float d=length(vec2(p.x,p.y/h.y)),soft=max(1.1,h.x*.42)+blur,k=clamp((h.x*.91+.5*soft-d)/soft,0.,1.)*min(1.,h.x*h.x/(soft*soft)*1.3);
 float l=1.164*(texture2D(a,vec2(u.x*.5,u.y-top)).r-.0627),s=min(texture2D(a,vec2((u.x-u.z)*.5+.5,u.y-top)).r,texture2D(a,vec2((u.x+u.z)*.5+.5,u.y-top)).r);k*=h.z*w*bright*smoothstep(.55,.85,s)*(1.-smoothstep(.6,.9,l));
 vec3 c=mix(vec3(.80,.62,.62)*exp(-h.w*vec3(.06,.62,.42)),vec3(.92,.47,.56),smoothstep(2.05,2.5,h.w));gl_FragColor=vec4(c*k,k);}`;
 let kit = {}, slots = [], still = []; const ready = new Map(), files = new Map(), asked = new Set(), opening = new Set(), missed = new Map(), waiting = [], crisp = new Map(), coming = new Set();
 let lastDraw = 0, restless = false, lenses = [], settled = 0, lastShow = 0, easing = false, busy = null, cost = 14, now = 0, heading = 1, speed = 0, flow = 0, stride = 1, wants = [], changed = () => {}, shown = '', fresh = true;
 const plain = [...sets.map(x => x.file), ...pools.map(x => x.file)];
 function program(fragment, names, vertex = VERTEX, first = 'p') {
  const p = gl.createProgram(); for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); }
  gl.bindAttribLocation(p, 0, first); if (first !== 'p') gl.bindAttribLocation(p, 1, 'how'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  const at = { p }; for (const n of ['box', 'stage', ...names]) at[n] = gl.getUniformLocation(p, n); return at;
 }
 function texture(w, h, kind = gl.RGBA) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  gl.texImage2D(gl.TEXTURE_2D, 0, kind, w, h, 0, kind, gl.UNSIGNED_BYTE, null); return t;
 }
 const pair = (w, h) => ({ t: texture(w * 2, h, gl.LUMINANCE), c: texture(w / 2, h / 2, gl.LUMINANCE_ALPHA), i: -1 });
 function begin() {
  kit = { glass: program(GLASS, ['a', 'b', 'w', 'topA', 'topB', 'fade', 'fa', 'fb', 'ac', 'bc', 'fac', 'fbc', 'crisp']), set: program(SET, ['a', 'ac', 'put', 'wash', 'stops', 'tone', 'dir']), shine: program(SHINE, ['w']), light: program(LIGHT, ['a', 'w']), bead: program(PALE, ['a', 'w', 'top', 'blur', 'bright'], BEAD, 'at') };
  if (!kit.glass || !kit.set || !kit.shine || !kit.light) return false;
  kit.corners = gl.createBuffer(); kit.beads = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, kit.corners); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(kit.glass.p); ['a', 'b', 'fa', 'fb', 'ac', 'bc', 'fac', 'fbc'].forEach((n, k) => gl.uniform1i(kit.glass[n], k)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.useProgram(kit.set.p); gl.uniform1i(kit.set.a, 0); gl.uniform1i(kit.set.ac, 1); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.activeTexture(gl.TEXTURE0);
  slots = Array.from({ length: KEEP }, () => pair(W, H)); still = plain.map(() => null); ready.clear(); crisp.clear(); lenses = []; fresh = true; return true;
 }
 if (!begin()) return null;
 // where moment f lies among the pictures
 const index = f => { let a = 0, b = count - 1; if (f <= at[0]) return 0; if (f >= at[b]) return b; while (b - a > 1) { const m = a + b >> 1; if (at[m] <= f) a = m; else b = m; } return a + (f - at[a]) / (at[b] - at[a]); };
 // bundle b holds every fourth picture of a run of `span`, so any one of them already covers its stretch coarsely
 const bundle = i => Math.floor(i / span) * 4 + i % 4, place = i => Math.floor(i % span / 4);
 function bytes(i) { const d = files.get(bundle(i)), [, ends] = banks[bundle(i)] || []; if (!d) return null; const n = place(i); return d.slice(ends[n], ends[n + 1]); }
 const near = g => { const run = Math.floor(g / 4), d = (run - Math.floor(index(now) / span)) * heading; return d <= AHEAD && d >= -BEHIND - 2; };
 const canTry = k => !missed.has(k) || performance.now() - missed.get(k) > 3500;
 // The film is kept on the visitor's disk. In memory there are only the bundles around the playhead, and a few unpacked pictures.
 let box = null; const boxed = 'caches' in self && self.isSecureContext ? caches.open('phase-' + version).then(async b => { box = b; for (const k of await caches.keys()) if (k.startsWith('phase-') && k !== 'phase-' + version) caches.delete(k); }).catch(() => {}) : Promise.resolve();
 async function fetched(url) {
  await boxed; const hit = await box?.match(url).catch(() => null); if (hit) return hit.arrayBuffer();
  const r = await fetch(url, box ? { cache: 'no-store' } : {}); if (!r.ok) throw 0; if (box) { const copy = r.clone(); box.put(url, copy).catch(() => { box = null; }); } return r.arrayBuffer();
 }
 const dropped = new Set();
 function fetching() {
  for (const g of wants) {
   if (asked.size >= 4) break;
   if (files.has(g) || asked.has(g) || !near(g) && (dropped.has(g) || !box) || !canTry('g' + g)) continue;
   asked.add(g);
   fetched(`${folder}/${g}.bin?v=${version}`).then(d => { if (d.byteLength !== banks[g][1].at(-1)) throw 0; if (near(g)) files.set(g, d); dropped.add(g); missed.delete('g' + g); })
    .catch(() => { missed.set('g' + g, performance.now()); setTimeout(() => { fetching(); changed(); }, 3700); }).finally(() => { asked.delete(g); fetching(); changed(); });
  }
 }
 // the sets and the counter light: fetched once at the start, the first two scenes ahead of the rest
 async function furnish() {
  const order = [0, 1, sets.length, sets.length + 1, 2, 3, 4, 5, 6]; for (let i = 0; i < plain.length; i++) if (!order.includes(i)) order.push(i);
  for (const i of order) { if (still[i]) continue; for (let n = 0; n < 4; n++) try { pass(-1 - i, await fetched(plain[i])); break; } catch { await new Promise(ok => setTimeout(ok, 1500 * (n + 1))); } }
 }
 // ---- the drink at rest at the end ----
 const last = count - 1, RATE = 18; let swarm = null, calling = false, live = 0, aged = 0, from = 0;
 async function callSwarm() {
  calling = true;
  try {
   const d = new DataView(await fetched(`rise.bin?v=${version}`)), n = d.getUint16(0, true), step = d.getUint16(2, true), begin = d.getUint16(4, true), paths = []; let o = 8, room = 0;
   for (let i = 0; i < n; i++) {
    const kind = d.getUint8(o), cycle = d.getUint8(o + 1), wait = d.getUint16(o + 2, true), len = d.getUint16(o + 4, true); o += 8; const t = new Float32Array(len * 6), leaps = new Set();
    for (let k = 0; k < len * 6; k += 6, o += 8) { t[k] = d.getUint16(o, true) / 65535; t[k + 1] = d.getUint16(o + 2, true) / 65535; t[k + 2] = d.getUint8(o + 4) / 20000; const b = d.getUint8(o + 5); t[k + 3] = (b & 127) / 48; if (b > 127) leaps.add(k); t[k + 4] = d.getUint8(o + 6) / 255; t[k + 5] = d.getUint8(o + 7) / 100; }
    const long = (len - 1) * step; paths.push({ once: kind === 0, cycle, wait, long, t, leaps }); room += kind ? Math.ceil(long / cycle) + 1 : 1;
   }
   swarm = { paths, step, begin, dots: new Float32Array(room * 6) }; changed();
  } catch { swarm ||= { paths: [], step: 1, begin: 0, dots: new Float32Array(6) }; setTimeout(() => { if (!swarm.paths.length) calling = false; }, 4000); changed(); }
 }
 // every path is walked again and again, each in its own rhythm
 function gather(time) {
  const { paths, step, dots } = swarm; let n = 0;
  for (const p of paths) {
   let age = time - p.wait; if (age < 0) continue; if (!p.once) { const turns = Math.floor(age / p.cycle); age -= turns * p.cycle; age += p.cycle * Math.min(turns, Math.floor((p.long - age) / p.cycle)); }
   for (; age >= 0; age -= p.cycle) {
    if (age < p.long) { const x = age / step, k = Math.floor(x), f = x - k, a = k * 6, t = p.t; if (t[a + 4] + t[a + 10] > .02) { const g = p.leaps.has(a) ? Math.round(f) : f; for (let j = 0; j < 6; j++) dots[n * 6 + j] = t[a + j] + (t[a + 6 + j] - t[a + j]) * g; n++; } }
    if (p.once) break;
   }
  }
  return n;
 }
 function sparkle(v, A, i, fine_) {
  const n = gather(aged - swarm.begin); if (!n) return; const k = kit.bead, D = v.dots; gl.useProgram(k.p); gl.uniform4f(k.box, v.glass.x * D, v.glass.y * D, v.glass.w * D, v.glass.w * 2.5 * D); gl.uniform2f(k.stage, canvas.width, canvas.height);
  gl.uniform1f(k.w, live); gl.uniform1f(k.blur, (.55 - .3 * fine_) * v.glass.w * D / W); gl.uniform1f(k.bright, .55 - .05 * fine_); // as large and as bright once the sharp picture is in, only a little crisper gl.uniform1f(k.top, skip[i] / H); bind(0, A.t);
  gl.bindBuffer(gl.ARRAY_BUFFER, kit.beads); gl.bufferData(gl.ARRAY_BUFFER, swarm.dots.subarray(0, n * 6), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8);
  gl.drawArrays(gl.POINTS, 0, n); gl.disableVertexAttribArray(1); gl.bindBuffer(gl.ARRAY_BUFFER, kit.corners); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
 }
 // ---- unpacking ----
 let hands = [];
 const taken = data => {
  if (data.failed !== undefined) { opening.delete(data.failed); coming.delete(data.failed - 1e5); missed.set('f' + data.failed, performance.now()); return; }
  if (data.key >= 0 && data.key < 1e5) cost += (Math.min(120, data.took) - cost) * .15; waiting.push(data); changed();
 };
 const start = Promise.race([Promise.all(Array.from({ length: HANDS }, () => new Promise(ok => {
  let w; try { w = new Worker(`unpack.js?v=${version}`); } catch { ok(null); return; }
  w.load = 0; w.onmessage = ({ data }) => { if (!data.hello) { ok(null); return; } w.onmessage = e => { w.load--; e.data.from = w; taken(e.data); }; ok(w); }; w.onerror = () => ok(null); w.postMessage({ hello: `open.wasm?v=${version}` });
 }))), new Promise(ok => setTimeout(ok, 15000, []))]).then(all => { hands = all.length && all.every(Boolean) ? all : null; furnish(); changed(); });
 // where workers are not allowed, open them here, one at a time
 let alone = null; const what = key => key >= 0 ? 'film' : -1 - key < sets.length ? 'set' : 'light';
 async function byHand(key, data) {
  const t0 = performance.now(); try { alone ||= opener(`open.wasm?v=${version}`); const made = await alone; taken({ key, ...made.open(data, what(key)), took: performance.now() - t0, from: { postMessage: ({ back, w }) => made.back(back, w) } }); } catch { taken({ failed: key }); }
 }
 function pass(key, data) { if (!hands) { byHand(key, data); return; } const w = key >= 1e5 ? hands[0] : hands.reduce((a, b) => b.load < a.load ? b : a); w.load++; w.postMessage({ key, data, what: what(key) }, [data]); }
 // finer copies, one file each: only for what is on show, and the next ones while someone scrolls slowly
 function refine() {
  if (!fine || !hands?.length || !film.finer || flow > .012 || opening.size > 1) return; const p = index(now), lo = Math.floor(p), hi = Math.ceil(p), first = heading > 0 ? hi : lo;
  for (const i of flow < .0008 ? [rest(p)] : each > 1 ? [] : [lo, hi, first + heading, first + 2 * heading]) {
   if (i < 0 || i >= count || crisp.has(i) || coming.has(i) || coming.size >= 2 || !canTry('c' + i)) continue; coming.add(i);
   fetched(`sharp/${i}.webp?v=${version}`).then(d => pass(1e5 + i, d)).catch(() => { coming.delete(i); missed.set('c' + i, performance.now()); });
  }
 }
 function open(i) {
  if (i < 0 || i >= count || hands && !hands.length || i >= loose && !swarm || ready.has(i) || opening.has(i) || opening.size >= (hands ? QUEUE : 1) || !canTry('f' + i)) return; const d = bytes(i); if (!d) return;
  opening.add(i); pass(i, d);
 }
 // the bytes go to the graphics chip a part at a time
 function hand() {
  for (let n = 0; n < PER; n++) {
   if (!busy) {
    busy = waiting.shift(); if (!busy) return; gl.activeTexture(gl.TEXTURE0);
    if (what(busy.key) === 'set') { busy.t = texture(busy.w, busy.h, gl.LUMINANCE); busy.c = texture(Math.ceil(busy.w / 2), Math.ceil(busy.h / 2), gl.LUMINANCE_ALPHA); } else if (busy.key < 0) busy.t = texture(busy.w, busy.h);
    else if (busy.key >= 1e5) {
     const here = index(now); let s = lenses.length < FINE ? null : lenses.reduce((a, b) => Math.abs(b.i - here) > Math.abs(a.i - here) ? b : a);
     if (!s) lenses.push(s = pair(...fine)); crisp.delete(s.i); s.i = busy.key - 1e5; busy.slot = s;
    } else {
     const here = index(now), use = s => s.i < 0 ? -1e9 : (s.i - here) * heading < 0 ? 2 * Math.abs(s.i - here) : Math.abs(s.i - here); let s = slots[0];
     for (const x of slots) if (x.i < 0) { s = x; break; } else if (use(x) > use(s)) s = x;
     ready.delete(s.i); s.i = busy.key; busy.slot = s;
    }
   }
   if (!busy.todo) {
    const { w, h, slot } = busy; busy.todo = [];
    for (const [t, wide, high, dot, kind, from] of slot ? [[slot.t, w, h, 1, gl.LUMINANCE, 0], [slot.c, Math.ceil(w / 4), Math.ceil(h / 2), 2, gl.LUMINANCE_ALPHA, w * h]] : busy.c ? [[busy.t, w, h, 1, gl.LUMINANCE, 0], [busy.c, Math.ceil(w / 2), Math.ceil(h / 2), 2, gl.LUMINANCE_ALPHA, w * h]] : [[busy.t, w, h, 4, gl.RGBA, 0]])
     for (let y = 0, line = wide * dot, step = Math.floor(BITE / line); y < high; y += step) busy.todo.push([t, y, wide, Math.min(step, high - y), kind, from + y * line, line]);
   }
   const [t, y, wide, rows, kind, from, line] = busy.todo.shift(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, wide, rows, kind, gl.UNSIGNED_BYTE, new Uint8Array(busy.out, from, rows * line));
   if (!busy.todo.length) {
    if (busy.key < 0) { still[-1 - busy.key] = { t: busy.t, c: busy.c, w: busy.w, h: busy.h }; } else { if (busy.key >= 1e5) { busy.slot.since = performance.now(); crisp.set(busy.slot.i, busy.slot); coming.delete(busy.slot.i); } else { ready.set(busy.key, busy.slot); opening.delete(busy.key); } busy.from?.postMessage({ back: busy.out, w: busy.w }, [busy.out]); }
    busy = null; fresh = true;
   }
  }
 }
 function plan() {
  const here = index(now), lo = Math.floor(here), hi = Math.ceil(here), first = heading > 0 ? hi : lo;
  // quick scrolling cannot show every picture: open every second, fourth or eighth, whatever the workers can keep up with, and only those that arrive in time
  const calm = flow * cost < .5, load = 1.15 * flow * Math.max(cost / (hands?.length || 1), 17 * PARTS / PER), list = [];
  while (load > stride && stride < 32) stride *= 2; while (stride > 1 && load < stride * .4) stride /= 2;
  if (calm) list.push(lo, hi, ...[1, 2, 3, 4].map(n => first + heading * n), lo - heading);
  else {
   const soon = first + heading * Math.min(24, Math.ceil(flow * (cost + 17 * PARTS / PER + 17))), from = heading > 0 ? Math.ceil(soon / stride) : Math.floor(soon / stride);
   for (let n = 0; n < QUEUE; n++) list.push((from + heading * n) * stride); if (heading > 0 ? list.at(-1) >= count - 1 : list.at(-1) <= 0) list.push(heading > 0 ? count - 1 : 0); list.push(first);
  }
  for (const k of list) { const i = clampIndex(k); open(files.has(bundle(i)) ? i : nearestFile(i)); }
  const g = []; for (const i of [lo, hi]) g.push(bundle(i)); const run = Math.floor(here / span), other = [run, run + heading, run + 2 * heading, run - heading]; for (let d = 3; d <= AHEAD; d++) other.push(run + d * heading); for (const k of files.keys()) if (!near(k)) files.delete(k);
  for (const r of other) g.push(r * 4); for (const r of other) if (r !== run - heading) for (const k of [2, 1, 3]) g.push(r * 4 + k);
  if (eager) { const runs = Math.ceil(count / span); for (const k of [0, 2, 1, 3]) for (let d = 0; d < runs; d++) g.push((run + d) * 4 + k, (run - d) * 4 + k); }
  wants = [...new Set(g)].filter(x => banks[x]); fetching();
 }
 const i_near = f => loose < count && f > at[loose] - 40; let eager = false; const rest = p => Math.round(Math.min(p, Math.floor((count - 1) / each) * each) / each) * each, clampIndex = i => Math.min(count - 1, Math.max(0, i));
 const nearestFile = i => { for (let d = 0; d < span; d++) { if (files.has(bundle(clampIndex(i + d)))) return clampIndex(i + d); if (files.has(bundle(clampIndex(i - d)))) return clampIndex(i - d); } return -1; };
 function piece(k, x, y, w, h) { gl.useProgram(k.p); gl.uniform4f(k.box, x, y, w, h); gl.uniform2f(k.stage, canvas.width, canvas.height); }
 const bind = (n, t) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); }, stamp = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
 function draw(v) {
  // at rest the picture settles on the nearest one that has a finer copy, so that it is sharp and not a blend of two
  let p = index(now); p += (rest(p) - p) * settled * settled * (3 - 2 * settled); let a = -1, b = -1;
  for (const k of ready.keys()) { if (k <= p && k > a) a = k; if (k >= p && (b < 0 || k < b)) b = k; }
  if (a < 0 && b < 0) return false; if (a < 0) a = b; if (b < 0) b = a;
  // never stand in with a picture from another scene
  if (Math.min(Math.abs(at[a] - now), Math.abs(at[b] - now)) > 14) return false;
  let w = a === b ? 0 : (p - a) / (b - a); let fast = b - a > 5; for (let k = a; k < b && !fast; k++) fast = sharp[k] === '1';
  if (fast) w = w < .5 ? 0 : 1; if (w === 1) { a = b; w = 0; }
  for (const x of v.sets) if (!still[x.i]) return false;
  const t = performance.now(), sa = crisp.get(a), sb = crisp.get(b), slow = a >= loose ? 600 : 220, ca = sa ? Math.min(1, (t - sa.since) / slow) : 0, cb = sb ? Math.min(1, (t - sb.since) / slow) : 0; // at the end, where everything sparkles, the sharp picture comes in more gently
  easing = sa && ca < 1 || w > 0 && sb && cb < 1;
  // the loose bubbles: as much of them as there is film without them in the picture. Their clock starts on the film's and runs on at its pace, or their own if that is faster
  const t1 = performance.now(), gone = Math.min(50, t1 - lastDraw); lastDraw = t1; const share = swarm ? (a >= loose ? 1 - w : 0) + (b >= loose ? w : 0) : 0, film_ = at[a] + (at[b] - at[a]) * w;
  if (share > 0) { if (live === 0 || !film.lively) aged = film_; else if (!film.hush) aged += Math.max(now - from, gone / 1000 * RATE); fresh = true; } live = share; from = now;
  restless = live > 0 && film.lively && !film.hush;
  const key = a + '/' + b + '/' + w.toFixed(3) + '/' + v.key + '/' + ca.toFixed(2) + '/' + cb.toFixed(2); if (key === shown && !fresh) return true; shown = key; fresh = false;
  const D = v.dots, A = ready.get(a), B = ready.get(b); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND);
  for (const x of v.sets) {
   const k = kit.set, s = still[x.i], q = sets[x.i]; piece(k, 0, x.y * D, canvas.width, x.h * D); bind(1, s.c); bind(0, s.t); const f = v.place(x, s.w, s.h);
   gl.uniform4f(k.put, ...f.put); gl.uniform3f(k.tone, ...q.tone); gl.uniform4f(k.wash, ...f.wash, 1); gl.uniform4f(k.stops, ...f.stops); gl.uniform2f(k.dir, ...f.dir); stamp();
  }
  gl.enable(gl.BLEND);
  if (v.shine.w > 0) { piece(kit.shine, v.shine.x * D, v.shine.y * D, v.shine.wide * D, v.shine.high * D); gl.uniform1f(kit.shine.w, v.shine.w); stamp(); }
  for (const x of v.pools) { const s = still[sets.length + x.i]; if (!s) continue; const n = v.glass.w * 2; piece(kit.light, (v.glass.x - v.glass.w * .5) * D, (v.glass.y + v.glass.w * 2.5 * .74286) * D, n * D, n * s.h / s.w * D); bind(0, s.t); gl.uniform1f(kit.light.w, x.o); stamp(); }
  const g = kit.glass; piece(g, v.glass.x * D, v.glass.y * D, v.glass.w * D, v.glass.w * 2.5 * D); [A, B, sa || sb || A, sb || sa || B].forEach((x, k) => { bind(k + 4, x.c); bind(k, x.t); }); gl.uniform2f(g.crisp, ca, cb);
  gl.uniform1f(g.w, w); gl.uniform2f(g.topA, skip[a] / H, (H - skip[a] - 1.2) / H); gl.uniform2f(g.topB, skip[b] / H, (H - skip[b] - 1.2) / H); gl.uniform2f(g.fade, ...v.glass.fade); stamp(); if (live > 0) { const s = w > .5; sparkle(v, s ? B : A, s ? b : a, s ? cb : ca); } film.view = [a, b, w]; film.crisp = [ca, cb]; return true;
 }
 canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { begin(); opening.clear(); waiting.length = 0; busy = null; furnish(); changed(); });
 const film = {
  start, view: null, ready, files, get cost() { return cost; }, finer: false, lively: false, hush: false, crisp: null, get live() { return [live, aged]; }, get idle() { return !busy && !waiting.length && !easing && !restless && (settled === 1 || !fine); },
  onchange(fn) { changed = fn; }, eager() { eager = true; plan(); },
  /** Moment f, how many film frames pass in a millisecond, and where everything stands. Says whether it could be drawn. */
  show(f, pace, view) {
   now = f; if (Math.abs(pace) > 1e-5) heading = Math.sign(pace);
   // how close together the pictures lie just ahead
   const p = Math.floor(index(f)), q = clampIndex(p + heading * 8), d = Math.abs(at[q] - at[p]) / Math.abs(q - p) || 1; speed = pace / d; flow += (Math.abs(speed) - flow) * .3; if (flow < 1e-5) flow = 0;
   const t = performance.now(), gone = Math.min(50, t - lastShow); lastShow = t; if (fine) settled = Math.min(1, Math.max(0, settled + (Math.abs(pace) < 1e-5 ? gone / 260 : -gone / 120)));
   if (!calling && (eager || i_near(f))) callSwarm();
   if (hands === null || hands.length) { hand(); plan(); } else plan(); refine(); return draw(view);
  },
  can(f) { const p = index(f); return ready.has(Math.floor(p)) && ready.has(Math.ceil(p)); },
  resize(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; fresh = true; } },
 };
 return film;
}
