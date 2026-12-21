import { afterEach, expect, it, vi } from 'vitest';
import { fresh } from '../src/core/destem.js';
import { makeCard, mirrorCard } from '../src/core/cards.js';
import { createRng } from '../src/core/rng.js';
import { Room } from '../src/net/room.js';
import { action, auto, createMatch, join, viewFor } from '../src/core/match.js';

afterEach(() => vi.useRealTimers());

function prepare() {
  const m = createMatch('Masa');
  for (let i = 0; i < 2; i++) join(m, fresh());
  action(m, 0, { type: 'start' });
  action(m, 0, { type: 'bid', value: 3 });
  expect(viewFor(m, 1).players[0].bid).toBeNull();
  action(m, 1, { type: 'bid', value: 1 });
  auto(m, m.turn);
  action(m, 0, { type: 'koz', value: 'C' });
  return m;
}
it('rejects multiple cards, old actions, off-suit and underplays without changing the table', () => {
  const m = prepare();
  m.players[0].hand = [makeCard(9, 'H')];
  m.players[1].hand = [makeCard(2, 'H'), makeCard(12, 'H'), makeCard(14, 'C')];
  action(m, 0, { type: 'play', value: 'H9' });
  const before = structuredClone(m);
  for (const type of ['discard', 'lock', 'play']) {
    expect(() => action(m, 1, { type, value: ['H12'] })).toThrow();
  }
  for (const value of ['H2', 'C14']) expect(() => action(m, 1, { type: 'play', value })).toThrow();
  expect(m).toEqual(before);
  action(m, 1, { type: 'play', value: 'H12' });
  expect(m.winner).toBe(1);
  expect(() => action(m, 1, { type: 'next' })).toThrow();
  action(m, 0, { type: 'next' });
  expect(m.turn).toBe(1);
});
it('gives a tie to the last card played, including a wild trump', () => {
  const m = prepare();
  m.players[0].hand = [makeCard(9, 'H'), makeCard(12, 'S', 'wild')];
  m.players[1].hand = [makeCard(2, 'C'), makeCard(12, 'C')];
  action(m, 0, { type: 'play', value: 'H9' });
  action(m, 1, { type: 'play', value: 'C2' });
  action(m, 0, { type: 'next' });
  action(m, 1, { type: 'play', value: 'C12' });
  action(m, 0, { type: 'play', value: 'S12' });
  expect(m.winner).toBe(0);
  expect(m.players.map((p) => p.taken)).toEqual([1, 1]);
});
it('publishes each bot card separately and cancels a substitute when the guest returns', () => {
  vi.useFakeTimers();
  const room = new Room('reconnect');
  const seen = [];
  const h = room.attach('a'.repeat(32), fresh(), ({ state }) => seen.push(state.table.length));
  room.handle(h, { type: 'bot' });
  const g = room.attach('b'.repeat(32), fresh(), () => {});
  room.handle(h, { type: 'start' });
  expect(() => room.handle(h, { type: 'auto', value: 2 })).toThrow();
  room.detach(g);
  room.handle(h, { type: 'auto', value: 2 });
  room.handle(h, { type: 'bid', value: 5 });
  room.handle(h, { type: 'bury', value: room.match.players[0].cache.map((c) => c.id) });
  room.handle(h, { type: 'koz', value: 'D' });
  room.handle(h, { type: 'play', value: room.match.players[0].hand[0].id });
  expect(room.match.turn).toBe(1);
  vi.advanceTimersToNextTimer();
  expect(seen.slice(-3)).toEqual([0, 1, 2]);
  expect(room.match.turn).toBe(2);
  const recovered = room.attach('b'.repeat(32), fresh(), () => {});
  expect(recovered).toBe(g);
  vi.runAllTimers();
  expect(room.match.turn).toBe(2);
  room.detach(g);
  room.handle(h, { type: 'auto', value: 2 });
  vi.advanceTimersToNextTimer();
  expect(room.match.phase).toBe('reveal');
  expect(seen.at(-1)).toBe(3);
});
it('keeps the three hand deltas consistent with every final total', () => {
  const m = prepare();
  for (let deal = 0; deal < 3; deal++) {
    if (deal) {
      auto(m, 0);
      auto(m, 1);
      if (m.phase === 'cache') auto(m, m.turn);
      auto(m, m.turn);
    }
    for (let i = 0; i < 5; i++) {
      auto(m, m.turn);
      auto(m, m.turn);
      expect(m.phase).toBe('reveal');
      action(m, 0, { type: 'next' });
    }
  }
  for (const p of viewFor(m, 0).players) {
    expect(p.history).toHaveLength(3);
    expect(p.history.reduce((a, b) => a + b)).toEqual(p.points);
  }
});

