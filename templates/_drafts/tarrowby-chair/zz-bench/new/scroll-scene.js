/**
 * Scroll-controlled film. Draws a numbered image sequence on a canvas, choosing the frame from the page's scroll position.
 * Everything that changes from one site to the next lives in scene.json.
 *
 * Without JavaScript, or with reduced motion, this file does nothing and the chapters read as an ordinary illustrated page.
 */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);

export async function startScene(stage, url = 'scene.json') {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const scene = await (await fetch(url)).json();
  const root = stage.closest('[data-scene]');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const chapters = scene.chapters.map((c, i) => ({ ...c, el: root.querySelector(`#${c.id}`), to: scene.chapters[i + 1]?.from ?? scene.frames - 1 }));
  const last = scene.frames - 1;

  // ---- pictures: the film is numbered in steps, and a step can hold several pictures where things move fast ----
  const spots = [];                       // film position of every picture
  for (let i = 0; i < last; i++) { const n = Number(scene.between?.[i] ?? 1); for (let k = 0; k < n; k++) spots.push(i + k / n); }
  spots.push(last);
  const count = spots.length;
  const pictureAt = (f) => {              // the picture nearest to a film position
    let a = 0, b = count - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (spots[m] <= f) a = m; else b = m; }
    return f - spots[a] <= spots[b] - f ? a : b;
  };
  const listeners = [];

  // ---- scroll position to frame, and back ----
  const total = chapters.reduce((s, c) => s + c.scroll, 0) + scene.hold;
  let at = 0;
  const legs = chapters.map((c) => { const a = at / total; at += c.scroll; return { a, b: at / total, from: c.from, to: c.to }; });
  const frameAt = (p) => {
    const l = legs.find((x) => p < x.b);
    return l ? l.from + (l.to - l.from) * ((p - l.a) / (l.b - l.a)) : last;
  };
  root.style.setProperty('--screens', total + 1);
  root.classList.add('is-live');

  // ---- size ----
  const probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;visibility:hidden;width:0;height:100svh';
  stage.append(probe);
  let vw = 0, vh = 0, sh = 0, dpr = 1, wide = true, set = null, dirty = true;
  function measure() {
    // The stage is as tall as the largest phone viewport, so hiding the address bar does not resize the canvas.
    // Tall layouts are placed by the smallest viewport instead, so nothing sits under that bar.
    const w = stage.clientWidth, h = stage.clientHeight;
    sh = probe.clientHeight || h;
    wide = w / h > 1.12;
    const next = wide || w * devicePixelRatio > 1500 ? scene.wide : scene.tall;
    // Never paint more pixels than the frames hold.
    dpr = Math.min(devicePixelRatio || 1, 2, Math.max(1, (next.size * 1.3) / base(w, h)));
    if (w !== vw || h !== vh || canvas.width !== Math.round(w * dpr)) {
      vw = w; vh = h;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    if (next !== set) { set = next; openSet(); }
    dirty = true;
  }
  const base = (w, h) => scene.fit === 'cover' ? Math.max(w, h) : wide ? Math.min(h * 0.94, w * 0.7) : Math.min(w, sh * 0.58);
  function camera(f) {
    const k = scene.camera[wide ? 'wide' : 'tall'];
    let i = k.findIndex((r) => r[0] > f); if (i < 0) return k[k.length - 1].slice(1); if (i === 0) return k[0].slice(1);
    const a = k[i - 1], b = k[i], t = ease((f - a[0]) / (b[0] - a[0]));
    return [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * t);
  }

  // ---- loading: a coarse pass over the whole film first, then the gaps, nearest pictures first ----
  let files = [], ready = 0, generation = 0;
  const bitmaps = new Map(), decoding = new Set();
  const LIMIT = 28, LANES = 4, STRIDES = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16];            // pictures kept decoded (phones close tabs that hold more), and decoded at once
  let cost = 14;                          // milliseconds one decode takes on this device, measured as we go
  function openSet() {
    generation++; files = new Array(count).fill(null); ready = 0;
    for (const b of bitmaps.values()) b.close?.(); bitmaps.clear(); decoding.clear();
    load(generation);
  }
  async function load(gen) {
    const level = (i) => i % 24 === 0 ? 24 : i % 8 === 0 ? 8 : i % 4 === 0 ? 4 : i % 2 === 0 ? 2 : 1;
    const left = new Set(files.keys()); left.delete(count - 1);
    const coarse = [...left].filter((i) => level(i) >= 8).sort((a, b) => level(b) - level(a) || a - b); coarse.splice(12, 0, count - 1); left.add(count - 1);
    const next = () => {
      let pick = coarse.shift();
      if (pick === undefined) {
        let best = Infinity; const here = pictureAt(ahead(250));
        for (const i of left) { const d = (i - here) * heading, c = -level(i) * 1e4 + (d < 0 ? count - d : d); if (c < best) { best = c; pick = i; } }
      }
      left.delete(pick); return pick;
    };
    const worker = async () => {
      for (let i = next(); i !== undefined; i = next()) {
        for (let tries = 0; tries < 3 && gen === generation && !files[i]; tries++) {
          try { const r = await fetch(`${set.dir}/${String(i).padStart(4, '0')}.webp`); if (r.ok) files[i] = await r.blob(); } catch { await new Promise((r) => setTimeout(r, 600 * (tries + 1))); }
        }
        if (gen !== generation) return;
        if (files[i]) { ready++; if (Math.abs(spots[i] - shown) < 12) dirty = true; stage.dataset.loaded = ready; }
      }
    };
    await Promise.all(Array.from({ length: 10 }, worker));
  }
  async function decode(i) {
    if (bitmaps.has(i) || decoding.has(i) || !files[i] || decoding.size >= LANES) return;
    const gen = generation, t0 = performance.now(); decoding.add(i);
    try {
      const b = await createImageBitmap(files[i]);
      if (gen !== generation) return b.close();
      cost += (Math.min(120, performance.now() - t0) - cost) * 0.15;
      bitmaps.set(i, b); if (Math.abs(spots[i] - shown) < 3) dirty = true;
      if (bitmaps.size > LIMIT) { const here = pictureAt(shown); let far = -1, d = -1; for (const k of bitmaps.keys()) { const x = (k - here) * heading, y = x < 0 ? -x * 2 : x; if (k !== drawn && y > d) { d = y; far = k; } } bitmaps.get(far).close(); bitmaps.delete(far); }
    } catch { if (gen === generation) files[i] = null; } finally { if (gen === generation) decoding.delete(i); }
  }
  const nearest = (i, has) => { for (let d = 0; d < count; d++) { if (has(i - d)) return i - d; if (has(i + d)) return i + d; } return -1; };

  const nearestFile = (i) => files[i] ? i : nearest(i, (k) => files[k]);

  // ---- draw ----
  let shown = 0, target = 0, drawn = -1, heading = 1, overlay = null, under = null, overlayMix = 0, clock = performance.now(), gap = 0, speed = 0, stride = 1;
  /** Where the film will be some milliseconds from now, if the reader keeps going. */
  const ahead = (ms) => { const k = 1 - Math.exp(-ms / 95); return clamp(shown + gap * k + speed * (ms - 95 * k), 0, last); };
  function paint() {
    const f = pictureAt(shown), want = nearest(f, (k) => files[k]);
    // Decode what will be on screen by the time the decode is done. When the scroll outruns this device,
    // take every second, third or fourth picture and so on, because even steps look smoother than uneven ones.
    const span = cost + 60, rate = Math.abs(pictureAt(ahead(span)) - f) / span, need = rate * Math.max(12, (cost / LANES) * 1.05);
    if (need > stride || need * 1.4 < stride) stride = STRIDES.find((s) => s >= need) ?? STRIDES.at(-1);
    window.__st?.push(stride);
    const fast = rate * cost > 2; if (want >= 0 && (!fast || !bitmaps.size)) decode(want);
    const start = fast ? pictureAt(ahead(cost * 0.8)) : f, grid = (heading > 0 ? Math.ceil : Math.floor)(start / stride) * stride;
    for (let n = 0; n < 7; n++) { const i = grid + n * heading * stride; if (i >= 0 && i < count) decode(nearestFile(i)); }
    if (stride === 1) for (let n = 1; n < 3; n++) decode(clamp(f - n * heading, 0, count - 1));
    let use = nearest(f, (k) => bitmaps.has(k)); if (use < 0) return;
    // A picture that arrives late must not pull the film back a step.
    if (drawn >= 0 && bitmaps.has(drawn) && (use - drawn) * heading < 0 && Math.abs(spots[drawn] - shown) < 1.5 && Math.abs(gap) > 0.02) use = drawn;
    let [cx, cy, zoom] = camera(shown);
    if (!wide && sh < 600) { zoom *= 0.9; cy += 0.04; }     // short phones: leave the words their room
    const s = base(vw, vh) * zoom * dpr, x = cx * vw * dpr - s / 2, y = cy * (wide ? vh : sh) * dpr - s / 2;
    ctx.fillStyle = scene.background; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    const img = bitmaps.get(use), ar = img.width / img.height, w = ar > 1 ? s * ar : s, h = ar > 1 ? s : s / ar;
    if (scene.fit === 'cover') { const k = Math.max(canvas.width / img.width, canvas.height / img.height) * zoom, W = img.width * k, H = img.height * k; ctx.drawImage(img, (canvas.width - W) * cx, (canvas.height - H) * cy, W, H); }
    else ctx.drawImage(img, x - (w - s) / 2, y - (h - s) / 2, w, h);
    const near = clamp((shown - last + 6) / 5, 0, 1);
    for (const [still, mix] of [[under, 1], [overlay, overlayMix]]) if (still && near) { ctx.globalAlpha = near * mix; ctx.drawImage(still, x, y, s, s); ctx.globalAlpha = 1; }
    if (scene.fit !== 'cover') seams(x, y, s);
    drawn = use; canvas.dataset.frame = spots[use]; stage.classList.add('is-painted');
  }
  /** Compression shifts the ground by a shade or two, so melt the picture's outline into the page. */
  function seams(x, y, s) {
    const d = s * 0.014, clear = `${scene.background}00`;
    for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[x, 0, x + d, 0, x, y, d, s], [x + s, 0, x + s - d, 0, x + s - d, y, d, s], [0, y, 0, y + d, x, y, s, d], [0, y + s, 0, y + s - d, x, y + s - d, s, d]]) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, scene.background); g.addColorStop(1, clear); ctx.fillStyle = g; ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
    }
  }
  function captions() {
    chapters.forEach((c, i) => {
      const inn = i === 0 ? 1 : clamp((shown - c.from + 1) / 6, 0, 1), out = i === chapters.length - 1 ? 1 : clamp((c.to - 1 - shown) / 5, 0, 1);
      const v = ease(Math.min(inn, out)); if (c.v === v) return; c.v = v;
      c.el.style.opacity = v; c.el.style.transform = `translateY(${(inn < 1 ? 1 - inn : out - 1) * 26}px)`; c.el.classList.toggle('is-off', v < 0.4);
    });
    const now = chapters.findLastIndex((c) => shown >= c.from - 0.5);
    listeners.forEach((fn) => fn({ frame: shown, chapter: Math.max(0, now), progress: progressOf(shown) }));
  }
  const progressOf = (f) => { const i = legs.findIndex((l) => f <= l.to); const l = legs[i < 0 ? legs.length - 1 : i]; return clamp((l.a + (l.b - l.a) * clamp((f - l.from) / (l.to - l.from || 1), 0, 1)) / legs[legs.length - 1].b, 0, 1); };
  function read() {
    const r = root.getBoundingClientRect(); target = clamp(frameAt(clamp(-r.top / Math.max(1, r.height - vh), 0, 1)), 0, last);
  }
  let awake = false;
  function tick(now) {
    const dt = clamp(now - clock, 1, 64), was = target; clock = now; read();
    speed += ((target - was) / dt - speed) * 0.35; gap = target - shown;
    if (Math.abs(gap) > 0.02) { heading = gap > 0 ? 1 : -1; shown += gap * (1 - Math.exp(-dt / 95)); dirty = true; } else if (gap) { shown = target; gap = 0; dirty = true; }
    if (dirty || (drawn !== pictureAt(shown) && files[pictureAt(shown)])) { dirty = false; paint(); captions(); }
    if (awake) requestAnimationFrame(tick);
  }
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !awake) { awake = true; clock = performance.now(); requestAnimationFrame(tick); } else if (!e.isIntersecting) awake = false; }, { rootMargin: '20%' }).observe(root);
  new ResizeObserver(measure).observe(stage);
  measure(); read(); shown = target; captions();

  return {
    scene,
    onChange(fn) { listeners.push(fn); captions(); fn({ frame: shown, chapter: 0, progress: progressOf(shown) }); },
    /** Scroll to a chapter, landing where its action is under way. */
    go(i) {
      const l = legs[i], f = i === 0 ? 0 : i === legs.length - 1 ? 1.2 : 0.45, p = l.a + (l.b - l.a) * f, top = root.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + p * (root.offsetHeight - vh), behavior: 'smooth' });
    },
    /** Cross-fade the closing frame to another still, for example a different finish. No argument returns to the film's own frame. */
    async finish(src) {
      const r = await fetch(src || `${set.dir}/${String(count - 1).padStart(4, '0')}.webp`), next = await createImageBitmap(await r.blob());
      if (overlay) under = overlay;
      overlay = next; overlayMix = 0;
      const t0 = performance.now();
      (function fade(t) { if (overlay !== next) return; overlayMix = ease(clamp((t - t0) / 420, 0, 1)); dirty = true; if (overlayMix < 1) requestAnimationFrame(fade); })(t0);
    },
  };
}
