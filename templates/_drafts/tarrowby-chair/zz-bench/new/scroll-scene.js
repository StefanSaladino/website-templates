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
  const starts = []; spots.forEach((f, i) => { if (Number.isInteger(f)) starts.push(i); });
  // Two ways to say where the film is: in steps, as scene.json does, and in pictures. Pictures are spaced by movement,
  // so easing and pacing in pictures keeps the visible speed even.
  const toPicture = (f) => { const i = Math.min(last - 1, Math.floor(f)); return starts[i] + (f - i) * (starts[i + 1] - starts[i]); };
  const toStep = (u) => { const i = Math.min(count - 2, Math.floor(u)); return spots[i] + (u - i) * (spots[i + 1] - spots[i]); };
  const listeners = [];

  // ---- scroll position to frame, and back ----
  const total = chapters.reduce((s, c) => s + c.scroll, 0) + scene.hold;
  let at = 0;
  const legs = chapters.map((c) => { const a = at / total; at += c.scroll; return { a, b: at / total, from: c.from, to: c.to }; });
  const EVEN = 0.6;                       // 0 follows the film's own timing within a chapter, 1 spreads its movement evenly over the scroll
  const within = (l, t) => { const mix = (a, b, k) => a + (b - a) * k; return mix(toPicture(mix(l.from, l.to, t)), mix(toPicture(l.from), toPicture(l.to), t), EVEN); };
  const filmAt = (p) => { const l = legs.find((x) => p < x.b); return l ? within(l, (p - l.a) / (l.b - l.a)) : count - 1; };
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
  const LIMIT = 28, LANES = 4;            // pictures kept decoded (phones close tabs that hold more), and decoded at once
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
        let best = Infinity; const here = plan.at(-1) ?? u;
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
        if (files[i]) { ready++; if (Math.abs(i - u) < 24) dirty = true; stage.dataset.loaded = ready; }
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
      bitmaps.set(i, b); if (Math.abs(i - u) < 8) dirty = true;
      if (bitmaps.size > LIMIT) { const here = Math.round(u); let far = -1, d = -1; for (const k of bitmaps.keys()) { const x = (k - here) * heading, y = x < 0 ? -x * 2 : x; if (k !== drawn && y > d) { d = y; far = k; } } bitmaps.get(far).close(); bitmaps.delete(far); }
    } catch { if (gen === generation) files[i] = null; } finally { if (gen === generation) decoding.delete(i); }
  }
  const nearest = (i, has) => { for (let d = 0; d < count; d++) { if (has(i - d)) return i - d; if (has(i + d)) return i + d; } return -1; };

  const nearestFile = (i) => files[i] ? i : nearest(i, (k) => files[k]);

  // ---- draw ----
  // u is the film position in pictures, shown is the same place in steps, plan is where u will be at the coming screen refreshes.
  let u = 0, goal = 0, speed = 0, push = 0, refresh = 16.7, plan = [], shown = 0, drawn = -1, heading = 1, overlay = null, under = null, overlayMix = 0, clock = performance.now();
  const SMOOTH = 0.13;                    // seconds the film trails the finger
  const FASTEST = 270;                    // pictures a second; a hard flick plays out over a few more refreshes instead of leaping
  /** One refresh of a critically damped spring: it follows the scroll without sudden starts, stops or overshoot. */
  function ease1(from, to, v, dt) {
    const reach = FASTEST * (1 + ((to - from) / 70) ** 2) * SMOOTH, d = clamp(from - to, -reach, reach), end = from - d;
    const w = 2 / SMOOTH, x = w * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), t = (v + w * d) * dt;
    const next = end + (d + t) * k;
    return (to > from) === (next > to) ? [to, 0] : [next, (v - w * t) * k];
  }
  function look() {
    plan = []; let x = u, v = speed;
    for (let n = 1; n <= 14; n++) { [x, v] = ease1(x, clamp(goal + push * refresh * n * 0.97 ** n, 0, count - 1), v, refresh / 1000); plan.push(clamp(x, 0, count - 1)); }
  }
  function paint() {
    const f = Math.round(u), step = Math.abs(plan[3] - u) / 4, moving = step > 0.05;
    // Decode the very pictures the coming refreshes will show, starting with the first one that can still be ready in time.
    // On a device that cannot decode one per refresh, plan for every second or third refresh.
    const pace = Math.max(1, Math.ceil((cost / LANES / refresh) * 1.05)), slack = Math.floor((step * pace) / 3);
    window.__st?.push(pace);
    const covered = (i) => { for (let d = 0; d <= slack; d++) for (const k of [i - d, i + d]) if (bitmaps.has(k) || decoding.has(k)) return true; return false; };
    if (step < 1.5 || !bitmaps.size) decode(nearestFile(f));
    if (moving) for (let n = Math.min(8, Math.floor(cost / refresh)); n < plan.length; n += pace) { const i = nearestFile(Math.round(plan[n])); if (!covered(i)) decode(i); }
    if (step < 1) for (let n = 1; n <= 4; n++) { decode(clamp(f + n * heading, 0, count - 1)); if (n < 3) decode(clamp(f - n * heading, 0, count - 1)); }
    let use = nearest(f, (k) => bitmaps.has(k)); if (use < 0) return;
    // A picture that arrives late must not pull the film back a step.
    if (drawn >= 0 && bitmaps.has(drawn) && moving && (use - drawn) * heading < 0 && Math.abs(drawn - u) < 12) use = drawn;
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
    listeners.forEach((fn) => fn({ frame: shown, chapter: Math.max(0, now), progress: progressOf(u) }));
  }
  function progressOf(x) {                // the scroll position that shows picture x, as a share of the whole film
    const l = legs.find((k) => x <= toPicture(k.to)) ?? legs[legs.length - 1]; let a = 0, b = 1;
    for (let n = 0; n < 14; n++) { const m = (a + b) / 2; if (within(l, m) < x) a = m; else b = m; }
    return clamp((l.a + (l.b - l.a) * b) / legs[legs.length - 1].b, 0, 1);
  }
  function read() {
    const r = root.getBoundingClientRect(); goal = clamp(filmAt(clamp(-r.top / Math.max(1, r.height - vh), 0, 1)), 0, count - 1);
  }
  let awake = false;
  function tick(now) {
    const dt = clamp(now - clock, 1, 64), was = goal; clock = now; read();
    if (dt < 40) refresh += (dt - refresh) * 0.1;
    push += ((goal - was) / dt - push) * 0.35;
    if (Math.abs(goal - u) > 0.02 || Math.abs(speed) > 1) { [u, speed] = ease1(u, goal, speed, dt / 1000); u = clamp(u, 0, count - 1); if (Math.abs(speed) > 1) heading = speed > 0 ? 1 : -1; dirty = true; } else if (u !== goal) { u = goal; speed = 0; dirty = true; }
    shown = toStep(u);
    if (dirty || (drawn !== Math.round(u) && files[Math.round(u)])) { dirty = false; look(); paint(); captions(); }
    if (awake) requestAnimationFrame(tick);
  }
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !awake) { awake = true; clock = performance.now(); requestAnimationFrame(tick); } else if (!e.isIntersecting) awake = false; }, { rootMargin: '20%' }).observe(root);
  new ResizeObserver(measure).observe(stage);
  measure(); read(); u = goal; shown = toStep(u); captions();

  return {
    scene,
    onChange(fn) { listeners.push(fn); captions(); fn({ frame: shown, chapter: 0, progress: progressOf(u) }); },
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
