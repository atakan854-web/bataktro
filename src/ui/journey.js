// @ts-check
import { destination, chapterNames, gatePay, tactics, tactic } from '../core/voyage.js';
import { bossAt, bosses, targetAt, stages, deckOf, defend } from '../core/run.js';
import { btn, top, fmt, dialog, esc, suit, suitNames, tone } from './common.js';
import { gate, company } from './world.js';
import { keeper } from './keepers.js';
import { styles } from '../core/career.js';
export const nightNo = (step) => (step >= 18 ? 'Endless ' + (step - 17) : 'Gate ' + (step + 1) + '/18');
export const rays = (n) =>
  `<span class="rays" aria-label="${Math.min(6, Math.floor(n / 3))} of 6 rays">${Array.from({ length: 6 }, (_, i) => `<i class="${n >= 3 * i + 3 ? 'lit' : n >= 3 * i ? 'now' : ''}"></i>`).join('')}</span>`;
export function road(r) {
  const step = r.phase === 'portal' ? r.step + 1 : r.step;
  const d = destination(step);
  const chapter = step - (step % 3);
  return dialog(
    'The stolen sunrise',
    `<div class="atlas">
 <div class="line">${rays(r.cleared)}<b>${nightNo(step)}</b></div>
 <h2>${chapterNames[d.chapter]}</h2>
 <p>${d.story}</p>
 ${[0, 1, 2]
   .map((i) => {
     const k = chapter + i,
       b = bossAt(r, k);
     return `<div class="line leg ${step === k ? 'here' : ''}"><span>${k + 1} · ${destination(k).place}</span><b>${k < r.cleared ? '✓' : fmt(targetAt(r, k))} ${b ? '♛' : ''}</b></div>`;
   })
   .join('')}
 ${[1, 2, 3].map((seat) => `<div class="line scout">${keeper(step, seat)}<b>${d.names[seat]}</b><span>${tactics[tactic(step, seat)]}</span></div>`).join('')}
 <p>${bosses[bossAt(r, chapter + 2)][0]} · Win at least two tricks at the third gate. ${bosses[bossAt(r, chapter + 2)][1]}</p>
 <p>Win more tricks than the opening bidder and clear the gate to earn a seal. Three seals pay for a shop reroll.</p>
 <small>${styles[r.style][0]} · Tier ${r.tier} · ${esc(r.seed)}</small>${r.phase === 'bid' ? btn('quit', 'End run', 'text wide') : ''}</div>`,
  );
}
export function portal(r) {
  const step = r.step + 1,
    d = destination(step),
    b = bossAt(r, step);
  return `${top('The stolen sunrise', 'returnShop')}
 <section class="crossing">
 <div class="threshold">
 ${gate(step)}${company(step)}
 </div>
 <div class="fork">
 ${btn('atlas', rays(r.cleared) + '<span>' + nightNo(step) + ' ↗</span>', 'text route-link')}
 <p class="epilogue">${destination(r.step).ending}</p>
 <h1>${d.place}</h1>
 <b class="gold">${b ? '♛ ' + bosses[b][0] : stages[step % 3]} · ${chapterNames[d.chapter]}</b>
 <p>${b ? 'Win at least 2 tricks. ' + bosses[b][1] : d.story}</p>
 <div class="paths">
 ${btn('next', '<strong>Take the path</strong><span>' + fmt(targetAt(r, step, false)) + ' points</span>', 'goldbtn')}
 ${btn('flare', '<strong>Brave the fire</strong><span>' + fmt(targetAt(r, step, true)) + ' points · +' + gatePay + ' ¤ on clear</span>', 'fire')}
 </div>
 <div class="portal-nav">${btn('returnShop', '← Shop · ' + r.money + ' ¤', 'text')}${btn('home', 'Save & exit', 'text')}</div>
 </div></section>`;
}
export async function passThrough() {
  const art = document.querySelector('.threshold');
  if (!art || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ring = art.querySelector('.sun-gate');
  const box = ring.getBoundingClientRect();
  const dx = innerWidth / 2 - box.left - box.width / 2,
    dy = innerHeight / 2 - box.top - box.height / 2;
  art.parentElement.classList.add('passing');
  tone(330, 0.22);
  const chord = setTimeout(() => tone(659, 0.24), 193);
  await ring
    .animate(
      [
        { transform: 'none' },
        {
          transform: `translate(${dx}px, ${dy}px) scale(${(Math.hypot(innerWidth, innerHeight) * 1.4) / box.width})`,
        },
      ],
      { duration: 620, easing: 'cubic-bezier(.55,.05,.7,.8)', fill: 'forwards' },
    )
    .finished.catch(() => {});
  clearTimeout(chord);
}
export function journal(r) {
  const s = r.round;
  const left = Math.max(0, s.target - s.score);
  const d = destination(r.step);
  const stats =
    s.contract < 0
      ? ''
      : `<div class="line scout">${keeper(r.step, Math.max(0, s.contract))}<b>${d.names[s.contract]} · ${s.taken[s.contract]}/${s.promise} tricks</b><span>${suit(s.koz)} ${suitNames[s.koz]}</span></div>`;
  return dialog(
    d.place,
    `<div class="atlas"><b>${nightNo(r.step)} · ${r.money} ¤ · ${s.discardsLeft} swaps</b>
 <p>${left ? fmt(left) + ' points to open the portal.' : 'Score target reached.'} ${r.boss ? 'Win at least two tricks. ' + bosses[r.boss][1] : ''}</p>
 ${stats}<p>${defend(s) ? 'Win 1 ¤ per trick and 3 ¤ more if the bidder falls short.' : 'Meet your bid to earn coins. A missed bid costs ' + r.bid + ' ¤.'}</p>
 <p>◆ ${r.seals ?? 0} seals · You ${s.taken[0]} – ${s.taken[s.rival?.seat] ?? 0} ${d.names[s.rival?.seat] ?? 'Rival'}. Beat the opening bidder on tricks to earn a seal.</p>
 <p>${styles[r.style][0]} · ${styles[r.style][1]}</p>
 ${btn('atlas', 'Map & rivals', 'wide')}${btn('runDeck', 'Deck · ' + deckOf(r).cards.length, 'text wide')}</div>`,
  );
}
