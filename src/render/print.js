// @ts-check
import { isRedSuit, rankLabel } from '../core/cards.js';
import { pips, mask } from '../ui/pixels.js';

// 56 × 78 master. Stamps are paths so the auction and the WebGL texture
// use the same plate regardless of browser fonts and device pixel ratio.
export const WIDTH = 56,
  HEIGHT = 78;
// Hand-cut 10 × 14 numerals. The counters wind opposite to the outside.
const ranks = {
  2: 'M0 4Q0 0 5 0Q10 0 10 4C10 8 5 9 4 11H8L8 10H10L9.6 14H0V12C1 8 6.5 7 6.5 4Q6.5 2 4.8 2Q3 2 3 5H0Z',
  3: 'M0 0H10V2L6.5 5.6C12 6 11 14 5 14Q0 14 0 10L3 9.7Q3 12 5 12C8 12 7 7 4 7H2V6L6 2.6H2V4H0Z',
  4: 'M6 0H9V8H10V10.5H9V12H10V14H5V12H6V10.5H0V8ZM6 3.8L3 8H6Z',
  5: 'M1 0H10L9.5 3H3.2L3 5C12 3 12 14 5 14Q0 14 0 10H3Q4 13 6 11C8 8 6 6 0 8Z',
  6: 'M9 0V2Q4 2 3.5 6C12 1 13 15 5 14Q0 14 0 7Q0 0 9 0ZM5 7C2.8 7 2.8 12 5 12S7.2 7 5 7Z',
  7: 'M0 0H10V2Q6 9 6 14H2Q3 8 7 3H2V5H0Z',
  8: 'M2 6.7C-2 4 0 0 5 0S12 4 8 6.7C12 9 10 14 5 14S-2 9 2 6.7ZM5 2C2.8 2 2.8 5.7 5 5.7S7.2 2 5 2ZM5 8C2.4 8 2.4 12 5 12S7.6 8 5 8Z',
  9: 'M1 14V12Q6 12 6.5 8C-2 13 -3 -1 5 0Q10 0 10 7Q10 14 1 14ZM5 7C7.2 7 7.2 2 5 2S2.8 7 5 7Z',
  10: 'M0 2L3 0H5V12H6V14H0V12H2V4H0ZM11 0C17 0 17 14 11 14S5 0 11 0ZM11 2C9.2 2 9.2 12 11 12S12.8 2 11 2Z',
  J: 'M3 0H10V2H9V10C9 16 0 15 0 11V9H3C3 13 5.5 12 5.5 10V2H3Z',
  Q: 'M0 6Q0 0 5 0Q10 0 10 6Q10 10 7 11L11 12L10 14L3 12Q0 11 0 6ZM5 2C2.4 2 2.4 10 5 10S7.6 2 5 2Z',
  K: 'M0 0H5V2H4V6L7 2H6V0H11V2H10L6 7L10 12H11V14H6V12L4 8V12H5V14H0V12H1V2H0Z',
  A: 'M0 12L3.7 0H7L10.6 12H11V14H6V12H7L6.5 10H3.5L3 12H4V14H0ZM5 3L4 8H6Z',
};
const dark = '#122e26',
  gold = '#ed9b2d',
  vermilion = '#dc482e',
  cream = '#fff0c5';
