import { distinctSuits } from '../src/core/cards.js';
import { dawnDuel } from '../src/core/voyage.js';
import { describe, it, expect } from 'vitest';
import {
  counter,
  picks,
  dawnRun,
  newRun,
  enterGate,
  bid,
  play,
  mustBid,
  minimum,
  prepare,
  payout,
  perkOptions,
  scoreTrick,
} from '../src/core/run.js';
import {
  resolveFlight,
  bossHint,
  callFinal,
  finalCall,
  limit,
  choices,
  roads,
  routeInfo,
} from '../src/core/flight.js';
import { blindName, orderFrom, freeze } from '../src/core/blinds.js';
import { legalCards } from '../src/core/trick.js';
import { bury } from '../src/core/auction.js';
import { makeCard, mirrorCard, sortCards } from '../src/core/cards.js';
import { lockedLoss, marks } from '../src/core/rivalry.js';
const start = (seed = 'SOUND') => dawnRun(seed, [], 1, 'fox');
function through(run, choice) {
  run.phase = 'portal';
  run.cleared = run.step + 1;
  const keys = choices(run);
  expect(keys).toContain(choice || keys[0]);
  enterGate(run, choice || keys[0]);
}
describe('Four-seat Dawn Run', () => {
  it('refunds reversed Dawn swaps even at zero, across reloads, and closes the undo window on play', () => {
    const r = dawnRun('FORGE', [], 1, 'smith');
    bid(r, 6);
    bury(
      r,
      r.round.cache.map((c) => c.id),
      'S',
    );
    const s = r.round;
    const start = s.side.id;
    const [first, second, third] = s.hand.filter((c) => !c.mirror).map((c) => c.id);
    expect(s.discardsLeft).toBe(3);
    play(r, [first], true);
    play(r, [second], true);
    play(r, [third], true);
    expect(s.discardsLeft).toBe(0);
    const reload = JSON.parse(JSON.stringify(r));
    play(reload, [second], true);
    expect(reload.round.discardsUsed).toBe(2);
    play(reload, [start], true);
    expect(reload.round.discardsLeft).toBe(3);
    expect(reload.round.discardsUsed).toBe(0);
    expect(reload.round.side.id).toBe(start);
    play(r, [second]);
    expect(s.leadSwaps).toBeUndefined();
  });
  it('seats the Long voyage boss across from the player without rotating old games', () => {
    const r = newRun('LONG', []);
    r.step = 2;
    prepare(r);
    expect(orderFrom(r.round, 0)).toEqual([0, 1, 2, 3]);
    r.seated = true;
    prepare(r);
    expect(orderFrom(r.round, 0)).toEqual([0, 2, 1, 3]);
    r.step++;
    prepare(r);
    expect(orderFrom(r.round, 0)).toEqual([0, 1, 2, 3]);
  });
  it('opens at the left, right, then opposite and keeps the fourth and eighth gates for bosses', () => {
    const seen = new Set();
    for (let i = 0; i < 18; i++) {
      const r = start('DAWN-' + i);
      const stops = new Set([0]);
      expect(limit(r)).toBe(8);
      expect(r.round.target).toBe(300);
      expect(blindName(r)).toBe('Opening');
      for (let step = 1; step <= 7; step++) {
        r.phase = 'portal';
        const opts = choices(r);
        expect(opts.length).toBe(2);
        expect(opts).toEqual(choices(JSON.parse(JSON.stringify(r))));
        if ([2, 5, 6].includes(step))
          expect(routeInfo(r, opts[0]).place).not.toBe(routeInfo(r, opts[1]).place);
        const key = opts[(i >> ((step - 1) % 4)) % 2];
        const path = routeInfo(r, key);
        through(r, key);
        expect(r.round.stop).toBe(path.place);
        expect(stops.has(path.place)).toBe(false);
        stops.add(path.place);
        if (step === 5) expect(r.round.target).toBe(key === 'purse' ? 4625 : 3700);
        expect(r.step).toBe(step);
        if (step === 4) {
          expect(r.round.escape).toBeTruthy();
          continue;
        }
        expect(r.phase).toBe('bid');
        expect(r.round.rival.seat).toBe([0, 1, 3, 1][step % 4]);
        expect(r.round.cache.length).toBe(4);
        expect(minimum(r)).toBe(step % 4 >= 2 ? 3 : 2);
        if (step % 4 === 3) {
          expect(mustBid(r)).toBe(true);
          expect(r.boss).toBe(roads[r.flight.roads.at(-1)].id);
          expect(r.round.stop).toBe(roads[r.flight.roads.at(-1)].boss);
          seen.add(r.boss);
          expect(orderFrom(r.round, 0)).toEqual([0, 2, 1, 3]);
        } else expect(r.boss).toBe('');
      }
    }
    expect([...seen].sort()).toEqual(['dawn', 'ember', 'ice', 'loom', 'tide', 'wax']);
  });
  it('rotates throws clockwise when the opening bidder is opposite, even after a save', () => {
    const r = start();
    through(r);
    through(r, 'steady');
    through(r, 'face');
    const copy = JSON.parse(JSON.stringify(r));
    bid(r, 0);
    expect(r.round.table.map((t) => t.seat)).toEqual([1, 3]);
    const card = legalCards(r.round.hand, r.round.table, r.round.koz)[0];
    const result = play(r, [card.id]);
    expect(result.table.map((t) => t.seat)).toEqual([1, 3, 0, 2]);
    bid(copy, 8);
    bury(
      copy,
      copy.round.cache.map((c) => c.id),
      'S',
    );
    const first = play(copy, [copy.round.hand[0].id]);
    expect(first.table.map((t) => t.seat)).toEqual([0, 2, 1, 3]);
  });
  it('a score alone cannot bail out a broken boss bid or tied defense', () => {
    const r = start();
    through(r);
    through(r, 'steady');
    through(r, 'face');
    const s = r.round;
    Object.assign(s, { score: 999999, contract: 0, promise: 5, handsLeft: 1, taken: [3, 2, 1, 1] });
    expect(lockedLoss(r)).toBe('missed');
    s.contract = 1;
    s.taken = [3, 4, 0, 0];
    expect(lockedLoss(r)).toBe('outpaced');
    s.taken = [4, 3, 0, 0];
    expect(lockedLoss(r)).toBe('');
  });
  it('Rime joins adjacent cards, preserves the left suit and replenishes a real reserve card', () => {
    const a = makeCard(3, 'S', 'cilali'),
      b = makeCard(6, 'H'),
      draw = makeCard(8, 'D');
    const s = { hand: [mirrorCard(), a, b, makeCard(12, 'C')], drawPile: [draw], usedPile: [] };
    freeze(s);
    expect(s.frost.joined).toMatchObject({ suit: 'S', rank: 9, enhancement: 'cilali', frozen: true });
    expect(s.hand).toEqual([mirrorCard(), s.frost.joined, draw, makeCard(12, 'C')]);
    expect(a.rank).toBe(3);
    expect(s.usedPile).toEqual([b]);
    expect(s.drawPile).toEqual([]);
  });
  it('Rime never duplicates, consumes the private four, or permanently upgrades a card', () => {
    const r = start();
    through(r);
    through(r, 'steady');
    through(r, 'face');
    r.order[1] = 'ice';
    r.flight.place = 11;
    prepare(r);
    const s = r.round;
    expect(s.hand.length).toBe(8);
    expect(s.cache.length).toBe(4);
    const sorted = sortCards(
      s.hand.map((c) => (c === s.frost.joined ? s.frost.a : c === s.frost.draw ? s.frost.b : c)),
      'suit',
    );
    expect(sorted.indexOf(s.frost.a) + 1).toBe(sorted.indexOf(s.frost.b));
    expect(s.frost.joined.rank).toBeLessThanOrEqual(14);
    const all = [...s.hand, ...s.others.flat(), s.side, ...s.cache, ...s.drawPile, ...s.usedPile];
    expect(new Set(all.map((c) => c.id)).size).toBe(52);
    expect(r.changes).toEqual([]);
    expect(perkOptions(r)).toContain('rime');
    r.traits = ['rime'];
    s.misses = 1;
    const result = scoreTrick(
      r,
      [s.hand, ...s.others].map((hand, seat) => ({ seat, card: hand.find((c) => !c.mirror) })),
    );
    expect(result.events.find((e) => e.jokerId === 'rime')?.xMult).toBe(2);
  });
  it('scouts show a second rival without consuming a card and take one extra swap', () => {
    const r = start();
    through(r);
    through(r, 'steady');
    expect(r.round.discardsLeft).toBe(3);
    bid(r, 0);
    expect(marks(r.round)).toHaveLength(2);
    expect(marks(r.round).map((m) => m.seat)).toEqual([3, 1]);
  });
  it('starts Snowcap after clearing Frost Pines and applies it to a non-trump win', () => {
    const r = start();
    r.flight.roads = ['frost'];
    const s = r.round;
    s.koz = 'C';
    const cards = [makeCard(10, 'H'), makeCard(10, 'D'), makeCard(3, 'S'), makeCard(13, 'H')].map(
      (card, seat) => ({ card, seat }),
    );
    const bonus = () => scoreTrick(r, cards).events.find((e) => e.jokerId === 'frost');
    r.step = 1;
    expect(bonus()).toBeUndefined();
    r.step = 2;
    expect(bonus()?.xMult).toBe(1.8);
    s.koz = 'H';
    expect(bonus()).toBeUndefined();
  });
  it('lets the defender come back against Vesper on suns when ordinary tricks finish 4–4', () => {
    const r = start();
    r.step = r.cleared = 7;
    r.flight.place = 17;
    r.order[2] = 'dawn';
    prepare(r);
    bid(r, 0);
    const s = r.round;
    Object.assign(s, {
      handsLeft: 2,
      handsPlayed: 6,
      history: Array.from({ length: 6 }, (_, i) => ({ winner: i % 2 })),
      taken: [3, 3, 0, 0],
      score: 9500,
      hand: [makeCard(3, 'C'), makeCard(14, 'H')],
      koz: 'H',
      others: [[makeCard(4, 'H')], [makeCard(5, 'C'), makeCard(2, 'H')], [makeCard(3, 'H')]],
      table: [
        { seat: 1, card: makeCard(14, 'C') },
        { seat: 3, card: makeCard(7, 'C') },
      ],
    });
    play(r, ['C3']);
    expect(s.taken).toEqual([3, 4, 0, 0]);
    expect(lockedLoss(r)).toBe('');
    expect(r.phase).toBe('play');
    play(r, ['H14']);
    expect(s.taken).toEqual([4, 4, 0, 0]);
    expect(dawnDuel(r)).toMatchObject({ you: 6, them: 4, won: true });
    expect(r.cleared).toBe(8);
    expect(s.status).toBe('won');
  });
  it('counts a Wild once for each missing suit in Prism, Stargazer and its link', () => {
    const r = dawnRun('RAIN', [], 1, 'star');
    r.changes = [{ kind: 'joker', id: 'gok' }];
    const s = r.round;
    s.side = makeCard(8, 'C');
    const cards = [makeCard(14, 'H', 'wild'), makeCard(5, 'H'), makeCard(6, 'C'), makeCard(7, 'S')];
    expect(distinctSuits(cards)).toBe(4);
    expect(distinctSuits([cards[0], cards[1], makeCard(3, 'H', 'wild')])).toBe(3);
    const table = cards.map((card, seat) => ({ card, seat }));
    const result = scoreTrick(r, table);
    expect(result.events.find((e) => e.jokerId === 'crew')?.addChips).toBe(70);
    expect(result.events.find((e) => e.jokerId === 'gok')?.xMult).toBe(3);
    const before = s.discardsLeft;
    resolveFlight(r, { table, result, before: 0, winner: 0 }, ['gok']);
    expect(s.discardsLeft).toBe(before + 1);
    expect(r.flight.focus).toBe(4);
  });
  it('uses the final bet once, checks actual winning suits and pays only on a clear', () => {
    const r = start();
    through(r);
    through(r);
    through(r);
    r.cleared = 4;
    r.phase = 'shop';
    r.money = 17;
    expect(() => callFinal(r, 'plain')).toThrow();
    r.money = 37;
    callFinal(r, 'trump');
    expect(r.money).toBe(19);
    expect(() => callFinal(r, 'plain')).toThrow();
    callFinal(r, 'cancel');
    expect(r.money).toBe(37);
    expect(() => callFinal(r, 'cancel')).toThrow();
    callFinal(r, 'plain');
    through(r);
    through(r);
    through(r);
    through(r);
    expect(() => callFinal(r, 'cancel')).toThrow();
    const win = {
      winner: 0,
      before: 1,
      trump: 'C',
      table: [{ card: makeCard(3, 'H') }, { card: makeCard(8, 'H') }],
    };
    r.round.history = [win, { ...win, trump: 'H' }, { ...win, winner: 2 }];
    expect(finalCall(r).count).toBe(1);
    r.round.history.push(win);
    expect(finalCall(r).won).toBe(false);
    r.cleared = 8;
    expect(finalCall(r).won).toBe(true);
    expect(picks(r)).toBe(3);
    r.round.history.pop();
    expect(picks(r)).toBe(2);
  });
  it('matches the last-seat Magpie trade preview to its score, including the Fuse link', () => {
    const r = dawnRun('GULL', [], 1, 'thief');
    r.changes = [{ kind: 'joker', id: 'kibrit' }];
    bid(r, 0);
    const s = r.round,
      out = makeCard(9, 'S'),
      ace = makeCard(14, 'D');
    Object.assign(s, {
      hand: [out, makeCard(2, 'C')],
      side: ace,
      koz: 'H',
      table: [makeCard(10, 'S'), makeCard(14, 'S'), makeCard(14, 'C')].map((card, i) => ({
        card,
        seat: i + 1,
      })),
    });
    counter(r, out.id);
    const before = scoreTrick({ ...r, round: { ...s, hand: s.hand.filter((c) => c !== ace) } }, [
      ...s.table,
      { seat: 0, card: ace },
    ]);
    expect(before.events.find((e) => e.jokerId === 'bond')?.xMult).toBe(2);
    expect(play(r, [ace.id]).score).toBe(before.score);
  });
  it('taxes only repeats of the last winning combo and fetches from reserve only on losses', () => {
    const r = start(),
      s = r.round;
    const cards = [s.hand, ...s.others].map((hand, seat) => ({ seat, card: hand.find((c) => !c.mirror) }));
    r.boss = 'wax';
    const original = scoreTrick(r, cards);
    s.history = [{ winner: 0, name: original.handName, result: original }, { winner: 1 }];
    s.taken[0] = 3;
    expect(bossHint(r)).toBe('New combo or 1 more win');
    expect(scoreTrick(r, cards).events.find((e) => e.jokerId === 'boss')?.xMult).toBe(0.5);
    r.boss = 'ember';
    const next = s.drawPile[0],
      old = s.side;
    resolveFlight(r, { winner: 0, before: 0, table: cards, result: original }, []);
    expect(s.side).toBe(old);
    resolveFlight(r, { winner: 1, before: 0, table: cards }, []);
    expect(s.side).toBe(next);
    expect(s.drawPile.at(-1)).toBe(old);
  });
  it('rotates trump every two tricks with Skiff and only pays fire coins before the final', () => {
    const r = start();
    through(r);
    through(r, 'steady');
    through(r, 'fire');
    r.order[1] = 'tide';
    r.flight.place = 8;
    prepare(r);
    bid(r, 6);
    bury(
      r,
      r.round.cache.map((c) => c.id),
      'S',
    );
    expect(payout(r, true).gate).toBe(6);
    for (let i = 0; i < 2; i++) {
      const s = r.round;
      play(r, [legalCards(s.hand, s.table, s.koz)[0].id]);
      expect(s.koz).toBe(i ? 'H' : 'S');
    }
    through(r);
    through(r, 'purse');
    through(r, 'raid');
    through(r, 'fire');
    expect(r.round.target).toBe(10200);
    bid(r, 0);
    expect(payout(r, true).gate).toBe(0);
  });
});
