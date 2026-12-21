import { limit } from '../core/flight.js';
// @ts-check
import './home.css';
import { app, btn, esc, ib, muted, tone } from './common.js';
import { icon } from './pixels.js';
import { host } from './horizon.js';
const sign = [...'Bataktro']
  .map(
    (letter, i) =>
      `<span style="--angle:${[-12, -6, 3, -2, -7, 2, 6, 11][i]}deg;--lift:${[12, 5, -2, -6, -5, -3, 3, 10][i]}%">${letter}</span>`,
  )
  .join('');
import { build } from '../core/destem.js';

export function entrance(profile, run, table) {
  const room = sessionStorage.getItem('bataktro.lastRoom');
  const stage = {
    cache: 'Swap',
    claim: 'Bonus Trick',
    trait: 'Perk',
    bank: 'Vault',
    shop: 'Shop',
    portal: 'Portal',
    play: 'Play',
    bid: 'Bid',
  }[run?.phase];
  const item = (go, label, hint) => btn(go, `<span>${label}</span><small>${hint}</small>`, 'menu');
  const profileButton = btn(
    'profile',
    `<span style="color:${profile.color}">${icon('user')}</span><b>${esc(profile.name)}</b>`,
    'identity',
  );
  app.innerHTML = `<button class="stage" type="button" aria-label="Catch a firefly">${host}</button>
 <header>${profileButton}${ib('sound', muted ? 'mute' : 'sound', muted ? 'Enable sound' : 'Mute sound')}</header>
 <section class="splash">
   <h1 aria-label="Bataktro">${sign}</h1>
   <nav aria-label="Main menu">
     ${item('batak', 'Batak', table ? 'Deal ' + (table.step + 1) + '/4' : '4 × 12')}
     ${item('solo', run ? 'Continue' : 'Solo Run', run ? (run.flight ? (run.flight.letter ? 'Rematch' : 'Dawn') + ' · ' + Math.min(limit(run), run.step + (run.phase === 'portal' ? 2 : 1)) + '/' + limit(run) : run.endless ? 'Endless ' + Math.max(1, run.step - 17) : stage + ' · ' + (run.step + (run.phase === 'portal' ? 2 : 1)) + '/18') : 'Dawn Run')}
     ${item('masa', 'Multiplayer', /^[A-Z]{4}$/.test(room || '') ? 'Rejoin · ' + room : '2–6<span class="players-word"> players</span>')}
     ${item('deck', 'My deck', build(profile.changes).cards.length + ' cards')}
   </nav>
   ${btn('help', icon('book') + 'How to play', 'text guide')}
 </section>`;
  const stageArt = app.querySelector('.house');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stageButton = app.querySelector('.stage');
  stageButton.addEventListener('click', () => {
    if (stageArt.classList.contains('catching')) return;
    stageArt.classList.add('catching');
    tone(185, 0.09);
    setTimeout(() => {
      if (stageArt.isConnected) tone(92, 0.14);
    }, 245);
    setTimeout(() => stageArt.classList.remove('catching'), 1180);
  });
  if (!still) {
    const look = (e) => {
      if (!stageArt.isConnected) {
        app.onpointermove = null;
        return;
      }
      const box = stageArt.getBoundingClientRect();
      const x = e.clientX - box.left - box.width / 2,
        y = e.clientY - box.top - box.height * 0.32;
      const dist = Math.max(70, Math.hypot(x, y));
      app.style.setProperty('--gx', (2.25 * x) / dist + 'px');
      app.style.setProperty('--gy', (1.7 * y) / dist + 'px');
    };
    app.onpointermove = look;
  }
  const nav = app.querySelector('nav');
  const buttons = Array.from(nav.querySelectorAll('button'));
  const highlight = (button) => buttons.forEach((b) => b.classList.toggle('lit', b === button));
  highlight(buttons[0]);
  for (const b of buttons) {
    b.onpointerenter = () => highlight(b);
    b.onfocus = () => highlight(b);
  }
  nav.onpointerleave = () => highlight(buttons.find((b) => b === document.activeElement) ?? buttons[0]);
}
// Enter and the arrow keys work directly on the title screen, even before the first click.
document.addEventListener('keydown', (e) => {
  if (
    !app.classList.contains('home') ||
    document.querySelector('dialog[open]') ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey
  )
    return;
  const items = Array.from(app.querySelectorAll('button')).filter((b) => b.matches('nav button, .guide'));
  const active = items.findIndex((b) => b === document.activeElement);
  if (e.key === 'Enter' && document.activeElement === document.body && !e.repeat) {
    e.preventDefault();
    items.find((b) => b.classList.contains('lit'))?.click();
  } else if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault();
    const step = e.key === 'ArrowUp' ? -1 : 1;
    const index = active < 0 ? items.findIndex((b) => b.classList.contains('lit')) : active;
    const next = (Math.max(index, 0) + step + items.length) % items.length;
    items[next].focus();
    tone(294 + next * 37, 0.04);
  }
});
