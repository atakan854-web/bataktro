import { expect, it } from 'vitest';
import {
  buy,
  prepare,
  reroll,
  shopPrice,
  newRun,
  nextRound,
  enterGate,
  openPortal,
  play,
  bid,
  retry,
  exitOffer,
  walkAway,
  stopped,
  picks,
} from '../src/core/run.js';
import {
  glassOpening,
  glassTrump,
  shadow,
  shadowCost,
  canEscape,
  shift,
  undoShift,
  perfect,
} from '../src/core/escape.js';
import { legalCards } from '../src/core/trick.js';

function portal(seed, step = 1) {
  return Object.assign(newRun(seed, []), { phase: 'portal', step: step - 1, cleared: step });
}
function escape(seed, step = 1, broken = 0) {
  const r = portal(seed, step);
  r.broken = broken;
  enterGate(r, 'escape');
  return r;
}
it('opens optional short routes without replacing bids or chaining other payouts', () => {
  for (let step = 1; step < 18; step++) {
    const r = portal('WIND', step);
    expect(!!canEscape(r)).toBe([1, 3, 4, 6, 7, 9, 10, 12, 13, 15, 16].includes(step));
    expect(() => enterGate(r, 'escape+flare')).toThrow();
    nextRound(r);
    expect(r.phase).toBe('bid');
  }
  const r = portal('WIND');
  expect(canEscape({ ...r, classicTable: true })).toBeFalsy();
  expect(canEscape({ ...r, endless: true })).toBeFalsy();
});
it('switches the next opposing goal once, keeps the hand and locks past steps across saves', () => {
  const r = escape('TRAIL1');
  const first = play(r, ['H7']);
  const saved = JSON.parse(JSON.stringify(r));
  const cards = structuredClone(saved.round.hand);
  shift(saved);
  expect(saved.round.escape.pattern).toBe('WWL');
  expect(first.call).toBe('W');
  expect(saved.round.hand).toEqual(cards);
  expect(() => shift(saved)).toThrow();
});
it('clears on two matches without a point target and keeps a previous missed bid in effect', () => {
  const r = escape('TRAIL1', 3, 1);
  for (const id of ['H8', 'D11', 'H9']) play(r, [id]);
  expect(r.round.score).toBeLessThan(r.round.target);
  expect(r.phase).toBe('portal');
  expect(r.broken).toBe(1);
  expect(r.round.escape.hits).toBe(2);
  expect(r.reward.clean).toBe(0);
  expect(r.offers.length).toBe(4);
  nextRound(r);
  expect(r.round.escape).toBeUndefined();
  expect(r.phase).toBe('bid');
});
it('a perfect escape rewards the best combo, with the extra pick only from night two', () => {
  for (const [seed, step, ids] of /** @type {const} */ ([
    ['TRAIL22', 1, ['MIRROR', 'H3', 'S14']],
    ['TRAIL19', 3, ['H5', 'C12', 'S14']],
  ])) {
    const r = escape(seed, step);
    const start = r.money;
    for (const id of ids) play(r, [id]);
    expect(perfect(r.round)).toBe(true);
    expect(r.reward.clean).toBe(5);
    expect(r.money).toBe(start + r.reward.total);
    expect(r.levels[r.reward.trailLevel]).toBe(2);
    expect(picks(r)).toBe(step === 3 ? 2 : 1);
    expect(r.round.history.every((t) => t.table.length === 4 && t.hit)).toBe(true);
  }
});
it('two mistakes end the escape immediately, retry keeps the route and changes the hand', () => {
  const r = escape('TRAIL3');
  const hand = r.round.hand.map((c) => c.id);
  play(r, ['H13']);
  play(r, ['H2']);
  expect(r.phase).toBe('bank');
  expect(r.round.loss).toBe('trail');
  expect(r.reward).toBeNull();
  retry(r);
  expect(r.phase).toBe('play');
  expect(r.round.escape.pattern).toBe('WLW');
  expect(r.round.hand.map((c) => c.id)).not.toEqual(hand);
});
it('a Shadow burns only the legal reply, using the latest match before settlement', () => {
  const r = newRun('ET4', []);
  bid(r, 0);
  const s = r.round;
  expect(shadow(r)).toMatchObject({ rank: 13, suit: 'D', id: 'D11' });
  expect(shadow({ ...r, classicTable: true })).toBeUndefined();
  expect(() => play(r, [s.hand.find((c) => c.id !== 'D11').id], false, true)).toThrow();
  const turn = play(r, ['D11'], false, true);
  expect(turn.winner).toBe(0);
  expect(turn.shadow.rank).toBe(11);
  expect(s.hand.some((c) => c.id === 'D11')).toBe(false);
  expect(s.shadowUsed).toBe(true);
  expect(shadow(r)).toBeUndefined();
  expect(() => play(r, [s.hand[0].id], false, true)).toThrow();
});
it('a defender can concede all remaining tricks for the quoted payout without a false seal', () => {
  const r = newRun('JET3', []);
  bid(r, 0);
  expect(() => walkAway(r)).toThrow();
  play(r, ['MIRROR']);
  const offer = exitOffer(r);
  const before = r.money;
  expect(offer).toMatchObject({ them: 7, seal: false });
  expect(exitOffer({ ...r, step: 17 })).toBeUndefined();
  expect(exitOffer({ ...r, boss: 'zor' })).toBeUndefined();
  expect(exitOffer({ ...r, showdown: { step: 0 } })).toBeUndefined();
  walkAway(r);
  expect(r.round.history.length).toBe(1);
  expect(r.round.taken[r.round.contract]).toBe(7);
  expect(r.phase).toBe('shop');
  expect(r.seals).toBe(0);
  expect(r.money).toBe(before + offer.total);
  expect(stopped(r.round)).toBe(false);
  expect(() => walkAway(r)).toThrow();
});
it('every escape retains seat order and real legal plays, even at four and five steps', () => {
  for (const step of [1, 3, 4, 6, 7, 9, 10, 12, 13, 15, 16]) {
    const r = escape('EVERY', step),
      s = r.round;
    let first = 0;
    while (r.phase === 'play') {
      const t = play(r, [legalCards(s.hand, s.table, s.koz)[0].id]);
      expect(t.table.map((p) => p.seat)).toEqual([0, 1, 2, 3].map((i) => (first + i) % 4));
      first = t.winner;
    }
    expect(s.hand.length).toBe(s.escape.glass ? 2 : 8 - s.handsPlayed);
  }
});

