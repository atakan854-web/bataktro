// @ts-check
import { makeCard } from '../src/core/cards.js';

/** @typedef {import('../src/core/cards.js').Card} Card */
/** @typedef {import('../src/core/cards.js').Enhancement} Enhancement */

const RANK_CHARS = { A: 14, K: 13, Q: 12, J: 11, T: 10 };

/**
 * Short card notation for tests: "AH" = A♥, "TS" = 10♠, "7C" = 7♣.
 * @param {string} s
 * @param {Enhancement} [enhancement]
 * @returns {Card}
 */
export function c(s, enhancement = null) {
  const suit = /** @type {import('../src/core/cards.js').Suit} */ (s.slice(-1));
  const r = s.slice(0, -1);
  const rank = /** @type {import('../src/core/cards.js').Rank} */ (RANK_CHARS[r] ?? Number(r));
  return makeCard(rank, suit, enhancement);
}

/** @param {string} list  e.g. "KH KS 3D" */
export const cards = (list) => list.split(/\s+/).map((s) => c(s));
