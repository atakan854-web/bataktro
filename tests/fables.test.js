import { it, expect } from 'vitest';
import {
  newRun,
  bid,
  play,
  claim,
  retry,
  minimum,
  binding,
  redeem,
  picks,
  reroll,
  freeRoll,
  pickTrait,
  perkOptions,
  bonusGoal,
  bonusLevel,
} from '../src/core/run.js';
import { makeCard } from '../src/core/cards.js';
import { bury } from '../src/core/auction.js';
import { legalCards, signature } from '../src/core/trick.js';
import { lostMemory, mapEnding, relic, voice } from '../src/core/fables.js';
import { dawnDuel, firePay, tellLine } from '../src/core/voyage.js';
import { simulate } from '../tools/simulate.js';
function four(streak = 0, promise = 4, fire = false) {
  const r = newRun('KOZ129', []);
  const s = r.round;
  r.step = s.stop = 1;
  r.broken = streak;
  if (fire) r.flareAt = r.step;
  s.target = 1;
  bid(r, promise);
  bury(
    r,
    s.cache.map((c) => c.id),
    'D',
  );
  for (const id of ['D14', 'D13', 'D11', 'D10']) play(r, [id]);
  return r;
}
function finish(r) {
  const s = r.round;
  while (r.phase === 'play') play(r, [legalCards(s.hand, s.table, s.koz)[0].id]);
  if (r.phase === 'claim') claim(r);
  return r;
}
it('awards the first qualifying combo once and only after the gate is secured', () => {
  const r = four();
  expect(r.round.keepsake).toEqual({ id: 'PAIR', trick: 1 });
  expect(r.levels).toEqual({});
  const restored = JSON.parse(JSON.stringify(r));
  finish(restored);
  expect(restored.levels).toEqual({ PAIR: 2 });
  expect(restored.reward.relic).toBe('PAIR');
  expect(() => claim(restored)).toThrow();
  expect(restored.levels.PAIR).toBe(2);
  const fire = finish(four(0, 4, true));
  expect(fire.reward.gate).toBe(4);
  expect(fire.round.keepsake).toBeUndefined();
  expect(fire.levels).toEqual({});
});
it('does not grant the relic after a missed promise', () => {
  const missed = finish(four(1, 8));
  expect(missed.round.keepsake).toBeTruthy();
  expect(lostMemory(missed)).toContain('map tears');
  expect(lostMemory(finish(four()))).toBe('');
  expect(missed.broken).toBe(2);
  expect(missed.levels).toEqual({});
  expect(missed.phase).toBe('shop');
});
it('locks out a third missed raise even above the target and preserves the restriction on retry', () => {
  const r = finish(four(2, 8));
  expect(r.round.score).toBeGreaterThan(r.round.target);
  expect(r.round.status).toBe('lost');
  expect(r.round.contractPay).toBe(-8);
  expect(r.phase).toBe('bank');
  expect(r.levels).toEqual({});
  retry(r);
  expect(binding(r)).toBe(true);
  r.seals = 2;
  expect(() => redeem(r)).toThrow();
  r.seals = 5;
  redeem(r);
  expect(binding(r)).toBe(false);
  expect(r.seals).toBe(2);
  expect(() => redeem(r)).toThrow();
});
it('allows defending to escape a binding bid and makes late gates require two wins', () => {
  const r = newRun('KOZ3', []);
  r.broken = 2;
  bid(r, 0);
  expect(minimum(r)).toBe(1);
  finish(r);
  expect(r.phase).toBe('shop');
  expect(r.broken).toBe(0);
  expect(minimum(r, false, 6)).toBe(2);
  expect(minimum(r, true, 13)).toBe(2);
});
it('keeps signature replies legal and distinguishes equal-rank, highest and cheapest plays', () => {
  const table = [{ seat: 0, card: makeCard(5, 'H') }];
  const hand = [makeCard(5, 'D'), makeCard(6, 'H'), makeCard(13, 'H'), makeCard(14, 'S')];
  expect(signature(hand, table, 'S', 1, 0)).toBe(hand[0]);
  expect(signature(hand, table, 'S', 1, 2)).toBe(hand[2]);
  expect(signature(hand, table, 'S', 1, 3)).toBe(hand[0]);
  expect(signature(hand, [], 'S', 1, 1)).toBe(hand[3]);
  expect(signature(hand, [], 'S', 1, 4)).toBe(hand[1]);
  expect(signature(hand, table, 'S', 1, 1)).toBeUndefined();
});
it('gives the campaign 54 individual lines and 17 keepsakes', () => {
  const gates = Array.from({ length: 18 }, (_, i) => i);
  expect(new Set(gates.flatMap((i) => [1, 2, 3].map((seat) => voice(i, seat)))).size).toBe(54);
  expect(new Set(gates.slice(1).map((i) => relic(i).name)).size).toBe(17);
  expect(relic(0)).toBeNull();
  expect(relic(18)).toBeNull();
});
it('exercises the former nine-miss trace with a real choice between defending and spending seals', () => {
  const trace = [];
  const r = simulate('KOZ10', [], trace);
  expect(trace).toContain('redeem');
  expect(trace.some((t) => t === 'bid:0' || t === 'retry')).toBe(true);
  expect(r.duels.every((d) => d.broken <= 2)).toBe(true);
  expect(r.retry).toBe(0);
  expect(r.duels[9].broken).toBe(0);
});
function lastDawnCard(tie) {
  const r = newRun('DAWN', []),
    s = r.round;
  r.step = s.stop = r.cleared = 17;
  r.phase = 'play';
  r.boss = 'final';
  s.rival = { seat: 1, bid: 4 };
  s.contract = 1;
  s.promise = 4;
  s.history = (tie ? [0, 1, 3, 2, 1, 3, 0] : [0, 1, 2, 3, 0, 1, 0]).map((winner) => ({ winner }));
  s.taken = [0, 1, 2, 3].map((i) => s.history.filter((t) => t.winner === i).length);
  s.handsPlayed = 7;
  s.handsLeft = 1;
  s.score = s.target + 1;
  s.koz = 'C';
  s.hand = [makeCard(2, 'S')];
  s.others = [[makeCard(tie ? 5 : 14, 'S')], [makeCard(tie ? 14 : 5, 'S')], [makeCard(3, 'S')]];
  play(r, ['S2']);
  return r;
}
it('counts the eighth trick for three suns without inflating contract tricks', () => {
  const r = lastDawnCard(false);
  expect(r.phase).toBe('bank');
  expect(r.step).toBe(17);
  expect(r.round.score).toBeGreaterThan(r.round.target);
  expect(r.round.taken[0]).toBe(3);
  expect(r.round.taken[r.round.rival.seat]).toBe(3);
  expect(dawnDuel(r)).toMatchObject({ you: 3, them: 5, won: false });
  expect(r.round.status).toBe('lost');
});
it('a tied duel keeps the last gate shut even if the score is high', () => {
  const r = lastDawnCard(true);
  expect(r.round.score).toBeGreaterThan(r.round.target);
  expect(dawnDuel(r)).toMatchObject({ you: 2, them: 2, won: false });
  expect(r.cleared).toBe(17);
  expect(r.round.status).toBe('lost');
});
it('pays more fire coins each chapter and leaves Vault capacity unchanged until a fire victory', () => {
  expect([1, 3, 6, 9, 12, 17, 18].map(firePay)).toEqual([4, 6, 8, 10, 12, 14, 14]);
  const r = simulate('KOZ2');
  expect(r.round.history).toHaveLength(8);
  expect(dawnDuel(r).won).toBe(true);
  expect(picks(r)).toBe(5);
  const fire = simulate('KOZ7', [], [], 'classic', 1, [18]);
  expect(fire.round.target).toBe(72000);
  expect(fire.reward.gate).toBe(14);
  expect(fire.round.status).toBe('won');
  expect(picks(fire)).toBe(6);
  expect(picks({ ...fire, cleared: 17 })).toBe(3);
});
it('changes every lead and response pairing between adjacent tables', () => {
  let last = [];
  for (let step = 0; step <= 18; step++) {
    const lineup = [1, 2, 3].map((seat) => tellLine(step, seat));
    expect(new Set([...last, ...lineup]).size).toBe(last.length + 3);
    last = lineup;
  }
});
it('triple score grants one free boss shop roll before any seals are spent', () => {
  const r = four();
  r.boss = 'agir';
  r.seals = 5;
  expect(bonusGoal(r)).toBe(3);
  finish(r);
  pickTrait(r, perkOptions(r)[0]);
  const { seals, money } = r;
  expect(freeRoll(r)).toBe(true);
  reroll(r);
  expect(r).toMatchObject({ seals, money });
  expect(freeRoll(r)).toBe(false);
  reroll(r);
  expect(r.seals).toBe(seals - 3);
  expect(bonusGoal({ ...r, step: 17 })).toBe(0);
  expect(freeRoll(finish(four()))).toBe(false);
});
it('keeps the promised bonus level consistent when Brass key and Bonus Trick boost the same combo', () => {
  const r = four(),
    s = r.round;
  r.step = s.stop = 2;
  const id = r.lastHand.result.handType;
  s.keepsake = { id, trick: 4 };
  expect(bonusLevel(r)).toBe(3);
  claim(r, true);
  expect(bonusLevel(r)).toBe(3);
  s.hand = [makeCard(14, 'D')];
  s.others = [[makeCard(2, 'D')], [makeCard(3, 'D')], [makeCard(4, 'D')]];
  play(r, ['D14']);
  expect(r.levels[id]).toBe(3);
  expect(bonusLevel(r)).toBe(3);
});

it('keeps the map in the story without claiming a win over a stronger opening bidder', () => {
  expect(mapEnding({ you: 4, them: 1, rival: 3 })).toBe('');
  expect(mapEnding({ you: 2, them: 2, rival: 1 })).toContain('split');
  for (const [index, name] of ['Max', 'Luna', 'Kai'].entries()) {
    const line = mapEnding({ you: 1, them: 4, rival: index + 1 });
    expect(line).toContain(name);
    expect(line).toContain('map');
    expect(line).not.toContain('win');
  }
});
