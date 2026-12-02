// @ts-check
/**
 * Finds the best poker hand in 1–5 played cards and which of them "score".
 */
import { SUITS, hasSuit } from './cards.js';

/** @typedef {import('./cards.js').Card} Card */
/** @typedef {import('./cards.js').Rank} Rank */

/**
 * @typedef {'HIGH_CARD' | 'PAIR' | 'TWO_PAIR' | 'THREE_KIND' | 'STRAIGHT' | 'FLUSH'
 *   | 'FULL_HOUSE' | 'FOUR_KIND' | 'STRAIGHT_FLUSH'} HandType
 */

/**
 * Base values per hand. Tuned later with the simulator.
 * `levelChips` / `levelMult` are added per level above 1 (Fal cards).
 * @type {Record<HandType, { name: string, chips: number, mult: number, levelChips: number, levelMult: number }>}
 */
export const HANDS = {
  HIGH_CARD: { name: 'High Card', chips: 5, mult: 1, levelChips: 10, levelMult: 1 },
  PAIR: { name: 'Pair', chips: 10, mult: 2, levelChips: 15, levelMult: 1 },
  TWO_PAIR: { name: 'Two Pair', chips: 20, mult: 2, levelChips: 20, levelMult: 1 },
  THREE_KIND: { name: 'Three of a Kind', chips: 30, mult: 3, levelChips: 20, levelMult: 2 },
  STRAIGHT: { name: 'Straight', chips: 30, mult: 4, levelChips: 30, levelMult: 3 },
  FLUSH: { name: 'Flush', chips: 35, mult: 4, levelChips: 15, levelMult: 2 },
  FULL_HOUSE: { name: 'Full House', chips: 40, mult: 4, levelChips: 25, levelMult: 2 },
  FOUR_KIND: { name: 'Four of a Kind', chips: 60, mult: 7, levelChips: 30, levelMult: 3 },
  STRAIGHT_FLUSH: { name: 'Straight Flush', chips: 100, mult: 8, levelChips: 40, levelMult: 4 },
};

/**
 * @typedef {Object} HandResult
 * @property {HandType} type
 * @property {string[]} scoringIds  ids of the played cards that score
 */

/**
 * @param {readonly Card[]} cards  1–5 played cards
 * @returns {HandResult}
 */
export function evaluateHand(cards) {
  if (cards.length < 1 || cards.length > 5) {
    throw new Error(`evaluateHand needs 1–5 cards, got ${cards.length}`);
  }

  const all = cards.map((c) => c.id);
  const flush = isFlush(cards);
  const straight = isStraight(cards);

  // Same-rank groups, biggest first, then highest rank first.
  /** @type {Map<number, Card[]>} */
  const byRank = new Map();
  for (const c of cards) byRank.set(c.rank, [...(byRank.get(c.rank) ?? []), c]);
  const groups = [...byRank.values()].sort((a, b) => b.length - a.length || b[0].rank - a[0].rank);
  const [g1, g2] = groups;
  const ids = (/** @type {Card[]} */ g) => g.map((c) => c.id);

  if (straight && flush) return { type: 'STRAIGHT_FLUSH', scoringIds: all };
  // 5 of a rank is only possible with copied cards → treat as Four of a Kind, all score.
  if (g1.length >= 4) return { type: 'FOUR_KIND', scoringIds: ids(g1) };
  if (g1.length === 3 && g2?.length === 2) return { type: 'FULL_HOUSE', scoringIds: all };
  if (flush) return { type: 'FLUSH', scoringIds: all };
  if (straight) return { type: 'STRAIGHT', scoringIds: all };
  if (g1.length === 3) return { type: 'THREE_KIND', scoringIds: ids(g1) };
  if (g1.length === 2 && g2?.length === 2) return { type: 'TWO_PAIR', scoringIds: [...ids(g1), ...ids(g2)] };
  if (g1.length === 2) return { type: 'PAIR', scoringIds: ids(g1) };

  const highest = cards.reduce((best, c) => (c.rank > best.rank ? c : best));
  return { type: 'HIGH_CARD', scoringIds: [highest.id] };
}

/**
 * 5 cards that can all be read as one suit (wild cards fit any suit).
 * @param {readonly Card[]} cards
 */
function isFlush(cards) {
  if (cards.length !== 5) return false;
  return SUITS.some((suit) => cards.every((c) => hasSuit(c, suit)));
}

/**
 * 5 consecutive ranks. Ace can be low (A-2-3-4-5) or high (10-J-Q-K-A).
 * @param {readonly Card[]} cards
 */
function isStraight(cards) {
  if (cards.length !== 5) return false;
  const ranks = [...new Set(cards.map((c) => c.rank))].sort((a, b) => a - b);
  if (ranks.length !== 5) return false;
  if (ranks[4] - ranks[0] === 4) return true;
  return ranks.join(',') === '2,3,4,5,14';
}
