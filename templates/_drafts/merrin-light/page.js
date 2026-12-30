import { startClimb } from './climb.js?v=3';

const $ = (s) => document.querySelector(s), climb = $('.climb'), body = document.body;
const player = await startClimb(climb).catch(() => null);

if (player) {
  // A small tower at the side: its windows light as you pass them, and each one takes you to its floor.
  const nav = $('.tower'), { floors } = player.film;
  nav.innerHTML = floors.map((f) => `<button type="button"><span>${f.label}</span><i></i></button>`).join('');
  const windows = [...nav.children]; windows.forEach((b, i) => b.addEventListener('click', () => player.go(floors[i].at)));
  nav.hidden = false;
  player.onChange((u) => {
    windows.forEach((b, i) => b.toggleAttribute('data-lit', u > floors[i].at - 0.5));
    body.dataset.at = u < 0.5 ? 'start' : 'inside';
  });
  if (new URLSearchParams(location.search).has('timing')) import('./timing.js?v=3').then((t) => t.show(player));
} else climb.classList.remove('is-live');

// Asking for dates
const RATE = 640, from = $('#from'), nights = $('#nights'), sum = $('#sum');
const tell = () => { sum.textContent = `${nights.value} nights for two, $${(nights.value * RATE).toLocaleString('en-US')} with the boat.`; };
nights.addEventListener('change', tell); tell();
const today = new Date(); from.min = new Date(today - today.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
$('#ask').addEventListener('submit', (e) => { e.preventDefault(); $('#said').textContent = 'This is a design concept, so nothing was sent.'; });
