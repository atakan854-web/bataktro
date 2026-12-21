import { it, expect } from 'vitest';
import { build, apply, backup, restore, fresh, undo } from '../src/core/destem.js';
import { unbank, bank, newRun, buy, picks, play, bid, nextRound, sell, reroll } from '../src/core/run.js';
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
  const r = newRun('ÇAY', []);
  r.round.target = 1;
  r.money = 10;
  bid(r, 1);
  const clone = JSON.parse(JSON.stringify(r));
  const ids = [r.round.hand[0].id];
  expect(play(r, ids)).toEqual(play(clone, ids));
  expect(r.money).toBe(25);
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
  const run = simulate('KOZ7');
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
    expect(() => action(m, 1, { type: 'koz', value: 'S' })).toThrow();
    action(m, 0, { type: 'koz', value: 'S' });
    for (let t = 1; t <= 5; t++) {
      expect(() => action(m, 0, { type: 'lock', value: ['fake'] })).toThrow();
      for (let i = 0; i < n; i++) auto(m, i);
      expect(m.phase).toBe('reveal');
      expect(m.players.reduce((a, p) => a + p.taken, 0)).toBe(t);
      action(m, 0, { type: 'next' });
    }
  }
  expect(m.phase).toBe('end');
});
it('settles both sides of a contract', () => {
  expect(settlement({ bid: 2, taken: 3, held: [] }, true)).toBe(42);
  expect(settlement({ bid: 2, taken: 1, held: [] }, true)).toBe(-40);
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

it('keeps a locked play secret until everyone commits, then sends only public cards', () => {
  const m = createMatch('gizli');
  join(m, fresh());
  join(m, fresh());
  action(m, 0, { type: 'start' });
  action(m, 1, { type: 'bid', value: 2 });
  action(m, 0, { type: 'bid', value: 1 });
  action(m, 1, { type: 'koz', value: 'D' });
  const first = m.players[0].round.hand[0].id;
  action(m, 0, { type: 'lock', value: [first] });
  const v = viewFor(m, 1);
  expect(v.reveal).toEqual([]);
  expect(v.players[0]).not.toHaveProperty('locked');
  expect(() => action(m, 0, { type: 'discard', value: [first] })).toThrow();
  auto(m, 1);
  expect(viewFor(m, 1).reveal[0].cards[0].id).toBe(first);
});

it('allows a human and five bots to play all 15 tricks and settle', () => {
  const room = new Room('bots');
  const h = room.attach('d'.repeat(32), fresh(), () => {});
  for (let i = 0; i < 5; i++) room.handle(h, { type: 'bot' });
  expect(() => room.handle(h, { type: 'bot' })).toThrow();
  room.handle(h, { type: 'start' });
  for (let d = 0; d < 3; d++) {
    room.handle(h, { type: 'bid', value: 1 });
    for (let t = 0; t < 5; t++) {
      const value = [room.match.players[0].round.hand[0].id];
      room.handle(h, { type: 'lock', value });
      expect(room.match.phase).toBe('reveal');
      room.handle(h, { type: 'next' });
    }
  }
  expect(room.match.phase).toBe('end');
});

it('can lose on the opening table and still reach Kasa', () => {
  const r = newRun('ILK', []);
  bid(r, 1);
  for (let i = 0; i < 4; i++) play(r, [r.round.hand[0].id]);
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
