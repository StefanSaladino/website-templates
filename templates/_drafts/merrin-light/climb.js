/**
 * A climb through a building, played by the scroll.
 * climb.json holds where the camera stood for every picture, and each picture carries a small map of how far away everything in it is.
 * So the page can place every point where it belongs for the camera's exact spot, and melt the picture before into the picture after.
 * Nothing ever switches: the view is one continuous movement on every screen refresh, however few pictures there are.
 * Words fixed to the building are placed with the same camera.
 *
 * Without JavaScript or WebGL, or with reduced motion, this file does nothing and the rooms read as an ordinary illustrated page.
 */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const SMOOTH = 0.12;          // seconds the climb trails the finger
const FASTEST = 5.2;          // screens a second; a harder flick plays out over a few more moments
const HANDS = 3;              // pictures unpacked at once
const KEEP = 12;              // pictures ready to show; phones close tabs that hold too many

const VERTEX = 'attribute vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }';
// Units: picture widths, from the picture's middle, y down. Metres in the building: x right, y away, z up.
const FRAGMENT = `precision highp float; precision highp sampler2D;
uniform sampler2D colA, colB, farA, farB; uniform vec2 origin, sizeA, sizeB; uniform float unit, focal, over, topA, topB, melt, sink; uniform vec4 now, camA, camB; uniform vec4 moveA, moveB; uniform float refer;
// where point s of a picture taken from c lands for the camera now; move: cos and sin of the front wall's turn since, how far the steps sank since
vec2 land(vec2 s, vec3 far, float top, vec4 c, vec4 move) {
  float w = far.r * top; vec2 r = vec2(s.x, -(s.y - c.w)) / focal; vec3 p;                     // the point, times w: 1/distance
  p = c.xyz * w + vec3(r.x, 1., r.y);
  if (far.g > .5) p.xy = vec2(move.x * p.x - move.y * p.y, move.y * p.x + move.x * p.y);
  if (far.b > .5) p.z -= move.z * w;
  p -= now.xyz * w; return vec2(p.x, -p.z) / max(p.y, .01) * focal + vec2(0., now.w);
}
vec4 look(sampler2D col, sampler2D far, vec2 s, vec2 size, float top, vec4 c, vec4 move) {
  float k = (refer - now.y) / (refer - c.y); vec2 q = vec2(now.x - c.x, c.z - now.z) * focal / (refer - c.y) + (s - vec2(0., now.w)) * k + vec2(0., c.w), miss = vec2(0.), flat_ = q;
  for (int i = 0; i < 5; i++) { miss = s - land(q, texture2D(far, .5 + q * size / over).rgb, top, c, move); if (i < 4) q += miss * k * (i < 2 ? 1. : .7); }
  vec2 uv = .5 + q * size / over, edge = abs(uv - .5); float sure = 1. - smoothstep(.0015, .006, length(miss));
  sure *= 1. - smoothstep(.494, .4995, max(edge.x, edge.y));
  vec4 found = texture2D(col, clamp(uv, .001, .999));
  if (sure < .98) found = mix(texture2D(col, clamp(.5 + flat_ * size / over, .001, .999)), found, sure);      // hidden from this picture's camera: show the plain slid picture
  return vec4(found.rgb, sure + .002);
}
void main() {
  vec2 s = (vec2(gl_FragCoord.x, -gl_FragCoord.y) - origin) / unit; vec4 a = look(colA, farA, s, sizeA, topA, camA, moveA);
  if (melt <= 0.) { gl_FragColor = vec4(a.rgb, 1.); return; }
  vec4 b = look(colB, farB, s, sizeB, topB, camB, moveB); a.a *= 1. - melt + .001; b.a *= melt + .001;
  gl_FragColor = vec4((a.rgb * a.a + b.rgb * b.a) / (a.a + b.a), 1.);
}`;

