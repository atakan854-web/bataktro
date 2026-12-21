// @ts-check
import { hasSuit } from './cards.js';

export const jokers = {
  cay: ['Çaylak', 3, 'Her ele +4 çarpan.'],
  kibrit: ['Kibrit', 4, 'Kullanılan her değişim için +20 fiş.'],
  dolmus: ['Dolmuş', 5, 'Beş kart puan verirse +12 çarpan.'],
  merdiven: ['Merdiven', 4, 'Kent ve sıralı renge +80 fiş.'],
  kale: ['Çift Kale', 6, 'Döper veya ful yapınca ×3.'],
  aga: ['Koz Ağası', 5, 'Puan veren her koza +4 çarpan.'],
  son: ['Son Koz', 6, 'Son elde ×3.'],
  gok: ['Gökkuşağı', 8, 'Oynanan kartlarda dört ayrı simge varsa ×3.'],
  nazar: ['Nazar', 7, 'En az iki koz oynarsan ×2.'],
  simit: ['Simitçi', 6, 'Yüksek kart veya per ile ×2.'],
  lale: ['Lale', 5, 'Puan veren her resimli karta +25 fiş.'],
  yildiz: ['Yıldız', 9, 'Her elde ×2.'],
  ihale: ['İhaleci', 6, 'Başarılı ihale ödülü iki katına çıkar.'],
  fincan: ['Fincan', 7, 'En az üç kart puan verirse ×2.'],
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