it('treats a pass as a private, final decision and rotates the all-pass opener without a contract', () => {
  const m = createMatch('everyone-passes');
  for (let i = 0; i < 3; i++) join(m, fresh());
  action(m, 0, { type: 'start' });
  for (let first = 0; first < 3; first++) {
    expect(viewFor(m, 0).players.every((p) => !p.ready)).toBe(true);
    for (const value of [-1, 6, null, '0', false]) {
      expect(() => action(m, 0, { type: 'bid', value })).toThrow();
    }
    action(m, 0, { type: 'bid', value: 0 });
    expect(viewFor(m, 0).players[0]).toMatchObject({ bid: 0, ready: true });
    expect(viewFor(m, 1).players[0]).toMatchObject({ bid: null, ready: true });
    expect(() => action(m, 0, { type: 'bid', value: 1 })).toThrow();
    for (const i of [2, 1]) action(m, i, { type: 'bid', value: 0 });
    expect(m).toMatchObject({ phase: 'koz', turn: first, contract: -1 });
    expect(viewFor(m, first)).not.toHaveProperty('cache');
    expect(() => action(m, first, { type: 'bury', value: [] })).toThrow();
    expect(() => action(m, (first + 1) % 3, { type: 'koz', value: 'D' })).toThrow();
    auto(m, first);
    expect(m.turn).toBe(first);
    for (let t = 1; t <= 5; t++) {
      for (let i = 0; i < 3; i++) auto(m, m.turn);
      expect(m.phase).toBe('reveal');
      if (t === 5) for (const p of m.players) expect(p.delta).toBe(10 * p.taken);
      action(m, 0, { type: 'next' });
    }
  }
  expect(m.phase).toBe('end');
  expect(m.players.reduce((n, p) => n + p.points, 0)).toBe(150);
});

it('chooses the first tied seat, then pays defenders for tricks even below their own bids', () => {
  const m = createMatch('defense');
  for (let i = 0; i < 3; i++) join(m, fresh());
  action(m, 0, { type: 'start' });
  for (const i of [2, 1, 0]) action(m, i, { type: 'bid', value: i ? 4 : 0 });
  expect(m.contract).toBe(1);
  auto(m, m.turn);
  action(m, 1, { type: 'koz', value: 'H' });
  m.trick = 5;
  m.players[0].taken = 1;
  m.players[1].taken = 2;
  m.players[1].edge = 3;
  m.players[2].taken = 1;
  m.players[2].held = ['aga', 'nazar'];
  m.players[1].hand = [makeCard(12, 'H')];
  m.players[2].hand = [makeCard(12, 'H')];
  m.players[0].hand = [makeCard(12, 'D')];
  for (const i of [1, 2, 0]) auto(m, i);
  expect(m.winner).toBe(2);
  expect(m.players.map((p) => p.delta)).toEqual([10, -80, 21]);
  expect(m.players.map((p) => p.edgeHistory)).toEqual([[0], [0], [1]]);
});

it('allows an off-suit match instead of a raise and requires a match when no raise is available', () => {
  const m = prepare();
  m.players[0].hand = [makeCard(9, 'H')];
  m.players[1].hand = [makeCard(9, 'D'), makeCard(10, 'H'), makeCard(3, 'H')];
  action(m, 0, { type: 'play', value: 'H9' });
  const forced = structuredClone(m);
  forced.players[1].hand.splice(1, 1);
  expect(() => action(forced, 1, { type: 'play', value: 'H3' })).toThrow();
  action(forced, 1, { type: 'play', value: 'D9' });
  expect(forced.winner).toBe(1);
  action(m, 1, { type: 'play', value: 'D9' });
  expect(m.winner).toBe(1);
});

