// @ts-check
import { leader, suitOf } from './trick.js';
import { build, points } from './destem.js';
import { jokers } from './jokers.js';
import { ENHANCEMENTS } from './cards.js';

// One trigger per owned joker per deal. No hand-size requirements (2–6 seats).
export const pvp = {
  cay: ['Win your first trick', 1, ({ taken }) => taken === 1],
  kibrit: ['Win with a 9 or lower', 2, ({ rank }) => rank <= 9],
  dolmus: ['Win your third trick', 2, ({ taken }) => taken === 3],
  merdiven: ['Win two tricks in a row', 2, ({ streak }) => streak],
  kale: ['Win your second trick', 1, ({ taken }) => taken === 2],
  aga: ['Win with a trump', 1, ({ trump }) => trump],
  son: ['Win the last trick', 2, ({ trick }) => trick === 5],
  gok: ['Win tricks with two different suits', 2, ({ suits }) => suits.length >= 2],
  nazar: ['Beat a trump with a higher trump', 2, ({ over }) => over],
  simit: ['Win without a trump', 1, ({ trump }) => !trump],
  lale: ['Win with a Jack, Queen or King', 1, ({ rank }) => rank >= 11 && rank <= 13],
  yildiz: ['Win with an Ace', 2, ({ rank }) => rank === 14],
  ihale: ['Win the bidding and meet a bid of 2 or more', 2, ({ taken, bid }) => bid >= 2 && taken === bid],
  fincan: ['Win a trick you started', 1, ({ opened }) => opened],
};
export const cap = 4;
export function pvpText(id) {
  const [label, n] = pvp[id];
  return label + ' · +' + n;
}
export function bonuses(p, m, card) {
  const suit = suitOf(card, m.koz);
  const earlier = m.table.slice(
    0,
    m.table.findIndex((t) => t.seat === m.winner),
  );
  const beaten = leader(earlier, m.koz)?.card;
  const ctx = {
    taken: p.taken,
    bid: m.winner === m.contract ? p.bid : 0,
    trick: m.trick,
    rank: card.rank,
    trump: suit === m.koz,
    suits: [...new Set([...p.wonSuits, suit])],
    streak: p.previous === m.trick - 1,
    opened: m.table[0].seat === m.winner,
    over: suit === m.koz && beaten && suitOf(beaten, m.koz) === m.koz && beaten.rank < card.rank,
  };
  p.previous = m.trick;
  p.wonSuits = ctx.suits;
  const earned = [];
  function give(label, n) {
    const points = Math.min(n, cap - p.edge);
    if (points > 0) {
      earned.push(label + ' +' + points + (points < n ? ' (limit reached)' : ''));
      p.edge += points;
    }
  }
  if (card.enhancement && card.enhancement !== 'wild') give(ENHANCEMENTS[card.enhancement].name, 1);
  for (const id of p.held) {
    const [, amount, applies] = pvp[id];
    if (!p.fired.includes(id) && applies(ctx)) {
      p.fired.push(id);
      give(jokers[id][0], amount);
    }
  }
  return earned;
}
// Keep the solo deck exactly as earned. Only the first four craft points
// travel to a match. A modified copy always needs the copy itself first.
export const craftLimit = 4;
export function loadout(changes) {
  const { held } = build(changes);
  const selected = changes.filter((c) => c.kind === 'joker');
  let used = 0;
  for (const edit of changes) {
    if (edit.kind === 'joker') continue;
    const parent =
      edit.id.includes('#') &&
      edit.kind !== 'copy' &&
      !selected.some((c) => c.id === edit.id && c.kind === 'copy')
        ? changes.find((c) => c.id === edit.id && c.kind === 'copy')
        : null;
    const cost = points(edit) + (parent ? points(parent) : 0);
    if (used + cost > craftLimit || selected.includes(edit)) continue;
    if (parent) selected.push(parent);
    selected.push(edit);
    used += cost;
  }
  return { ...build(selected), held, used, selected };
}
