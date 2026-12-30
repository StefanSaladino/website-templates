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
const HANDS = 2;              // workers that fetch and unpack pictures
const PARTS = 4;              // a picture goes to the graphics chip in this many parts, a refresh taking two at most
const KEEP = 7;               // pictures held by the graphics chip; phones slow down or close tabs that hold too many
const V = new URL(import.meta.url).search;      // every file is asked for under this version, so old and new ones never mix

const VERTEX = 'attribute vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }';
// Units: picture widths, from the picture's middle, y down. Metres in the building: x right, y away, z up.
const FRAGMENT = `precision highp float; precision highp sampler2D;
uniform sampler2D colA, colB, farA, farB; uniform vec2 origin, sizeA, sizeB, cone, texel; uniform float unit, focal, over, topA, topB, melt, refer, wall; uniform vec4 now, camA, camB, moveA, moveB;
// where point s of a picture taken from c lies for the camera now, and how near that is; move: cos and sin of the front wall's turn since, how far the steps sank since
vec3 land(vec2 s, vec3 far, float top, vec4 c, vec4 move) {
  float w = far.r * top; vec3 p = c.xyz * w + vec3(s.x, focal, c.w - s.y) / focal;          // the point, times w: 1/distance
  if (far.g > .5) p.xy = vec2(move.x * p.x - move.y * p.y, move.y * p.x + move.x * p.y);
  if (far.b > .5) p.z -= move.z * w;
  p -= now.xyz * w; float d = max(p.y, .01); return vec3(vec2(p.x, -p.z) / d * focal + vec2(0., now.w), w / d);
}
// the spot q in the picture that lands on s; off: by how much it misses
vec2 seek(sampler2D far, vec2 q, vec2 s, vec2 fit, float top, vec4 c, vec4 move, float k, out float off, out float near) {
  vec2 miss; vec3 l;
  for (int i = 0; i < 5; i++) { l = land(q, texture2D(far, .5 + q * fit).rgb, top, c, move); miss = s - l.xy; if (i < 4) q += miss * k * (i < 2 ? 1. : .7); }
  off = length(miss); near = l.z; return q;
}
vec4 look(sampler2D col, sampler2D far, vec2 s, vec2 size, float top, vec4 c, vec4 move, out float near) {
  float k = (refer - now.y) / (refer - c.y), off, stray = 1.; vec2 fit = size / over, slid = vec2(now.x - c.x, c.z - now.z) * focal / (refer - c.y) + (s - vec2(0., now.w)) * k + vec2(0., c.w), q = seek(far, slid, s, fit, top, c, move, k, off, near);
  if (wall > .5) {       // the front wall is a cone: find where this line of sight meets it, and turn that point back to where it stood in the picture
    vec2 r = vec2(s.x, now.w - s.y) / focal; float z = cone.x + cone.y * now.z, a = r.x * r.x + 1. - cone.y * cone.y * r.y * r.y, b = now.x * r.x + now.y - cone.y * r.y * z, d = b * b - a * (dot(now.xy, now.xy) - z * z);
    if (d > 0.) {
      vec3 p = now.xyz + (-b - sqrt(d)) / a * vec3(r.x, 1., r.y); p.xy = vec2(move.x * p.x + move.y * p.y, move.x * p.y - move.y * p.x); float deep = p.y - c.y;
      if (deep > 1. && p.z > 1.5 && p.z < 21.) { float o, n; vec2 g = seek(far, vec2(p.x - c.x, c.z - p.z) * focal / deep + vec2(0., c.w), s, fit, top, c, move, k, o, n); if (o < .003 && (off > .003 || n > near * 1.01)) { q = g; off = o; near = n; } }
    } else { float up = now.z + r.y / max(near, 1e-4); if (up > 3. && up < 20.5) stray = .02; }      // beside the cone there is no tower, whatever a coarse map says
  }
  vec2 uv = .5 + q * fit, edge = abs(uv - .5); float sure = (1. - smoothstep(.0008, .003, off)) * (1. - smoothstep(.494, .4995, max(edge.x, edge.y)));
  vec3 found = texture2D(col, clamp(uv, .001, .999)).rgb;
  if (sure < .98) {      // hidden from this picture's camera: open sky if there is some right beside, else the plain slid picture
    vec2 sky = .5 + (s - vec2(0., now.w) + vec2(0., c.w)) * fit, x = vec2(texel.x * 1.5, 0.), y = vec2(0., texel.y * 1.5); float open = min(min(texture2D(far, sky + x).r, texture2D(far, sky - x).r), min(texture2D(far, sky + y).r, texture2D(far, sky - y).r));
    found = mix(texture2D(col, clamp(open < .02 ? sky : .5 + slid * fit, .001, .999)).rgb, found, sure);
  }
  // between a near edge and what lies behind it the map runs through distances where nothing stands: trust the other picture there
  float w = texture2D(far, uv).r, e = texture2D(far, uv + vec2(texel.x, 0.)).r, f = texture2D(far, uv - vec2(texel.x, 0.)).r, g = texture2D(far, uv + vec2(0., texel.y)).r, h = texture2D(far, uv - vec2(0., texel.y)).r, hi = max(max(e, f), max(g, h)), lo = min(min(e, f), min(g, h)), span = hi - lo;
  sure *= 1. - .97 * smoothstep(.12, .35, span / (hi + .03)) * smoothstep(.03, .2, min(hi - w, w - lo) / (span + .004));
  return vec4(found, sure * stray);
}
void main() {
  vec2 s = (vec2(gl_FragCoord.x, -gl_FragCoord.y) - origin) / unit; float nearA, nearB; vec4 a = look(colA, farA, s, sizeA, topA, camA, moveA, nearA);
  if (melt <= 0.) { gl_FragColor = vec4(a.rgb, 1.); return; }
  vec4 b = look(colB, farB, s, sizeB, topB, camB, moveB, nearB); float both = .97 * min(a.a, b.a);       // where the two disagree, the nearer thing is in front
  float wa = (a.a + .002) * (1.001 - melt) * (1. - both * smoothstep(1.03, 1.08, (nearB + .01) / (nearA + .01)) * min(1., melt * 10.)), wb = (b.a + .002) * (.001 + melt) * (1. - both * smoothstep(1.03, 1.08, (nearA + .01) / (nearB + .01)) * min(1., (1. - melt) * 10.));
  gl_FragColor = vec4((a.rgb * wa + b.rgb * wb) / (wa + wb), 1.);
}`;

