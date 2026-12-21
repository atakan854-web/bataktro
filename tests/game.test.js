import { bury } from '../src/core/auction.js';
import { legalCards } from '../src/core/trick.js';
import { it, expect } from 'vitest';
import { build, apply, backup, restore, fresh, undo } from '../src/core/destem.js';
import {
  claim,
  unbank,
  bank,
  newRun,
  tradeIn,
  buy,
  picks,
  play,
  bid,
  nextRound,
  sell,
  reroll,
} from '../src/core/run.js';
import { createMatch, join, action, auto, viewFor, settlement } from '../src/core/match.js';
import { Room } from '../src/net/room.js';
import { simulate } from '../tools/simulate.js';

it('enforces copies, removal, suit, joker cap and budget on untrusted profiles', () => {
  expect(() => build([{ kind: 'copy', id: 'H40#1' }])).toThrow();
  const jokers = ['aga', 'lale', 'kale', 'gok'].map((id) => ({ kind: 'joker', id }));
  expect(() => build(jokers)).toThrow();
  expect(() => build([{ kind: 'joker', id: 'constructor' }])).toThrow();
  const boosts = build([])
    .cards.slice(0, 16)
    .map((c) => ({ kind: 'boost', id: c.id, value: 'kizil' }));
  expect(() => build(boosts)).toThrow();
  expect(build(boosts.slice(1)).budget).toBe(30);
  const copy = { kind: 'copy', id: 'S14#1' };
  const c = apply([copy], { kind: 'suit', id: copy.id, value: 'H' });
  expect(build(c).cards.at(-1).suit).toBe('H');
  expect(undo(c, copy)).toEqual([]);
  expect(build(apply(boosts.slice(0, 1), { kind: 'remove', id: 'S2' })).cards).toHaveLength(51);
});
it('round-trips a Turkish profile and rejects corruption', async () => {
  const p = { ...fresh(), name: 'Çağrı ♠', changes: [{ kind: 'joker', id: 'aga' }] };
  const code = await backup(p);
  expect(await restore(code)).toEqual(p);
  await expect(restore(code.replace('BTK1-', 'BTK1-0'))).rejects.toThrow();
});
it('replays the same deal after saving and pays interest, bid and hands', () => {
  const r = newRun('KOZ129', []);
  r.round.target = 1;
  r.money = 10;
  bid(r, 4);
  bury(
    r,
    r.round.cache.map((c) => c.id),
    'D',
  );
  const clone = JSON.parse(JSON.stringify(r));
  for (const id of ['D14', 'D13', 'D11', 'D10']) expect(play(r, [id])).toEqual(play(clone, [id]));
  claim(r);
  expect(r.reward).toMatchObject({ wager: 9, interest: 2, spare: 2 });
  expect(r.money).toBe(26);
  expect(r.phase).toBe('shop');
  const id = r.offers[0].id;
  buy(r, 0);
  expect(() => buy(r, 0)).toThrow();
  sell(r, id);
  reroll(r);
  expect(r.refresh).toBe(1);
  nextRound(r);
  expect(r.phase).toBe('bid');
});
it('banks only earned changes once and enforces pick count', () => {
  const r = newRun('AS', []);
  const p = fresh();
  r.phase = 'shop';
  r.money = 50;
  r.offers = ['copy', 'boost', 'remove', 'suit'].map((kind) => ({ kind, price: 1 }));
  buy(r, 0, 'H2');
  buy(r, 1, 'D3', 'wild');
  buy(r, 2, 'C2');
  buy(r, 3, 'S2', 'D');
  r.phase = 'bank';
  bank(r, p, 0);
  expect(build(p.changes).cards).toHaveLength(53);
  expect(() => bank(r, p, 0)).toThrow();
  r.cleared = 18;
  expect(picks(r)).toBe(4);
});
it('completes a full seeded 18-round run without overriding rules', () => {
  const run = simulate('KOZ2');
  expect(run.cleared).toBe(18);
  expect(picks(run)).toBe(5);
});
it.each([2, 3, 4, 5, 6])('plays to completion and hides bids and cards for %i seats', (n) => {
  const m = createMatch('oda');
  for (let i = 0; i < n; i++) join(m, fresh());
  action(m, 0, { type: 'start' });
  for (let d = 1; d <= 3; d++) {
    action(m, 0, { type: 'bid', value: 2 });
    const v = viewFor(m, 1);
    expect(v.players[0].bid).toBeNull();
    expect(v.players[0]).not.toHaveProperty('round');
    expect(() => action(m, 0, { type: 'bid', value: 3 })).toThrow();
    for (let i = 1; i < n; i++) action(m, i, { type: 'bid', value: 2 });
    expect(m.contract).toBe(0);
    expect(m.phase).toBe('cache');
    auto(m, 0);
    expect(() => action(m, 1, { type: 'koz', value: 'S' })).toThrow();
    action(m, 0, { type: 'koz', value: 'S' });
    for (let t = 1; t <= 5; t++) {
      const opener = m.turn;
      expect(() => action(m, opener, { type: 'play', value: 'fake' })).toThrow();
      for (let i = 0; i < n; i++) {
        expect(m.turn).toBe((opener + i) % n);
        auto(m, m.turn);
        expect(m.table).toHaveLength(i + 1);
      }
      expect(m.players.every((p) => p.hand.length === 5 - t)).toBe(true);
      expect(m.phase).toBe('reveal');
      expect(m.players.reduce((a, p) => a + p.taken, 0)).toBe(t);
      const winner = m.winner;
      action(m, 0, { type: 'next' });
      if (t < 5) expect(m.turn).toBe(winner);
    }
  }
  expect(m.phase).toBe('end');
});
it('settles both sides of a contract', () => {
  expect(settlement({ bid: 2, taken: 3, held: [] }, true)).toBe(42);
  expect(settlement({ bid: 2, taken: 1, held: [] }, true)).toBe(-40);
  expect(settlement({ bid: 2, taken: 1, edge: 4 }, false)).toBe(14);
  expect(settlement({ bid: 0, taken: 3, edge: 0 }, false)).toBe(30);
  expect(settlement({ bid: 0, taken: 0, edge: 0 }, false)).toBe(0);
});
it('reconnects with a private key and rejects a non-host start', () => {
  const r = new Room('seed');
  const h = r.attach('a'.repeat(32), fresh(), () => {});
  const p = r.attach('b'.repeat(32), fresh(), () => {});
  expect(() => r.handle(p, { type: 'start' })).toThrow();
  r.handle(h, { type: 'start' });
  r.detach(p);
  expect(() => r.attach('c'.repeat(32), fresh(), () => {})).toThrow();
  expect(r.attach('b'.repeat(32), fresh(), () => {})).toBe(p);
});

