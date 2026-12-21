// @ts-check
/**
 * Cards, suits, ranks, enhancements. Pure data — no DOM, no Three.js.
 */

/** @typedef {'S' | 'H' | 'D' | 'C'} Suit */
/** @typedef {2|3|4|5|6|7|8|9|10|11|12|13|14} Rank  11=J 12=Q 13=K 14=A */
/** @typedef {null | 'cilali' | 'kizil' | 'cifte' | 'wild'} Enhancement */

/**
 * @typedef {Object} Card
 * @property {string} id            unique inside a deck, e.g. "H14" (copies get "#2")
 * @property {Rank} rank
 * @property {Suit} suit
 * @property {Enhancement} enhancement
 * @property {boolean} [duck]   Shadow copied a losing face to yield the trick
 * @property {boolean} [frozen] forged by Rime for this deal
 * @property {boolean} [mirror]
 * @property {boolean} [copied]
 */

/** @type {readonly Suit[]} */
export const SUITS = ['S', 'H', 'D', 'C'];

/** @type {readonly Rank[]} */
export const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

/** @type {Record<Suit, string>} */
export const SUIT_SYMBOL = { S: '♠', H: '♥', D: '♦', C: '♣' };

/** @type {Record<Suit, string>} */
export const SUIT_NAME = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };

/** @param {Suit} suit */
export const isRedSuit = (suit) => suit === 'H' || suit === 'D';

/** @param {Rank} rank */
export function rankLabel(rank) {
  return { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[rank] ?? String(rank);
}

/**
 * Chips a card adds when it scores: 2–10 face value, J/Q/K 10, A 11.
 * @param {Rank} rank
 */
export function chipValue(rank) {
  if (rank === 14) return 11;
  if (rank >= 11) return 10;
  return rank;
}

/**
 * Enhancements make each deck unique (see docs/02-game-design.md).
 * @type {Record<Exclude<Enhancement, null>, { name: string, desc: string }>}
 */
export const ENHANCEMENTS = {
  cilali: { name: 'Chrome', desc: 'Adds 30 chips when this card scores' },
  kizil: { name: 'Plasma', desc: 'Adds 4 to the multiplier when this card scores' },
  cifte: { name: 'Echo', desc: 'Scores twice' },
  wild: { name: 'Wild', desc: 'Plays as a trump and counts as any suit for scoring' },
};

/**
 * @param {Rank} rank
 * @param {Suit} suit
 * @param {Enhancement} [enhancement]
 * @returns {Card}
 */
export function makeCard(rank, suit, enhancement = null) {
  return { id: `${suit}${rank}`, rank, suit, enhancement };
}

// Temporary deal card. Rank and suit are placeholders until resolveCard is called.
export function mirrorCard() {
  return { ...makeCard(14, 'S'), id: 'MIRROR', mirror: true };
}

/** The standard 52-card deck every new player starts with. */
export function createStandardDeck() {
  /** @type {Card[]} */
  const deck = [];
  for (const suit of SUITS) for (const rank of RANKS) deck.push(makeCard(rank, suit));
  return deck;
}

/**
 * Does this card count as the given suit? (Wild cards count as every suit.)
 * @param {Card} card
 * @param {Suit} suit
 */
export function hasSuit(card, suit) {
  return !card.mirror && (card.enhancement === 'wild' || card.suit === suit);
}

/**
 * Display order for a hand. Returns a NEW array.
 * @param {readonly Card[]} cards
 * @param {'rank' | 'suit'} mode
 */
export function sortCards(cards, mode = 'rank') {
  const suitOrder = (/** @type {Suit} */ s) => SUITS.indexOf(s);
  return cards
    .slice()
    .sort((a, b) =>
      a.mirror || b.mirror
        ? Number(!!b.mirror) - Number(!!a.mirror)
        : mode === 'rank'
          ? b.rank - a.rank || suitOrder(a.suit) - suitOrder(b.suit)
          : suitOrder(a.suit) - suitOrder(b.suit) || b.rank - a.rank,
    );
}
// Each Wild can cover one missing suit, even if it repeats a printed suit.
export function distinctSuits(cards) {
  const printed = new Set();
  let wilds = 0;
  for (const card of cards) {
    if (card.enhancement === 'wild') wilds++;
    else if (card.suit) printed.add(card.suit);
  }
  return Math.min(4, printed.size + wilds);
}
