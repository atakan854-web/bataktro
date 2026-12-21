// @ts-check
/**
 * One blind (a "round"): draw pile, hand, hands/discards left, score vs target.
 * Every function returns a NEW state — the old one is never mutated.
 * The state is plain JSON, so saving/resuming and sending it over the network is free.
 */
import { createRng } from './rng.js';
import { SUITS } from './cards.js';
import { scoreHand } from './scoring.js';

/** @typedef {import('./cards.js').Card} Card */
/** @typedef {import('./cards.js').Suit} Suit */
/** @typedef {import('./scoring.js').ScoreResult} ScoreResult */
/** @typedef {import('./scoring.js').JokerLike} JokerLike */

/**
 * @typedef {Object} RoundState
 * @property {Card[]} drawPile     top of the pile = index 0
 * @property {Card[]} hand
 * @property {Card[]} usedPile     played + discarded cards
 * @property {number} handSize
 * @property {number} handsLeft
 * @property {number} discardsUsed
 * @property {number} discardsLeft
 * @property {number} target
 * @property {number} score
 * @property {Suit} koz
 * @property {'playing' | 'won' | 'lost'} status
 * @property {number} handsPlayed
 */

/**
 * @typedef {Object} RoundOptions
 * @property {Card[]} deck
 * @property {string | number} seed
 * @property {number} target
 * @property {Suit} [koz]       random (seeded) if omitted
 * @property {number} [hands]
 * @property {number} [discards]
 * @property {number} [handSize]
 */

/**
 * @param {RoundOptions} opts
 * @returns {RoundState}
 */
export function createRound({ deck, seed, target, koz, hands = 4, discards = 3, handSize = 8 }) {
  const rng = createRng(seed);
  const chosenKoz = koz ?? rng.pick(SUITS);
  const shuffled = rng.shuffle(deck);
  return {
    drawPile: shuffled.slice(handSize),
    hand: shuffled.slice(0, handSize),
    usedPile: [],
    handSize,
    handsLeft: hands,
    discardsUsed: 0, discardsLeft: discards,
    target,
    score: 0,
    koz: chosenKoz,
    status: 'playing',
    handsPlayed: 0,
  };
}

/**
 * @param {RoundState} state
 * @param {readonly string[]} ids
 * @param {number} max
 */
function takeFromHand(state, ids, max) {
  if (state.status !== 'playing') throw new Error('Round is over');
  if (ids.length < 1 || ids.length > max) throw new Error(`Select 1–${max} cards`);
  if (new Set(ids).size !== ids.length) throw new Error('Duplicate card ids');
  const picked = ids.map((id) => {
    const card = state.hand.find((c) => c.id === id);
    if (!card) throw new Error(`Card ${id} is not in hand`);
    return card;
  });
  const rest = state.hand.filter((c) => !ids.includes(c.id));
  return { picked, rest };
}

/**
 * Refill the hand from the top of the draw pile.
 * @param {Card[]} hand
 * @param {Card[]} drawPile
 * @param {number} handSize
 */
function drawUp(hand, drawPile, handSize) {
  const need = Math.max(0, handSize - hand.length);
  return { hand: [...hand, ...drawPile.slice(0, need)], drawPile: drawPile.slice(need), drawn: drawPile.slice(0, need) };
}

/**
 * Play 1–5 cards. Cards are scored in the order given.
 * @param {RoundState} state
 * @param {readonly string[]} ids
 * @param {{ jokers?: JokerLike[], handLevels?: Partial<Record<import('./evaluate.js').HandType, number>> }} [extra]
 * @returns {{ state: RoundState, result: ScoreResult, drawn: Card[] }}
 */
export function playCards(state, ids, extra = {}) {
  if (state.handsLeft <= 0) throw new Error('No hands left');
  const { picked, rest } = takeFromHand(state, ids, 5);
  const result = scoreHand(picked, rest, { koz: state.koz, ...extra });

  const score = state.score + result.score;
  const handsLeft = state.handsLeft - 1;
  /** @type {RoundState['status']} */
  const status = score >= state.target ? 'won' : handsLeft === 0 ? 'lost' : 'playing';

  // No need to draw once the round is over.
  const refill = status === 'playing' ? drawUp(rest, state.drawPile, state.handSize) : { hand: rest, drawPile: state.drawPile, drawn: [] };

  return {
    state: {
      ...state,
      hand: refill.hand,
      drawPile: refill.drawPile,
      usedPile: [...state.usedPile, ...picked],
      score,
      handsLeft,
      status,
      handsPlayed: state.handsPlayed + 1,
    },
    result,
    drawn: refill.drawn,
  };
}

/**
 * Discard 1–5 cards and draw replacements.
 * @param {RoundState} state
 * @param {readonly string[]} ids
 * @returns {{ state: RoundState, drawn: Card[] }}
 */
export function discardCards(state, ids) {
  if (state.discardsLeft <= 0) throw new Error('No discards left');
  const { picked, rest } = takeFromHand(state, ids, 5);
  const refill = drawUp(rest, state.drawPile, state.handSize);
  return {
    state: {
      ...state,
      hand: refill.hand,
      drawPile: refill.drawPile,
      usedPile: [...state.usedPile, ...picked],
      discardsUsed: state.discardsUsed + 1, discardsLeft: state.discardsLeft - 1,
    },
    drawn: refill.drawn,
  };
}

/**
 * Preview what the current selection would be, without playing it (for the HUD).
 * @param {RoundState} state
 * @param {readonly string[]} ids
 */
export function previewHand(state, ids) {
  if (!ids.length) return null;
  const picked = ids.map((id) => state.hand.find((c) => c.id === id)).filter(Boolean);
  const rest = state.hand.filter((c) => !ids.includes(c.id));
  return scoreHand(picked, rest, { koz: state.koz });
}