/** Draws the view from any camera out of the two pictures taken nearest to it. */
function painter(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) return null;
  let at = {}, idle = []; const held = new Map();
  function begin() {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(program, 'at'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    at = {}; for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i--;) { const { name } = gl.getActiveUniform(program, i); at[name] = gl.getUniformLocation(program, name); }
    ['colA', 'farA', 'colB', 'farB'].forEach((n, i) => gl.uniform1i(at[n], i)); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); held.clear(); idle = []; return true;
  }
  const texture = (image) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); return t; };
  const drop = (k) => { const h = held.get(k); held.delete(k); if (h) idle.push(h); };
  if (!begin()) return null;
  return {
    gl, held, begin, drop,
    clear() { for (const h of [...held.values(), ...idle]) { gl.deleteTexture(h.col); gl.deleteTexture(h.far); } held.clear(); idle = []; },
    add(k, [picture, distances]) {
      const old = idle.pop(), size = [1, picture.width / picture.height]; gl.activeTexture(gl.TEXTURE0);
      if (old) { for (const [t, image] of [[old.col, picture], [old.far, distances]]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, image); } held.set(k, { ...old, size }); }
      else held.set(k, { col: texture(picture), far: texture(distances), size });
      picture.close(); distances.close();
    },
    draw(a, b, melt, cams, now, tops, { focal, over, unit, ox, oy }) {
      const A = held.get(a), B = held.get(b), turn = (c) => [Math.cos(now[5] - c[5]), Math.sin(now[5] - c[5]), now[6] - c[6], 0];
      gl.viewport(0, 0, canvas.width, canvas.height); [A.col, A.far, B.col, B.far].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
      gl.uniform2f(at.origin, ox, oy - canvas.height); gl.uniform1f(at.unit, unit); gl.uniform1f(at.focal, focal); gl.uniform1f(at.over, over); gl.uniform1f(at.melt, melt); gl.uniform1f(at.refer, now[4]); gl.uniform4fv(at.now, now.slice(0, 4));
      gl.uniform2fv(at.sizeA, A.size); gl.uniform1f(at.topA, tops[a]); gl.uniform4fv(at.camA, cams[a].slice(0, 4)); gl.uniform4fv(at.moveA, turn(cams[a]));
      gl.uniform2fv(at.sizeB, B.size); gl.uniform1f(at.topB, tops[b]); gl.uniform4fv(at.camB, cams[b].slice(0, 4)); gl.uniform4fv(at.moveB, turn(cams[b]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/** Workers that unpack pictures; where they can't, the page does it itself. */
function unpackers(done) {
  let hands = [], own = false; const src = new URL('decode.js', import.meta.url), jobs = new Map(); let count = 0;
  const self = async (file) => { const size = new DataView(await file.slice(-4).arrayBuffer()).getUint32(0, true), cut = file.size - 4 - size; return Promise.all([createImageBitmap(file.slice(0, cut, 'image/webp')), createImageBitmap(file.slice(cut, cut + size, 'image/webp'))]); };
  const finish = (id, pair) => { const j = jobs.get(id); if (!j) return; jobs.delete(id); done(j.key, pair, performance.now() - j.t0); };
  const alone = (id) => { const j = jobs.get(id); if (j) self(j.file).then((p) => finish(id, p), () => finish(id, null)); };
  try { hands = Array.from({ length: HANDS }, () => { const w = new Worker(src); w.onmessage = ({ data }) => { if (data.pair) finish(data.id, data.pair); else alone(data.id); }; w.onerror = () => { own = true; [...jobs.keys()].forEach(alone); }; return w; }); } catch { own = true; }
  return (key, file) => { const id = ++count; jobs.set(id, { key, file, t0: performance.now() }); if (own) alone(id); else hands[id % HANDS].postMessage({ id, file }); };
}

export async function startClimb(root, url = 'climb.json') {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const film = await (await fetch(url)).json(), stage = root.querySelector('.stage'), canvas = stage.querySelector('canvas'), brush = painter(canvas); if (!brush) return null;
  const words = film.words.map((w) => ({ ...w, el: root.querySelector(`#${w.id}`) })), end = film.end, listeners = [];
  root.style.setProperty('--screens', end + 1); root.classList.add('is-live');

  // ---- size ----
  let vw = 0, vh = 0, dpr = 1, set = null, files = [], decoding = new Set(), generation = 0, dirty = true;
  function measure() {
    const w = stage.clientWidth, h = stage.clientHeight, next = w / h > 1.05 ? film.wide : film.tall, full = Math.max(w, h * next.aspect);   // full: how wide a whole picture is on this screen
    dpr = Math.min(devicePixelRatio || 1, 2, Math.max(1, (next.size * 1.25) / full));
    if (w !== vw || h !== vh || canvas.width !== Math.round(w * dpr)) { vw = w; vh = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    if (next !== set) {
      if (set && u > 0 && u < end) scrollTo({ top: root.getBoundingClientRect().top + scrollY + (u / end) * (root.offsetHeight - h), behavior: 'instant' });     // a turned phone stays on the same floor
      set = next; generation++; files = new Array(set.q.length).fill(null); brush.clear(); decoding.clear(); painted = false; stage.classList.remove('is-painted'); stage.dataset.shape = set === film.wide ? 'wide' : 'tall'; read(); u = goal; speed = 0; load(generation);
    }
    const m = (set.focal * full) / (film.cut - set.near); stage.style.setProperty('--metre', `${m}px`); dirty = true;
  }

  // ---- where the camera is: a smooth line through the places the pictures were taken from ----
  const indexAt = (q) => { let a = 0, b = set.q.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (set.q[m] <= q) a = m; else b = m; } return a + clamp((q - set.q[a]) / (set.q[b] - set.q[a]), 0, 1); };
  function camera(p) {
    const last = set.q.length - 1, i = Math.min(last - 1, Math.floor(p)), t = p - i, h = set.q[i + 1] - set.q[i], slope = (k, n) => (k <= 0 || k >= last ? 0 : (set.cam[k + 1][n] - set.cam[k - 1][n]) / (set.q[k + 1] - set.q[k - 1]));
    return set.cam[i].map((a, n) => { const b = set.cam[i + 1][n]; if (a === b) return a; if (n === 4) return mix(a, b, t); const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * h * slope(i, n) + (3 * t2 - 2 * t3) * b + (t3 - t2) * h * slope(i + 1, n); });
  }

  // ---- loading: some hands work outward from this very spot, the others make a coarse pass over the whole climb and then fill the gaps ----
  async function load(gen) {
    const count = files.length, level = (i) => i % 16 === 0 ? 16 : i % 8 === 0 ? 8 : i % 4 === 0 ? 4 : i % 2 === 0 ? 2 : 1, left = new Set(files.keys()), coarse = new Set([...left].filter((i) => level(i) >= 8 || i === count - 1));
    const next = (near) => { let pick, best = Infinity; const here = indexAt(goal); if (near) { for (const i of left) { const d = (i - here) * heading, c = d < 0 ? -d * 2 : d; if (c < best) { best = c; pick = i; } } } else if (coarse.size) { for (const i of coarse) { const c = Math.abs(i - here) - level(i) * 1e3; if (c < best) { best = c; pick = i; } } } else { for (const i of left) { const d = (i - here) * heading, c = -level(i) * 1e4 + (d < 0 ? count - d : d); if (c < best) { best = c; pick = i; } } } left.delete(pick); coarse.delete(pick); return pick; };
    const worker = async (_, hand) => {
      for (let i = next(hand < 4); i !== undefined; i = next(hand < 4)) {
        for (let tries = 0; tries < 3 && gen === generation && !files[i]; tries++) { try { const r = await fetch(`${set.dir}/${String(i).padStart(4, '0')}.webp`), b = r.ok && await r.blob(); if (b && b.size > 99) files[i] = b; } catch { await new Promise((r) => setTimeout(r, 600 * (tries + 1))); } }
        if (gen !== generation) return; dirty = true; stage.dataset.loaded = files.reduce((n, f) => n + !!f, 0);
      }
    };
    await Promise.all(Array.from({ length: 10 }, worker));
  }
  const nearest = (i, has) => { for (let d = 0; d < files.length; d++) { if (has(i - d)) return i - d; if (has(i + d)) return i + d; } return -1; };
  const waiting = []; let cost = 14;
  const unpack = unpackers(({ i, gen }, pair, took) => { if (gen !== generation) { pair?.forEach((b) => b.close()); return; } if (!pair) { decoding.delete(i); files[i] = null; return; } cost += (Math.min(120, took) - cost) * 0.15; waiting.push({ i, gen, pair }); });
  function decode(want) { const i = nearest(clamp(Math.round(want), 0, files.length - 1), (k) => files[k]); if (i < 0 || brush.held.has(i) || decoding.has(i) || decoding.size >= HANDS + 1) return; decoding.add(i); unpack({ i, gen: generation }, files[i]); }
  /** Hand one unpacked picture to the graphics chip, making room first. One a refresh, so no refresh runs long. */
  function take() {
    while (waiting.length) {
      const { i, gen, pair } = waiting.shift(); if (gen !== generation) { pair.forEach((b) => b.close()); continue; }
      decoding.delete(i); const here = indexAt(u);
      while (brush.held.size >= KEEP) { let far = -1, d = -1; for (const k of brush.held.keys()) { const x = (k - here) * heading, y = x < 0 ? -x * 2 : x; if (y > d) { d = y; far = k; } } brush.drop(far); }
      brush.add(i, pair); dirty = true; return;
    }
  }

  // ---- motion: a critically damped spring follows the scroll, so nothing starts or stops with a knock ----
  let u = 0, goal = 0, speed = 0, push = 0, refresh = 16.7, painted = false, heading = 1, clock = performance.now();
  function step(from, to, v, dt) {
    const reach = FASTEST * SMOOTH, d = clamp(from - to, -reach, reach), goal_ = from - d, w = 2 / SMOOTH, x = w * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), t = (v + w * d) * dt, next = goal_ + (d + t) * k;
    return (to > from) === (next > to) ? [to, 0] : [next, (v - w * t) * k];
  }
  function ahead() {               // the pictures on both sides of the coming refreshes, as far ahead as unpacking takes
    const here = indexAt(u), on = heading > 0 ? Math.ceil : Math.floor, back = heading > 0 ? Math.floor : Math.ceil; let x = u, v = speed; if (Math.abs(speed) < 1.2) { decode(back(here)); decode(on(here)); }
    const pace = Math.max(1, Math.ceil(cost / HANDS / refresh));
    for (let n = 1; n <= 20; n++) { [x, v] = step(x, clamp(goal + push * refresh * n * 0.97 ** n, 0, end), v, refresh / 1000); if (n >= Math.min(9, Math.floor(cost / refresh)) && n % pace === 0) decode(on(indexAt(clamp(x, 0, end)))); }
    if (Math.abs(speed) < 0.6) for (let n = 1; n <= 4; n++) { decode(on(here) + n * heading); if (n < 4) decode(back(here) - n * heading); }
  }
  function paint() {
    const p = indexAt(u); let a = -1, b = -1; for (const k of brush.held.keys()) { if (k <= p && k > a) a = k; if (k >= p && (b < 0 || k < b)) b = k; }
    if (a >= 0 && Math.abs(set.q[a] - u) > 0.9) a = -1; if (b >= 0 && Math.abs(set.q[b] - u) > 0.9) b = -1;      // never stand in with another floor's picture
    if (a < 0 && b < 0) { if (!painted) stage.classList.toggle('is-midway', u > 0.6); return; }
    if (a < 0) a = b; if (b < 0) b = a; const c = camera(p), melt = a === b ? 0 : ease((p - a) / (b - a));
    const full = Math.max(vw, vh * set.aspect), tall = full / set.aspect, top = mix(set.crop ? 0.5 : 0.95, set.crop ? 0 : 0.5, clamp(c[3] / set.lift, 0, 1)), ox = vw / 2, oy = tall / 2 - (tall - vh) * top;
    brush.draw(a, b, melt, set.cam, c, set.top, { focal: set.focal, over: film.over, unit: full * dpr, ox: ox * dpr, oy: oy * dpr });
    painted = true; stage.classList.add('is-painted'); canvas.dataset.picture = `${a} ${b}`; letter(c, full, ox, oy);
  }
  /** Words cut into a floor stand on the building and are seen by the same camera, so they stay on the masonry to the pixel. */
  function letter(c, full, ox, oy) {
    const m = (set.focal * full) / (film.cut - c[1]), room = (set.focal * full) / (film.cut - set.near);       // a metre on the cut face, now and when standing in a room
    for (const w of words) {
      if (w.z !== undefined) {
        const y = oy - m * (w.z - c[2]) + c[3] * full, seen = u > w.from && u < w.to && y > -m * 1.2 && y < vh + m * 0.2;
        if (seen !== w.seen) { w.seen = seen; w.el.classList.toggle('is-off', !seen); }
        if (seen) { const margin = Math.max(20, vw * 0.055), X = set.rooms[w.id] + ((margin - vw / 2) / room); w.el.style.transform = `translate3d(${Math.max(margin * 0.75, ox + m * (X - c[0]))}px,${y}px,0) scale(${m / room})`; }
      } else {
        const v = ease(Math.min(w.from <= 0 ? 1 : clamp((u - w.from) / w.fade, 0, 1), w.to >= end ? 1 : clamp((w.to - u) / w.fade, 0, 1)));
        if (v !== w.v) { w.v = v; w.el.style.opacity = v; w.el.classList.toggle('is-off', v < 0.35); }
      }
    }
  }
  function read() { const r = root.getBoundingClientRect(); goal = clamp((-r.top / Math.max(1, r.height - vh)) * end, 0, end); }
  let awake = false, told = -1;
  function tick(now) {
    const dt = clamp(now - clock, 1, 64), was = goal; clock = now; read(); if (dt < 40) refresh += (dt - refresh) * 0.1; push += ((goal - was) / dt - push) * 0.35;
    if (Math.abs(goal - u) > 1e-4 || Math.abs(speed) > 0.004) { [u, speed] = step(u, goal, speed, dt / 1000); u = clamp(u, 0, end); if (Math.abs(speed) > 0.01) heading = speed > 0 ? 1 : -1; dirty = true; } else if (u !== goal) { u = goal; speed = 0; dirty = true; }
    if (waiting.length) take();
    if (dirty && !brush.gl.isContextLost()) { dirty = false; ahead(); paint(); if (Math.abs(u - told) > 0.004) { told = u; listeners.forEach((fn) => fn(u)); } }
    if (awake) requestAnimationFrame(tick);
  }
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { brush.begin(); dirty = true; });
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !awake) { awake = true; clock = performance.now(); requestAnimationFrame(tick); } else if (!e.isIntersecting) awake = false; }, { rootMargin: '20%' }).observe(root);
  new ResizeObserver(measure).observe(stage); measure(); read(); u = goal;
  return {
    film, onChange(fn) { listeners.push(fn); fn(u); },
    /** Scroll to a place in the climb, given in screens. */
    go(q) { const top = root.getBoundingClientRect().top + scrollY; scrollTo({ top: top + (q / end) * (root.offsetHeight - vh), behavior: 'smooth' }); },
  };
}
