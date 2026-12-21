// @ts-check
import { SUITS, sortCards, hasSuit, rankLabel } from '../core/cards.js';
import { names } from '../core/run.js';
import { face } from './players.js';
import { btn, card, suit, top, suitNames, dialog, winReason } from './common.js';

export const sealed = (label = '') =>
  `<div class="sealed" aria-label="Four hidden cards">${'<span class="cache-back" aria-hidden="true"></span>'.repeat(4)}${label ? '<small>' + label + '</small>' : ''}</div>`;
export const mirrorRule = (cards) =>
  cards.some((c) => c.mirror)
    ? '<p class="mirror-rule">✦ Mirror Joker copies the leader. Lead it as the trump Ace.</p>'
    : '';
const label = (c) => (c.mirror ? 'Mirror Joker' : rankLabel(c.rank) + ' of ' + suitNames[c.suit]);
const signed = (n) => (n > 0 ? '+' + n : String(n));
const matchTitle = (r) => 'Batak · Deal ' + (r.step + 1) + '/4';
export function buryScreen(r) {
  const s = r.round,
    selected = s.buryIds,
    all = [...s.hand, ...s.cache];
  const kept = all.filter((c) => !selected.includes(c.id));
  const group = (
    cards,
    fresh,
  ) => `<div class="cache-pool ${fresh ? 'fresh' : s.hand.length === 8 ? 'short' : ''} ${selected.length || s.koz ? 'no-anim' : ''}">
 ${cards
   .map((c, i) => {
     const cut = selected.includes(c.id);
     return `<button data-go="buryCard:${c.id}" aria-pressed="${cut}" aria-label="${cut ? 'Keep' : 'Bury'} ${label(c)}" style="--i:${i}" class="bury-card ${cut ? 'cut' : s.koz && hasSuit(c, s.koz) ? 'favored' : ''}">${card(c)}</button>`;
   })
   .join('')}</div>`;
  const counts = SUITS.map((k) => kept.filter((c) => hasSuit(c, k)).length);
  const done = selected.length === 4 && s.koz;
  return `${top(s.auction?.passed.length === 4 ? 'All passed · You take 4' : 'Your bid · ' + r.bid + ' of ' + s.hand.length, 'pause')}<section class="bury-table">
 <h1>${selected.length < 4 ? 'Bury four cards' : s.koz ? 'Ready to lead' : 'Choose trump'}</h1>
 <div class="cache-label"><span class="gold">Your four hidden cards</span><span>Only you see them</span></div>
 ${group(s.cache, true)}
 <div class="cache-label"><span>Your hand</span><span>${selected.length} / 4 marked</span></div>
 ${group(sortCards(s.hand, 'suit'), false)}
 ${mirrorRule(all)}
 <p>${selected.length < 4 ? 'Tap any four cards above to bury them. Tap again to keep.' : 'You keep ' + s.hand.length + ' cards. Win at least ' + r.bid + ' tricks.'}</p>
 <div class="cache-label"><span>Trump suit</span><span>Cards left in hand</span></div>
 <div class="trump-choice">${SUITS.map((k, i) => btn('trump:' + k, suit(k) + suitNames[k] + ' <small>' + counts[i] + '</small>', s.koz === k ? 'goldbtn' : '', false, suitNames[k] + ' · ' + counts[i] + ' left')).join('')}</div>
 ${btn('bury', done ? 'Bury 4 & lead · ' + suitNames[s.koz] : selected.length < 4 ? 'Choose ' + (4 - selected.length) + ' more' : 'Choose trump', 'wide goldbtn', !done)}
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
      return `<div class="${action && !action.n ? 'fold' : ''}">${face(seat)}<span>${name}</span><b>${action ? action.n || 'Pass' : !seat ? 'Bid' : '…'}</b></div>`;
    })
    .join('');
  return `${top(matchTitle(r), 'pause')}<section class="batak-deal">
 <h1>${a.seat < 0 ? 'Open the bidding' : names[a.seat] + ' bids ' + a.high}</h1>
 <div class="bid-seats">${row}</div>
 ${sealed()}
 <p>Win the bid to see these four. Bury any four, choose trump and lead.</p>
 <div class="cache-label"><span>Your hand · 12 tricks</span>${btn('tableScores', 'Scores ↗', 'text gold')}</div>
 <div class="table-fan">${sortCards(s.hand, 'suit').map(card).join('')}</div>
 ${mirrorRule(s.hand)}
 <p>Each win earns 10. Miss a bid of ${offered[0]} and lose ${offered[0] * 10}.</p>
 <div class="choices">${offered.map((n, i) => btn('bid:' + n, n, i ? '' : 'goldbtn', false, 'Bid ' + n)).join('')}</div>
 ${btn('bid:0', 'Pass · +10 per trick', 'wide')}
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
        `<div class="round-score">${face(i)}<span>${name}</span><span>${r.results.at(-1)?.taken[i] ?? '–'}</span><span>${signed(r.results.at(-1)?.delta[i] ?? 0)}</span><strong>${signed(r.points[i])}</strong></div>`,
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
  return `${top(matchTitle(r))}<section class="batak-deal">
 <h1>${title}</h1>
 <p>${names[s.contract]} bid ${s.promise} and took ${s.taken[s.contract]} · ${suitNames[s.koz]} trump</p>
 <small>Tricks / Points / Total</small>${scores(r)}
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
 <p>Only the highest bidder sees the 4 hidden cards. Bury any 4 of your 16, choose trump and lead. Play one card per seat, in order. The winner starts the next trick.</p>
 <h3>Match or raise</h3><p>Match the leading rank or play a higher card in the opening suit if possible. The last match wins. Otherwise follow suit. Out of that suit, play trump and overtrump if possible. Out of both, play anything.</p>
 <p>Trump beats every other suit. You cannot open a trick with trump until someone plays one, unless you have only trumps left.</p>
 <h3>Mirror Joker</h3><p>One random card is replaced by the Joker. It can be in a hand or the hidden four. It copies the current winner, even a trump. When led it becomes the Ace of trump.</p>
 <h3>Scoring</h3><p>Each trick is worth 10. If the bidder takes fewer tricks than promised they lose 10 times their bid instead. Defenders keep all their points.</p>`,
  );
}
