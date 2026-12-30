import { startScene } from './scroll-scene.js';

const $ = (s) => document.querySelector(s);
const PRICE = 1150;
const stage = $('.stage'), film = $('.film'), rule = $('.rule'), finish = $('#finish');
const player = await startScene(stage).catch(() => null);

if (player) {
  // A joiner's rule along the bottom: shows how far through the build you are, and jumps to a step.
  const { chapters, frames } = player.scene;
  rule.innerHTML = '<i class="edge"></i>' + chapters.map(() => '<button type="button"><span></span></button>').join('');
  const steps = [...rule.querySelectorAll('button')];
  const all = chapters.reduce((s, c) => s + c.scroll, 0);
  steps.forEach((b, i) => { b.querySelector('span').textContent = chapters[i].label; b.setAttribute('aria-label', chapters[i].label); b.style.flexGrow = chapters[i].scroll / all; b.addEventListener('click', () => player.go(i)); });
  rule.hidden = false;
  let now = -1;
  player.onChange(({ frame, chapter, progress }) => {
    rule.style.setProperty('--at', progress);
    if (chapter !== now) { now = chapter; steps.forEach((b, i) => (i === chapter ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'))); }
    const end = frame > frames - 14;
    if (finish.hidden === end) finish.hidden = !end;
  });
} else {
  film.classList.remove('is-live');
  finish.hidden = false;
  finish.querySelector('fieldset').hidden = true;
}

// One finish, chosen in either place.
function choose(value) {
  for (const r of document.querySelectorAll('input[type=radio]')) r.checked = r.value === value;
  player?.finish(value === 'natural' ? null : `stills/${value}.webp`);
}
document.addEventListener('change', (e) => { if (e.target.type === 'radio') choose(e.target.value); });

const count = $('#count'), sum = $('#sum');
const amount = () => Math.min(99, Math.max(1, parseInt(count.value, 10) || 1));
const total = () => { sum.textContent = `$${(amount() * PRICE).toLocaleString('en-US')}`; };
count.addEventListener('input', total);
count.addEventListener('change', () => { count.value = amount(); total(); });
$('.count').addEventListener('click', (e) => { const s = e.target.dataset?.step; if (s) { count.value = Math.min(99, Math.max(1, amount() + Number(s))); total(); } });
$('#order-form').addEventListener('submit', (e) => { e.preventDefault(); $('#said').textContent = 'This is a design concept, so nothing was ordered or sent.'; });

// Clear over the film; after it, the bar takes the ground of the section it is over so nothing scrolls through the words.
const grounds = new Map([[film, player ? 'clear' : 'red'], [$('.weave'), 'red'], [$('.order'), 'ash'], [$('footer'), 'bark']]);
const bar = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) document.body.dataset.bar = grounds.get(e.target); }, { rootMargin: '-32px 0px -95% 0px' });
grounds.forEach((_, section) => bar.observe(section));
