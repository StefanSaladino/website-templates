/**
 * A climb through a building, played by the scroll.
 * climb.json holds where the camera stood for every picture. Between two pictures the nearest one is slid and scaled to
 * where the camera would be, so the view moves on every screen refresh however few pictures there are, and
 * words fixed to the building travel with it.
 *
 * Without JavaScript, or with reduced motion, this file does nothing and the rooms read as an ordinary illustrated page.
 */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const SMOOTH = 0.12;          // seconds the climb trails the finger
const FASTEST = 5.2;          // screens a second; a harder flick plays out over a few more moments
const LANES = 4;              // pictures decoded at once

export async function startClimb(root, url = 'climb.json') {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const film = await (await fetch(url)).json(), stage = root.querySelector('.stage'), canvas = stage.querySelector('canvas'), ctx = canvas.getContext('2d', { alpha: false });
  const words = film.words.map((w) => ({ ...w, el: root.querySelector(`#${w.id}`) })), end = film.end, listeners = [];
  root.style.setProperty('--screens', end + 1); root.classList.add('is-live');

  // ---- size ----
  let vw = 0, vh = 0, sh = 0, dpr = 1, set = null, files = [], bitmaps = new Map(), decoding = new Set(), generation = 0, dirty = true;
  const probe = document.createElement('i'); probe.style.cssText = 'position:absolute;visibility:hidden;width:0;height:100svh'; stage.append(probe);
  function measure() {
    const w = stage.clientWidth, h = stage.clientHeight, next = w / h > 1.05 ? film.wide : film.tall; sh = probe.clientHeight || h;
    const full = Math.max(w, h * next.aspect);                    // how wide a whole picture is on this screen
    dpr = Math.min(devicePixelRatio || 1, 2, Math.max(1, (next.size * 1.25) / full));
    if (w !== vw || h !== vh || canvas.width !== Math.round(w * dpr)) { vw = w; vh = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    if (next !== set) { if (set && u > 0 && u < end) scrollTo({ top: root.getBoundingClientRect().top + scrollY + (u / end) * (root.offsetHeight - h), behavior: 'instant' });     // a turned phone stays on the same floor
      set = next; generation++; files = new Array(set.q.length).fill(null); for (const b of bitmaps.values()) b.close?.(); bitmaps.clear(); decoding.clear(); drawn = -1; stage.classList.remove('is-painted'); stage.dataset.shape = set === film.wide ? 'wide' : 'tall'; read(); u = goal; speed = 0; load(generation); }
    const m = (set.focal * full) / (film.cut - set.near); stage.style.setProperty('--metre', `${m}px`); dirty = true;
  }
  // ---- where the camera is ----
  const indexAt = (q) => { let a = 0, b = set.q.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (set.q[m] <= q) a = m; else b = m; } return a + clamp((q - set.q[a]) / (set.q[b] - set.q[a]), 0, 1); };
  function camera(p) { const i = Math.min(set.q.length - 2, Math.floor(p)), t = p - i, a = set.cam[i], b = set.cam[i + 1]; return [0, 1, 2, 3, 4].map((n) => mix(a[n], b[n], t)); }   // x, y, z, shift, reference depth
  /** How picture i has to be slid and scaled to stand in for camera c. Units: picture widths, from the picture's middle. */
  function slide(i, c) { const a = set.cam[i], r = c[4], da = r - a[1], dc = r - c[1], k = da / dc; return { k, x: (set.focal * (a[0] - c[0])) / dc, y: (set.focal * (c[2] - a[2])) / dc + c[3] - a[3] * k }; }

  // ---- loading: some hands work outward from this very spot, the others make a coarse pass over the whole climb and then fill the gaps ----
  async function load(gen) {
    const count = files.length, level = (i) => i % 16 === 0 ? 16 : i % 8 === 0 ? 8 : i % 4 === 0 ? 4 : i % 2 === 0 ? 2 : 1, left = new Set(files.keys()), coarse = new Set([...left].filter((i) => level(i) >= 8 || i === count - 1));
    const next = (near) => { let pick, best = Infinity; const here = indexAt(goal); if (near) { for (const i of left) { const d = (i - here) * heading, c = d < 0 ? -d * 2 : d; if (c < best) { best = c; pick = i; } } } else if (coarse.size) { for (const i of coarse) { const c = Math.abs(i - here) - level(i) * 1e3; if (c < best) { best = c; pick = i; } } } else { for (const i of left) { const d = (i - here) * heading, c = -level(i) * 1e4 + (d < 0 ? count - d : d); if (c < best) { best = c; pick = i; } } } left.delete(pick); coarse.delete(pick); return pick; };
    const worker = async (_, hand) => {
      for (let i = next(hand < 4); i !== undefined; i = next(hand < 4)) {
        for (let tries = 0; tries < 3 && gen === generation && !files[i]; tries++) { try { const r = await fetch(`${set.dir}/${String(i).padStart(4, '0')}.webp`); if (r.ok) files[i] = await r.blob(); } catch { await new Promise((r) => setTimeout(r, 600 * (tries + 1))); } }
        if (gen !== generation) return; dirty = true; stage.dataset.loaded = files.reduce((n, f) => n + !!f, 0);
      }
    };
    await Promise.all(Array.from({ length: 10 }, worker));
  }
  const nearest = (i, has) => { for (let d = 0; d < files.length; d++) { if (has(i - d)) return i - d; if (has(i + d)) return i + d; } return -1; };
  let cost = 14;
  async function decode(want) {
    const i = nearest(clamp(Math.round(want), 0, files.length - 1), (k) => files[k]); if (i < 0 || bitmaps.has(i) || decoding.has(i) || decoding.size >= LANES) return;
    const gen = generation, t0 = performance.now(); decoding.add(i);
    try {
      const b = await createImageBitmap(files[i]); if (gen !== generation) return b.close();
      cost += (Math.min(120, performance.now() - t0) - cost) * 0.15; bitmaps.set(i, b); dirty = true;
      const here = indexAt(u), limit = set.keep;
      while (bitmaps.size > limit) { let far = -1, d = -1; for (const k of bitmaps.keys()) { const x = (k - here) * heading, y = x < 0 ? -x * 2 : x; if (k !== drawn && k !== 0 && k !== files.length - 1 && y > d) { d = y; far = k; } } bitmaps.get(far).close(); bitmaps.delete(far); }
    } catch { if (gen === generation) files[i] = null; } finally { if (gen === generation) decoding.delete(i); }
  }

  // ---- motion: a critically damped spring follows the scroll, so nothing starts or stops with a knock ----
  let u = 0, goal = 0, speed = 0, push = 0, refresh = 16.7, drawn = -1, heading = 1, clock = performance.now();
  function step(from, to, v, dt) {
    const reach = FASTEST * SMOOTH, d = clamp(from - to, -reach, reach), goal_ = from - d, w = 2 / SMOOTH, x = w * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), t = (v + w * d) * dt, next = goal_ + (d + t) * k;
    return (to > from) === (next > to) ? [to, 0] : [next, (v - w * t) * k];
  }
  function ahead() {               // the pictures the coming refreshes will need, as far ahead as decoding takes; the first and last, the widest views, are always in hand
    for (const k of [0, files.length - 1]) if (files[k] && !bitmaps.has(k) && decoding.size < 2) decode(k);
    const here = indexAt(u), pace = Math.max(1, Math.ceil(cost / LANES / refresh)); let x = u, v = speed; decode(here);
    for (let n = 1; n <= 16; n++) { [x, v] = step(x, clamp(goal + push * refresh * n * 0.97 ** n, 0, end), v, refresh / 1000); if (n >= Math.min(8, Math.floor(cost / refresh)) && n % pace === 0) decode(indexAt(clamp(x, 0, end))); }
    if (Math.abs(speed) < 0.6) for (let n = 1; n <= 3; n++) { decode(here + n * heading); decode(here - n * heading); }
  }
  function paint() {
    const p = indexAt(u), c = camera(p); let i = nearest(Math.round(p), (k) => bitmaps.has(k));
    if (i < 0 || Math.abs(set.q[i] - u) > 0.7) { if (drawn < 0) stage.classList.toggle('is-midway', u > 0.6); return; }     // never stand in with another floor's picture
    // stay on the picture in hand until the next one is clearly nearer
    if (drawn >= 0 && bitmaps.has(drawn) && Math.abs(drawn - p) < 0.62 && Math.abs(i - p) > 0.38) i = drawn;
    const full = Math.max(vw, vh * set.aspect), tall = full / set.aspect, top = mix(set.crop ? 0.5 : 0.95, set.crop ? 0 : 0.5, clamp(c[3] / set.lift, 0, 1)), ox = vw / 2, oy = tall / 2 - (tall - vh) * top;
    const place = (k) => { const s = slide(k, c), W = full * film.over * s.k, H = tall * film.over * s.k, x = ox + s.x * full, y = oy + s.y * full; return { k, s, W, H, x: x - W / 2, y: y - H / 2, bare: Math.max(x - W / 2, vw - x - W / 2, y - H / 2, vh - y - H / 2) }; };
    const put = (o) => ctx.drawImage(bitmaps.get(o.k), o.x * dpr, o.y * dpr, o.W * dpr, o.H * dpr), main = place(i), s = main.s; ctx.imageSmoothingQuality = 'high';
    if (main.bare > 0) {               // the picture stops short of an edge: what lies there is on a neighbour, slid to the same place
      const others = [...bitmaps.keys()].filter((k) => k !== i).sort((a, b) => Math.abs(a - p) - Math.abs(b - p)).map(place), whole = others.find((o) => o.bare <= 0);
      if (whole) put(whole); else { const f = full * film.over * 1.06, g = tall * film.over * 1.06; ctx.drawImage(bitmaps.get(i), (ox - f / 2) * dpr, (oy - g / 2) * dpr, f * dpr, g * dpr); others.slice(0, 2).reverse().forEach(put); }
    }
    put(main);
    drawn = i; stage.classList.add('is-painted'); canvas.dataset.picture = i;
    letter(i, s, full, ox, oy);
  }
  /** Words cut into a floor are placed on the picture, then slid with it, so they stay on the masonry to the pixel. */
  function letter(i, s, full, ox, oy) {
    const a = set.cam[i], d = film.cut - a[1], f = set.focal, m = (f * full) / d * s.k, room = (f * full) / (film.cut - set.near);
    for (const w of words) {
      if (w.z !== undefined) {
        const py = ((-f * (w.z - a[2])) / d + a[3]) * s.k + s.y, y = oy + py * full, seen = u > w.from && u < w.to && y > -m * 1.2 && y < vh + m * 0.2;
        if (seen !== w.seen) { w.seen = seen; w.el.classList.toggle('is-off', !seen); }
        if (seen) { const margin = Math.max(20, vw * 0.055), X = set.rooms[w.id] + ((margin - vw / 2) / room), px = ((f * (X - a[0])) / d) * s.k + s.x; w.el.style.transform = `translate3d(${Math.max(margin * 0.75, ox + px * full)}px,${y}px,0) scale(${m / room})`; }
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
    if (dirty) { dirty = false; ahead(); paint(); if (Math.abs(u - told) > 0.004) { told = u; listeners.forEach((fn) => fn(u)); } }
    if (awake) requestAnimationFrame(tick);
  }
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !awake) { awake = true; clock = performance.now(); requestAnimationFrame(tick); } else if (!e.isIntersecting) awake = false; }, { rootMargin: '20%' }).observe(root);
  new ResizeObserver(measure).observe(stage); measure(); read(); u = goal;
  return {
    film, onChange(fn) { listeners.push(fn); fn(u); },
    /** Scroll to a place in the climb, given in screens. */
    go(q) { const top = root.getBoundingClientRect().top + scrollY; scrollTo({ top: top + (q / end) * (root.offsetHeight - vh), behavior: 'smooth' }); },
  };
}
