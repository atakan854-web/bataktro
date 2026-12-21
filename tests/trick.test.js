import { bury, planHand } from '../src/core/auction.js';
import { it, expect } from 'vitest';
import { makeCard as c } from '../src/core/cards.js';
import {
  claim,
  canCounter,
  counter,
  undoCounter,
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
it('follows suit before cutting, must raise, overtrumps and gives equal trumps to the latest card', () => {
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
  expect(leader([...table, { seat: 3, card: c(10, 'S') }], 'S').seat).toBe(3);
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
    let first = s.contract;
    expect(s.table[0].seat).toBe(s.rival.seat);
    expect(s.usedPile).toHaveLength(4);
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
  bid(r, s.rival.bid + 1);
  bury(
    r,
    s.cache.map((c) => c.id),
    'H',
  );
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
  expect(() => bid(r, r.round.rival.bid)).toThrow();
  r.round.rival.bid = 1;
  const s = r.round;
  s.target = 1;
  s.hand = [c(14, 'C'), c(13, 'C'), c(2, 'D')];
  s.others = [
    [c(5, 'C'), c(6, 'C'), c(3, 'D')],
    [c(3, 'C'), c(4, 'C'), c(4, 'D')],
    [c(8, 'C'), c(7, 'C'), c(14, 'D')],
  ];
  bid(r, 2);
  bury(
    r,
    s.cache.map((c) => c.id),
    'C',
  );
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
  play(r, [legalCards(hand, r.round.table, r.round.koz)[0].id]);
  expect(upgrade(r)).toBe(false);
  expect(r.round.history).toHaveLength(1);
});
it('lets the player protect the cleared blind or risk exactly 3 and earn a level', () => {
  const outcomes = new Set();
  for (let i = 0; i < 40; i++) {
    const r = newRun('press' + i, []),
      s = r.round;
    s.target = 1;
    bid(r, s.rival.bid + 1);
    const plan = planHand([...s.hand, ...s.cache]);
    bury(r, plan.ids, plan.koz);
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
it('settles a decided blind without extra rewards and ends an impossible Pact immediately', () => {
  for (const boss of ['', 'zor']) {
    const r = newRun('ÇAY', []),
      s = r.round;
    r.boss = boss;

    s.rival.bid = 2;
    bid(r, 3);
    bury(
      r,
      s.cache.map((c) => c.id),
      'C',
    );
    s.target = 1;
    s.hand = [c(14, 'C'), c(2, 'D')];
    s.handsLeft = 2;
    s.others = [
      [c(3, 'C'), c(14, 'D')],
      [c(4, 'C'), c(13, 'D')],
      [c(5, 'C'), c(12, 'D')],
    ];
    play(r, ['C14']);
    if (boss) {
      expect(s.handsLeft).toBe(1);
      expect(s.loss).toBe('missed');
      expect(() => play(r, ['D2'])).toThrow();
    } else {
      expect(s.handsLeft).toBe(1);
      expect(r.reward.spare).toBe(0);
    }
    expect(r.phase).toBe(boss ? 'bank' : 'shop');
    if (!boss) expect(r.reward.wager).toBe(-3);
    else expect(r.money).toBe(1);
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
it('5♥ can be matched or raised. The latest 5 takes it, but Hearts still sets the suit', () => {
  const table = [{ seat: 0, card: c(5, 'H') }];
  const match = c(5, 'C'),
    raise = c(6, 'H'),
    low = c(4, 'H'),
    high = c(14, 'D'),
    cut = c(2, 'S');
  expect(legalCards([match, low, raise, high, cut], table, 'S')).toEqual([match, raise]);
  expect(legalCards([low, match], table, 'S')).toEqual([match]);
  expect(legalCards([match, cut], table, 'S')).toEqual([match, cut]);
  table.push({ seat: 1, card: match });
  expect(leader(table, 'S').seat).toBe(1);
  expect(legalCards([c(7, 'C'), raise], table, 'S')).toEqual([raise]);
  table.push({ seat: 2, card: c(5, 'D') });
  expect(leader(table, 'S').seat).toBe(2);
  expect(leader([...table, { seat: 3, card: raise }], 'S').seat).toBe(3);
  expect(leader([...table, { seat: 3, card: cut }], 'S').seat).toBe(3);
});
it('never cuts with an equal trump while still holding the opening suit', () => {
  const table = [{ seat: 0, card: c(5, 'H') }];
  const low = c(2, 'H'),
    raise = c(9, 'H'),
    trump = c(5, 'S'),
    match = c(5, 'C');
  expect(legalCards([trump, raise, low], table, 'S')).toEqual([raise]);
  expect(legalCards([trump, low], table, 'S')).toEqual([low]);
  expect(legalCards([trump, raise, match], table, 'S')).toEqual([raise, match]);
  expect(legalCards([trump, match], table, 'S')).toEqual([trump, match]);
  table.push({ seat: 1, card: trump });
  expect(legalCards([trump, low], table, 'S')).toEqual([low]);
  expect(legalCards([trump, match], table, 'S')).toEqual([trump]);
});
it('matches the live high rank and a non-trump never steals from trump', () => {
  const table = [
    { seat: 0, card: c(5, 'H') },
    { seat: 1, card: c(7, 'H') },
  ];
  const tie = c(7, 'C'),
    cut = c(7, 'S');
  expect(legalCards([c(5, 'C'), tie, c(4, 'H')], table, 'S')).toEqual([tie]);
  table.push({ seat: 2, card: cut });
  expect(leader([...table, { seat: 3, card: tie }], 'S').seat).toBe(2);
  expect(legalCards([tie, c(9, 'S')], table, 'S')).toEqual([c(9, 'S')]);
});
it.each([true, false])(
  'a defender plays all eight, profits per trick and has no miss penalty, stopped=%s',
  (breakBid) => {
    const r = newRun('KOZ7', []),
      s = r.round;
    expect(() => trump(r, 'D')).toThrow();
    bid(r, 0);
    expect(s.koz).toBe('D');
    expect(s.contract).toBe(2);
    expect(s.table[0].seat).toBe(2);
    s.target = 1;
    while (s.handsLeft > 1) {
      play(r, [legalCards(s.hand, s.table, s.koz)[0].id]);
      expect(r.phase).toBe('play');
    }
    // Fixture for the last trick of the same deal with a known scoreline.
    s.taken = [2, 1, breakBid ? 3 : 4, breakBid ? 1 : 0];
    s.koz = 'C';
    s.score = 200;
    s.table = [];
    s.hand = [c(14, 'C')];
    s.others = [[c(4, 'H')], [c(9, 'C')], [c(6, 'C')]];
    play(r, ['C14']);
    expect(s.taken[0]).toBe(3);
    expect(r.reward.wager).toBe(breakBid ? 6 : 3);
    expect(r.phase).toBe('shop');
  },
);
it('counter trades a legal answer for an overtaking Sidecard, preserving the trick and all cards', () => {
  const r = newRun('KOZ786', []),
    s = r.round;
  expect(canCounter(r)).toBe(false);
  bid(r, 0);
  expect(canCounter(r)).toBe(true);
  expect(() => counter(r, 'invalid')).toThrow();
  const before = s.hand.length;
  counter(r, 'H7');
  expect(s.side.id).toBe('H7');
  expect(s.hand).toHaveLength(before);
  expect(s.discardsLeft).toBe(1);
  expect(s.discardsUsed).toBe(1);
  expect(s.handsPlayed).toBe(0);
  expect(canCounter(r)).toBe(false);
  const copy = JSON.parse(JSON.stringify(r));
  undoCounter(copy);
  expect(copy.round.side.id).toBe('D14');
  expect(copy.round.hand.some((c) => c.id === 'H7')).toBe(true);
  expect(copy.round.discardsLeft).toBe(2);
  expect(copy.round.discardsUsed).toBe(0);
  expect(() => undoCounter(copy)).toThrow();
  expect(play(r, ['D14']).winner).toBe(0);
  expect(() => undoCounter(r)).toThrow();
});
it('counter cannot discard the last Heart to cut or substitute a card that cannot win', () => {
  const r = newRun('KOZ110', []),
    s = r.round;
  bid(r, 0);
  s.table = [{ seat: 3, card: c(5, 'H') }];
  s.koz = 'S';
  s.hand = [c(2, 'H')];
  for (const card of [c(3, 'S'), c(3, 'H'), c(14, 'D')]) {
    s.side = card;
    expect(() => counter(r, 'H2')).toThrow();
  }
  s.side = c(5, 'C');
  s.discardsLeft = 0;
  expect(() => counter(r, 'H2')).toThrow();
  s.discardsLeft = 1;
  counter(r, 'H2');
  expect(leader([...s.table, { seat: 0, card: s.hand[0] }], s.koz).seat).toBe(0);
});
it('keeps earned bid coins exactly once across a failed score target and retry', () => {
  const r = newRun('KOZ129', []),
    s = r.round;
  const start = r.money;
  s.target = 1e8;
  bid(r, 4);
  bury(
    r,
    r.round.cache.map((c) => c.id),
    'D',
  );
  for (const id of ['D14', 'D13', 'D11', 'D10']) play(r, [id]);
  while (r.phase === 'play') play(r, [legalCards(s.hand, s.table, s.koz)[0].id]);
  expect(r.phase).toBe('bank');
  expect(s.contractPay).toBe(9);
  expect(r.money).toBe(start + 9);
  retry(r);
  expect(r.money).toBe(start + 9);
});
it('upgrades an old live bid without replacing cards or creating a fake defender', () => {
  const r = newRun('KOZ7', []);
  const cards = r.round.hand;
  delete r.round.rival;
  upgrade(r);
  expect(r.round.rival.bid).toBe(4);
  bid(r, 5);
  bury(
    r,
    r.round.cache.map((c) => c.id),
    'D',
  );
  delete r.round.contract;
  delete r.round.promise;
  upgrade(r);
  expect(r.round.hand).toBe(cards);
  expect(r.round.contract).toBe(0);
  expect(r.round.promise).toBe(5);
});
