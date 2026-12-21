import { afterEach, expect, it, vi } from 'vitest';
import { fresh } from '../src/core/destem.js';
import { makeCard } from '../src/core/cards.js';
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
it('breaks identical throws by order of play, including a wild trump', () => {
  const m = prepare();
  m.players[0].hand = [makeCard(9, 'H'), makeCard(12, 'S', 'wild')];
  m.players[1].hand = [makeCard(2, 'C'), makeCard(12, 'C')];
  action(m, 0, { type: 'play', value: 'H9' });
  action(m, 1, { type: 'play', value: 'C2' });
  action(m, 0, { type: 'next' });
  action(m, 1, { type: 'play', value: 'C12' });
  action(m, 0, { type: 'play', value: 'S12' });
  expect(m.winner).toBe(1);
  expect(m.players[1].taken).toBe(2);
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
      auto(m, m.contract);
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
