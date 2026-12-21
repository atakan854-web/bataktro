// @ts-check
import { limit } from './blinds.js';
import { check } from './destem.js';
import { SUITS } from './cards.js';
import { leader, legalCards, resolveCard, suitOf } from './trick.js';

// Ordinary escapes play a short sequence out of the normal eight-card deal.
// W means take the trick, L means let any rival take it.
const trails = {
  1: ['Steal the key', 'WLW', 'Lift the key from a sleeping fox. Let a rival take the noisy step.'],
  3: ['Raid the forge', 'LWW', 'Duck under the bellows. Pull the two glowing pins.'],
  6: ['Dive for the pearl', 'WLLW', 'Catch a breath at each end. Stay under while the ferry passes.'],
  9: ['Cross the ice', 'LWLW', 'Step lightly. The ice sings every time you win.'],
  12: ['Cut the kite loose', 'WWLW', 'Cut two ropes. Let the kite dip before you cut the last.'],
  15: ['Save the lily', 'WLWLW', 'Give the last lily both sunlight and shade.'],
};
export function trail(step, afterGlass = false) {
  if (step === 1 && afterGlass)
    return {
      name: 'One quiet theft',
      pattern: '---',
      glass: true,
      exact: 1,
      need: 1,
      story: 'Pip left the key between two bells. Take exactly one trick. A second wakes the fox.',
    };
  if (!step || (step >= 4 && step < 17 && step % 3 === 1)) {
    const pattern = step < 10 ? '--W' : '---W';
    return {
      name: 'Glass table',
      pattern,
      glass: true,
      need: 1,
      story: 'You can see every rival card. Take the last trick to escape.',
    };
  }
  const entry = trails[step];
  if (!entry) return null;
  const [name, pattern, story] = entry;
  return { name, pattern, story, need: pattern.length - 1 };
}
export const canEscape = (r) => !r.classicTable && !r.endless && trail(r.step + 1, r.round?.escape?.glass);
export const call = (mark) => (mark === 'W' ? 'Win' : 'Lose');
export function glassOpening(r, p) {
  check(p.stats.runs > 0 && r.step === 0 && r.phase === 'bid' && !r.daily && !r.classicTable);
  r.escapeAt = 0;
  startEscape(r);
}
export function startEscape(r) {
  const s = r.round;
  const plan = r.flight?.plan ?? trail(r.step, r.quietTheft);
  s.escape = { ...plan, hits: 0, changed: false };
  s.handsLeft = plan.pattern.length;
  if (plan.glass) {
    // Two spare cards for the player. Keep any dealt Mirror and the Lab slot.
    for (const hand of [s.hand, ...s.others]) {
      const size = s.handsLeft + (hand === s.hand ? 2 : 0);
      const mirror = hand.findIndex((c) => c.mirror);
      if (mirror >= size) [hand[size - 1], hand[mirror]] = [hand[mirror], hand[size - 1]];
      s.usedPile.push(...hand.splice(size));
    }
    const weight = (k) => s.hand.reduce((sum, c) => sum + (suitOf(c, k) === k ? 16 + c.rank : 0), 0);
    s.koz = [...SUITS].sort((a, b) => weight(b) - weight(a))[0];
  }
  s.contract = -1;
  s.promise = 0;
  r.phase = 'play';
}
export function glassTrump(r, suit) {
  const s = r.round;
  check(
    r.phase === 'play' &&
      s.escape?.glass &&
      !s.handsPlayed &&
      !s.table.length &&
      s.allyAt == null &&
      SUITS.includes(suit),
    'Set trump before the first trick.',
  );
  s.koz = suit;
}
export function shiftIndex(s) {
  const i = s.handsPlayed;
  return [...s.escape.pattern].findIndex((m, k) => k > i && m !== s.escape.pattern[i]);
}
export function undoShift(r) {
  const s = r.round,
    e = s.escape;
  check(r.phase === 'play' && e?.previous && e.switchedAt === s.handsPlayed);
  e.pattern = e.previous;
  e.changed = false;
  delete e.previous;
  delete e.switchedAt;
}
export function canShift(s) {
  const e = s.escape;
  return e && !e.glass && !e.changed && shiftIndex(s) > s.handsPlayed;
}
// Pull the next opposite instruction forward. Already judged tricks cannot move.
export function shift(r) {
  const s = r.round;
  check(r.phase === 'play' && canShift(s), 'No turn left on this trail.');
  const e = s.escape,
    i = s.handsPlayed;
  const order = [...e.pattern],
    j = shiftIndex(s);
  e.previous = e.pattern;
  e.switchedAt = i;
  [order[i], order[j]] = [order[j], order[i]];
  e.pattern = order.join('');
  e.changed = true;
}
export function judge(s, detail) {
  const e = s.escape;
  delete e.previous;
  if (e.foe) {
    if (s.handsLeft) return;
    e.hits = Number(s.taken[0] > s.taken[e.foe]);
    if (!e.hits) s.loss = 'rematch';
    s.status = e.hits ? 'won' : 'lost';
    return;
  }
  if (e.exact) {
    e.hits = Number(s.taken[0] === e.exact);
    if (s.taken[0] > e.exact || (!s.handsLeft && !e.hits)) {
      s.loss = 'trail';
      s.status = 'lost';
    } else if (!s.handsLeft) s.status = 'won';
    return;
  }
  if (e.glass && s.handsLeft) return;
  detail.call = e.pattern[s.handsPlayed - 1];
  detail.hit = (detail.winner === 0) === (detail.call === 'W');
  if (detail.hit) e.hits++;
  if (e.hits + s.handsLeft < e.need) {
    s.loss = 'trail';
    s.status = 'lost';
  } else if (!s.handsLeft) {
    s.status = 'won';
  }
}
export const perfect = (s) =>
  !!s.escape &&
  (s.escape.glass ? s.escape.hits === 1 && s.score >= s.target : s.escape.hits === s.escape.pattern.length);

