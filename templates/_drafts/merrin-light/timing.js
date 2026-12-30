// Only with ?timing in the address: shows on the page itself how evenly it runs on this device. Nothing is stored or sent.
export function show({ count }) {
  const box = document.createElement('pre'), late = []; let n = 0, longest = 0, hand = 0, draw = 0; const began = performance.now();
  box.style.cssText = 'position:fixed;left:0;bottom:0;z-index:9;margin:0;padding:8px 10px;max-width:100vw;background:#000c;color:#fff;font:12px/1.35 ui-monospace,Menlo,monospace;pointer-events:none;white-space:pre'; document.body.append(box);
  const say = () => { box.textContent = `refreshes ${n}  late ${late.length}  longest ${longest.toFixed(0)} ms\nhand ${hand.toFixed(1)}  draw ${draw.toFixed(1)} ms at most\npictures ${count.loaded}\n` + late.slice(-6).map((l) => `${l.at.toFixed(1)}s ${l.dt.toFixed(0)} ms  hand ${l.hand.toFixed(0)}  draw ${l.draw.toFixed(0)}  wait ${l.waiting}  floor ${l.u.toFixed(1)}`).join('\n'); };
  let was = null; count.log = (e) => { n++; hand = Math.max(hand, e.hand); draw = Math.max(draw, e.draw); if (was && e.dt > 28 && e.now - was.now < 1000) { longest = Math.max(longest, e.now - was.now); late.push({ ...e, dt: e.now - was.now, hand: was.hand, draw: was.draw, at: (performance.now() - began) / 1000 }); } was = e; };
  setInterval(say, 400);
}
