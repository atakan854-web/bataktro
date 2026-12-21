// @ts-check
import { announce } from './rivalry.js';
import { swapPlan, swapSelection, toggleSwap } from './swap.js';
import { createRng } from './rng.js';
import { SUITS, mirrorCard, createStandardDeck } from './cards.js';
import { check } from './destem.js';
import { suitOf } from './trick.js';

export const mirrorSlot = (seed, n) => createRng(seed + ':mirror').int(n * 4 + 4);
export function layCache(round, seed) {
  // Keep the reserve and Sidecard completely separate from the four sealed cards.
  round.cache = round.drawPile.splice(-4);
  const hands = [round.hand, ...round.others, round.cache];
  const n = round.hand.length;
  const slot = mirrorSlot(seed, n);
  hands[Math.floor(slot / n)][slot % n] = mirrorCard();
}

function strength(hand, koz) {
  let value = 0;
  for (const c of hand) {
    if (c.mirror) value += 1;
    else if (suitOf(c, koz) === koz) value += 0.66 + (c.rank >= 12 ? 0.55 : 0);
    else if (c.rank === 14) value += 0.82;
    else if (c.rank === 13) value += 0.26;
  }
  return value;
}

export function planHand(cards) {
  // Pick a long trump suit, keep side aces, and try to get void in short suits.
  return SUITS.map((koz) => {
    const value = (c) =>
      c.mirror
        ? 100
        : suitOf(c, koz) === koz
          ? 32 + c.rank
          : c.rank === 14
            ? 31
            : c.rank + cards.filter((x) => !x.mirror && x.suit === c.suit).length * 0.5;
    const sorted = [...cards].sort((a, b) => value(b) - value(a));
    const kept = sorted.slice(0, -4);
    return { koz, ids: sorted.slice(-4).map((c) => c.id), value: strength(kept, koz) };
  }).sort((a, b) => b.value - a.value)[0];
}
export function bury(r, ids, koz) {
  const s = r.round;
  check(
    r.phase === 'cache' &&
      SUITS.includes(koz) &&
      Array.isArray(ids) &&
      ids.length === 4 &&
      new Set(ids).size === 4,
    'Select four different cards and a trump suit.',
  );
  const hand = s.contract ? s.others[s.contract - 1] : s.hand;
  const pool = [...hand, ...s.cache];
  const out = pool.filter((c) => ids.includes(c.id));
  check(s.cache.length === 4 && out.length === 4, 'Select four cards from this deal.');
  hand.splice(0, hand.length, ...pool.filter((c) => !ids.includes(c.id)));
  s.usedPile.push(...out);
  s.cache = [];
  delete s.buryIds;
  delete s.swapIds;
  s.koz = koz;
  if (s.stop > 0 && s.rival && s.contract === 0) announce(s);
  r.phase = 'play';
}
export function toggleBury(r, id) {
  const s = r.round;
  check(r.phase === 'cache' && s.contract === 0);
  s.swapIds = toggleSwap(s, swapSelection(s), id);
}
export function confirmSwap(r) {
  const s = r.round;
  check(r.phase === 'cache' && s.contract === 0);
  const { ids } = swapPlan(s, swapSelection(s));
  check(ids, 'Take and give the same number of cards.');
  bury(r, ids, s.koz);
}
export function takeBid(r, seat, n) {
  const s = r.round;
  r.bid = seat ? 0 : n;
  s.contract = seat;
  s.promise = n;
  r.phase = 'cache';
  if (seat) {
    const plan = planHand([...s.others[seat - 1], ...s.cache]);
    bury(r, plan.ids, plan.koz);
  } else {
    s.koz = null;
  }
}

// The caller handles the first public throws after a bot has buried.
export function newTable(seed) {
  const r = {
    classicTable: true,
    seed,
    step: 0,
    points: [0, 0, 0, 0],
    results: [],
    changes: [],
    traits: [],
    style: 'classic',
    tier: 1,
    levels: {},
    boss: '',
    bid: 0,
    phase: 'bid',
  };
  tableDeal(r);
  return r;
}
export function tableDeal(r) {
  check(r.classicTable && (r.phase === 'result' || !r.round) && r.results.length < 4);
  const seed = r.seed + ':table:' + r.results.length;
  const pile = createRng(seed).shuffle(createStandardDeck());
  r.step = r.results.length;
  r.lastHand = null;
  r.bid = 0;
  r.phase = 'bid';
  const s = (r.round = {
    hand: pile.splice(0, 12),
    others: [pile.splice(0, 12), pile.splice(0, 12), pile.splice(0, 12)],
    drawPile: pile,
    usedPile: [],
    history: [],
    table: [],
    handsLeft: 12,
    handsPlayed: 0,
    discardsLeft: 0,
    discardsUsed: 0,
    side: null,
    score: 0,
    taken: [0, 0, 0, 0],
    misses: 0,
    koz: null,
    trumpBroken: false,
    contract: -1,
    promise: 0,
    auction: { turn: (r.step + 1) % 4, passed: [], log: [], seat: -1, high: 4 },
  });
  layCache(s, seed);
  advanceAuction(r);
}
function advanceAuction(r) {
  const s = r.round,
    a = s.auction;
  for (let i = 0; i < 64; i++) {
    if (a.high === 12 || (a.seat >= 0 && a.passed.length === 3)) {
      takeBid(r, a.seat, a.high);
      return;
    }
    if (a.passed.length === 4) {
      takeBid(r, (r.step + 1) % 4, 4);
      return;
    }
    const seat = a.turn;
    if (!a.passed.includes(seat) && seat !== a.seat) {
      if (seat === 0) return;
      const hand = s.others[seat - 1];
      const limit = Math.max(...SUITS.map((k) => strength(hand, k))) + 1.05 + (seat === 1 ? 0.35 : 0);
      recordOffer(a, limit >= a.high + 1 ? a.high + 1 : 0);
    } else a.turn = (seat + 1) % 4;
  }
  throw new Error('Auction did not finish.');
}
function recordOffer(a, n) {
  const seat = a.turn;
  if (n) {
    a.high = n;
    a.seat = seat;
  } else a.passed.push(seat);
  a.log.push({ seat, n });
  a.turn = (seat + 1) % 4;
}
export function tableOffer(r, n) {
  const a = r.round.auction;
  check(
    r.phase === 'bid' &&
      a.turn === 0 &&
      !a.passed.includes(0) &&
      Number.isInteger(n) &&
      (n === 0 || (n > a.high && n <= 12)),
    'Raise or pass.',
  );
  recordOffer(a, n);
  advanceAuction(r);
}

export function finishTableDeal(r) {
  const s = r.round;
  const delta = s.taken.map((wins, i) => 10 * (s.contract === i && wins < s.promise ? -s.promise : wins));
  r.points = r.points.map((score, i) => score + delta[i]);
  r.results.push({ delta, taken: [...s.taken], contract: s.contract, bid: s.promise, koz: s.koz });
  r.phase = 'result';
}