// A shadow consumes a legal card, preserving the normal obligation.
// It resolves exactly like a Mirror for this trick. No changes enter the deck.
export function shadowCost(r) {
  const s = r.round;
  if (!s.shadowUsed) return 0;
  // Only spend excess points. Preserve the score gate but put the boss reroll at risk.
  if (!r.step || s.escape || s.burned || s.sealSpent || s.gritSpent) return null;
  const burn = Math.ceil((s.target * 3) / 10);
  if (r.flight && s.score >= s.target + burn) return burn;
  if (s.score >= 2 * s.target) return s.target;
  // Last seat can see the loss. Spend accumulated Grit first, then fall back to an earned seal.
  if (
    r.step < limit(r) - 1 &&
    (r.seals > 0 || s.misses >= 3) &&
    s.handsLeft === 1 &&
    s.hand.length === 1 &&
    !s.discardsLeft &&
    s.table.length === 3 &&
    !s.hand[0].mirror &&
    leader([...s.table, { seat: 0, card: s.hand[0] }], s.koz).seat !== 0
  )
    return s.misses >= 3 ? 'grit' : 'seal';
  return null;
}
export function shadow(r, selected = '') {
  const s = r.round;
  if (r.classicTable || r.phase !== 'play' || shadowCost(r) === null || s.trade || r.press) return;
  const cards = legalCards(s.hand, s.table, s.koz, s.trumpBroken === false);
  const card = selected ? cards.find((c) => c.id === selected) : cards[0];
  if (!card || card.mirror) return;
  const wins = (c) => leader([...s.table, { seat: 0, card: c }], s.koz).seat === 0;
  // Last seat only. Copy an actual losing face. A matching rank could steal the trick,
  // so test each face with the same tie and trump rules as an ordinary play.
  if (
    s.escape &&
    s.table.length === 3 &&
    (s.escape.pattern[s.handsPlayed] === 'L' || (s.escape.exact && s.taken[0] === s.escape.exact)) &&
    cards.every((c) => !c.mirror && wins(c))
  ) {
    for (const t of s.table) {
      const under = {
        id: card.id,
        suit: suitOf(t.card, s.koz),
        rank: t.card.rank,
        enhancement: null,
        copied: true,
        duck: true,
      };
      if (!wins(under)) return under;
    }
  }
  // A final Win step can be forced even with several legal cards: every reply loses.
  if (
    cards.length > 1 &&
    (!s.escape ||
      s.escape.glass ||
      s.handsLeft !== 1 ||
      s.escape.hits >= s.escape.need ||
      s.escape.pattern[s.handsPlayed] !== 'W' ||
      cards.some((c) => c.mirror || wins(c)))
  )
    return;
  const copy = resolveCard({ ...card, mirror: true }, s.table, s.koz);
  if (card.suit === copy.suit && card.rank === copy.rank && card.enhancement !== 'wild') return;
  return copy;
}