const dot = 'M-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0';
function portrait(add, n) {
  const paint = (path, color) => add(path, color, 13, 19);
  const eye = (x, y, r) => {
    add(dot, dark, x, y, r);
    add(dot, cream, x, y, r * 0.74);
    add(dot, dark, x, y, r * 0.45);
  };
  const crown = () => {
    paint('M6 9L4 0L11 5L15 0L19 5L26 0L24 9Z', dark);
    paint('M7 8L6 3L11 7L15 2L19 7L24 3L23 8Z', gold);
  };
  if (n === 13) {
    paint('M3 19Q1 7 12 10L18 10Q29 7 27 19C34 24 26 29 25 29L30 39H0L5 29Q-4 24 3 19', dark);
    paint('M4 19Q2 9 12 12H18Q28 9 26 19C38 32 -8 32 4 19', '#a2b63e');
    paint('M4 23Q16 25 26 23Q15 31 4 23', cream);
    paint('M6 29L24 30L20 35L10 35Z', vermilion);
    eye(21, 35, 5);
    eye(35, 35, 5);
    crown();
  } else if (n === 12) {
    paint('M15 13Q31 -1 30 18L24 25Q35 39 18 36L15 40L12 36Q-5 39 6 25L0 18Q-1 -1 15 13', dark);
    paint('M13 17Q-4 3 4 20L12 27ZM17 17Q34 3 26 20L18 27Z', vermilion);
    paint('M12 29Q3 23 5 34ZM18 29Q27 23 25 34Z', gold);
    eye(21, 37, 3.8);
    eye(35, 37, 3.8);
    crown();
  } else {
    paint('M12 3L0 6L7 8Q-3 13 8 22L0 39H25L17 23L29 30L20 11L27 6L16 7Z', dark);
    paint('M12 8Q-3 12 11 22L6 32L19 34L15 21L20 11Z', cream);
    paint('M14 16L19 13L26 26Z', gold);
    eye(25, 32, 4);
    paint('M1 26L12 30L23 25L22 35L12 32L2 36ZM3 6L19 0L17 6', vermilion);
  }
}
const cache = new Map();
export function print(card) {
  const n = card.rank,
    key = card.mirror ? 'MIRROR' : card.suit + n;
  if (cache.has(key)) return cache.get(key);
  const red = isRedSuit(card.suit);
  const ink = red ? '#bd332b' : dark;
  const symbol = pips[card.suit];
  const glyph = ranks[rankLabel(n)];
  const stamps = [];
  function add(path, color, x, y, sx = 1, sy = sx) {
    stamps.push({ path, color, x, y, sx, sy });
  }
  if (card.mirror) {
    // A reflected pair of damselflies.
    for (const flip of [-1, 1]) {
      const wing = 'M0 0C-32 -36 -31 2 0 0C-28 4 -24 24 0 0';
      add(wing, '#542647', 28, 38, flip);
      add(wing, '#ae557e', 28, 38, flip * 0.84);
      add(dot, gold, 28 - 16 * flip, 38 - 8 * flip, 3.2);
      add(dot, dark, 28 - 16 * flip, 38 - 8 * flip, 1.6);
      add('M0 4L-3 -10L0 -23L3 -10Z', dark, 28, 38, flip);
      add(pips.D, '#793259', flip === 1 ? 4 : 43, flip === 1 ? 4 : 65);
    }
    add(dot, gold, 28, 38, 4);
    add(dot, dark, 28, 38, 2);
    const word = mask([
      '10001011111011111011111011111011111',
      '11011000100010001010001010001010001',
      '10101000100011111011111010001011111',
      '10001000100010100010100010001010100',
      '10001011111010011010011011111010011',
    ]);
    add(word, '#542647', 10, 65, 0.94, 1.4);
    cache.set(key, stamps);
    return stamps;
  }
  const scale = n === 10 ? 0.87 : 1;
  add(glyph, ink, 4, 4, scale, 1);
  add(glyph, ink, 52, 74, -scale, -1);
  add(symbol, ink, 4, 20);
  add(symbol, ink, 52, 58, -1);
  if (n === 14) {
    add(symbol, ink, 10, 21, 4);
    add('M0 0H2V2H0Z', '#da8d36', 26, 37, 2);
  } else if (n >= 11) {
    portrait(add, n);
  } else {
    const factor = n > 7 ? 0.85 : 1;
    const pip = (x, y) => add(symbol, ink, x - 4.5 * factor, y - 4.5 * factor, factor);
    const pair = (y) => {
      pip(21, y);
      pip(35, y);
    };
    if (n < 4) {
      pip(28, 22);
      pip(28, 56);
    } else if (n < 8) {
      pair(18);
      pair(60);
      if (n >= 6) pair(39);
    } else {
      pair(15);
      pair(31);
      pair(47);
      pair(63);
    }
    if (n === 3 || n === 5 || n === 9) pip(28, 39);
    if (n === 7) pip(28, 28);
    if (n === 10) {
      pip(28, 23);
      pip(28, 55);
    }
  }
  cache.set(key, stamps);
  return stamps;
}
export const faceArt = (c) =>
  `<svg class="face-art" aria-hidden="true" viewBox="0 0 56 78">${print(c)
    .map(
      (s) =>
        `<path fill="${s.color}" transform="translate(${s.x} ${s.y}) scale(${s.sx} ${s.sy})" d="${s.path}"/>`,
    )
    .join('')}</svg>`;