it('shows a throw immediately but never exposes the remaining hand', () => {
  const m = createMatch('gizli');
  join(m, fresh());
  join(m, fresh());
  action(m, 0, { type: 'start' });
  action(m, 1, { type: 'bid', value: 2 });
  action(m, 0, { type: 'bid', value: 1 });
  auto(m, 1);
  action(m, 1, { type: 'koz', value: 'D' });
  const card = m.players[1].hand.find((c) => !c.mirror);
  const play = { type: 'play', value: card.id };
  expect(() => action(m, 0, play)).toThrow();
  action(m, 1, play);
  expect(() => action(m, 1, play)).toThrow();
  const v = viewFor(m, 0);
  expect(v.table).toEqual([{ seat: 1, card }]);
  expect(v.players[1]).not.toHaveProperty('hand');
  expect(v.players[1]).not.toHaveProperty('cards');
  expect(v.turn).toBe(0);
  auto(m, 0);
  expect(m.phase).toBe('reveal');
  expect(v.table).toHaveLength(1);
});

it('allows a human and five bots to play all 15 tricks and settle', async () => {
  const { vi } = await import('vitest');
  const { legalCards } = await import('../src/core/trick.js');
  vi.useFakeTimers();
  try {
    const room = new Room('bots');
    const h = room.attach('d'.repeat(32), fresh(), () => {});
    for (let i = 0; i < 5; i++) room.handle(h, { type: 'bot' });
    expect(() => room.handle(h, { type: 'bot' })).toThrow();
    room.handle(h, { type: 'start' });
    for (let d = 0; d < 3; d++) {
      room.handle(h, { type: 'bid', value: 1 });
      if (room.match.phase === 'cache')
        room.handle(h, { type: 'bury', value: room.match.players[0].cache.map((c) => c.id) });
      if (room.match.phase === 'koz') room.handle(h, { type: 'koz', value: 'S' });
      for (let t = 0; t < 5; t++) {
        vi.runAllTimers();
        const { hand, table, koz, turn } = viewFor(room.match, 0);
        expect(turn).toBe(0);
        room.handle(h, { type: 'play', value: legalCards(hand, table, koz)[0].id });
        vi.runAllTimers();
        expect(room.match.phase).toBe('reveal');
        room.handle(h, { type: 'next' });
      }
    }
    expect(room.match.phase).toBe('end');
  } finally {
    vi.useRealTimers();
  }
});

