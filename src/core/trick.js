// @ts-check
// Only the printed rank and the effective suit win a trick. Points never buy it.
import { check } from './destem.js';
/** @typedef {import('./cards.js').Card} Card */
/** @typedef {import('./cards.js').Suit} Suit */
/** @typedef {{seat:number,card:Card}} Throw */

/** @param {Card} c @param {Suit} koz */
export const suitOf = (c, koz) => (c.enhancement === 'wild' ? koz : c.suit);

/** @param {Card} card @param {Throw[]} table @param {Suit} koz @returns {Card} */
export function resolveCard(card, table, koz) {
  if (!card.mirror) return card;
  const top = leader(table, koz)?.card;
  return {
    id: card.id,
    rank: top?.rank ?? 14,
    suit: top ? suitOf(top, koz) : koz,
    enhancement: null,
    copied: true,
  };
}

/** @param {Throw[]} table @param {Suit} koz @returns {Throw|null} */
export function leader(table, koz) {
  if (!table.length) return null;
  const led = suitOf(table[0].card, koz);
  // The opening suit stays fixed even when a matching rank steals the lead.
  return table.reduce((best, next) => {
    const suit = suitOf(next.card, koz);
    const topTrump = suitOf(best.card, koz) === koz;
    if (suit === koz) return !topTrump || next.card.rank >= best.card.rank ? next : best;
    if (topTrump) return best;
    if (next.card.rank === best.card.rank) return next;
    return suit === led && next.card.rank > best.card.rank ? next : best;
  });
}

/** @param {Card[]} hand @param {Throw[]} table @param {Suit} koz */
export function obligation(hand, table, koz, locked = false) {
  const plain = hand.filter((c) => !c.mirror);
  if (!table.length) {
    const side = locked ? plain.filter((c) => suitOf(c, koz) !== koz) : [];
    return {
      cards: side.length ? side : hand,
      rule: side.length ? 'locked' : 'lead',
      suit: null,
      rank: 0,
      match: 0,
    };
  }
  if (plain.length !== hand.length) {
    const normal = obligation(plain, table, koz, locked);
    return {
      ...normal,
      rule: plain.length ? normal.rule : 'mirror',
      cards: hand.filter((c) => c.mirror || normal.cards.includes(c)),
    };
  }
  const led = suitOf(table[0].card, koz);
  const top = leader(table, koz).card;
  const trumped = suitOf(top, koz) === koz;
  const follow = hand.filter((c) => suitOf(c, koz) === led);
  const must = follow.length ? led : koz;
  const pool = follow.length ? follow : hand.filter((c) => suitOf(c, koz) === koz);
  // An off-suit rank match is allowed. A matching trump is still a cut.
  const same = hand.filter((c) => {
    if (c.rank !== top.rank) return false;
    if (suitOf(c, koz) !== koz) return !trumped;
    return must === koz;
  });
  const higher = pool.filter((c) => c.rank > top.rank && (!trumped || must === koz));
  const cutting = !follow.length && pool.length && !trumped;
  const primary = cutting ? pool : higher;
  const cards =
    primary.length || same.length
      ? hand.filter((c) => primary.includes(c) || same.includes(c))
      : pool.length
        ? pool
        : hand;
  const rule = cutting
    ? 'cut'
    : higher.length
      ? 'raise'
      : same.length
        ? 'match'
        : follow.length
          ? 'follow'
          : pool.length
            ? 'cut'
            : 'free';
  return { cards, rule, suit: must, rank: top.rank, match: same.length ? top.rank : 0 };
}
/** @param {Card[]} hand @param {Throw[]} table @param {Suit} koz */
export const legalCards = (hand, table, koz, locked = false) => obligation(hand, table, koz, locked).cards;

/** @param {Card[]} hand @param {Throw[]} table @param {Suit} koz @param {number} seat @param {number} [contract] @param {boolean} [lastSeat] */
export function chooseBot(
  hand,
  table,
  koz,
  seat,
  contract = -1,
  lastSeat = table.length === 3,
  locked = false,
  style = seat % 3,
) {
  const choices = legalCards(hand, table, koz, locked);
  check(choices.length, 'Your opponent has no cards left.');
  // Hold the Joker for a late overtake rather than spending it on a cheaper win.
  const joker = choices.find((c) => c.mirror);
  if (joker && choices.length === 1) return joker;
  const cost = (c) => c.rank + (suitOf(c, koz) === koz ? 16 : 0);
  const sorted = choices.filter((c) => !c.mirror).sort((a, b) => cost(a) - cost(b));
  if (!table.length) {
    // A bidder with a strong trump lead can draw opposing trumps.
    const top = sorted.at(-1);
    if (
      seat === contract &&
      suitOf(top, koz) === koz &&
      top.rank >= 13 &&
      sorted.filter((c) => suitOf(c, koz) === koz).length >= 2
    )
      return top;
    // Cash a sure side ace, otherwise lead a short suit or press with a high card.
    const side = sorted.filter((c) => suitOf(c, koz) !== koz);
    const high = side.at(-1);
    if (!high) return sorted.at(-1);
    if (high.rank === 14 || style === 1) return high;
    const short = side.find((c) => side.filter((x) => x.suit === c.suit).length === 1);
    return short ?? (style === 2 ? side[0] : high);
  }
  const winners = sorted.filter((card) => leader([...table, { seat, card }], koz).seat === seat);
  if (!winners.length && joker && (lastSeat || leader(table, koz).seat === contract || hand.length <= 2))
    return joker;
  if (!winners.length) return sorted[0];
  if (lastSeat) return winners[0];
  // Deny the bidder a cheap win. Preserve a trump if a rank match already wins.
  const current = leader(table, koz);
  if (contract >= 0 && current.seat === contract && seat !== contract) {
    const natural = winners.filter((c) => suitOf(c, koz) !== koz);
    if (natural.length) return natural.at(-1);
    if (suitOf(current.card, koz) === koz) return winners.at(-1);
  }
  if (style === 1 && !lastSeat && suitOf(winners[0], koz) !== koz) return winners.at(-1);
  return winners[0];
}
// A tell is only recorded when the rival had a real choice. Both the normal
// policy and these signature moves use exactly the player's legal move set.
export function signature(hand, table, koz, seat, move) {
  const options = legalCards(hand, table, koz);
  if (options.length < 2) return;
  const plain = options.filter((c) => !c.mirror);
  if (!table.length) {
    if (move === 1 && plain.some((c) => suitOf(c, koz) !== koz))
      return plain.filter((c) => suitOf(c, koz) === koz).sort((a, b) => b.rank - a.rank)[0];
    if (move === 4) {
      const count = (c) => plain.filter((p) => suitOf(p, koz) === suitOf(c, koz)).length;
      return plain
        .filter((c) => count(c) > 1 && suitOf(c, koz) !== koz)
        .sort((a, b) => count(b) - count(a) || a.rank - b.rank)[0];
    }
    return;
  }
  const best = leader(table, koz).card;
  const win = plain.filter((card) => leader([...table, { seat, card }], koz).seat === seat);
  if (move === 5 && best.rank >= 11) return options.find((c) => c.mirror);
  if (win.length < 2) return;
  const cost = (c) => c.rank + 16 * Number(suitOf(c, koz) === koz);
  win.sort((a, b) => cost(a) - cost(b));
  if (move === 0) return win.find((c) => c.rank === best.rank);
  if (move === 2 && table.length < 3) return win.at(-1);
  if (move === 3) return win[0];
}