it('lets a bot pass, choose trump and open an all-pass round when its turn comes', () => {
  vi.useFakeTimers();
  const room = new Room('bot-pass');
  const host = room.attach('b'.repeat(32), fresh(), () => {});
  room.handle(host, { type: 'bot' });
  room.handle(host, { type: 'start' });
  const m = room.match;
  m.deal = 2;
  m.players[1].bid = null;
  m.players[1].hand = [
    makeCard(2, 'H'),
    makeCard(4, 'H'),
    makeCard(3, 'C'),
    makeCard(5, 'D'),
    makeCard(6, 'S'),
  ];
  room.handle(host, { type: 'bid', value: 0 });
  expect(m).toMatchObject({ contract: -1, turn: 1, phase: 'play', koz: 'H' });
  vi.advanceTimersToNextTimer();
  expect(m.table[0].seat).toBe(1);
  expect(m.turn).toBe(0);
});

it('awards Broker only to the winner of the bidding', () => {
  const m = createMatch('broker');
  for (let i = 0; i < 2; i++) join(m, { ...fresh(), changes: [{ kind: 'joker', id: 'ihale' }] });
  action(m, 0, { type: 'start' });
  for (let i = 0; i < 2; i++) action(m, i, { type: 'bid', value: 2 });
  auto(m, m.turn);
  action(m, 0, { type: 'koz', value: 'S' });
  m.players[0].hand = [makeCard(4, 'S'), makeCard(5, 'S'), makeCard(6, 'S'), makeCard(7, 'S')];
  m.players[1].hand = [makeCard(9, 'S'), makeCard(10, 'S'), makeCard(2, 'S'), makeCard(3, 'S')];
  for (const [a, b] of [
    ['S4', 'S9'],
    ['S10', 'S5'],
    ['S2', 'S6'],
    ['S7', 'S3'],
  ]) {
    action(m, m.turn, { type: 'play', value: a });
    action(m, m.turn, { type: 'play', value: b });
    action(m, 0, { type: 'next' });
  }
  expect(m.players.map((p) => p.taken)).toEqual([2, 2]);
  expect(m.players.map((p) => p.edge)).toEqual([2, 0]);
});

function withCache(seed, changes = []) {
  const m = createMatch(seed);
  join(m, fresh());
  join(m, { ...fresh(), changes });
  action(m, 0, { type: 'start' });
  for (const seat of [0, 1]) expect(viewFor(m, seat)).not.toHaveProperty('cache');
  action(m, 1, { type: 'bid', value: 3 });
  action(m, 0, { type: 'bid', value: 1 });
  return m;
}
it('offers exactly four undealt cards to one bidder and commits any four of the nine together', () => {
  const m = withCache('private', [
    { kind: 'copy', id: 'S14#1' },
    { kind: 'boost', id: 'D5', value: 'wild' },
  ]);
  const winner = viewFor(m, 1);
  const other = viewFor(m, 0);
  expect(winner.phase).toBe('cache');
  expect(other).not.toHaveProperty('cache');
  expect(other).not.toHaveProperty('cacheMirror');
  for (const p of other.players) {
    expect(p).not.toHaveProperty('hand');
    expect(p).not.toHaveProperty('cache');
    expect(p).not.toHaveProperty('cards');
  }
  const pool = [...winner.hand, ...winner.cache];
  expect(winner.hand).toHaveLength(5);
  expect(winner.cache).toHaveLength(4);
  expect(new Set(pool.map((c) => c.id)).size).toBe(9);
  const shuffled = createRng('private-1-1').shuffle(m.players[1].cards);
  pool.forEach((c, i) => {
    if (!c.mirror) expect(c).toEqual(shuffled[i]);
  });
  const four = [0, 2, 6, 8].map((i) => pool[i].id);
  const original = structuredClone(m);
  for (const value of [
    four.slice(1),
    [...four, pool[1].id],
    [...four.slice(1), four[1]],
    ['fake', ...four.slice(1)],
    'H2',
  ]) {
    expect(() => action(m, 1, { type: 'bury', value })).toThrow();
  }
  expect(() => action(m, 1, { type: 'koz', value: 'D' })).toThrow();
  expect(() => action(m, 0, { type: 'bury', value: four })).toThrow();
  expect(m).toEqual(original);
  action(m, 1, { type: 'bury', value: four });
  expect(m.phase).toBe('koz');
  expect(viewFor(m, 1).hand).toEqual(pool.filter((c) => !four.includes(c.id)));
  expect(viewFor(m, 1)).not.toHaveProperty('cache');
  expect(viewFor(m, 0).hand).toEqual(other.hand);
  expect(() => action(m, 1, { type: 'bury', value: four })).toThrow();
  action(m, 1, { type: 'koz', value: 'S' });
  expect(m.turn).toBe(1);
});

