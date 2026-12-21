// @ts-check
// Only the printed rank and the effective suit win a trick. Points never buy it.
import { check } from './destem.js';
/** @typedef {import('./cards.js').Card} Card */
/** @typedef {import('./cards.js').Suit} Suit */
/** @typedef {{seat:number,card:Card}} Throw */

/** @param {Card} c @param {Suit} koz */
export const suitOf = (c, koz) => (c.enhancement === 'wild' ? koz : c.suit);

/** @param {Throw[]} table @param {Suit} koz @returns {Throw|null} */
export function leader(table, koz) {
  if (!table.length) return null;
  const led = suitOf(table[0].card, koz);
  const power = (c) => (suitOf(c, koz) === koz ? 32 : suitOf(c, koz) === led ? 16 : 0) + c.rank;
  return table.reduce((a, b) => (power(b.card) > power(a.card) ? b : a));
}

/** @param {Card[]} hand @param {Throw[]} table @param {Suit} koz */
export function obligation(hand, table, koz) {
  if (!table.length) return { cards: hand, rule: 'lead', suit: null, rank: 0 };
  const led = suitOf(table[0].card, koz);
  const follow = hand.filter((c) => suitOf(c, koz) === led);
  const must = follow.length ? led : koz;
  const pool = follow.length ? follow : hand.filter((c) => suitOf(c, koz) === koz);
  if (!pool.length) return { cards: hand, rule: 'free', suit: null, rank: 0 };
  const top = leader(table, koz).card;
  const higher = suitOf(top, koz) === must ? pool.filter((c) => c.rank > top.rank) : [];
  return {
    cards: higher.length ? higher : pool,
    rule: higher.length ? 'raise' : follow.length ? 'follow' : 'cut',
    suit: must,
    rank: top.rank,
  };
}
/** @param {Card[]} hand @param {Throw[]} table @param {Suit} koz */
export const legalCards = (hand, table, koz) => obligation(hand, table, koz).cards;

/** @param {Card[]} hand @param {Throw[]} table @param {Suit} koz @param {number} seat */
export function chooseBot(hand, table, koz, seat) {
  const choices = legalCards(hand, table, koz);
  check(choices.length, 'Your opponent has no cards left.');
  const cost = (c) => c.rank + (suitOf(c, koz) === koz ? 16 : 0);
  const sorted = [...choices].sort((a, b) => cost(a) - cost(b));
  if (!table.length) {
    // Cash a sure side ace, otherwise lead a short suit or press with a high card.
    const side = sorted.filter((c) => suitOf(c, koz) !== koz);
    const high = side.at(-1);
    if (!high) return sorted.at(-1);
    if (high.rank === 14 || seat % 3 === 1) return high;
    const short = side.find((c) => side.filter((x) => x.suit === c.suit).length === 1);
    return short ?? (seat % 3 === 2 ? side[0] : high);
  }
  const winners = sorted.filter((card) => leader([...table, { seat, card }], koz).seat === seat);
  if (!winners.length) return sorted[0];
  if (seat % 3 === 1 && table.length < 3 && suitOf(winners[0], koz) !== koz) return winners.at(-1);
  return winners[0];
}
