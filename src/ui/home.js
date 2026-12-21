// @ts-check
import './home.css';
import { app, btn, esc, ib, muted, tone } from './common.js';
import { icon, menuArt, sign, pip } from './pixels.js';
import { build } from '../core/destem.js';

export function entrance(profile, run) {
  const room = sessionStorage.getItem('bataktro.lastRoom');
  const stage = { bank: 'Kasa', shop: 'Dükkân', play: 'Oyun', bid: 'İhale' }[run?.phase];
  const item = (go, label, hint) =>
    btn(go, `${menuArt(go)}<span>${label}</span><small>${hint}</small>${icon('arrow')}`, 'menu');
  const profileButton = btn(
    'profile',
    `<span style="color:${profile.color}">${icon('user')}</span><b>${esc(profile.name)}</b>`,
    'identity',
  );
  app.innerHTML = `<div class="stage" aria-hidden="true"><i class="steam"></i><i class="spark"></i><i class="spark ring"></i></div>
 <header>${profileButton}${ib('sound', muted ? 'mute' : 'sound', muted ? 'Sesi aç' : 'Sesi kapat')}</header>
 <section class="splash">
   <h1 aria-label="Bataktro">${sign}</h1>
   <div class="ornament" aria-hidden="true">${['S', 'H', 'C', 'D'].map(pip).join('')}</div>
   <nav aria-label="Ana menü">
     ${item('solo', run ? 'Devam et' : 'Yalnız', run ? stage + ' · ' + (run.step + 1) + '/18' : 'Tek oyuncu')}
     ${item('masa', 'Masa', /^[A-Z]{4}$/.test(room || '') ? 'Dön · ' + room : '2–6 oyuncu')}
     ${item('deck', 'Destem', build(profile.changes).cards.length + ' kart')}
   </nav>
   ${btn('help', icon('book') + 'Nasıl oynanır?', 'text guide')}
 </section>`;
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
