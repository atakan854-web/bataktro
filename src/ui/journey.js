// @ts-check
import { call, canEscape } from '../core/escape.js';
import { destination, chapterNames, firePay, dawnDuel, openingLine, tells, tell } from '../core/voyage.js';
import { caught, markedName, pin, pinKey } from '../core/rivalry.js';
import {
  huntOffer,
  challengeOffer,
  picks,
  options,
  inDuel,
  bossAt,
  bosses,
  targetAt,
  stages,
  deckOf,
  defend,
  mustBid,
  minimum,
} from '../core/run.js';
import { btn, top, fmt, card, dialog, esc, suit, suitNames, tone } from './common.js';
import { gate, company, dawn } from './world.js';
import { keeper } from './keepers.js';
import { lostMemory, mapEnding, relic, farewell, voice } from '../core/fables.js';
import { HANDS } from '../core/evaluate.js';
import { styles } from '../core/career.js';
export const nightNo = (step) => (step >= 18 ? 'Endless ' + (step - 17) : 'Gate ' + (step + 1) + '/18');
export const rays = (n) =>
  `<span class="rays" aria-label="${Math.min(6, Math.floor(n / 3))} of 6 rays">${Array.from({ length: 6 }, (_, i) => `<i class="${n >= 3 * i + 3 ? 'lit' : n >= 3 * i ? 'now' : ''}"></i>`).join('')}</span>`;
