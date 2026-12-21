import { it, expect } from 'vitest';
import { newTable, tableDeal, planHand, bury, toggleBury, confirmSwap } from '../src/core/auction.js';
import { bid, play, trump, newRun } from '../src/core/run.js';
import { legalCards, resolveCard, leader, chooseBot } from '../src/core/trick.js';
import { makeCard as c, mirrorCard } from '../src/core/cards.js';

it('deals 12 per seat and four down, with one temporary joker in either location', () => {
  const locations = new Set();
  for (let i = 0; i < 60; i++) {
    const s = newTable('KOZ' + i).round;
    const groups = [s.hand, ...s.others, s.cache];
    expect(groups.map((g) => g.length)).toEqual([12, 12, 12, 12, 4]);
    expect(new Set(groups.flat().map((c) => c.id)).size).toBe(52);
    expect(groups.flat().filter((c) => c.mirror)).toHaveLength(1);
    locations.add(groups.findIndex((g) => g.some((c) => c.mirror)));
  }
  expect(locations.size).toBe(5);
});
it('caps the auction at 12. Only the winner sees the pool and buries before playing', () => {
  const r = newTable('KOZ6'),
    s = r.round;
  expect(() => bid(r, s.auction.high)).toThrow();
  expect(() => trump(r, 'D')).toThrow();
  expect(() =>
    bury(
      r,
      s.cache.map((c) => c.id),
      'S',
    ),
  ).toThrow();
  bid(r, 12);
  expect(r.phase).toBe('cache');
  expect(() => play(r, [s.hand[0].id])).toThrow();
  expect(() => bid(r, 12)).toThrow();
  const ids = [s.hand[0].id, s.hand[1].id, s.cache[0].id, s.cache[1].id];
  expect(() => bury(r, ids.slice(1), 'D')).toThrow();
  expect(() =>
    bury(
      r,
      ids.map(() => ids[0]),
      'H',
    ),
  ).toThrow();
  expect(() => bury(r, [...ids.slice(1), 'forged'], 'C')).toThrow();
  // Older saves marked discards from both groups instead of swaps.
  s.buryIds = ids;
  trump(r, 'H');
  const restored = JSON.parse(JSON.stringify(r));
  confirmSwap(restored);
  expect(restored.round.hand.length).toBe(12);
  expect(restored.round.cache).toHaveLength(0);
  expect(restored.round.usedPile.map((c) => c.id)).toEqual(ids);
  expect(restored.round.hand.some((c) => c.mirror)).toBe(true);
  expect(() => bury(restored, ids, 'C')).toThrow();
});
it.each([0, 1, 2, 3, 4])('swaps exactly %i cards and keeps all other hand cards', (n) => {
  const r = newTable('KOZ6');
  bid(r, 12);
  const { hand, cache } = r.round;
  const original = [...hand];
  const give = hand.slice(0, n);
  const take = cache.slice(4 - n);
  trump(r, 'D');
  for (const c of take) toggleBury(r, c.id);
  if (n) expect(() => confirmSwap(r)).toThrow();
  for (const c of give) toggleBury(r, c.id);
  if (n === 4) expect(() => toggleBury(r, hand[5].id)).toThrow();
  toggleBury(r, cache[0].id);
  expect(() => confirmSwap(r)).toThrow();
  toggleBury(r, cache[0].id);
  expect(hand).toEqual(original);
  const restored = JSON.parse(JSON.stringify(r));
  confirmSwap(restored);
  expect(restored.phase).toBe('play');
  expect(restored.round.hand).toEqual([...original.slice(n), ...take]);
  expect(restored.round.usedPile).toEqual([...give, ...cache.slice(0, 4 - n)]);
  expect(restored.round.cache).toHaveLength(0);
});

