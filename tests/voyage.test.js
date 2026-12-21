import { makeCard } from '../src/core/cards.js';
import { it, expect } from 'vitest';
import { newRun, retry, play, bid, claim, openPortal, nextRound, reroll, targetAt } from '../src/core/run.js';
import { bury } from '../src/core/auction.js';
import { chooseBot, legalCards } from '../src/core/trick.js';
import { crew, destination, tactic, gatePay } from '../src/core/voyage.js';
import { keeper } from '../src/ui/keepers.js';

function clearFirst(r) {
  r.round.target = 1;
  r.money = 10;
  bid(r, 4);
  bury(
    r,
    r.round.cache.map((c) => c.id),
    'D',
  );
  for (const id of ['D14', 'D13', 'D11', 'D10']) play(r, [id]);
  claim(r);
  return r;
}

it('visits 18 tables, with new casts and three tactics at each stop', () => {
  const tables = Array.from({ length: 18 }, (_, i) => destination(i));
  expect(new Set(tables.map((t) => t.place)).size).toBe(18);
  expect(new Set(tables.flatMap((t) => t.names.slice(1))).size).toBe(54);
  expect(new Set(tables.flatMap((t) => [1, 2, 3].map((seat) => keeper(t.index, seat)))).size).toBe(54);
  for (const t of tables) expect([1, 2, 3].map((seat) => tactic(t.index, seat)).sort()).toEqual([0, 1, 2]);
  expect(destination(18).place).toBe(tables[0].place);
  expect(crew({})).toEqual(tables[0].names);
});
it('changes the rival lead without changing its legal options', () => {
  const hand = [makeCard(2, 'S'), makeCard(3, 'S'), makeCard(9, 'H'), makeCard(12, 'H')];
  const lead = (style) => chooseBot(hand, [], 'D', 1, 0, false, false, style);
  expect(lead(1).rank).toBe(12);
  expect(lead(2).rank).toBe(2);
  hand.shift();
  expect(lead(0).rank).toBe(3);
});
it('restores the portal and charges a higher target for one deal without changing the deal', () => {
  const r = newRun('KOZ129', []);
  expect(() => openPortal(r)).toThrow();
  clearFirst(r);
  expect(() => nextRound(r, true)).toThrow();
  openPortal(r);
  const other = JSON.parse(JSON.stringify(r));
  expect(other.phase).toBe('portal');
  nextRound(r);
  nextRound(other, true);
  expect(other.round.hand).toEqual(r.round.hand);
  expect(other.round.target).toBe(Math.round(r.round.target * 1.2));
  expect(targetAt(other, 2)).toBe(targetAt(r, 2));
  expect(other.round.stop).toBe(1);
  expect(crew(other.round)).toEqual(destination(1).names);
  expect(() => nextRound(other, true)).toThrow();
});
it('grants fire coins only at settlement and never twice', () => {
  const a = clearFirst(newRun('KOZ129', []));
  const b = newRun('KOZ129', []);
  b.flareAt = 0;
  clearFirst(b);
  expect(b.reward.gate).toBe(gatePay);
  expect(b.money - a.money).toBe(gatePay);
  expect(() => claim(b)).toThrow();
  expect(b.money - a.money).toBe(gatePay);
});
it('earns seals on old saves and spends exactly three in place of coins', () => {
  const r = newRun('KOZ129', []);
  delete r.duels;
  delete r.seals;
  clearFirst(r);
  expect(r.duels[0]).toMatchObject({ you: 4, them: 0 });
  expect(r.seals).toBe(1);
  const rich = newRun('KOZ129', []);
  rich.seals = 2;
  clearFirst(rich);
  expect(rich.seals).toBe(3);
  rich.money = 0;
  reroll(rich);
  expect(rich.money).toBe(0);
  expect(rich.seals).toBe(0);
  expect(() => reroll(rich)).toThrow();
});
it('keeps the harder route through a failed deal without paying its prize or a seal', () => {
  const r = clearFirst(newRun('KOZ129', []));
  openPortal(r);
  nextRound(r, true);
  const s = r.round;
  const { money, seals } = r;
  const target = s.target;
  s.target = 1e8;
  bid(r, 0);
  while (r.phase === 'play') play(r, [legalCards(s.hand, s.table, s.koz)[0].id]);
  expect(r.phase).toBe('bank');
  expect(r.money).toBe(money + s.contractPay);
  expect(r.seals).toBe(seals);
  retry(r);
  expect(r.round.target).toBe(target);
  expect(r.round.stop).toBe(1);
  expect(r.money).toBe(money + s.contractPay);
});