export function goalText(r, step = r.step) {
  if (r.flight && !inDuel(r)) return '';
  if (r.round.escape && step === r.step) return r.round.escape.name;
  if (r.round.hunt && step === r.step) return 'Hunt · ' + caught(r.round).length + '/3 caught';
  if (inDuel(r) && step === r.step) {
    const seat = r.round.rival.seat;
    return (
      'Beat ' +
      destination(r.flight ? r.round.stop : step).names[seat] +
      ' ' +
      r.round.taken[0] +
      '–' +
      r.round.taken[seat] +
      ' · Ties lose'
    );
  }
  const item = relic(step);
  if (r.flareAt === step) return 'Fire path · +' + firePay(step) + ' ¤ if bid holds or defending';
  if (!item) return '';
  const found = r.round.keepsake;
  return found
    ? item.name + ' ✓ · ' + HANDS[found.id].name + (defend(r.round) ? ' +1 on clear' : ' +1 if bid met')
    : item.name + ' · ' + item.goal;
}
export function rayPrize(r) {
  const n = Math.min(6, Math.floor(r.cleared / 3));
  if (r.endless) return '<h1>Another dawn</h1>';
  const last = r.round.history?.findLast((t) => !t.winner);
  const key = last?.table.find((t) => !t.seat)?.card;
  return `<div class="dawn"><div class="skyline">${dawn(n)}${key ? `<div class="ray-card">${card(key)}</div>` : ''}</div>
 <h2>${n === 6 ? 'Morning returns' : 'Ray ' + n + ' of 6 recovered'}</h2><p>${destination(r.step).ending}</p></div>`;
}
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
     return `<div class="line leg ${step === k ? 'here' : ''}"><span>${k + 1} · ${destination(k).place}</span><b>${k < r.cleared ? '✓' : k === r.step && r.round.escape ? r.round.escape.name : fmt(targetAt(r, k))} ${b ? '♛' : ''}</b></div>`;
   })
   .join('')}
 ${[1, 2, 3].map((seat) => `<div class="line scout">${keeper(step, seat)}<b>${d.names[seat]}</b><span>${openingLine(step, seat)}<br><b>${tells[tell(step, seat)][0]}</b> · ${tells[tell(step, seat)][1]}</span></div>`).join('')}
 <p>${bosses[bossAt(r, chapter + 2)][0]} · Win at least two tricks at the third gate. ${bosses[bossAt(r, chapter + 2)][1]}</p>
 <p>Win more tricks than the opening bidder and clear the gate to earn a seal. Spend three seals to order a Joker at its usual price or lift a binding bid.</p>
 <small>${styles[r.style][0]} · Tier ${r.tier} · ${esc(r.seed)}</small>${r.phase === 'bid' ? btn('quit', 'End run', 'text wide') : ''}</div>`,
  );
}
export function portal(r) {
  const step = r.step + 1,
    d = destination(step),
    b = bossAt(r, step);
  const item = relic(step);
  const offer = challengeOffer(r),
    hunt = huntOffer(r);
  const plan = canEscape(r);
  const escape = r.round.escape;
  const haul = Math.min(picks(r), options(r).length);
  const duel = r.duels?.[r.step];
  const who = duel ? destination(r.step).names[duel.rival] : '';
  const recap = duel
    ? duel.you > duel.them
      ? `You beat ${who} ${duel.you}–${duel.them}.`
      : duel.you < duel.them
        ? `${who} wins ${duel.them}–${duel.you}.${r.step ? ' You slip past.' : ''}`
        : `You and ${who} tie ${duel.you}–${duel.them}.`
    : '';
  const lost = r.step === 0 ? mapEnding(duel) : lostMemory(r);
  const result =
    r.boss && duel
      ? [farewell(r.step, duel.rival), lost].filter(Boolean).join(' ')
      : lost || destination(r.step).ending;
  return `${top('The stolen sunrise', 'returnShop')}
 <section class="crossing${r.boss ? ' liberated' : ''}">
 <div class="threshold">
 ${gate(step)}${r.boss ? '<div class="sunbeam" aria-hidden="true"><i></i></div>' : ''}${company(step)}
 </div>
 <div class="fork">
 ${btn('atlas', rays(r.cleared) + '<span>' + nightNo(step) + ' ↗</span>', 'text route-link')}
 ${escape ? `<p class="getaway">${escape.name} · ${escape.exact ? 'Key stolen' : escape.glass ? 'Last trick' : escape.hits + '/' + escape.pattern.length} ✓ · +${r.reward.total} ¤${r.reward.trailLevel ? ' · ' + HANDS[r.reward.trailLevel].name + ' ↑' : ''}</p>${r.reward.trophy ? btn('trophy', 'Keep one upgrade now ↗', 'text gold') : ''}` : ''}
 <p class="epilogue">${recap} ${result || destination(r.step).ending}</p>
 <h1>${d.place}</h1>
 <b class="gold">${b ? '♛ ' + bosses[b][0] : stages[step % 3]} · ${chapterNames[d.chapter]}</b>
 <p>${step === 17 ? 'Beat the opener in suns. One per trick, three for the last.' : b ? 'Win at least 2 tricks. ' + bosses[b][1] : d.story}</p>
 <div class="paths">
 ${plan?.glass ? btn('escape', '<strong>' + plan.name + ' · ' + plan.pattern.length + ' tricks</strong><span>' + (plan.exact ? 'Open hands. Take exactly one trick.' : 'See all hands. Set trump. Take the last trick.') + '<br>' + fmt(targetAt(r, step, false)) + ' points for +5 ¤ & best combo ↑</span>', 'goldbtn escape-path') : plan ? btn('escape', '<strong>' + plan.name + ' · ' + plan.pattern.length + ' tricks</strong><span>' + [...plan.pattern].map(call).join(' → ') + ' · Match ' + plan.need + ' to escape<br>Perfect · +5 ¤ & best combo ↑' + (step >= 3 && (r.trophies || 0) < 2 ? ' · +1 Vault pick' : '') + '</span>', 'goldbtn escape-path') : ''}
 ${btn('next', '<strong>' + (item ? 'Carry the ' + item.name.toLowerCase() : 'Take the path') + '</strong><span>' + fmt(targetAt(r, step, false)) + ' points' + (step === 1 && r.broken ? ' · Raise ' + (r.echo ? 3 : 2) + '+ / Pass ' + (r.echo ? 2 : 1) + '+ tricks' : '') + (item ? ' · ' + item.goal + '<br>Clear & meet your bid or defend · +1 level' : '') + '</span>', plan ? '' : 'goldbtn')}
 ${btn('flare', '<strong>Brave the fire</strong><span>' + fmt(targetAt(r, step, true)) + ' points' + (step === 1 ? (r.broken ? ' · Raise 3+ / Pass 2+ tricks' : ' · 2+ tricks') : '') + ' · +' + firePay(step) + ' ¤ · Defend or meet bid' + (step === 17 ? ' · +1 Vault pick' : '') + '</span>', 'fire')}
 ${offer ? btn('showdown', '<strong>Showdown · +1 Vault pick</strong><span>' + fmt(offer.target) + ' points · Beat ' + d.names[offer.seat] + ' on tricks. Meet your bid or pass.</span>', 'showdown') : ''}
 ${hunt ? btn('hunt', '<strong>Hunt all three · ' + hunt.cost + ' ¤</strong><span>' + fmt(hunt.target) + (r.daily || r.dev ? ' points · +1 combo level per capture' : ' points · Steal a pin and a combo level per capture') + '</span>', 'showdown', r.money < hunt.cost) : ''}
 </div>
 <div class="portal-nav">${btn('returnShop', '← Shop · ' + r.money + ' ¤', 'text')}${haul && r.cleared >= 3 && !r.endless ? btn('quit', 'End run · Vault · ' + haul + (haul === 1 ? ' pick' : ' picks'), 'text gold') : ''}${btn('home', 'Save & exit', 'text')}</div>
 </div></section>`;
}
export async function passThrough(fire = false, selector = '.threshold') {
  const art = document.querySelector(selector);
  if (!art || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ring = art.querySelector('.sun-gate');
  const box = ring.getBoundingClientRect();
  const dx = innerWidth / 2 - box.left - box.width / 2,
    dy = innerHeight / 2 - box.top - box.height / 2;
  art.parentElement.classList.add('passing');
  const beam = art.querySelector('.sunbeam');
  if (beam) ring.append(beam);
  art.parentElement.classList.toggle('burning', fire);
  ring.insertAdjacentHTML(
    'beforeend',
    '<div class="wake">' +
      Array.from(
        { length: 24 },
        (_, i) => '<i style="--angle:' + i * 15 + 'deg;--delay:' + ((i * 71) % 187) + 'ms"></i>',
      ).join('') +
      '</div>',
  );
  tone(fire ? 196 : 330, 0.22);
  const chord = setTimeout(() => tone(fire ? 294 : 659, 0.24), 193);
  const third = setTimeout(() => tone(fire ? 392 : 988, 0.2), 407);
  await ring
    .animate(
      [
        { transform: 'none' },
        { transform: 'translate(' + dx * 0.08 + 'px,' + dy * 0.08 + 'px) scale(.94)', offset: 0.18 },
        {
          transform: `translate(${dx}px, ${dy}px) scale(${(Math.hypot(innerWidth, innerHeight) * 1.4) / box.width})`,
        },
      ],
      { duration: 760, easing: 'cubic-bezier(.55,.05,.7,.8)', fill: 'forwards' },
    )
    .finished.catch(() => {});
  clearTimeout(chord);
  clearTimeout(third);
  // Keep moving through the landscape as the next table comes into focus.
  const veil = document.createElement('div');
  veil.className = 'arrival' + (fire ? ' ember' : '');
  veil.setAttribute('aria-hidden', 'true');
  // Continue the same camera framing. Wipe instead of cross-fading two horizons.
  const view = ring.querySelector('.vista');
  const scene = view.getBoundingClientRect();
  const image = /** @type {SVGElement} */ (view.querySelector('svg').cloneNode(true));
  Object.assign(image.style, {
    position: 'absolute',
    width: scene.width + 'px',
    height: scene.height + 'px',
    left: scene.left + 'px',
    top: scene.top + 'px',
    rotate: fire ? '12deg' : '0deg',
  });
  veil.append(image);
  document.body.append(veil);
  veil
    .animate([{ clipPath: 'circle(105vmax at 50% 50%)' }, { clipPath: 'circle(0 at 50% 50%)' }], {
      duration: 410,
      easing: 'ease-out',
      fill: 'forwards',
    })
    .finished.then(
      () => veil.remove(),
      () => veil.remove(),
    );
}
export function meet(r, seat) {
  if (![1, 2, 3].includes(seat)) return;
  const step = r.flight ? r.round.stop : r.step + Number(r.phase === 'portal');
  const d = destination(step),
    move = tell(step, seat);
  const prize = pin(pinKey(step, seat));
  return dialog(
    d.names[seat] + (d.index === 5 && seat === 1 ? " the Golden Beagle" : ""),
    `<div class="meet-keeper">${keeper(step, seat)}
 <blockquote>“${voice(step, seat)}”</blockquote>
 <b>${openingLine(step, seat)}</b>
 <p><strong>${tells[move][0]}</strong> · ${tells[move][1]}</p>
 ${step === (r.round.stop ?? r.step) ? `<p>You ${r.round.taken[0]} – ${r.round.taken[seat]} ${d.names[seat]}${r.round.rival?.seat === seat ? ' · Rival for the seal' : ''}</p>` : ''}
 ${r.daily || step >= 18 ? '' : '<p><b>Pin · ' + prize.title + '</b><br>' + prize.desc + ' Beat ' + d.names[seat] + ' as opening bidder to earn it for your next run.</p>'}
 ${btn('atlas', 'Map & rivals', 'wide')}</div>`,
  );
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
 ${
   s.escape?.glass
     ? `<p>${s.escape.story} Tap Trump before leading to change suit. Gold cards are trump. A star is a Mirror. Score ${fmt(s.target)} and escape to gain 5 extra coins and a level for your best combo. The winner of each trick leads the next one.</p>`
     : s.escape
       ? `<p>${s.escape.story}</p><p>Win means take the trick. Lose means let any rival win. Follow the trail from left to right. Switch trades the two numbered goals once. Undo until you play. Match ${s.escape.need} for a safe escape. A perfect escape pays 5 extra coins and upgrades your best combo here.</p><p>Score ${fmt(s.score)} · Up to 5 extra coins from combos. You lead with your strongest suit as trump.</p>`
       : `<p>${left ? fmt(left) + ' points to target.' : 'Score target reached.'} ${minimum(r) > 1 ? 'Win at least ' + minimum(r) + ' tricks.' : ''} ${r.boss ? bosses[r.boss][1] : ''} ${mustBid(r) && !defend(s) ? 'Your bid is binding. Miss it and the gate stays shut.' : ''}</p>
 <p class="gold">${goalText(r)}${!s.hunt && !inDuel(r) && relic(r.step) && r.flareAt !== r.step ? ' · Clear with a successful bid or play defense to level that combo once.' : ''}</p>
 ${s.hunt ? '<p>' + s.marks.map((m) => d.names[m.seat] + ' · ' + markedName(m) + ' · ' + (m.claimed === null ? 'In play' : m.claimed === 0 ? HANDS[m.combo].name + ' +1' : d.names[m.claimed] + ' won')).join('<br>') + '</p><p>Clear on defense or meet your bid to keep these levels.</p>' : ''}
 ${s.mark ? '<p>' + d.names[s.mark.seat] + ' will lead ' + markedName(s.mark) + ' if still held, or use it to take the lead. Win that trick for +3 ¤ if you clear on defense or meet your bid' + (r.boss === 'sessiz' ? '.' : ' and one extra swap this deal.') + '</p>' : ''}
 ${dawnDuel(r) ? '<p>Beat ' + dawnDuel(r).name + ' in suns. Each trick is worth one sun except the last, worth three. A tie loses the gate.</p>' : ''}
 ${stats}<p>${defend(s) ? 'Win 1 ¤ per trick and 3 ¤ more if the bidder falls short.' : 'Meet your bid to earn coins. A missed bid costs ' + r.bid + ' ¤.'}</p>`
 }
 <p>◆ ${r.seals ?? 0} seals · You ${s.taken[0]} – ${s.taken[s.rival?.seat] ?? 0} ${d.names[s.rival?.seat] ?? 'Rival'}. Beat the rival on tricks to earn a seal.</p>
 <p>Shadow · ${s.burned ? 'Spent' : s.shadowUsed ? (s.escape || !r.step ? 'Used' : 'Burn at ' + fmt(2 * s.target) + ' points') : 'Ready'} · Once free per deal with one legal card, spend it as a Mirror. Copy the leader or open as a trump ace.</p>
 <p>${styles[r.style][0]} · ${styles[r.style][1]}</p>
 ${btn('atlas', 'Map & rivals', 'wide')}${btn('runDeck', 'Deck · ' + deckOf(r).cards.length, 'text wide')}</div>`,
  );
}