it('spends overflow for a second Shadow once and only on later scored gates', () => {
  const r = newRun('ET4', []);
  bid(r, 0);
  const s = r.round;
  s.shadowUsed = true;
  s.score = 2 * s.target;
  expect(shadow(r)).toBeUndefined();
  r.step = 1;
  s.score--;
  expect(shadow(r)).toBeUndefined();
  expect(() => play(r, ['D11'], false, true)).toThrow();
  s.score++;
  const burn = play(r, ['D11'], false, true);
  expect(burn.burn).toBe(s.target);
  expect(s.score).toBe(s.target + burn.score);
  expect(s.burned).toBe(s.target);
  s.score = 100 * s.target;
  expect(shadow(r)).toBeUndefined();
});

it('the Glass table is decided by the last trick, even when every earlier trick was lost', () => {
  const r = escape('GL2', 4);
  expect(r.round.others.map((h) => h.length)).toEqual([3, 3, 3]);
  expect(r.round.hand.length).toBe(5);
  expect(() => shift(r)).toThrow();
  for (const id of ['D11', 'S6', 'H10']) play(r, [id]);
  expect(r.round.history.map((t) => t.winner)).toEqual([3, 2, 0]);
  expect(r.phase).toBe('portal');
  expect(r.reward.clean).toBe(0);
  expect(picks(r)).toBe(1);
  const failure = escape('GL0', 4);
  failure.round.score = 50000;
  for (const id of ['S9', 'S7', 'C6']) play(failure, [id]);
  expect(failure.phase).toBe('bank');
  expect(failure.reward).toBeNull();
  retry(failure);
  expect(failure.round.escape.glass).toBe(true);
});

it('the Glass bonus pays only on a clear and never takes the Showdown pick', () => {
  const r = escape('GL1', 4);
  r.round.target = 200;
  for (const id of ['C7', 'D7', 'H3']) play(r, [id]);
  expect(r.reward.clean).toBe(5);
  expect(r.levels[r.reward.trailLevel]).toBe(2);
  expect(r.reward.trophy).toBeUndefined();
});