/** Draws the view from any camera out of the two pictures taken nearest to it. All its memory is claimed once, at the start. */
function painter(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) return null;
  let at = {}, slots = [], form = null; const held = new Map();
  function begin() {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(program, 'at'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    at = {}; for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i--;) { const { name } = gl.getActiveUniform(program, i); at[name] = gl.getUniformLocation(program, name); }
    ['colA', 'farA', 'colB', 'farB'].forEach((n, i) => gl.uniform1i(at[n], i)); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); held.clear(); slots = []; if (form) claim(form); return true;
  }
  const texture = ([w, h]) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t; };
  function claim(set) { for (const s of slots) { gl.deleteTexture(s.col); gl.deleteTexture(s.far); } held.clear(); form = set; gl.activeTexture(gl.TEXTURE0); slots = Array.from({ length: KEEP }, () => ({ col: texture(set.picture), far: texture(set.map), key: -1 })); }
  if (!begin()) return null;
  return {
    gl, held, begin, claim,
    /** A place for picture k, given up by the one of least use. */
    room(k, use) { let s = slots.find((x) => x.key < 0); if (!s) { let least = Infinity; for (const x of slots) { const v = use(x.key); if (v < least) { least = v; s = x; } } } held.delete(s.key); s.key = k; return s; },
    lay(texture, bytes, w, from, rows) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, from, w, rows, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(bytes.buffer, from * w * 4, rows * w * 4)); },
    draw(a, b, melt, now, set, over, cone, unit, ox, oy) {
      const A = held.get(a), B = held.get(b), ca = set.seen[a], cb = set.seen[b], turn = (c) => [Math.cos(now[5] - c[5]), Math.sin(now[5] - c[5]), now[6] - c[6], 0], size = [1, set.picture[0] / set.picture[1]];
      gl.viewport(0, 0, canvas.width, canvas.height); [A.col, A.far, B.col, B.far].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
      gl.uniform2f(at.origin, ox, oy - canvas.height); gl.uniform2fv(at.cone, cone); gl.uniform2f(at.texel, .8 / set.map[0], .8 / set.map[1]); gl.uniform1f(at.unit, unit); gl.uniform1f(at.focal, set.focal); gl.uniform1f(at.over, over); gl.uniform1f(at.melt, melt); gl.uniform1f(at.refer, now[4]); gl.uniform4f(at.now, now[0], now[1], now[2], now[3]);
      gl.uniform1f(at.wall, Math.max(ca[5], cb[5]) > 0 && Math.min(ca[5], cb[5]) < 2.6 ? 1 : 0);
      gl.uniform2fv(at.sizeA, size); gl.uniform1f(at.topA, set.top[a]); gl.uniform4f(at.camA, ca[0], ca[1], ca[2], ca[3]); gl.uniform4fv(at.moveA, turn(ca));
      gl.uniform2fv(at.sizeB, size); gl.uniform1f(at.topB, set.top[b]); gl.uniform4f(at.camB, cb[0], cb[1], cb[2], cb[3]); gl.uniform4fv(at.moveB, turn(cb));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

export async function startClimb(root, url = 'climb.json' + V) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const film = await (await fetch(url)).json(), stage = root.querySelector('.stage'), canvas = stage.querySelector('canvas'), brush = painter(canvas); if (!brush) return null;
  const hands = Array.from({ length: HANDS }, () => new Worker(new URL('decode.js' + V, import.meta.url)));
  if (!await Promise.race([Promise.all(hands.map((w) => new Promise((ok) => { w.onmessage = ({ data }) => ok(!!data.hello); w.onerror = () => ok(false); w.postMessage({ do: 'hello' }); }))).then((all) => all.every(Boolean)), new Promise((no) => setTimeout(no, 4000, false))])) { hands.forEach((w) => w.terminate()); return null; }
  for (const k of ['tall', 'wide']) { const s = film[k]; s.at = s.pictures.map((i) => s.q[i]); s.seen = s.pictures.map((i) => s.cam[i]); }        // where on the climb, and from where, each picture was taken
  const words = film.words.map((w) => ({ ...w, el: root.querySelector(`#${w.id}`) })), end = film.end, listeners = [];
  root.style.setProperty('--screens', end + 1); root.classList.add('is-live');

  // ---- size ----
  let vw = 0, vh = 0, dpr = 1, set = null, files = [], opening = new Set(), generation = 0, dirty = true;
  function measure() {
    const w = stage.clientWidth, h = stage.clientHeight, next = w / h > 1.05 ? film.wide : film.tall, full = Math.max(w, h * next.aspect);   // full: how wide a whole picture is on this screen
    dpr = Math.min(devicePixelRatio || 1, 2, Math.max(1, (next.size * 1.25) / full));
    if (w !== vw || h !== vh || canvas.width !== Math.round(w * dpr)) { vw = w; vh = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    if (next !== set) {
      if (set && u > 0 && u < end) scrollTo({ top: root.getBoundingClientRect().top + scrollY + (u / end) * (root.offsetHeight - h), behavior: 'instant' });     // a turned phone stays on the same floor
      set = next; generation++; files = new Array(set.at.length).fill(false); brush.claim(set); opening.clear(); waiting.length = 0; busy = null; painted = false; stage.classList.remove('is-painted'); stage.dataset.shape = set === film.wide ? 'wide' : 'tall'; read(); u = goal; speed = 0; load(generation);
    }
    const m = (set.focal * full) / (film.cut - set.near); stage.style.setProperty('--metre', `${m}px`); dirty = true;
  }

  // ---- where the camera is: a smooth line through the places the pictures were taken from ----
  const place = (line, q) => { let a = 0, b = line.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (line[m] <= q) a = m; else b = m; } return a + clamp((q - line[a]) / (line[b] - line[a]), 0, 1); }, indexAt = (q) => place(set.at, q);
  function camera(q) {
    const p = place(set.q, q), last = set.q.length - 1, i = Math.min(last - 1, Math.floor(p)), t = p - i, h = set.q[i + 1] - set.q[i], slope = (k, n) => (k <= 0 || k >= last ? 0 : (set.cam[k + 1][n] - set.cam[k - 1][n]) / (set.q[k + 1] - set.q[k - 1]));
    return set.cam[i].map((a, n) => { const b = set.cam[i + 1][n]; if (a === b) return a; if (n === 4) return mix(a, b, t); const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * h * slope(i, n) + (3 * t2 - 2 * t3) * b + (t3 - t2) * h * slope(i + 1, n); });
  }

  // ---- loading: some hands work outward from this very spot, the others make a coarse pass over the whole climb and then fill the gaps ----
  async function fetchOne(url) { for (let n = 0; n < 3; n++) { try { const r = await fetch(url), b = r.ok && await r.blob(); if (b && b.size > 999) return b; } catch { await new Promise((r) => setTimeout(r, 600 * (n + 1))); } } return false; }
  async function load(gen) {
    const count = files.length, level = (i) => i % 16 === 0 ? 16 : i % 8 === 0 ? 8 : i % 4 === 0 ? 4 : i % 2 === 0 ? 2 : 1, left = new Set(files.keys()), coarse = new Set([...left].filter((i) => level(i) >= 8 || i === count - 1));
    const next = (near) => { let pick, best = Infinity; const here = indexAt(goal); if (near) { for (const i of left) { const d = (i - here) * heading, c = d < 0 ? -d * 2 : d; if (c < best) { best = c; pick = i; } } } else if (coarse.size) { for (const i of coarse) { const c = Math.abs(i - here) - level(i) * 1e3; if (c < best) { best = c; pick = i; } } } else { for (const i of left) { const d = (i - here) * heading, c = -level(i) * 1e4 + (d < 0 ? count - d : d); if (c < best) { best = c; pick = i; } } } left.delete(pick); coarse.delete(pick); return pick; };
    const lane = async (_, n) => {
      for (let i = next(n < 3); i !== undefined; i = next(n < 3)) { files[i] = await fetchOne(new URL(`${set.dir}/${String(i).padStart(4, '0')}.webp`, document.baseURI)); if (gen !== generation) return; dirty = true; count_.loaded++; }
    };
    await Promise.all(Array.from({ length: 6 }, lane));
  }
  // ---- unpacking: the workers do it; the page only passes the bytes on to the graphics chip, a part at a time ----
  const waiting = [], failed = {}, count_ = { loaded: 0 }; let cost = 14, busy = null;
  hands.forEach((w) => { w.load = 0; w.onmessage = ({ data }) => {
    w.load--; const [gen, i] = (data.key ?? data.failed).split('/').map(Number); if (gen !== generation) return;
    if (data.failed !== undefined) { opening.delete(i); if ((failed[data.failed] = (failed[data.failed] ?? 0) + 1) > 3) files[i] = false; dirty = true; return; }
    cost += (Math.min(120, data.took) - cost) * 0.15; waiting.push({ i, ...data });
  }; });
  const nearest = (i, has) => { for (let d = 0; d < files.length; d++) { if (has(i - d)) return i - d; if (has(i + d)) return i + d; } return -1; };
  function decode(want) { const i = nearest(clamp(Math.round(want), 0, files.length - 1), (k) => files[k]); if (i < 0 || brush.held.has(i) || opening.has(i) || opening.size > HANDS) return; const w = hands.reduce((a, b) => (b.load < a.load ? b : a)); w.load++; opening.add(i); w.postMessage({ do: 'open', key: `${generation}/${i}`, file: files[i], wide: set.picture, map: set.map }); }
  function hand() {
    for (let n = 0; n < 2; n++) {
      if (!busy) { const w = waiting.shift(), here = indexAt(u); if (!w) return; busy = w; w.slot = brush.room(w.i, (k) => { const x = (k - here) * heading; return x < 0 ? x * 2 : -x; }); w.row = 0; brush.lay(w.slot.far, w.far, set.map[0], 0, set.map[1]); }
      const [w, h] = set.picture, rows = Math.min(Math.ceil(h / PARTS), h - busy.row); brush.lay(busy.slot.col, busy.dots, w, busy.row, rows); busy.row += rows;
      if (busy.row >= h) { brush.held.set(busy.i, busy.slot); opening.delete(busy.i); busy.dots.buffer.transfer?.(0); busy = null; dirty = true; }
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
    if (Math.abs(speed) < 0.6) for (let n = 1; n <= 2; n++) { decode(on(here) + n * heading); decode(back(here) - n * heading); }
  }
  function paint() {
    const p = indexAt(u); let a = -1, b = -1; for (const k of brush.held.keys()) { if (k <= p && k > a) a = k; if (k >= p && (b < 0 || k < b)) b = k; }
    if (a >= 0 && Math.abs(set.at[a] - u) > 0.9) a = -1; if (b >= 0 && Math.abs(set.at[b] - u) > 0.9) b = -1;      // never stand in with another floor's picture
    if (a < 0 && b < 0) { if (!painted) stage.classList.toggle('is-midway', u > 0.6); return; }
    if (a < 0) a = b; if (b < 0) b = a; const c = camera(u), melt = a === b ? 0 : ease((p - a) / (b - a));
    const full = Math.max(vw, vh * set.aspect), tall = full / set.aspect, top = mix(set.crop ? 0.5 : 0.95, set.crop ? 0 : 0.5, clamp(c[3] / set.lift, 0, 1)), ox = vw / 2, oy = tall / 2 - (tall - vh) * top;
    brush.draw(a, b, melt, c, set, film.over, film.cone, full * dpr, ox * dpr, oy * dpr);
    if (!painted) { painted = true; stage.classList.add('is-painted'); } count_.view = [a, b]; letter(c, full, ox, oy);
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
    const t0 = performance.now(); if (busy || waiting.length) hand();
    const t1 = performance.now();
    if (dirty) { dirty = false; ahead(); paint(); if (Math.abs(u - told) > 0.004) { told = u; listeners.forEach((fn) => fn(u)); } }
    count_.log?.({ now, dt, u, hand: t1 - t0, draw: performance.now() - t1, waiting: waiting.length, unpack: cost });
    if (awake) requestAnimationFrame(tick);
  }
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { brush.begin(); opening.clear(); waiting.length = 0; busy = null; dirty = true; });
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !awake) { awake = true; clock = performance.now(); requestAnimationFrame(tick); } else if (!e.isIntersecting) awake = false; }, { rootMargin: '20%' }).observe(root);
  new ResizeObserver(measure).observe(stage); measure(); read(); u = goal;
  return {
    film, count: count_, onChange(fn) { listeners.push(fn); fn(u); },
    /** Scroll to a place in the climb, given in screens. */
    go(q) { const top = root.getBoundingClientRect().top + scrollY; scrollTo({ top: top + (q / end) * (root.offsetHeight - vh), behavior: 'smooth' }); },
  };
}