it('keeps the bidder’s four cards private on reconnect and lets a substitute finish the exchange', () => {
  vi.useFakeTimers();
  const room = new Room('rejoin-cache');
  const received = [];
  const bidder = () => received.at(-1);
  const delivered = [];
  const host = room.attach('a'.repeat(32), fresh(), ({ state }) => delivered.push(state));
  const reconnect = () => room.attach('b'.repeat(32), fresh(), ({ state }) => received.push(state));
  const guest = reconnect();
  room.handle(host, { type: 'start' });
  room.handle(host, { type: 'bid', value: 0 });
  room.handle(guest, { type: 'bid', value: 4 });
  expect(bidder().cache).toHaveLength(4);
  const original = structuredClone(bidder());
  room.detach(guest);
  reconnect();
  expect(bidder()).toEqual(original);
  room.detach(guest);
  room.handle(host, { type: 'auto', value: 1 });
  expect(room.match.phase).toBe('play');
  reconnect();
  vi.runAllTimers();
  expect(bidder().hand).toHaveLength(5);
  expect(bidder()).not.toHaveProperty('cache');
  expect(room.match.turn).toBe(1);
  for (const state of delivered) expect(state).not.toHaveProperty('cache');
});

it('deals one Mirror across ten hand slots and four private slots, independent of deck edits', () => {
  const slots = new Set();
  for (let i = 0; i < 100; i++) {
    const locate = (m) => {
      const cards = [...m.players[0].hand, ...m.players[1].hand, ...m.players[1].cache];
      expect(cards.filter((c) => c.mirror)).toEqual([mirrorCard()]);
      return cards.findIndex((c) => c.mirror);
    };
    const seed = 'mirror-position' + i;
    const slot = locate(withCache(seed));
    slots.add(slot);
    expect(locate(withCache(seed, [{ kind: 'remove', id: 'D4' }]))).toBe(slot);
  }
  expect(slots.size).toBe(14);
});
it('plays the Mirror as a trump ace on lead and as the last matching reply to a trump', () => {
  const m = prepare();
  m.players[0].hand = [mirrorCard()];
  m.players[1].hand = [makeCard(2, 'C')];
  action(m, 0, { type: 'play', value: 'MIRROR' });
  expect(m.table[0].card).toMatchObject({ id: 'MIRROR', rank: 14, suit: 'C', copied: true });
  const n = prepare();
  n.players[0].hand = [makeCard(10, 'C')];
  n.players[1].hand = [mirrorCard(), makeCard(14, 'C')];
  action(n, 0, { type: 'play', value: 'C10' });
  action(n, 1, { type: 'play', value: 'MIRROR' });
  expect(n.table[1].card).toMatchObject({ id: 'MIRROR', rank: 10, suit: 'C', copied: true });
  expect(n.winner).toBe(1);
});

it('lets the bot keep a Mirror, three strong trumps and an ace from the whole pool', () => {
  const m = withCache('bot-cards');
  m.players[1].hand = [
    makeCard(3, 'D'),
    makeCard(14, 'H'),
    makeCard(10, 'C'),
    makeCard(2, 'S'),
    makeCard(11, 'S'),
  ];
  m.players[1].cache = [mirrorCard(), makeCard(13, 'S'), makeCard(14, 'S'), makeCard(3, 'H')];
  auto(m, 1);
  expect(m.players[1].hand.map((c) => c.id).sort()).toEqual(['H14', 'MIRROR', 'S11', 'S13', 'S14']);
  auto(m, 1);
  expect(m.koz).toBe('S');
});
