// @ts-check
import { hasSuit } from './cards.js';

export const jokers = {
  cay: ['Spark', 3, 'Add 4 to your multiplier.'],
  kibrit: ['Fuse', 4, '+20 chips per swap used this blind.'],
  dolmus: ['Crew', 5, 'Add 12 to your multiplier if all 5 cards score.'],
  merdiven: ['Ladder', 4, '+80 chips for five ranks in a row, like 5–6–7–8–9.'],
  kale: ['Twins', 6, 'Triple your multiplier for two pairs or a triple and a pair.'],
  aga: ['Crown', 5, 'Add 4 to your multiplier per scoring trump.'],
  son: ['Eclipse', 6, 'Triple your multiplier on the last scheduled trick.'],
  gok: ['Prism', 8, 'Triple your multiplier if all 4 suits appear.'],
  nazar: ['Orbit', 7, 'Double your multiplier if 2 or more trumps appear.'],
  simit: ['Halo', 6, 'Double your multiplier for a single high card or one pair.'],
  lale: ['Royal', 5, '+25 chips per scoring Jack, Queen or King.'],
  yildiz: ['Nova', 9, 'Double your multiplier on every trick.'],
  ihale: ['Broker', 6, 'Double your bonus for meeting your bid.'],
  fincan: ['Trio', 7, 'Double your multiplier if at least 3 cards score.'],
};
export const price = (id) => Number(jokers[id][1]);
export const cost = (id) => (price(id) < 6 ? 3 : price(id) < 8 ? 5 : 8);

/** @returns {import('./scoring.js').JokerLike[]} */
export function effects(ids, round) {
  return ids.map((id) => ({
    id,
    name: String(jokers[id][0]),
    hooks: {
      onCardScored({ koz }, card) {
        if (id === 'aga' && koz && hasSuit(card, koz)) return { mult: 4 };
        if (id === 'lale' && card.rank >= 11 && card.rank <= 13) return { chips: 25 };
      },
      onHandScored({ handType: t, played, koz, count }) {
        switch (id) {
          case 'cay':
            return { mult: 4 };
          case 'kibrit':
            return { chips: 20 * round.discardsUsed };
          case 'dolmus':
            return count === 5 && { mult: 12 };
          case 'merdiven':
            return t.includes('STRAIGHT') && { chips: 80 };
          case 'kale':
            return ['TWO_PAIR', 'FULL_HOUSE'].includes(t) && { xmult: 3 };
          case 'son':
            return round.handsLeft === 1 && { xmult: 3 };
          case 'gok':
            return new Set(played.map((c) => c.suit)).size === 4 && { xmult: 3 };
          case 'nazar':
            return koz && played.filter((c) => hasSuit(c, koz)).length >= 2 && { xmult: 2 };
          case 'simit':
            return ['HIGH_CARD', 'PAIR'].includes(t) && { xmult: 2 };
          case 'yildiz':
            return { xmult: 2 };
          case 'fincan':
            return count >= 3 && { xmult: 2 };
        }
      },
    },
  }));
}
