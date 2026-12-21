import { expect, it } from 'vitest';
import { fresh } from '../src/core/destem.js';
import { Room } from '../src/net/room.js';
import { action, auto, createMatch, join, viewFor } from '../src/core/match.js';

function prepare() {
  const m = createMatch('Masa');
  for (let i = 0; i < 2; i++) join(m, fresh());
  action(m, 0, { type: 'start' });
  return m;
}
it('keeps the locked preview private and identical to the revealed score', () => {
  const m = prepare();
  action(m, 0, { type: 'bid', value: 3 });
  expect(viewFor(m, 1).players[0].bid).toBeNull();
  action(m, 1, { type: 'bid', value: 1 });
  action(m, 0, { type: 'koz', value: 'C' });
  const ids = m.players[0].round.hand.slice(0, 5).map((c) => c.id);
  action(m, 0, { type: 'lock', value: ids });
  const { mine } = viewFor(m, 0);
  expect(mine.cards.map((c) => c.id)).toEqual(ids);
  expect(viewFor(m, 1).mine).toBeNull();
  expect(viewFor(m, 1).reveal).toEqual([]);
  auto(m, 1);
  expect(viewFor(m, 1).reveal[0]).toEqual(mine);
});
it('substitutes only for an offline guest until they reclaim their seat', () => {
  const room = new Room('reconnect');
  const h = room.attach('a'.repeat(32), fresh(), () => {});
  const g = room.attach('b'.repeat(32), fresh(), () => {});
  room.handle(h, { type: 'start' });
  expect(() => room.handle(h, { type: 'auto', value: 1 })).toThrow();
  room.detach(g);
  room.handle(h, { type: 'auto', value: 1 });
  room.handle(h, { type: 'bid', value: 4 });
  room.handle(h, { type: 'koz', value: 'D' });
  auto(room.match, 0);
  room.handle(h, { type: 'next' });
  expect(room.match.players[1].locked).toBeTruthy();
  const recovered = room.attach('b'.repeat(32), fresh(), () => {});
  expect(recovered).toBe(g);
  auto(room.match, 0);
  room.handle(h, { type: 'next' });
  expect(room.match.players[1].locked).toBeNull();
});
it('keeps the three hand deltas consistent with every final total', () => {
  const m = prepare();
  for (let deal = 0; deal < 3; deal++) {
    for (let i = 0; i < 5; i++) {
      for (let pass = 0; pass < 3; pass++) for (let seat = 0; seat < 2; seat++) auto(m, seat);
      expect(m.phase).toBe('reveal');
      action(m, 0, { type: 'next' });
    }
  }
  for (const p of viewFor(m, 0).players) {
    expect(p.history).toHaveLength(3);
    expect(p.history.reduce((a, b) => a + b)).toEqual(p.points);
  }
});