it('can lose on the opening table and still reach Kasa', () => {
  const r = newRun('ILK', []);
  bid(r, r.round.rival.bid + 1);
  bury(
    r,
    r.round.cache.map((c) => c.id),
    'H',
  );
  const s = r.round;
  s.target = 1e6;
  while (r.phase === 'play') play(r, [legalCards(s.hand, s.table, s.koz)[0].id]);
  expect(r.phase).toBe('bank');
  expect(r.cleared).toBe(0);
  expect(picks(r)).toBe(1);
});

it('returns a Kasa pick even after saving and allows choosing a different item', () => {
  const p = fresh(),
    r = newRun('KOZ7', []);
  r.phase = 'bank';
  r.changes = [
    { kind: 'copy', id: 'S14#1' },
    { kind: 'joker', id: 'fincan' },
  ];
  bank(r, p, 0);
  const saved = JSON.parse(JSON.stringify(r));
  unbank(saved, p, 0);
  expect(picks(saved)).toBe(1);
  expect(p.changes).toEqual([]);
  bank(saved, p, 1);
  expect(build(p.changes).held).toEqual(['fincan']);
});
it('undoing a copy refunds dependent picks but keeps unrelated choices', () => {
  const p = fresh(),
    r = newRun('KOZ7', []);
  r.cleared = 18;
  r.phase = 'bank';
  r.changes = [
    { kind: 'copy', id: 'S14#1' },
    { kind: 'joker', id: 'cay' },
    { kind: 'boost', id: 'S14#1', value: 'cifte' },
  ];
  for (let i = 0; i < 3; i++) bank(r, p, 0);
  unbank(r, p, 0);
  expect(picks(r)).toBe(4);
  expect(p.changes).toEqual([{ kind: 'joker', id: 'cay' }]);
});
it('restores replaced enhancements on unbank', () => {
  const c = { kind: 'boost', id: 'S14', value: 'wild' };
  const p = { ...fresh(), changes: [c] },
    r = newRun('test', p.changes);
  r.phase = 'bank';
  r.changes = [{ ...c, value: 'kizil' }];
  bank(r, p, 0);
  unbank(r, p, 0);
  expect(p.changes).toEqual([c]);
});
it('trades one of five equipped Jokers atomically at its resale value', () => {
  const run = newRun('TEST', []);
  run.changes = ['yildiz', 'simit', 'kale', 'cay', 'son'].map((id) => ({ kind: 'joker', id }));
  run.phase = 'shop';
  run.money = 2;
  run.offers = [{ kind: 'joker', id: 'nazar', price: 7 }];
  const original = structuredClone(run);
  expect(() => tradeIn(run, 0, 'yildiz')).toThrow();
  expect(run).toEqual(original);
  run.money++;
  tradeIn(run, 0, 'yildiz');
  expect(run.money).toBe(0);
  expect(run.purchased[0]).toMatchObject({ traded: 'yildiz', price: 3 });
  expect(run.offers[0]).toBeNull();
  expect(build(run.changes, false).held).toEqual(['simit', 'kale', 'cay', 'son', 'nazar']);
});
