import { bury } from '../src/core/auction.js';
import { collectCombo } from '../src/core/career.js';
import { expect, it } from 'vitest';
import { simulate } from '../tools/simulate.js';
import { fresh, backup, restore, validate, equip, build } from '../src/core/destem.js';
import {
  afterHours,
  bank,
  unbank,
  picks,
  options,
  newRun,
  bid,
  play,
  turnSide,
  nextRound,
  pickTrait,
  prepare,
  targetAt,
  payout,
  risk,
} from '../src/core/run.js';
import { dayKey, tierLimit, stampCount, styles, record } from '../src/core/career.js';
import { legalCards } from '../src/core/trick.js';
import { makeCard as c } from '../src/core/cards.js';
import { pvp, bonuses, loadout } from '../src/core/pvp.js';
import { jokers } from '../src/core/jokers.js';
import { settlement } from '../src/core/match.js';
const joker = (id) => ({ kind: 'joker', id });
it('banks a whole collection, swaps three active slots, exports and restores', async () => {
  const p = fresh(),
    r = newRun('ALBUM', []);
  r.phase = 'bank';
  r.cleared = 18;
  const ids = ['cay', 'simit', 'aga', 'lale', 'son'];
  r.changes = ids.map(joker);
  for (let i = 0; i < 5; i++) bank(r, p, 0);
  expect(p.album).toEqual(ids);
  expect(build(p.changes).held).toEqual(ids.slice(0, 3));
  expect(picks(r)).toBe(0);
  unbank(r, p, 4);
  expect(p.album).toEqual(ids.slice(0, 4));
  bank(r, p, 0);
  expect(() => equip(p, 'son')).toThrow();
  equip(p, 'simit');
  equip(p, 'son');
  expect(p.album).toHaveLength(5);
  expect(build(p.changes).held).toEqual(['cay', 'aga', 'son']);
  expect(await restore(await backup(p))).toEqual(p);
  expect(() => equip(p, 'kale')).toThrow();
});
it('imports a legacy active deck and rejects broken collection data', () => {
  const old = fresh();
  delete old.album;
  old.changes = [joker('lale')];
  expect(validate(old).album).toEqual(['lale']);
  expect(() => validate({ ...old, album: ['none'] })).toThrow();
});
it('awards a stamp only for victory and keeps Kasa rights in endless mode', () => {
  const p = fresh(),
    r = simulate('KOZ2');
  expect(r.cleared).toBe(18);
  afterHours(r);
  expect(() => afterHours(r)).toThrow();
  expect(r.phase).toBe('trait');
  expect(() => pickTrait(r, 'cut')).toThrow();
  pickTrait(r, 'chase');
  nextRound(r);
  expect(r.step).toBe(18);
  expect(r.round.target).toBe(70000);
  r.cleared = 29;
  r.daily = '2026-12-21';
  record(p, r);
  expect(tierLimit(p, 'classic')).toBe(2);
  expect(stampCount(p)).toBe(1);
  expect(p.daily.best).toBe(18);
  expect(p.longest).toBe(11);
  expect(picks(r)).toBe(5);
  expect(options(r).length).toBeGreaterThan(0);
});
it('all six starts deal a playable campaign, scaling to the last tier', () => {
  for (const style of Object.keys(styles)) {
    const r = newRun('100', [], false, style, 8);
    expect(r.retry).toBe(0);
    expect(r.round.target).toBe(240);
    for (let i = 0; i < 18; i++) {
      r.step = i;
      prepare(r);
      expect(targetAt(r)).toBeGreaterThan(0);
      bid(r, r.round.rival.bid + 1);
      bury(
        r,
        r.round.cache.map((c) => c.id),
        'H',
      );
      expect(play(r, [r.round.hand[0].id]).table.length).toBe(4);
    }
  }
});
it('changes only the scoring side card on a response and leaves the obligation untouched', () => {
  const r = newRun('KOZ7', []);
  bid(r, r.round.rival.bid + 1);
  bury(
    r,
    r.round.cache.map((c) => c.id),
    'H',
  );
  const s = r.round;
  expect(() => turnSide(r)).toThrow();
  play(r, ['S3']);
  expect(s.table.length).toBeGreaterThan(0);
  const legal = legalCards(s.hand, s.table, s.koz);
  const card = s.drawPile[0];
  turnSide(r);
  expect(s.side).toBe(card);
  expect(s.discardsLeft).toBe(1);
  expect(legalCards(s.hand, s.table, s.koz)).toEqual(legal);
  turnSide(r);
  expect(() => turnSide(r)).toThrow();
});
it('never risks more than the payable reward with capped interest', () => {
  const r = newRun('MONEY', []);
  for (const money of [0, 100])
    for (const n of [0, 1, 2, 3])
      for (const tier of [1, 6])
        for (let step = 0; step < 21; step++) {
          Object.assign(r, { money, step, tier, bid: n });
          r.round.handsLeft = 1;
          expect(payout(r).total).toBeGreaterThanOrEqual(risk(r));
        }
});
it('caps PvP deck bonuses at four after contract multiplication and pays nothing on a miss', () => {
  const p = { held: ['cay', 'aga', 'yildiz'], edge: 0, taken: 1, bid: 1, wonSuits: [], fired: [], previous: -1 };
  const card = c(14, 'S', 'cilali');
  const m = { trick: 1, koz: 'S', winner: 0, table: [{ seat: 0, card }] };
  const tags = bonuses(p, m, card);
  expect(tags).toContain('Chrome +1');
  expect(p.edge).toBe(4);
  expect(settlement(p, true)).toBe(24);
  expect(bonuses(p, m, card)).toEqual([]);
  expect(settlement({ ...p, bid: 2 }, true)).toBe(-40);
  expect(Object.keys(pvp).sort()).toEqual(Object.keys(jokers).sort());
});
it('limits PvP craft effects while leaving the full solo deck intact', () => {
  const changes = /** @type {any[]} */ (
    Array.from({ length: 8 }, (_, i) => ({ kind: 'copy', id: 'S14#' + (i + 1) }))
  );
  changes.unshift({ kind: 'boost', id: 'S14#8', value: 'wild' });
  expect(build(changes).cards).toHaveLength(60);
  const result = loadout(changes);
  expect(result.cards).toHaveLength(53);
  expect(result.used).toBe(4);
  expect(result.cards.at(-1).enhancement).toBe('wild');
});
it('Nazar requires a trump already on the table when the winner plays', () => {
  const winner = { seat: 0, card: c(14, 'S') },
    low = { seat: 1, card: c(2, 'S') };
  const player = () => ({ held: ['nazar'], edge: 0, taken: 1, bid: 1, wonSuits: [], fired: [], previous: -1 });
  const match = { trick: 1, koz: 'S', winner: 0, table: [winner, low] };
  expect(bonuses(player(), match, winner.card)).toEqual([]);
  match.table = [low, winner];
  expect(bonuses(player(), match, winner.card)).toEqual(['Orbit +2']);
});
it('rotates the daily on the local calendar and does not replace a newer best with an older run', () => {
  const p = fresh(),
    r = newRun('A', []);
  const eve = dayKey(new Date(2026, 11, 31, 23, 59));
  const day = dayKey(new Date(2027, 0, 1, 0, 1));
  expect(day).toBe('2027-01-01');
  r.daily = eve;
  r.cleared = 9;
  record(p, r);
  r.daily = day;
  r.cleared = 4;
  record(p, r);
  r.cleared = 2;
  record(p, r);
  r.daily = eve;
  record(p, r);
  expect(p.daily).toEqual({ day, best: 4 });
});
it('saves the best example of each combo across losses and backups', async () => {
  const p = fresh(),
    r = newRun('TEST', []);
  const trick = {
    table: [
      { card: { id: 'S9', suit: 'S', rank: 9, enhancement: null } },
      { card: { id: 'H4', rank: 4, suit: 'H' } },
    ],
    side: { id: 'D9', rank: 9, suit: 'D', enhancement: null },
    result: { score: 114, handType: 'PAIR', scoringIds: ['S9', 'D9'] },
  };
  collectCombo(p, r, trick);
  trick.result.score = 99;
  collectCombo(p, r, trick);
  collectCombo(p, { dev: true }, trick);
  expect(p.combos.PAIR.score).toBe(114);
  expect(p.combos.PAIR.wins).toBe(2);
  expect(p.combos.PAIR.cards).toHaveLength(2);
  expect(await restore(await backup(p))).toEqual(p);
  p.combos.PAIR.cards[0].rank = 18;
  expect(() => validate(p)).toThrow();
});