it('Glass trump is a real choice until the first card', () => {
  const r = escape('GL2', 4);
  expect(() => glassTrump(r, 'X')).toThrow();
  glassTrump(r, 'S');
  expect(r.round.koz).toBe('S');
  play(r, [r.round.hand[0].id]);
  expect(() => glassTrump(r, 'D')).toThrow();
});
it('Glass opening unlocks after a run, preserves the first shop and never replaces a daily', () => {
  const r = newRun('GO3', []);
  expect(() => glassOpening(r, { stats: { runs: 0 } })).toThrow();
  const p = { stats: { runs: 1 } };
  expect(() => glassOpening({ ...r, daily: '2026-12-21' }, p)).toThrow();
  glassOpening(r, p);
  for (const id of ['S14', 'D14', 'S2']) play(r, [id]);
  expect(r.phase).toBe('shop');
  expect(r.reward.gift).toBe(true);
  for (const o of r.offers.slice(0, 2)) expect(['son', 'merdiven', 'ihale', 'cay', 'yildiz']).toContain(o.id);
});
it('one seal buys a Lab edit while broke without forgiving debt, and only after validation', () => {
  const r = Object.assign(newRun('DEBT', []), { phase: 'shop', seals: 2, money: -5 });
  r.offers[3] = { kind: 'boost', price: 5 };
  expect(() => buy(r, 3, 'S14', 'bad')).toThrow();
  expect(r.seals).toBe(2);
  buy(r, 3, 'S14', 'wild');
  expect(r.seals).toBe(1);
  expect(r.money).toBe(-5);
  expect(r.delivery.id).toBe('S14');
  r.offers[3] = { kind: 'boost', price: 5 };
  expect(() => buy(r, 3, 'S12', 'wild')).toThrow();
});

it('keeps a secured seal, a secured stop and the displayed payout on an early boss exit', () => {
  const r = newRun('SECURE', []);
  bid(r, 0);
  const s = r.round;
  r.boss = 'zor';
  s.taken = [5, 0, 0, 0];
  s.handsLeft = 2;
  s.handsPlayed = 6;
  s.taken[s.contract] = 1;
  s.promise = 4;
  s.score = s.target * 3;
  const offer = exitOffer(r);
  expect(offer).toMatchObject({ seal: true, them: 3 });
  const start = r.money;
  walkAway(r);
  expect(stopped(s)).toBe(true);
  expect(r.seals).toBe(1);
  expect(r.money).toBe(start + offer.total);
  expect(r.reward.spare).toBe(0);
  expect(r.reward.wager).toBe(8);
  expect(r.reward.over).toBe(true);
  expect(r.phase).toBe('trait');
});

it('can leave an ordinary defense with a tied bidder but never counts a tie as a seal', () => {
  const r = newRun('EVEN', []);
  bid(r, 0);
  const s = r.round;
  s.taken = [4, 0, 0, 0];
  s.handsLeft = 2;
  s.handsPlayed = 6;
  s.taken[s.contract] = 2;
  s.score = s.target;
  const offer = exitOffer(r);
  expect(offer).toMatchObject({ seal: false, them: 4 });
  walkAway(r);
  expect(r.duels[0]).toMatchObject({ you: 4, them: 4 });
  expect(r.seals).toBe(0);
  expect(s.taken.reduce((n, x) => n + x, 0)).toBe(8);
});

it('a perfect trail never grants a third extra Vault slot', () => {
  const r = escape('TRAIL19', 3);
  r.trophies = 2;
  for (const id of ['H5', 'C12', 'S14']) play(r, [id]);
  expect(perfect(r.round)).toBe(true);
  expect(r.reward.trophy).toBeUndefined();
  expect(r.trophies).toBe(2);
  expect(picks(r)).toBe(3);
});

