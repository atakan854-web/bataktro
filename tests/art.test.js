import { expect, it } from 'vitest';
import { createStandardDeck } from '../src/core/cards.js';
import { jokers } from '../src/core/jokers.js';
import { faceArt, print } from '../src/render/print.js';
import { token } from '../src/ui/tokens.js';

it('prints 52 distinct faces, including an index and suit in both corners', () => {
  const deck = createStandardDeck();
  expect(new Set(deck.map(faceArt)).size).toBe(52);
  for (const card of deck) {
    const [index, inverse, suit, opposite, ...center] = print(card);
    expect(index.path).toBe(inverse.path);
    expect(suit.path).toBe(opposite.path);
    expect(index.path).toContain('M');
    if (card.rank <= 10) {
      expect(center).toHaveLength(card.rank);
      expect(center.every((mark) => mark.path === suit.path)).toBe(true);
    }
    expect(faceArt(card)).not.toMatch(/undefined|NaN/);
  }
});

it('identifies each joker independently of its text label', () => {
  const badges = Object.keys(jokers).map(token);
  expect(new Set(badges).size).toBe(badges.length);
  expect(badges).not.toContain(token('usta'));
});