it('keeps bids independent of the hidden four and lets rivals raise again until folded', () => {
  const r = newTable('KOZ6'),
    b = structuredClone(r);
  b.round.cache = [c(2, 'S'), c(3, 'H'), c(4, 'H'), c(5, 'D')];
  for (const run of [r, b]) {
    while (run.phase === 'bid') bid(run, run.round.auction.high + 1);
    expect(run.round.contract).toBe(0);
  }
  expect(r.round.auction.log).toEqual(b.round.auction.log);
});
it('enforces the trump lock, including for a leading Joker. Matching and cutting still work', () => {
  const j = mirrorCard(),
    h = c(5, 'H'),
    t = c(3, 'S');
  expect(legalCards([j, h, t], [], 'S', true)).toEqual([h]);
  expect(legalCards([j, t], [], 'S', true)).toEqual([j, t]);
  const table = [{ seat: 1, card: h }];
  expect(legalCards([j, c(3, 'H'), c(6, 'H')], table, 'S', true)).toEqual([j, c(6, 'H')]);
  expect(resolveCard(j, [], 'S')).toMatchObject({ copied: true, rank: 14, suit: 'S' });
  table.push({ seat: 2, card: t });
  const mirror = resolveCard(j, table, 'S');
  expect(mirror).toMatchObject({ copied: true, suit: 'S', rank: 3 });
  table.push({ seat: 3, card: mirror });
  expect(leader(table, 'S').seat).toBe(3);
  expect(leader([...table, { seat: 0, card: c(4, 'S') }], 'S').seat).toBe(0);
  expect(j.mirror).toBe(true);
});
it('keeps the lead and turn order through all four deals, including passing and scoring', () => {
  let missed = 0,
    met = 0;
  for (let seed = 0; seed < 12; seed++) {
    const r = newTable('game' + seed);
    for (let i = 0; i < 4; i++) {
      if (i) tableDeal(r);
      const s = r.round;
      while (r.phase === 'bid') bid(r, i % 2 ? 0 : s.auction.high + 1);
      if (r.phase === 'cache') {
        const { ids, koz } = planHand([...s.hand, ...s.cache]);
        bury(r, ids, koz);
      }
      const folded = new Set();
      let high = 4;
      for (const { seat, n } of s.auction.log) {
        expect(folded.has(seat)).toBe(false);
        if (n) {
          expect(n).toBeGreaterThan(high);
          high = n;
        } else folded.add(seat);
      }
      let first = s.contract;
      while (r.phase === 'play') {
        const card = chooseBot(s.hand, s.table, s.koz, 0, s.contract, s.table.length === 3, !s.trumpBroken);
        const d = play(r, [card.id]);
        expect(d.table.map((t) => t.seat)).toEqual([0, 1, 2, 3].map((i) => (first + i) % 4));
        first = d.winner;
      }
      expect(s.history).toHaveLength(12);
      expect(s.usedPile).toHaveLength(52);
      expect(new Set(s.usedPile.map((c) => c.id)).size).toBe(52);
      expect(r.phase).toBe('result');
      const result = r.results[i];
      const failed = s.taken[s.contract] < s.promise;
      if (failed) missed++;
      else met++;
      expect(result.delta).toEqual(s.taken.map((n, k) => (k === s.contract && failed ? -10 * s.promise : 10 * n)));
    }
    expect(() => tableDeal(r)).toThrow();
  }
  expect(met * missed).toBeGreaterThan(0);
});
it('keeps the sealed cards out of Solo sidecard draws and does not change a permanent deck', () => {
  const r = newRun('KOZ29', []),
    s = r.round;
  const before = structuredClone(r.changes);
  expect(s.cache).toHaveLength(4);
  expect(s.cache.some((c) => c.mirror)).toBe(true);
  expect(s.drawPile.some((c) => s.cache.includes(c))).toBe(false);
  bid(r, 8);
  bury(
    r,
    s.hand.slice(0, 4).map((c) => c.id),
    'S',
  );
  expect(() => play(r, ['MIRROR'], true)).toThrow();
  const mirror = play(r, ['MIRROR']).table[0].card;
  expect(mirror).toMatchObject({ copied: true, suit: 'S', rank: 14 });
  expect(r.changes).toEqual(before);
});
