import {
  newRun,
  binding,
  redeem,
  openPortal,
  claim,
  bid,
  trump,
  play,
  nextRound,
  buy,
  tradeIn,
  gift,
  deckOf,
  pickTrait,
  retry,
} from '../src/core/run.js';
import { swapsForDiscard } from '../src/core/swap.js';
import { planHand, bury } from '../src/core/auction.js';
import { SUITS } from '../src/core/cards.js';
import { leader, legalCards, suitOf, resolveCard } from '../src/core/trick.js';

// Only use the player's cards, the face-up side card and public throws.
// Compare keeping the side card with all legal single swaps.
function opening({ hand, side, discardsLeft }, suits) {
  let best;
  for (const koz of suits) {
    for (const out of discardsLeft ? [side, ...hand.filter((c) => !c.mirror)] : [side]) {
      const cards = out === side ? hand : hand.map((c) => (c === out ? side : c));
      const trumps = cards.filter((c) => suitOf(c, koz) === koz);
      const high = trumps.filter((c) => c.rank >= 12).length;
      const aces = cards.filter((c) => c.rank === 14 && suitOf(c, koz) !== koz).length;
      const voids = 4 - new Set(cards.map((c) => suitOf(c, koz))).size;
      const power = trumps.length * 0.55 + high * 0.5 + aces * 0.65 + voids * 0.3;
      // Aim for a flush when drawing trumps, or a pair on a strong lead.
      const flush = suitOf(out, koz) === koz && high;
      const pair = cards.some((c) => c.rank === out.rank && c.rank >= 11);
      const value = power + (flush ? 0.45 : 0) + (pair ? 0.3 : 0);
      if (!best || value > best.value) best = { koz, value, power, swap: out === side ? null : out };
    }
  }
  return best;
}

function chooseCard({ hand, table, koz, side, usedPile }, deck) {
  const isTrump = (c) => suitOf(c, koz) === koz;
  const cost = (c) => c.rank + (isTrump(c) ? 16 : 0);
  const choices = [...legalCards(hand, table, koz)].sort((a, b) => cost(a) - cost(b));
  if (table.length) {
    return (
      choices.find(
        (card) => leader([...table, { seat: 0, card: resolveCard(card, table, koz) }], koz).seat === 0,
      ) ?? choices[0]
    );
  }
  const high = choices.at(-1);
  // A trump promoted by previous tricks can now be safely cashed.
  const seen = new Set([side, ...usedPile].map((c) => c.id));
  const top = isTrump(high) && !deck.some((c) => isTrump(c) && c.rank > high.rank && !seen.has(c.id));
  if (top || (isTrump(high) && high.rank >= 12 && isTrump(side))) return high;
  const suit = choices.filter((c) => !isTrump(c));
  const ace = suit.find((c) => c.rank === 14);
  if (ace) return ace;
  const short = suit.find((c) => suit.filter((other) => other.suit === c.suit).length === 1);
  return short ?? suit[0] ?? high;
}

// Save joker slots for effects that fire often in four-player tricks.
const priority = ['yildiz', 'cay', 'simit', 'aga', 'nazar', 'kibrit', 'lale'];
function shop(r, trace, trade) {
  const order = [0, 1].sort((a, b) => priority.indexOf(r.offers[a].id) - priority.indexOf(r.offers[b].id));
  for (const i of [...order, 2]) {
    const offer = r.offers[i];
    if (!gift(r, i) && offer.price > r.money) continue;
    if (offer.kind === 'joker') {
      if (!priority.includes(offer.id)) continue;
      const { held } = deckOf(r);
      if (held.length >= 5) {
        // Only change the sale decision. Keep the same affordability test and
        // purchase order so the difference measures the cost of a locked slot.
        const out = trade && held.find((id) => !priority.includes(id));
        if (out) {
          trace.push('replace:' + i + ':' + out);
          tradeIn(r, i, out);
        }
        continue;
      }
    }
    trace.push('buy:' + i);
    buy(r, i);
  }
}

export function simulate(
  seed,
  changes = [],
  trace = [],
  style = 'classic',
  tier = 1,
  fireGates = [],
  trade = false,
) {
  const r = newRun(seed, changes, false, style, tier);
  // The public deck list includes copies and wild cards. This policy buys only
  // jokers and levels, so the list of playable cards never changes.
  const { cards } = deckOf(r);
  while (true) {
    if (r.phase === 'bank') {
      if (!r.retry || r.round.status !== 'lost') return r;
      trace.push('retry');
      retry(r);
    }
    if (r.phase === 'claim') {
      trace.push('claim');
      claim(r);
    }
    if (r.phase === 'trait') {
      const id = !r.traits.length ? 'tray' : r.traits.filter((t) => t === 'cut').length < 2 ? 'cut' : 'tea';
      trace.push('trait:' + id);
      pickTrait(r, id);
    }
    if (r.phase === 'shop') {
      shop(r, trace, trade);
      const fire = fireGates.includes(r.step + 2);
      openPortal(r);
      trace.push(fire ? 'flare' : 'next');
      nextRound(r, fire);
    }
    if (r.phase === 'bid') {
      if (binding(r) && r.seals >= 3) {
        trace.push('redeem');
        redeem(r);
      }
      if (binding(r)) {
        trace.push('bid:0');
        bid(r, 0);
      } else {
        const { power } = opening(r.round, SUITS);
        const n = Math.max(r.round.rival.bid + 1, Math.min(4, Math.floor(power)));
        trace.push('bid:' + n);
        bid(r, n);
        const { ids, koz } = planHand([...r.round.hand, ...r.round.cache]);
        trace.push(...swapsForDiscard(r.round, ids).map((id) => 'buryCard:' + id), 'trump:' + koz, 'bury');
        trump(r, koz);
        bury(r, ids, koz);
      }
    }
    const s = r.round;
    if (!s.table.length && s.discardsLeft) {
      const { swap } = opening(s, [s.koz]);
      if (swap) {
        trace.push({ ids: [swap.id], action: 'discard' });
        play(r, [swap.id], true);
      }
    }
    const ids = [chooseCard(s, cards).id];
    trace.push({ ids, action: 'play' });
    play(r, ids);
  }
}

if (globalThis.process?.argv?.[1]?.endsWith('simulate.js')) {
  const n = Number(globalThis.process.argv[2] || 300);
  if (!Number.isSafeInteger(n) || n < 1) throw Error('Pozitif tam sayı gir.');
  for (const ids of [[], ['cay', 'yildiz', 'fincan']]) {
    const counts = Array(18).fill(0);
    let retries = 0;
    let winner;
    let winsWithoutRetry = 0;
    for (let i = 0; i < n; i++) {
      const r = simulate(
        'KOZ' + i,
        ids.map((id) => ({ kind: 'joker', id })),
      );
      if (!r.retry) retries++;
      if (r.cleared === 18) {
        winner ??= r.seed;
        if (r.retry) winsWithoutRetry++;
      }
      for (let j = 0; j < r.cleared; j++) counts[j]++;
    }
    console.log(ids.join(',') || 'Başlangıç', {
      runs: n,
      cleared: counts,
      retries,
      winsWithoutRetry,
      winner,
    });
  }
}
