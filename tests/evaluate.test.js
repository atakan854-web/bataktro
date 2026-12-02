// @ts-check
import { describe, expect, it } from 'vitest';
import { evaluateHand } from '../src/core/evaluate.js';
import { c, cards } from './helpers.js';

/** @param {string} list */
const type = (list) => evaluateHand(cards(list)).type;

describe('evaluateHand', () => {
  it('high card scores only the highest card', () => {
    const r = evaluateHand(cards('7C AH 3D'));
    expect(r.type).toBe('HIGH_CARD');
    expect(r.scoringIds).toEqual(['H14']);
  });

  it('pair scores only the pair', () => {
    const r = evaluateHand(cards('KH 3D KS'));
    expect(r.type).toBe('PAIR');
    expect(r.scoringIds.sort()).toEqual(['H13', 'S13']);
  });

  it('two pair scores four cards', () => {
    const r = evaluateHand(cards('KH KS 3D 3C 9H'));
    expect(r.type).toBe('TWO_PAIR');
    expect(r.scoringIds).toHaveLength(4);
    expect(r.scoringIds).not.toContain('H9');
  });

  it('three of a kind', () => expect(type('7H 7S 7D 2C')).toBe('THREE_KIND'));
  it('straight', () => expect(type('5H 6S 7D 8C 9H')).toBe('STRAIGHT'));
  it('ace-low straight', () => expect(type('AH 2S 3D 4C 5H')).toBe('STRAIGHT'));
  it('ace-high straight', () => expect(type('TH JS QD KC AH')).toBe('STRAIGHT'));
  it('no wrap-around straight', () => expect(type('QH KS AD 2C 3H')).toBe('HIGH_CARD'));
  it('four cards in a row is not a straight', () => expect(type('5H 6S 7D 8C')).toBe('HIGH_CARD'));
  it('flush', () => expect(type('2H 5H 9H JH KH')).toBe('FLUSH'));
  it('four of a suit is not a flush', () => expect(type('2H 5H 9H JH')).toBe('HIGH_CARD'));
  it('full house', () => expect(type('3H 3S 3D 9C 9H')).toBe('FULL_HOUSE'));
  it('straight flush', () => expect(type('5S 6S 7S 8S 9S')).toBe('STRAIGHT_FLUSH'));

  it('four of a kind scores the four, not the kicker', () => {
    const r = evaluateHand(cards('8H 8S 8D 8C 2H'));
    expect(r.type).toBe('FOUR_KIND');
    expect(r.scoringIds).toHaveLength(4);
    expect(r.scoringIds).not.toContain('H2');
  });

  it('Joker Yüzü (wild) completes a flush', () => {
    const hand = [...cards('2H 5H 9H JH'), c('KS', 'wild')];
    expect(evaluateHand(hand).type).toBe('FLUSH');
  });

  it('flush beats straight-less pair-less hands but full house beats flush', () => {
    // 3 of a rank + pair, all hearts would be impossible in one deck — but full house still wins over flush
    const hand = [c('3H'), c('3S', 'wild'), c('3D', 'wild'), c('9H'), c('9C', 'wild')];
    expect(evaluateHand(hand).type).toBe('FULL_HOUSE');
  });

  it('rejects 0 or 6 cards', () => {
    expect(() => evaluateHand([])).toThrow();
    expect(() => evaluateHand(cards('2H 3H 4H 5H 6H 7H'))).toThrow();
  });
});
