// @ts-check
import { describe, expect, it } from 'vitest';
import { createStandardDeck } from '../src/core/cards.js';
import { createRng } from '../src/core/rng.js';
import { createRound, discardCards, playCards } from '../src/core/round.js';

const newRound = (target = 300) => createRound({ deck: createStandardDeck(), seed: 'TEST1', target });

describe('rng', () => {
  it('same seed → same sequence', () => {
    const a = createRng('KAHVE42');
    const b = createRng('KAHVE42');
    expect([a.next(), a.next(), a.next()]).toEqual([b.next(), b.next(), b.next()]);
  });

  it('shuffle is a deterministic permutation', () => {
    const deck = createStandardDeck();
    const s1 = createRng('X').shuffle(deck);
    const s2 = createRng('X').shuffle(deck);
    expect(s1.map((c) => c.id)).toEqual(s2.map((c) => c.id));
    expect(new Set(s1.map((c) => c.id)).size).toBe(52);
    expect(s1.map((c) => c.id)).not.toEqual(deck.map((c) => c.id));
  });

  it('can resume from a saved state', () => {
    const a = createRng('S');
    a.next();
    const resumed = createRng('S', a.getState());
    expect(resumed.next()).toBe(a.next());
  });
});

describe('round', () => {
  it('deals 8, keeps 44 in the draw pile, seeded koz', () => {
    const r = newRound();
    expect(r.hand).toHaveLength(8);
    expect(r.drawPile).toHaveLength(44);
    expect(newRound().koz).toBe(r.koz);
    expect(newRound().hand.map((c) => c.id)).toEqual(r.hand.map((c) => c.id));
  });

  it('playing uses a hand, refills to 8, and does not mutate the old state', () => {
    const r = newRound();
    const ids = r.hand.slice(0, 2).map((c) => c.id);
    const { state, result, drawn } = playCards(r, ids);
    expect(state.handsLeft).toBe(3);
    expect(state.hand).toHaveLength(8);
    expect(drawn).toHaveLength(2);
    expect(state.score).toBe(result.score);
    expect(state.usedPile).toHaveLength(2);
    expect(r.handsLeft).toBe(4);
    expect(r.hand).toHaveLength(8);
  });

  it('wins once score reaches the target', () => {
    const r = newRound(1);
    const { state } = playCards(r, [r.hand[0].id]);
    expect(state.status).toBe('won');
  });

  it('loses after the last hand if target is not reached', () => {
    let r = newRound(1_000_000);
    for (let i = 0; i < 4; i++) r = playCards(r, [r.hand[0].id]).state;
    expect(r.status).toBe('lost');
    expect(() => playCards(r, [r.hand[0].id])).toThrow();
  });

  it('discarding uses a discard and refills', () => {
    const r = newRound();
    const { state } = discardCards(r, r.hand.slice(0, 5).map((c) => c.id));
    expect(state.discardsLeft).toBe(2);
    expect(state.hand).toHaveLength(8);
    expect(state.drawPile).toHaveLength(39);
  });

  it('rejects bad selections', () => {
    const r = newRound();
    expect(() => playCards(r, r.hand.slice(0, 6).map((c) => c.id))).toThrow();
    expect(() => playCards(r, ['NOPE'])).toThrow();
    let s = r;
    for (let i = 0; i < 3; i++) s = discardCards(s, [s.hand[0].id]).state;
    expect(() => discardCards(s, [s.hand[0].id])).toThrow();
  });
});
