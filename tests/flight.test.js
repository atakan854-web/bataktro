import { describe, expect, it } from 'vitest';
import {
  bid,
  play,
  newRun,
  buy,
  claim,
  openPortal,
  enterGate,
  capacity,
  minimum,
  prepare,
  pickTrait,
  retry,
  picks,
  upgrade,
  scoreTrick,
} from '../src/core/run.js';
import {
  crews,
  choices,
  limit,
  acceptLetter,
  favors,
  summon,
  undoFavor,
  restoreFocus,
  setPloy,
  bossReady,
  ployReply,
  linkActive,
} from '../src/core/flight.js';
import { legalCards } from '../src/core/trick.js';
import { bury } from '../src/core/auction.js';
import { record, collectCombo } from '../src/core/career.js';
import { fresh, validate } from '../src/core/destem.js';
import { collectPins, pinKey } from '../src/core/rivalry.js';

const start = (id = 'fox', seed = 'KOZ129') => newRun(seed, [], false, 'classic', 1, id);
function lead(r) {
  bid(r, Math.max(4, r.round.rival.bid + 1));
  bury(
    r,
    r.round.cache.map((c) => c.id),
    'D',
  );
}
function shop() {
  const r = start();
  lead(r);
  for (const id of ['D14', 'D13', 'D11', 'D10']) play(r, [id]);
  claim(r);
  return r;
}
const fixture = (id) => ({ rank: Number(id.slice(1)), suit: id[0], id, enhancement: null });
function gate(r, id) {
  r.phase = 'portal';
  r.cleared = r.step + 1;
  enterGate(r, id);
}
describe('Dawn Run', () => {
  it('isolates the short campaign and saves the opening cards', () => {
    const legacy = newRun('KOZ129', []);
    expect(legacy.flight).toBeUndefined();
    expect(capacity(legacy)).toBe(5);
    for (const id of Object.keys(crews)) {
      const r = start(id);
      expect(r.round.hand).toEqual(legacy.round.hand);
      expect(r.round.cache).toEqual(legacy.round.cache);
      expect(r.round.others).toEqual(legacy.round.others);
      expect(r.round.target).toBe(220);
      expect(minimum(r)).toBe(2);
      expect(capacity(r)).toBe(4);
      expect([...r.round.drawPile, r.round.side].map((c) => c.id).sort()).toEqual(
        [...legacy.round.drawPile, legacy.round.side].map((c) => c.id).sort(),
      );
      expect(upgrade(JSON.parse(JSON.stringify(r)))).toBe(false);
    }
  });
  it('scales the opening and final for returning decks only at the chosen tier', () => {
    const r = newRun('KOZ129', [], false, 'classic', 2, 'fox');
    expect(r.round.target).toBe(1100);
    gate(r, 'reef');
    gate(r, 'reef');
    gate(r, 'moon');
    gate(r, 'mirror');
    gate(r, 'moon');
    expect(r.round.target).toBe(8640);
  });
  it('charges only on play, resolves the named rival and blocks repeat ploys', () => {
    const r = start();
    lead(r);
    setPloy(r, 'bluff', 1);
    expect(r.flight.focus).toBe(5);
    const t = play(r, ['D14']);
    expect(t.ploy.trueClaim).toBe(true);
    expect(t.ploy.coins).toBe(3);
    expect(r.money).toBe(7);
    expect(r.flight.focus).toBe(4);
    expect(t.result.events.some((e) => e.jokerId === 'crew' && e.xMult === 2)).toBe(true);
    expect(() => setPloy(r, 'bait', 2)).toThrow();
    const p = fresh();
    collectCombo(p, r, t);
    expect(() => validate(JSON.parse(JSON.stringify(p)))).not.toThrow();
  });
  it('distinguishes caught, unchallenged, and baited claims with legal replies', () => {
    const s = {
      hand: [],
      koz: 'S',
      table: [{ seat: 0, card: fixture('H5') }],
      others: [['H6', 'H14', 'S14'].map(fixture)],
      ploy: { kind: 'bluff', seat: 1, called: false, trueClaim: false },
    };
    expect(ployReply(s, 1).id).toBe('H14');
    expect(s.ploy.called).toBe(true);
    expect(s.ploy.trueClaim).toBe(false);
    s.others[0][1] = fixture('H9');
    expect(ployReply(s, 1).id).toBe('H6');
    expect(s.ploy.called).toBe(false);
    s.ploy.kind = 'bait';
    expect(ployReply(s, 1).id).toBe('H9');
    const r = start();
    lead(r);
    r.round.others[0] = ['H6', 'H14', 'S14'].map(fixture);
    r.round.hand[0] = fixture('H5');
    setPloy(r, 'bluff', 1);
    const t = play(r, ['H5']);
    expect(t.ploy.coins).toBe(-3);
    expect(r.money).toBe(1);
  });
  it('sells Focus up to its limit, grants a linked Joker and rejects illegal paths', () => {
    const r = shop();
    expect(r.offers[0].id).toBe('cay');
    const before = r.money;
    buy(r, 0);
    expect(r.money).toBe(before);
    expect(linkActive(r, ['cay'])).toBe(true);
    restoreFocus(r);
    expect(r.money).toBe(before - 6);
    expect(() => restoreFocus(r)).toThrow();
    openPortal(r);
    expect(choices(r)).toEqual(['honey', 'reef']);
    expect(() => enterGate(r, 'fire')).toThrow();
    enterGate(r, 'reef');
    expect(r.round.stop).toBe(7);
    expect(r.round.escape.glass).toBe(true);
    expect(() => restoreFocus(r)).toThrow();
  });
  it.each([
    ['honey', 'wax', 2],
    ['reef', 'tide', 8],
  ])('routes %s through its matching boss on retry', (id, boss, stop) => {
    const r = shop();
    gate(r, id);
    gate(r, 'fire');
    expect(r.order[0]).toBe(boss);
    expect(r.boss).toBe(boss);
    expect(r.round.stop).toBe(stop);
    expect(r.round.target).toBe(1260);
    expect(r.round.rival.seat).toBe(1);
    r.phase = 'bank';
    r.round.status = 'lost';
    retry(r);
    expect(r.round.stop).toBe(stop);
    expect(r.boss).toBe(boss);
    expect(r.round.target).toBe(1260);
  });
  it('keeps the last trick when a safe score and a missed bid are locked in', () => {
    const r = start();
    bid(r, 8);
    bury(
      r,
      r.round.cache.map((c) => c.id),
      'D',
    );
    const s = r.round;
    s.handsPlayed = 6;
    s.handsLeft = 2;
    s.score = 1200;
    s.taken = [2, 2, 1, 1];
    s.rival.seat = 1;
    s.hand = ['D14', 'D13'].map(fixture);
    s.others = [
      ['D2', 'D3'],
      ['D4', 'D5'],
      ['D6', 'D7'],
    ].map((h) => h.map(fixture));
    play(r, ['D14']);
    expect(r.phase).toBe('play');
    expect(s.handsLeft).toBe(1);
    play(r, ['D13']);
    expect(r.phase).toBe('shop');
    expect(r.reward.wager).toBe(-8);
  });
  it('tracks the actual trump even after a tide change', () => {
    const r = start();
    gate(r, 'reef');
    gate(r, 'reef');
    lead(r);
    const s = r.round;
    for (let i = 0; i < 2; i++) play(r, [legalCards(s.hand, s.table, s.koz)[0].id]);
    expect(s.koz).toBe('C');
    expect(s.history[1].trump).toBe('D');
  });
  it('checks distinct combos for wax and the comeback for ember', () => {
    const r = start();
    gate(r, 'honey');
    gate(r, 'honey');
    const s = r.round;
    s.taken[0] = 2;
    s.history = [
      { winner: 0, name: 'Pair' },
      { winner: 0, name: 'Pair' },
    ];
    expect(bossReady(r)).toBe(false);
    s.history[1].name = 'Flush';
    expect(bossReady(r)).toBe(true);
    gate(r, 'spark');
    gate(r, 'raid');
    expect(r.round.target).toBe(3240);
    expect(r.showdown.seat).toBe(r.round.rival.seat);
    gate(r, 'spark');
    expect(r.boss).toBe('ember');
    expect(r.round.stop).toBe(5);
    expect(bossReady(r)).toBe(false);
    r.round.history = [{ winner: 2 }, { winner: 0 }];
    expect(bossReady(r)).toBe(true);
  });
  it('offers open hands and an eclipse at the correct location', () => {
    const r = start();
    gate(r, 'reef');
    gate(r, 'reef');
    gate(r, 'moon');
    gate(r, 'mirror');
    expect(r.round.handsLeft).toBe(4);
    gate(r, 'fire');
    expect(r.boss).toBe('dawn');
    expect(r.round.stop).toBe(17);
    expect(r.round.target).toBe(5760);
    expect(r.round.rival.seat).toBe(1);
  });
  it('recruits Bram, copies a visible rival card once and restores the original Sidecard on undo', () => {
    const r = start();
    lead(r);
    r.traits = ['bram'];
    const before = r.round.side;
    expect(favors(r)).toHaveLength(0);
    const t = play(r, ['D14']);
    const choice = favors(r)[0];
    summon(r, 0);
    expect(r.round.side).toMatchObject({ rank: choice.rank, suit: choice.suit, id: before.id });
    expect(
      t.table.some((x) => x.seat > 0 && x.card.rank === choice.rank && x.card.suit === choice.suit),
    ).toBe(true);
    undoFavor(r);
    expect(r.round.side).toEqual(before);
    summon(r, 0);
    play(r, ['D13']);
    expect(() => undoFavor(r)).toThrow();
    expect(favors(r)).toHaveLength(0);
  });
  it('offers only the defeated boss and lets Skiff rotate trump on a lead', () => {
    const r = start();
    gate(r, 'reef');
    gate(r, 'reef');
    r.phase = 'trait';
    expect(() => pickTrait(r, 'bram')).toThrow();
    pickTrait(r, 'skiff');
    gate(r, 'spark');
    const s = r.round,
      koz = s.koz;
    expect(favors(r)).toHaveLength(3);
    summon(r, 0);
    expect(s.koz).not.toBe(koz);
    undoFavor(r);
    expect(s.koz).toBe(koz);
    s.table = [{ seat: 3, card: fixture('H2') }];
    expect(favors(r)).toEqual([]);
  });
  it('sends the last rival to an independent three-gate rematch with its own bosses', () => {
    const p = fresh();
    const prev = start();
    prev.cleared = 1;
    prev.round.stop = 16;
    prev.round.rival.seat = 3;
    record(p, prev);
    const r = start('twin');
    acceptLetter(r, p.letter);
    prepare(r);
    expect(limit(r)).toBe(3);
    expect(r.round.stop).toBe(16);
    expect(r.round.escape.foe).toBe(3);
    expect(() => setPloy(r, 'bluff', 1)).toThrow();
    setPloy(r, 'predict', 1);
    const t = play(r, [r.round.hand[0].id]);
    expect(t.ploy.coins).toBe(t.winner === 1 ? 5 : -3);
    r.phase = 'portal';
    expect(choices(r)).toEqual(['frost', 'kite']);
    const other = structuredClone(r);
    gate(r, 'frost');
    expect(r.round.escape.need).toBe(3);
    gate(r, 'fire');
    expect(r.boss).toBe('ice');
    expect(r.round.target).toBe(2940);
    gate(other, 'kite');
    gate(other, 'kite');
    expect(other.boss).toBe('loom');
    expect(other.round.stop).toBe(14);
    r.cleared = 3;
    record(p, r);
    expect(p.stamps.returntwin).toBe(1);
    expect(p.stamps.flighttwin).toBeUndefined();
  });
  it('requires two different winning suits relative to trump for Rime, a last win or five for Lace', () => {
    const r = start();
    const s = r.round;
    r.boss = 'ice';
    const win = (id) => ({ winner: 0, before: 0, table: [{ seat: 0, card: fixture(id) }], trump: 'H' });
    s.history = [win('S14'), win('C14')];
    expect(bossReady(r)).toBe(false);
    s.history.push(win('H2'));
    expect(bossReady(r)).toBe(true);
    r.boss = 'loom';
    expect(bossReady(r)).toBe(false);
    s.handsLeft = 0;
    expect(bossReady(r)).toBe(true);
    s.history.push({ winner: 3 });
    expect(bossReady(r)).toBe(false);
    s.taken[0] = 5;
    expect(bossReady(r)).toBe(true);
  });
  it('banks a six-gate victory, permanent link and location pin separately from legacy stamps', () => {
    const r = start(),
      p = fresh();
    r.cleared = 6;
    r.fireVault = true;
    r.flight.links.push('fox');
    r.duels[2] = { stop: 8, rival: 1, you: 3, them: 2 };
    record(p, r);
    collectPins(p, r);
    expect(p.pins).toContain(pinKey(8, 1));
    expect(p.stamps).toMatchObject({ flightfox: 1, linkfox: 1 });
    expect(p.stamps.classic).toBeUndefined();
    expect(picks(r)).toBe(3);
    expect(() => validate(JSON.parse(JSON.stringify(p)))).not.toThrow();
  });
  it('stacks the route power with a deck condition and a matching Joker', () => {
    const r = start('smith');
    gate(r, 'honey');
    gate(r, 'honey');
    r.round.discardsUsed = 2;
    r.round.koz = 'D';
    r.round.side = fixture('C14');
    r.changes.push({ kind: 'joker', id: 'aga' });
    const result = scoreTrick(
      r,
      ['D14', 'D6', 'D5', 'D7'].map((id, seat) => ({ card: fixture(id), seat })),
    );
    expect(result.events.map((e) => e.jokerId)).toEqual(
      expect.arrayContaining(['crew', 'bond', 'honey', 'aga']),
    );
  });
});
