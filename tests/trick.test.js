import { it, expect } from 'vitest';
import { makeCard as c } from '../src/core/cards.js';
import {
  claim,
  chooseSide,
  scanCost,
  scoreTrick,
  newRun,
  prepare,
  bid,
  play,
  pickTrait,
  trump,
  upgrade,
  retry,
} from '../src/core/run.js';
import { leader, legalCards, obligation } from '../src/core/trick.js';
it('follows suit before cutting, must raise, overtrumps and keeps ties with the first card', () => {
  const table = [{ seat: 1, card: c(10, 'H') }];
  const nine = c(9, 'H'),
    jack = c(11, 'H'),
    wild = c(12, 'C', 'wild'),
    low = c(2, 'S'),
    off = c(14, 'D');
  expect(legalCards([nine, jack, wild, low], table, 'S')).toEqual([jack]);
  expect(legalCards([nine, wild], table, 'S')).toEqual([nine]);
  expect(obligation([low, off], table, 'S').rule).toBe('cut');
  table.push({ seat: 2, card: c(10, 'S') });
  expect(legalCards([low, off, wild], table, 'S')).toEqual([wild]);
  expect(legalCards([nine, jack, wild], table, 'S')).toEqual([nine, jack]);
  expect(obligation([off], table, 'S').rule).toBe('free');
  expect(leader([...table, { seat: 3, card: c(10, 'S') }], 'S').seat).toBe(2);
});
it('deals a shared deck, preserves all 52 cards and lets the winner open each trick', () => {
  for (let seed = 0; seed < 40; seed++) {
    const r = newRun('turn' + seed, []),
      s = r.round;
    s.target = 1e9;
    bid(r, 0);
    expect(() =>
      play(
        r,
        s.hand.slice(0, 2).map((c) => c.id),
      ),
    ).toThrow();
    let first = 0;
    while (r.phase === 'play') {
      const { winner, table, result } = play(r, [legalCards(s.hand, s.table, s.koz)[0].id]);
      expect(table.map((t) => t.seat)).toEqual([0, 1, 2, 3].map((i) => (first + i) % 4));
      expect(!!result).toBe(!winner);
      first = winner;
      if (s.table.length) expect(() => play(r, [legalCards(s.hand, s.table, s.koz)[0].id], true)).toThrow();
      const all = [
        ...s.hand,
        ...s.others.flat(),
        s.side,
        ...s.usedPile,
        ...s.table.map((t) => t.card),
        ...s.drawPile,
      ];
      expect(new Set(all.map((c) => c.id)).size).toBe(52);
    }
    expect(s.history).toHaveLength(8);
    expect(s.taken.reduce((a, b) => a + b)).toBe(8);
    const previous = s.history[0].table[0].card;
    retry(r);
    expect(r.retry).toBe(0);
    expect(r.round.hand).toHaveLength(8);
    expect(r.round).not.toBe(s);
    expect(() => retry(r)).toThrow();
    expect(r.round.usedPile).not.toContain(previous);
  }
});
it('allows a tactical swap without spending a trick, and scores the open side card', () => {
  const r = newRun('ÇAY', []),
    s = r.round;
  trump(r, 'H');
  bid(r, 2);
  const side = s.side;
  play(r, ['C14'], true);
  expect(s.side.id).toBe('C14');
  expect(s.hand).toContain(side);
  expect(s.handsLeft).toBe(8);
  expect(s.discardsLeft).toBe(1);
  const d = play(r, ['H14']);
  expect(d.winner).toBe(0);
  expect(d.result.scoringIds).toContain('C14');
  expect(s.score).toBe(d.score);
});
it('enforces the boss and only grants one mastery per win', () => {
  const r = newRun('RUN', []);
  r.step = 2;
  r.cleared = 2;
  r.order = ['zor', 'agir', 'sessiz'];
  prepare(r);
  expect(() => bid(r, 0)).toThrow();
  const s = r.round;
  s.target = 1;
  s.hand = [c(14, 'C'), c(13, 'C'), c(2, 'D')];
  s.others = [
    [c(5, 'C'), c(6, 'C'), c(3, 'D')],
    [c(3, 'C'), c(4, 'C'), c(4, 'D')],
    [c(8, 'C'), c(7, 'C'), c(14, 'D')],
  ];
  trump(r, 'C');
  bid(r, 2);
  play(r, ['C14']);
  expect(r.phase).toBe('play');
  play(r, ['C13']);
  while (r.phase === 'play') play(r, [legalCards(s.hand, s.table, s.koz).at(-1).id]);
  if (r.phase === 'claim') claim(r);
  expect(r.phase).toBe('trait');
  pickTrait(r, 'tea');
  expect(r.traits).toEqual(['tea']);
  expect(() => pickTrait(r, 'cut')).toThrow();
});
it('keeps the saved opening cards on upgrade and does not redeal an active v2 table', () => {
  const r = newRun('NAZAR62', []);
  const hand = r.round.hand;
  delete r.format;
  expect(upgrade(r)).toBe(true);
  expect(r.round.hand).toEqual(hand);
  bid(r, 0);
  play(r, [hand[0].id]);
  expect(upgrade(r)).toBe(false);
  expect(r.round.history).toHaveLength(1);
});
it('lets the player protect the cleared blind or risk exactly 3 and earn a level', () => {
  const outcomes = new Set();
  for (let i = 0; i < 40; i++) {
    const r = newRun('press' + i, []),
      s = r.round;
    s.target = 1;
    bid(r, 0);
    while (r.phase === 'play') play(r, [legalCards(s.hand, s.table, s.koz).at(-1).id]);
    if (r.phase !== 'claim') continue;
    const safe = structuredClone(r);
    claim(safe);
    expect(() => claim(safe)).toThrow();
    const bonusType = r.lastHand.result.handType;
    claim(r, true);
    expect(r.phase).toBe('play');
    expect(s.table).toEqual([]);
    const result = play(r, [s.hand[0].id]);
    const won = !result.winner;
    outcomes.add(won);
    expect(r.money).toBe(safe.money - (won ? 0 : 3));
    expect(r.levels[bonusType] ?? 1).toBe(won ? 2 : 1);
    expect(r.phase).toBe('shop');
    expect(r.cleared).toBe(1);
  }
  expect(outcomes.size).toBe(2);
});
it('waits for the contract and charges a missed ordinary bid only at the end', () => {
  for (const boss of ['', 'zor']) {
    const r = newRun('ÇAY', []),
      s = r.round;
    r.boss = boss;
    trump(r, 'C');
    bid(r, 3);
    s.target = 1;
    s.hand = [c(14, 'C'), c(2, 'D')];
    s.handsLeft = 2;
    s.others = [
      [c(3, 'C'), c(14, 'D')],
      [c(4, 'C'), c(13, 'D')],
      [c(5, 'C'), c(12, 'D')],
    ];
    play(r, ['C14']);
    expect(r.phase).toBe('play');
    play(r, ['D2']);
    expect(r.phase).toBe(boss ? 'bank' : 'shop');
    if (!boss) expect(r.reward.wager).toBe(-3);
  }
});
it('Satellite needs a scoring Sidecard, Pursuit needs an opponent lead', () => {
  const r = newRun('TEST', []);
  const cards = [c(4, 'C'), c(6, 'C'), c(3, 'C'), c(9, 'S')].map((card, i) => ({ card, seat: (i + 1) % 4 }));
  r.round.koz = 'S';
  r.round.side = c(9, 'H');
  r.traits = ['link', 'chase'];
  const score = () =>
    scoreTrick(r, cards)
      .events.filter((e) => e.xMult)
      .map((e) => e.jokerId);
  expect(score()).toEqual(['link', 'chase']);
  r.round.side = c(2, 'D');
  expect(score()).toEqual(['chase']);
  cards.unshift(cards.pop());
  expect(score()).toEqual([]);
});
it('trades a reserve Sidecard only once and never bypasses Blackout', () => {
  const r = newRun('ORBIT', []);
  r.money = 30;
  expect(() => chooseSide(r, 0)).toThrow();
  r.step = 3;
  prepare(r);
  r.boss = 'sessiz';
  expect(() => chooseSide(r, 1)).toThrow();
  r.boss = '';
  const s = r.round;
  const old = s.side,
    target = s.drawPile[1];
  r.money = scanCost(r) - 1;
  expect(() => chooseSide(r, 1)).toThrow();
  r.money = 30;
  chooseSide(r, 1);
  expect(s.side).toBe(target);
  expect(s.drawPile[1]).toBe(old);
  expect(r.money).toBe(18);
  expect(s.discardsLeft).toBe(2);
  expect(() => chooseSide(r, 2)).toThrow();
});
