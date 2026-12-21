// @ts-check
import { SUITS, sortCards, hasSuit } from '../core/cards.js';
import { gate } from './world.js';
import { horizon, crown } from './horizon.js';
import { swapSelection } from '../core/swap.js';
import { swapView } from './swap.js';
import { names } from '../core/run.js';
import { face, sadFrog } from './players.js';
import { btn, card, suit, top, suitNames, dialog, winReason } from './common.js';

export const sealed = (label = '') =>
  `<div class="sealed" aria-label="Four hidden cards">${'<span class="cache-back" aria-hidden="true"></span>'.repeat(4)}${label ? '<small>' + label + '</small>' : ''}</div>`;
export const mirrorRule = (cards) =>
  cards.some((c) => c.mirror)
    ? '<p class="mirror-rule">✦ Mirror Joker copies the leader. Lead it as the trump Ace.</p>'
    : '';
const signed = (n) => (n > 0 ? '+' + n : String(n));
const matchTitle = (r) => 'Batak · Deal ' + (r.step + 1) + '/4';
export function buryScreen(r) {
  const s = r.round;
  const selected = swapSelection(s);
  const { take, give, kept, ids, prompt, hint, row } = swapView(s, selected);
  const counts = SUITS.map((k) => kept.filter((c) => hasSuit(c, k)).length);
  const done = ids && s.koz;
  const stable = s.swapIds || s.koz || s.buryIds ? 'no-anim' : '';
  return `${top(s.auction?.passed.length === 4 ? 'All passed · You take 4' : 'Bid · ' + r.bid + ' of ' + s.hand.length, 'pause')}<section class="bury-table">
 <h1>Swap up to 4 cards</h1>
 <div class="cache-label"><span>Table · Private</span><span class="take-label">Take ${take}</span></div>
 <div class="cache-pool fresh ${stable}">${row(true)}</div>
 <div class="cache-label"><span>Your hand</span><span class="give-label">Give ${give}</span></div>
 <div class="cache-pool ${s.hand.length === 8 ? 'short' : ''}">${row(false)}</div>
 ${mirrorRule([...s.hand, ...s.cache])}
 <p role="status">${hint}</p>
 <div class="cache-label"><span>Trump suit</span><span>Hand preview · ${kept.length}</span></div>
 <div class="trump-choice">${SUITS.map((k, i) => btn('trump:' + k, suit(k) + suitNames[k] + ' <small>' + counts[i] + '</small>', s.koz === k ? 'goldbtn' : '', false, suitNames[k] + ' · ' + counts[i] + ' left')).join('')}</div>
 ${btn('bury', done ? prompt + ' & lead · ' + suitNames[s.koz] : ids ? 'Choose trump' : prompt, 'wide goldbtn', !done)}
 </section>`;
}
export function classicBid(r) {
  const s = r.round,
    a = s.auction;
  const offered = Array.from({ length: 12 - a.high }, (_, i) => i + a.high + 1);
  const row = names
    .map((_, i) => {
      const seat = (r.step + 1 + i) % 4,
        name = names[seat];
      const action = a.log.findLast((o) => o.seat === seat);
      return `<div class="${action && !action.n ? 'fold' : a.seat === seat ? 'high' : !seat ? 'you' : ''}">${a.seat === seat ? crown : ''}${face(seat)}<span>${name}</span><b>${action ? action.n || 'Pass' : !seat ? 'Bid' : '…'}</b></div>`;
    })
    .join('');
  return `${top(matchTitle(r), 'pause')}<section class="batak-deal">
 <div class="bid-scene"><h1>${a.seat < 0 ? 'Open the bidding' : names[a.seat] + ' bids ' + a.high}</h1>
 <div class="docks">${horizon(r.step)}<div class="bid-window" aria-hidden="true">${gate(0)}${face(a.seat < 0 ? 0 : a.seat)}</div>${sealed()}<div class="bid-seats">${row}</div></div>
 <p>Win to swap up to four cards, pick trump and lead.</p></div>
 <div class="bid-hand">
 <div class="cache-label"><span>Your hand · 12 cards</span>${btn('tableScores', 'You · ' + signed(r.points[0]) + ' ↗', 'text gold', false, 'Scores')}</div>
 <div class="table-fan">${sortCards(s.hand, 'suit').map(card).join('')}</div>
 ${mirrorRule(s.hand)}
 <p class="wager-line"><b>Raise to lead</b> <span id="wager">Win ${offered[0]}+ tricks or lose ${offered[0] * 10}</span></p>
 <div class="choices">${offered.map((n, i) => btn('bid:' + n, '<strong>' + n + '</strong><small>−' + n * 10 + '</small>', i ? '' : 'goldbtn', false, 'Bid ' + n)).join('')}</div>
 ${btn('bid:0', 'Pass · +10 per trick', 'wide')}</div>
 ${
   a.log.length
     ? `<small>${a.log
         .slice(-4)
         .map((o) => names[o.seat] + ' ' + (o.n || (o.seat ? 'passes' : 'pass')))
         .join(' → ')}</small>`
     : '<small>If everyone passes, you must take 4.</small>'
 }
 </section>`;
}
function scores(r) {
  return names
    .map(
      (name, i) =>
        `<div class="round-score ${r.results.at(-1)?.delta[i] < 0 ? 'negative' : ''} ${i === 0 ? 'me' : ''} ${r.points[i] === Math.max(...r.points) ? 'first' : ''}">${face(i)}<span>${name}</span><span>${r.results.at(-1)?.taken[i] ?? '–'}</span><span>${signed(r.results.at(-1)?.delta[i] ?? 0)}</span><strong class="${r.points[i] < 0 ? 'debt' : ''}">${signed(r.points[i])}</strong></div>`,
    )
    .join('');
}
export function showScores(r) {
  dialog(
    'Batak scores',
    `<div class="batak-deal"><small>Last deal · Tricks / Points / Total</small>${scores(r)}${r.results.map((row, i) => '<small>Deal ' + (i + 1) + ' · ' + names[row.contract] + ' bid ' + row.bid + ' · ' + row.delta.map(signed).join(' / ') + '</small>').join('')}</div>`,
  );
}
export function classicResult(r) {
  const s = r.round,
    done = r.results.length === 4;
  const hit = s.taken[s.contract] >= s.promise;
  const winners = names.filter((_, i) => r.points[i] === Math.max(...r.points));
  const title = done
    ? winners.length > 1
      ? 'Draw'
      : winners[0] + ' won the match'
    : s.contract
      ? hit
        ? names[s.contract] + ' made the bid'
        : 'Bid broken!'
      : hit
        ? 'You made it!'
        : 'Bid missed';
  const best = r.points.indexOf(Math.max(...r.points));
  const delta = r.results.at(-1).delta;
  const hero = done ? best : delta.indexOf(Math.max(...delta));
  const mood = done
    ? winners.length > 1
      ? 'draw'
      : best === 0
        ? 'victory'
        : 'loss'
    : !s.contract && !hit
      ? 'loss'
      : !s.contract || !hit
        ? 'victory'
        : 'neutral';
  return `${top(matchTitle(r))}<section class="batak-deal result-deal ${mood}">
 <div class="podium">${horizon(r.step)}${done && winners.length > 1 ? names.map((_, i) => (winners.includes(names[i]) ? face(i) : '')).join('') : mood === 'loss' && !done ? sadFrog : face(hero)}${done ? crown : ''}</div>
 <h1>${title}</h1>
 <p>${names[s.contract]} bid ${s.promise} and took ${s.taken[s.contract]} · ${suitNames[s.koz]} trump</p>
 <div class="round-score legend"><span></span><span>Player</span><span>Tricks</span><span>Points</span><span>Total</span></div>${scores(r)}
 ${btn('history', 'Review 12 tricks ↗', 'text gold')}
 ${btn(done ? 'newTable' : 'deal', done ? 'Play again' : 'Deal next hand', 'goldbtn wide')}
 ${btn('home', 'Main menu', 'text')}</section>`;
}
export function classicHistory(r) {
  const s = r.round;
  dialog(
    'Trick history',
    `<p>Trump ${suit(s.koz)} · ${names[s.contract]} bid ${s.promise}</p>${
      s.history
        .map(
          ({ winner, table }, i) =>
            `<div class="trick-log"><b>Trick ${i + 1} · ${names[winner]} won</b><div style="grid-template-columns:repeat(4,1fr)">${table.map((t) => `<span class="${winner === t.seat ? 'gold' : ''}">${names[t.seat]}${card(t.card)}</span>`).join('')}</div><small>${winReason(table, winner, s.koz)}</small></div>`,
        )
        .reverse()
        .join('') || '<p>Win the bid to lead. The winner of each trick starts the next one.</p>'
    }${btn('tableScores', 'Match scores', 'wide')}`,
  );
}
export function classicGuide(menu = false) {
  dialog(
    'Batak',
    `${menu ? btn('lesson:0', 'Play a practice trick', 'goldbtn wide') + btn('guide:solo', 'Solo Run & Multiplayer rules', 'text gold wide') : ''}<h3>Win the most points over four deals</h3>
 <p>Each player gets 12 cards. Raise the bid or pass. Passing is final for this deal. If everyone passes, the opening seat takes a bid of 4.</p>
 <p>Only the highest bidder sees the 4 hidden cards. Take up to 4 from the table and give back as many from your hand. You can keep your hand unchanged. Choose trump and lead. Play one card per seat, in order. The winner starts the next trick.</p>
 <h3>Match or raise</h3><p>Match the leading rank or play a higher card in the opening suit if possible. The last match wins. Otherwise follow suit. Out of that suit, play trump and overtrump if possible. Out of both, play anything.</p>
 <p>Trump beats every other suit. You cannot open a trick with trump until someone plays one, unless you have only trumps left.</p>
 <h3>Mirror Joker</h3><p>One random card is replaced by the Joker. It can be in a hand or the hidden four. It copies the current winner, even a trump. When led it becomes the Ace of trump.</p>
 <h3>Scoring</h3><p>Each trick is worth 10. If the bidder takes fewer tricks than promised they lose 10 times their bid instead. Defenders keep all their points.</p>`,
  );
}