it('uses the effective winning suit for wild trump copies and does not change the permanent deck', () => {
  const r = newRun('ET4', []);
  bid(r, 0);
  const s = r.round;
  const original = structuredClone(r.changes);
  s.table[2].card = { ...s.table[2].card, suit: 'H', enhancement: 'wild' };
  const t = play(r, ['D11'], false, true);
  expect(t.table[3].card).toMatchObject({ rank: 13, suit: 'D', copied: true, enhancement: null });
  expect(r.changes).toEqual(original);
});
it('undoes a Switch only before committing that trick', () => {
  const r = escape('TRAIL1');
  shift(r);
  undoShift(r);
  expect(r.round.escape.pattern).toBe('WLW');
  shift(r);
  play(r, ['H7']);
  expect(() => undoShift(r)).toThrow();
});
it('Blackout starts with one swap and refills it with a scoring Sidecard', () => {
  const r = newRun('ET4', []);
  bid(r, 0);
  const s = r.round;
  r.boss = 'sessiz';
  s.discardsLeft = 0;
  s.side = { ...s.side, rank: 13, suit: 'C' };
  const turn = play(r, ['D11'], false, true);
  expect(turn.relit).toBe(true);
  expect(s.discardsLeft).toBe(1);
  r.step = 2;
  r.order[0] = 'sessiz';
  prepare(r);
  expect(r.round.discardsLeft).toBe(1);
});
it('orders a specific Joker with seals without granting it for free', () => {
  const r = Object.assign(newRun('ORDER', []), {
    phase: 'shop',
    reward: {},
    refresh: 0,
    seals: 2,
    money: 100,
    tier: 6,
  });
  expect(() => reroll(r, 'son')).toThrow();
  r.seals = 3;
  expect(() => reroll(r, 'bad')).toThrow();
  reroll(r, 'son');
  expect(r.offers[0]).toMatchObject({ id: 'son', price: 7 });
  expect(r.seals).toBe(0);
  expect(r.money).toBe(100);
  expect(r.offers[1].id).not.toBe('son');
  buy(r, 0);
  expect(r.money).toBe(93);
  r.seals = 3;
  expect(() => reroll(r, 'son')).toThrow();
  expect(r.seals).toBe(3);
  expect(shopPrice({ ...r, endless: true, step: 21 }, 'son')).toBe(14);
});
it('can trade an earned seal only for the second Shadow on a forced final loss', () => {
  const r = portal('LAST12', 2);
  r.seals = 1;
  enterGate(r, 'next');
  bid(r, 0);
  const s = r.round;
  s.discardsLeft = 0;
  for (const id of ['S6', 'S12', 'C13', 'C12', 'S14', 'C4', 'C5']) play(r, [id], false, id === 'C12');
  expect(shadowCost(r)).toBe('grit');
  const grit = structuredClone(r);
  grit.seals = 0;
  const old = grit.round.misses;
  const turn = play(grit, ['S11'], false, true);
  expect(turn).toMatchObject({ winner: 0, hirs: old - 3, gritSpent: true });
  expect(grit.seals).toBe(0);
  s.misses = 2;
  expect(shadowCost(r)).toBe('seal');
  expect(shadow({ ...r, step: 17 })).toBeUndefined();
  expect(shadow({ ...r, seals: 0 })).toBeUndefined();
  for (const diff of [
    { handsLeft: 2 },
    { table: s.table.slice(0, 2) },
    { discardsLeft: 1 },
    { burned: 512 },
    { escape: { glass: true } },
    { hand: [{ ...s.hand[0], suit: s.koz, rank: 14 }] },
  ])
    expect(shadow({ ...r, round: { ...s, ...diff } })).toBeUndefined();
  expect(shadowCost({ ...r, round: { ...s, score: s.target * 2 } })).toBe(s.target);
  const decline = structuredClone(r);
  play(decline, ['S11']);
  expect(decline).toMatchObject({ seals: 1, phase: 'bank' });
  expect(() => play(r, ['S3'], false, true)).toThrow();
  expect(r.seals).toBe(1);
  const d = play(r, ['S11'], false, true);
  expect(d).toMatchObject({ winner: 0, sealSpent: true });
  expect(r.seals).toBe(0);
  expect(s.score).toBe(300 + d.score);
});
it('accepts either losing reply for an unused Shadow when a trail needs its last win', () => {
  const r = escape('TRAIL1'),
    s = r.round;
  s.handsLeft = 1;
  s.handsPlayed = 2;
  s.escape.hits = 1;
  s.koz = 'C';
  const make = (rank) => ({ rank, suit: 'D', id: 'D' + rank });
  s.table = [{ seat: 3, card: make(12) }];
  s.hand = [make(10), make(6)];
  expect(shadow(r, 'D6')).toMatchObject({ id: 'D6', rank: 12 });
  expect(shadow(r, 'D10')).toMatchObject({ id: 'D10', rank: 12 });
  expect(shadow({ ...r, round: { ...s, hand: [make(6), make(14), make(13)] } })).toBeUndefined();
  expect(shadow({ ...r, round: { ...s, shadowUsed: true } })).toBeUndefined();
  expect(shadow({ ...r, round: { ...s, escape: undefined } })).toBeUndefined();
  const t = play(r, ['D6'], false, true);
  expect(t.table[1].card).toMatchObject({ id: 'D6', rank: 12 });
  expect(s.hand[0].id).toBe('D10');
});
it('changes Foxglove after Glass and lets a single win at different positions open the gate', () => {
  const r = newRun('GO3', []);
  glassOpening(r, { stats: { runs: 1 } });
  for (const id of ['S14', 'D14', 'S2']) play(r, [id]);
  buy(r, 0);
  openPortal(r);
  expect(canEscape(r).exact).toBe(1);
  enterGate(r, 'escape');
  for (const ids of [
    ['D2', 'H4', 'C6'],
    ['S14', 'C6', 'D2'],
    ['H4', 'C6', 'D2'],
  ]) {
    const test = structuredClone(r);
    for (const id of ids) play(test, [id]);
    expect(test.round.history.at(-1).winner).not.toBe(0);
    expect(test.phase).toBe(ids[0] === 'H4' ? 'bank' : 'portal');
  }
  const middle = portal('FOX1');
  middle.round.escape = { glass: true };
  enterGate(middle, 'escape');
  for (const id of ['D6', 'D14', 'S5']) play(middle, [id]);
  expect(middle.round.history[1].winner).toBe(0);
  expect(middle.phase).toBe('portal');
});
it('a second win wakes Pip immediately and retry retains the exact target', () => {
  const r = portal('FOX1');
  r.round.escape = { glass: true };
  enterGate(r, 'escape');
  play(r, ['D14']);
  play(r, ['D6']);
  expect(r.round.handsLeft).toBe(1);
  expect(r.phase).toBe('bank');
  expect(r.reward).toBeNull();
  retry(r);
  expect(r.round.escape.exact).toBe(1);
  expect(r.round.escape.hits).toBe(0);
});
it('can duck a forced raise by copying a losing card from the pearl table', () => {
  const r = escape('PEARL', 6),
    s = r.round;
  const c = (id) => ({ id, rank: Number(id.slice(1)), suit: id[0], enhancement: null });
  s.hand = ['S9', 'H6', 'D13', 'D12', 'C3'].map(c);
  s.table = ['S8', 'H2', 'H8'].map((id, i) => ({ seat: i + 1, card: c(id) }));
  s.handsLeft = 1;
  s.handsPlayed = 3;
  s.koz = 'D';
  Object.assign(s.escape, { pattern: 'WLWL', hits: 2, changed: true });
  const plain = structuredClone(r);
  expect(play(plain, ['S9']).winner).toBe(0);
  expect(plain.phase).toBe('bank');
  expect(shadow(r)).toMatchObject({ duck: true, rank: 2, suit: 'H', id: 'S9' });
  const t = play(r, ['S9'], false, true);
  expect(t.winner).toBe(3);
  expect(t.hit).toBe(true);
  expect(r.phase).toBe('portal');
});
it('explains Glass when both hearts can follow and neither can win', () => {
  const r = escape('TWO', 4),
    s = r.round;
  s.table = [{ seat: 3, card: { id: 'MIRROR', copied: true, rank: 14, suit: 'H' } }];
  s.koz = 'H';
  s.hand = [
    { id: 'H11', rank: 11, suit: 'H' },
    { id: 'H5', rank: 5, suit: 'H' },
  ];
  expect(() => play(r, ['H11'], false, true)).toThrow(/one legal card/);
  expect(s.hand.length).toBe(2);
});
