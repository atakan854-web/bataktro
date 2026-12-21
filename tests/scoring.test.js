// @ts-check
import { describe, expect, it } from 'vitest';
import { scoreHand } from '../src/core/scoring.js';
import { c, cards } from './helpers.js';

describe('scoreHand', () => {
  it('pair of kings, no trump: (10 + 10 + 10) × 2 = 60', () => {
    const r = scoreHand(cards('KH KS'), [], { koz: 'C' });
    expect(r.handType).toBe('PAIR');
    expect(r.chips).toBe(30);
    expect(r.mult).toBe(2);
    expect(r.score).toBe(60);
  });

  it('non-scoring cards add nothing', () => {
    const r = scoreHand(cards('KH KS 2C'), [], { koz: null });
    expect(r.score).toBe(60);
  });

  it('Koz: a trump card scores its chips twice', () => {
    const r = scoreHand(cards('KH KS'), [], { koz: 'H' });
    expect(r.chips).toBe(40);
    expect(r.score).toBe(80);
    expect(r.events.some((e) => e.kind === 'koz' && e.cardId === 'H13')).toBe(true);
  });

  it('Cilalı adds +30 chips, Kızıl adds +4 mult', () => {
    const r = scoreHand([c('KH', 'cilali'), c('KS', 'kizil')], [], { koz: null });
    expect(r.chips).toBe(60);
    expect(r.mult).toBe(6);
    expect(r.score).toBe(360);
  });

  it('Çifte retriggers the card (including its Koz bonus)', () => {
    const r = scoreHand([c('KH', 'cifte'), c('KS')], [], { koz: 'H' });
    // base 10 + KH (10 + koz 10) × 2 + KS 10 = 60
    expect(r.chips).toBe(60);
    expect(r.events.filter((e) => e.kind === 'retrigger')).toHaveLength(1);
  });

  it('wild card counts as trump of any suit', () => {
    const r = scoreHand([c('KS', 'wild'), c('KC')], [], { koz: 'D' });
    expect(r.chips).toBe(40);
  });

  it('hand levels add chips and mult', () => {
    const r = scoreHand(cards('KH KS'), [], { koz: null, handLevels: { PAIR: 2 } });
    // Pair Lv.2: 25 chips, 3 mult → (25 + 20) × 3
    expect(r.score).toBe(135);
  });

  it('jokers: +mult before ×mult, left to right', () => {
    const plus = { id: 'plus', name: '+4', hooks: { onHandScored: () => ({ mult: 4 }) } };
    const times = { id: 'times', name: '×2', hooks: { onHandScored: () => ({ xmult: 2 }) } };
    const a = scoreHand(cards('KH KS'), [], { koz: null, jokers: [plus, times] });
    const b = scoreHand(cards('KH KS'), [], { koz: null, jokers: [times, plus] });
    expect(a.score).toBe(30 * ((2 + 4) * 2)); // 360
    expect(b.score).toBe(30 * (2 * 2 + 4)); // 240 — order matters
  });

  it('events end with a total and carry running totals', () => {
    const r = scoreHand(cards('7H 7S 7D'), [], { koz: 'S' });
    const last = r.events.at(-1);
    expect(last.kind).toBe('total');
    expect(last.chips).toBe(r.chips);
    expect(last.mult).toBe(r.mult);
    expect(r.events[0].kind).toBe('hand');
    for (let i = 1; i < r.events.length; i++) {
      expect(r.events[i].chips).toBeGreaterThanOrEqual(r.events[i - 1].chips);
    }
  });
});
it('floors only once after decimal perks on a Twin Suns win', () => {
  const factors = [
    { chips: 125, mult: 2 },
    { xmult: 2 },
    { mult: 4 },
    { xmult: 2 },
    { xmult: 1.6 },
    { xmult: 1.65 },
    { xmult: 1.5 },
    { xmult: 1.5 },
    { xmult: 2 },
  ];
  const score = () =>
    scoreHand(cards('QH QS'), [], {
      koz: 'H',
      jokers: factors.map((delta, i) => ({
        id: String(i),
        name: 'modifier',
        hooks: { onHandScored: () => delta },
      })),
    });
  factors[0].mult = 6;
  expect(score()).toMatchObject({ chips: 165, mult: 475.2, score: 78408 });
  factors[0].chips = 124;
  expect(score().score).toBe(77932);
});
