import { it, expect } from 'vitest';
import {
  newRun,
  bank,
  unbank,
  afterHours,
  trophyAvailable,
  finalPicks,
  takeDelivery,
  rescue,
  rescueCard,
  counter,
  scoreTrick,
  prepare,
  bid,
  claim,
  play,
  retry,
  challengeOffer,
  huntOffer,
  minimum,
  openingGoal,
  nextRound,
  picks,
  gift,
  buy,
  sell,
  reroll,
  deckOf,
  payout,
  targetAt,
} from '../src/core/run.js';

import { makeCard as c } from '../src/core/cards.js';
import { bury } from '../src/core/auction.js';
import { announce, guard, capture, collectPins, wearPin, pin, hasSkill } from '../src/core/rivalry.js';
import { fresh, backup, restore, validate } from '../src/core/destem.js';
import { record, applyEcho } from '../src/core/career.js';
import { legalCards } from '../src/core/trick.js';
function opening() {
  const r = newRun('KOZ129', []);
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
it('offers two distinct free Joker choices even in debt. A sale, reroll or reload cannot restore the gift', () => {
  for (const i of [0, 1]) {
    const r = opening();
    expect(r.offers[0].id).not.toBe(r.offers[1].id);
    r.money = -2;
    expect(gift(r, 1 - i)).toBe(true);
    const id = r.offers[i].id;
    buy(r, i);
    expect(deckOf(r).held).toEqual([id]);
    expect(r.money).toBe(-2);
    expect(gift(r, 1 - i)).toBe(false);
    expect(() => buy(r, 1 - i)).toThrow();
    sell(r, id);
    r.money = 50;
    reroll(r);
    expect(gift(JSON.parse(JSON.stringify(r)), 0)).toBe(false);
  }
});
it('a publicly marked lead is held back when it would lose and never overrides legal replies', () => {
  const high = c(13, 'S'),
    low = c(3, 'S');
  const s = {
    others: [[high, low, c(5, 'H')]],
    table: [],
    rival: { seat: 1 },
    stop: 0,
    koz: 'D',
    mark: null,
  };
  announce(s);
  expect(guard(s, 1)).toBe(high);
  s.table = [{ seat: 0, card: c(14, 'S') }];
  expect(guard(s, 1)).toBe(low);
  s.table = [{ seat: 0, card: c(2, 'H') }];
  expect(guard(s, 1)).toBeUndefined();
  s.table = [{ seat: 0, card: c(7, 'S') }];
  expect(guard(s, 1)).toBe(high);
});
it('pays one bounty per deal and Blackout never refills from capture alone', () => {
  for (const boss of ['', 'sessiz']) {
    const r = newRun('CAPTURE', []);
    r.boss = boss;
    const s = r.round;
    s.discardsLeft = 0;
    announce(s);
    const detail = { table: [{ seat: s.rival.seat, card: s.mark.card }], winner: 0 };
    capture(r, detail);
    capture(r, detail);
    expect(s.discardsLeft).toBe(boss ? 0 : 1);
    expect(payout(r).bounty).toBe(3);
  }
});
it('ends a lost defense under the Pact at once and keeps earned pay across a retry', () => {
  const r = newRun('PACT', []);
  r.step = 2;
  r.order[0] = 'zor';
  prepare(r);
  const s = r.round;
  s.rival.bid = 1;
  bid(r, 0);
  s.taken[0] = 2;
  s.table = [
    { seat: 1, card: c(14, 'S') },
    { seat: 2, card: c(10, 'S') },
    { seat: 3, card: c(7, 'S') },
  ];
  s.contract = 1;
  s.koz = 'S';
  s.hand = [c(4, 'S')];
  const money = r.money;
  play(r, ['S4']);
  expect(r.phase).toBe('bank');
  expect(s.loss).toBe('stopped');
  expect(r.money).toBe(money + 2);
  retry(r);
  expect(r.money).toBe(money + 2);
  expect(r.round.loss).toBeUndefined();
});
function showdown(raise = 0) {
  const r = opening();
  r.step = 2;
  r.phase = 'portal';
  r.cleared = 3;
  r.round.history[0].score = 3800;
  const offer = challengeOffer(r);
  expect(offer.target).toBe(3800);
  nextRound(r, false, true);
  expect(r.round.rival.seat).toBe(offer.seat);
  expect(r.round.target).toBe(3800);
  expect(targetAt(r)).toBe(3800);
  bid(r, raise);
  return r;
}
it('a showdown requires beating the opening bidder, offers one extra pick per night and survives retries', () => {
  for (const win of [false, true]) {
    const r = showdown(),
      s = r.round;
    s.score = 5000;
    for (let i = 0; i < 7; i++) {
      // Keep the duel live until the last card, independent of the deal.
      s.taken = [i, 0, 0, 0];
      expect(r.phase).toBe('play');
      play(r, [legalCards(s.hand, s.table, s.koz)[0].id]);
    }
    s.taken = [win ? 5 : 2, 0, 0, 0];
    s.taken[s.rival.seat] = 7 - s.taken[0];
    play(r, [s.hand[0].id]);
    if (win) {
      expect(r.phase).toBe('shop');
      expect(picks(r)).toBe(2);
      expect(challengeOffer(r)).toBeNull();
      expect(r.round.keepsake).toBeUndefined();
    } else {
      expect(r.phase).toBe('bank');
      expect(picks(r)).toBe(1);
      const opponent = s.rival.seat;
      retry(r);
      expect(r.round.rival.seat).toBe(opponent);
      expect(r.round.target).toBe(3800);
    }
  }
});
it('keeps the last signature combo for a different style without stacking it or changing Daily', async () => {
  const p = fresh(),
    r = opening();
  record(p, { ...r, highlight: { handType: 'PAIR' } });
  const saved = await restore(await backup(p));
  const next = newRun('B', [], false, 'pair');
  applyEcho(saved, next);
  applyEcho(saved, next);
  expect(next.levels.PAIR).toBe(4);
  const daily = newRun('DAILY', []);
  daily.daily = '2026-12-21';
  applyEcho(saved, daily);
  expect(daily.levels).toEqual({});
});
it('a rival pin stays in the album, affects one build at a time, and survives backup', async () => {
  const p = fresh(),
    r = opening();
  r.duels = [
    { you: 2, them: 1, rival: 1 },
    { you: 1, them: 1, rival: 3 },
  ];
  collectPins(p, { ...r, daily: '2026-12-21' });
  expect(p.pins ?? []).toEqual([]);
  collectPins(p, r);
  expect(p.pins).toEqual([0]);
  expect(r.pin).toBeUndefined();
  const saved = await restore(await backup(p));
  const next = newRun('NEXT', []);
  wearPin(saved, next);
  wearPin(saved, next);
  expect(next.levels).toEqual({ PAIR: 2, TWO_PAIR: 2 });
  expect(hasSkill(next, 0)).toBe(true);
  saved.wearing = undefined;
  collectPins(saved, r);
  expect(saved.wearing).toBeUndefined();
  const daily = newRun('DAILY', []);
  daily.daily = '2026-12-21';
  wearPin(p, daily);
  expect(daily.pin).toBeUndefined();
  expect(() => validate({ ...p, wearing: 48 })).toThrow();
  expect(() => validate({ ...p, pins: [0, 55] })).toThrow();
});
it('all rivals have valid pins with six abilities and none stack in multiplayer', () => {
  const ids = Array.from({ length: 54 }, (_, i) => i);
  expect(new Set(ids.map((id) => pin(id).skill)).size).toBe(6);
  for (const id of ids) {
    const r = newRun('PINS', []);
    wearPin({ wearing: id, pins: [id] }, r);
    expect(hasSkill(r, pin(id).skill)).toBe(true);
    expect(hasSkill({ ...r, classicTable: true }, pin(id).skill)).toBe(false);
  }
});
it('a pin refund applies only once even if every trick is taken with trump', () => {
  const r = newRun('KOZ129', []);
  const id = Array.from({ length: 54 }, (_, i) => i).find((i) => pin(i).skill === 1);
  wearPin({ pins: [id], wearing: id }, r);
  bid(r, 4);
  bury(
    r,
    r.round.cache.map((c) => c.id),
    'D',
  );
  const count = r.round.discardsLeft;
  for (const id of ['D14', 'D13', 'D11', 'D10']) play(r, [id]);
  expect(r.round.discardsLeft).toBe(count + 1);
});
it('closes Showdown when the player cannot honor a raise, even above the score goal', () => {
  const r = showdown(8),
    s = r.round;
  bury(
    r,
    s.cache.map((c) => c.id),
    'D',
  );
  s.score = s.target * 5;
  s.handsLeft = 2;
  s.taken = [4, 1, 1, 0];
  const balance = r.money;
  play(r, [s.hand[0].id]);
  expect(s.loss).toBe('missed');
  expect(r.phase).toBe('bank');
  expect(r.money).toBe(balance - 8);
  expect(r.trophies).toBeUndefined();
});
it('ends a mathematical Showdown loss without dead tricks', () => {
  const r = showdown(),
    s = r.round;
  s.taken = [1, 0, 0, 0];
  s.taken[s.rival.seat] = 4;
  s.handsLeft = 3;
  play(r, [legalCards(s.hand, s.table, s.koz)[0].id]);
  expect(s.loss).toBe('outpaced');
  expect(r.phase).toBe('bank');
});
it('cannot profit from a broken contract with interest, fire, captures or pins', () => {
  const r = opening();
  r.flareAt = r.step;
  r.money = 30;
  r.pin = 2;
  r.round.mark = { claimed: 0 };
  expect(payout(r, false)).toMatchObject({ total: -4, interest: 0, gate: 0, blind: 0, bounty: 0, pinPay: 0 });
  expect(payout(r, true)).toMatchObject({ interest: 5, gate: 4, blind: 3, bounty: 3, pinPay: 3 });
});
it('once a defended hand stalls, the reserve can rescue a legal reply and cannot force an illegal cut', () => {
  const r = newRun('RESCUE', []),
    s = r.round;
  bid(r, 0);
  s.table = [{ seat: 3, card: c(11, 'H') }];
  s.hand = [c(2, 'H'), c(5, 'D')];
  s.koz = 'S';
  s.side = c(7, 'D');
  s.drawPile = [c(14, 'S'), c(14, 'D'), c(11, 'C')];
  s.history = [{ winner: 2 }];
  expect(rescueCard(r)).toBeUndefined();
  s.history.push({ winner: 1 });
  expect(rescueCard(r).id).toBe('C11');
  rescue(r);
  expect(s.discardsLeft).toBe(2);
  expect(s.drawPile.map((c) => c.id)).toEqual(['S14', 'D14', 'D7']);
  counter(r, 'H2');
  expect(s.discardsLeft).toBe(1);
  expect(s.hand[0].id).toBe('C11');
  expect(() => rescue(r)).toThrow();
});
it('delivers the last lab edit only on the next opening deal and never overwrites Mirror', () => {
  for (let i = 0; i < 80; i++) {
    const r = newRun('LAB' + i, []);
    r.phase = 'shop';
    r.money = 25;
    r.offers = [
      { kind: 'copy', price: 6 },
      { kind: 'boost', price: 5 },
    ];
    buy(r, 0, 'C14');
    if (i % 2) buy(r, 1, 'S10', 'wild');
    const id = i % 2 ? 'S10' : 'C14#1';
    nextRound(r);
    const s = r.round;
    expect(s.lab).toBe(id);
    expect(s.hand.some((c) => c.id === id)).toBe(true);
    const all = [...s.hand, ...s.others.flat(), s.side, ...s.cache, ...s.drawPile];
    expect(all.filter((c) => c.mirror)).toHaveLength(1);
    expect(new Set(all.map((c) => c.id)).size).toBe(53);
    prepare(r, true);
    expect(r.round.lab).toBeNull();
  }
});
it('keeps a last chance at a seal after a missed bid', () => {
  const r = newRun('SEAL', []),
    s = r.round;
  bid(r, 8);
  bury(
    r,
    s.cache.map((c) => c.id),
    'S',
  );
  s.rival = { seat: 1, bid: 4 };
  s.hand = [c(14, 'S'), c(13, 'S')];
  s.others = [
    [c(3, 'S'), c(6, 'S')],
    [c(4, 'S'), c(7, 'S')],
    [c(5, 'S'), c(8, 'S')],
  ];
  s.handsLeft = 2;
  s.taken = [2, 3, 1, 0];
  s.score = s.target;
  play(r, ['S14']);
  expect(r.phase).toBe('play');
  play(r, ['S13']);
  expect(r.seals).toBe(1);
  expect(r.reward.total).toBe(-8);
});
it('offers a bonus instead of empty Showdown turns once both objectives are certain', () => {
  const r = showdown(6),
    s = r.round;
  bury(
    r,
    s.cache.map((c) => c.id),
    'S',
  );
  s.hand = [c(14, 'S'), c(13, 'S'), c(12, 'S')];
  s.others = [
    [c(3, 'S'), c(6, 'S'), c(9, 'S')],
    [c(4, 'S'), c(7, 'S'), c(10, 'S')],
    [c(5, 'S'), c(8, 'S'), c(11, 'S')],
  ];
  s.handsLeft = 3;
  s.taken = [5, 0, 0, 0];
  s.score = s.target;
  play(r, ['S14']);
  expect(r.phase).toBe('claim');
  claim(r);
  expect(r.trophies).toBe(1);
});
it('Gravity changes scoring by the actual winning suit', () => {
  const r = newRun('STONE', []);
  r.round.koz = 'H';
  r.round.side = c(2, 'C');
  for (const suit of /** @type {const} */ (['S', 'H'])) {
    const t = /** @type {const} */ ([14, 5, 6, 7]).map((rank, seat) => ({ seat, card: c(rank, suit) }));
    r.boss = '';
    const usual = scoreTrick(r, t);
    r.boss = 'agir';
    expect(scoreTrick(r, t).score).toEqual(Math.floor(usual.score * (suit === 'S' ? 2 : 0.5)));
  }
});
it('carries the last Vault card once, even across a profile backup or a daily detour', async () => {
  const p = fresh(),
    first = opening();
  first.picked = [
    { kind: 'boost', id: 'H14', value: 'wild' },
    { kind: 'copy', id: 'S9#1' },
    { kind: 'joker', id: 'cay' },
  ];
  p.changes = [...first.picked];
  p.album = ['cay'];
  record(p, first);
  const restored = await restore(await backup(p));
  const daily = newRun('D', restored.changes);
  daily.daily = '2026-12-21';
  takeDelivery(restored, daily);
  expect(restored.openingCard).toBe('S9#1');
  const next = newRun('NEXT', restored.changes);
  takeDelivery(restored, next);
  expect(next.round.hand.some((c) => c.id === 'S9#1')).toBe(true);
  expect(restored.openingCard).toBeUndefined();
  const later = newRun('MORE', restored.changes);
  takeDelivery(restored, later);
  expect(later.delivery).toBeUndefined();
});
it('offers one paid hunt after the early showdown, awards the scoring combo and never charges twice on retry', () => {
  for (const clear of [true, false]) {
    const r = newRun('H12', []);
    Object.assign(r, { phase: 'portal', step: 3, money: 11, cleared: 4 });
    expect(huntOffer(r)).toBeNull();
    r.lastCup = 1;
    r.trophies = 1;
    expect(challengeOffer(r)).toBeNull();
    expect(huntOffer(r)).toEqual({ cost: 12, target: 4500 });
    expect(() => nextRound(r, false, false, true)).toThrow();
    expect(r.money).toEqual(11);
    r.money = 25;
    nextRound(r, false, false, true);
    expect(r.money).toBe(13);
    const s = r.round;
    expect(s.target).toBe(4500);
    expect(s.marks).toBeUndefined();
    bid(r, 0);
    expect(s.marks.map((m) => m.seat)).toEqual([1, 2, 3]);
    if (clear) s.score = 4500;
    while (r.phase === 'play') play(r, [legalCards(s.hand, s.table, s.koz)[0].id]);
    expect(s.marks.every((m) => m.claimed !== null)).toBe(true);
    expect(s.keepsake).toBeUndefined();
    if (clear) {
      expect(r.reward.hunt).toEqual(['PAIR']);
      expect(r.duels[4].hunted).toEqual(s.marks.filter((m) => m.claimed === 0).map((m) => m.seat));
      expect(r.levels.PAIR).toBe(2);
      expect(r.reward.bounty).toBe(0);
    } else {
      const money = r.money;
      retry(r);
      expect(r.money).toBe(money);
      expect(r.round.hunt).toBe(true);
      expect(r.round.target).toBe(4500);
      expect(r.levels.PAIR).toBeUndefined();
    }
  }
});
it('makes the second opening an optional score chase with a real extra pick and a two-trick floor', () => {
  for (const score of [2399, 2400]) {
    const r = newRun('KOZ129', []);
    expect(minimum(r)).toBe(1);
    applyEcho({ echo: 'PAIR' }, r);
    expect(minimum(r)).toBe(2);
    expect(openingGoal(r)).toBe(2400);
    bid(r, 4);
    bury(
      r,
      r.round.cache.map((c) => c.id),
      'D',
    );
    for (const id of ['D14', 'D13', 'D11', 'D10']) play(r, [id]);
    r.round.score = score;
    claim(r);
    expect(picks(r)).toBe(score === 2400 ? 2 : 1);
    expect(r.reward.over).toBeUndefined();
    nextRound(r);
    expect(openingGoal(r)).toBe(0);
  }
});
it('a Showdown pick can be kept immediately once and preserves the retry and Endless options', () => {
  const r = opening(),
    p = fresh();
  r.money = 30;
  buy(r, 0);
  buy(r, 1);
  expect(() => bank(r, p, 0)).toThrow();
  r.trophies = 1;
  r.reward.trophy = true;
  r.step = 3;
  r.cleared = 4;
  expect(trophyAvailable(r)).toBe(true);
  bank(r, p, 0);
  expect(p.changes).toHaveLength(1);
  expect(picks(r)).toBe(1);
  expect(() => bank(r, p, 0)).toThrow();
  unbank(r, p, 0);
  expect(p.changes).toHaveLength(0);
  bank(r, p, 1);
  expect(finalPicks(r)).toBe(false);
  nextRound(r);
  expect(() => unbank(r, p, 0)).toThrow();
  r.phase = 'bank';
  r.round.status = 'lost';
  retry(r);
  expect(picks(r)).toBe(1);
  r.phase = 'bank';
  r.round.status = 'won';
  r.step = 17;
  r.cleared = 18;
  afterHours(r);
  expect(r.endless).toBe(true);
  expect(picks(r)).toBe(5);
});

it('only new fire crossings raise the second gate floor and rematches preserve it', () => {
  for (const fire of [false, true]) {
    const r = newRun('FIRE', []);
    r.phase = 'portal';
    r.cleared = 1;
    nextRound(r, fire);
    expect(minimum(r, false)).toBe(fire ? 2 : 1);
    r.broken = 1;
    expect(minimum(r, true)).toBe(fire ? 3 : 2);
    r.phase = 'bank';
    r.round.status = 'lost';
    retry(r);
    expect(minimum(r, false)).toBe(fire ? 2 : 1);
    delete r.fireFloor;
    expect(minimum(r, false)).toBe(1);
  }
});
it('banks Hunt pins even without a seal, without duplicates or daily rewards', () => {
  const r = newRun('HUNT', []);
  r.duels[4] = { rival: 2, you: 2, them: 3, hunted: [1, 3] };
  const p = fresh();
  collectPins(p, { ...r, daily: '2026-12-21' });
  expect(p.pins ?? []).toEqual([]);
  collectPins(p, r);
  expect(p.pins).toEqual([12, 14]);
  r.duels[4].you = 4;
  collectPins(p, r);
  collectPins(p, r);
  expect(p.pins).toEqual([12, 14, 13]);
  expect(p.wearing).toBe(13);
  expect(r.duels[4].unlockedPins).toEqual(p.pins);
});

it('one 312-point win opens the map route, but falls short on a newly accepted fire route', () => {
  for (const route of ['map', 'old fire', 'fire']) {
    const r = newRun('KOZ5', [{ kind: 'joker', id: 'simit' }]);
    Object.assign(r, { phase: 'portal', cleared: 1, broken: 1, money: -1 });
    nextRound(r, route !== 'map');
    if (route === 'old fire') delete r.fireFloor;
    bid(r, 0);
    for (const id of ['C12', 'S14', 'D12', 'S9', 'H3', 'S8', 'H10', 'S5']) play(r, [id]);
    expect(r.round.taken[0]).toBe(1);
    expect(r.round.score).toBe(312);
    expect(r.round.status).toBe(route === 'fire' ? 'lost' : 'won');
    if (route === 'fire') expect(r.reward).toBeNull();
    else expect(r.reward.gate).toBe(route === 'old fire' ? 4 : 0);
  }
});
