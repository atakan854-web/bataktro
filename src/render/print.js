// @ts-check
import { isRedSuit, rankLabel } from '../core/cards.js';
import { pips, mask } from '../ui/pixels.js';

// 56 × 78 master. Stamps are paths so the auction and the WebGL texture
// use the same plate regardless of browser fonts and device pixel ratio.
export const WIDTH = 56,
  HEIGHT = 78;
const ranks = {
  2: [30, 3, 3, 14, 24, 24, 31],
  3: [30, 3, 3, 14, 3, 3, 30],
  4: [6, 14, 22, 22, 31, 6, 6],
  5: [31, 24, 24, 30, 3, 3, 30],
  6: [14, 24, 24, 30, 27, 27, 14],
  7: [31, 3, 3, 6, 6, 12, 12],
  8: [14, 27, 27, 14, 27, 27, 14],
  9: [14, 27, 27, 15, 3, 3, 14],
  10: [158, 179, 179, 179, 179, 179, 158],
  J: [15, 6, 6, 6, 6, 22, 12],
  Q: [14, 27, 27, 27, 27, 30, 15],
  K: [27, 27, 30, 28, 30, 27, 27],
  A: [14, 27, 27, 31, 27, 27, 27],
};
const crown = [
  '........k........',
  '..k....kgk....k..',
  '.kgk..kgwgk..kgk.',
  '..kgkkgyyygkkgk..',
  '..kyygyyryygyyk..',
  '...kgyyyyyyygk...',
  '...kkkkkkkkkkk...',
];
const court = {
  K: [
    ...crown,
    '...kkksssssikk...',
    '..kkssssssssikk..',
    '..kkskkkskkkskk..',
    '..ksssksosssssk..',
    '..ksosksoskkssk..',
    '...ksssoossssk...',
    '.k.sksskkkssk.sk.',
    '.kkkkkkkkkkkkkkk.',
    '..kkkkkrrrkkkkk..',
    '....iksssssik....',
    '...ggrkiiiikgg...',
    '..ggagwkkkwgagg..',
    '.kaayagwwwgayaak.',
    '.kaaaaaagaaaaaak.',
  ],
  Q: [
    ...crown,
    '..kiisssssssiik..',
    '..kissssssssikik.',
    '.kiisskksskkssik.',
    '.kiissskssskssik.',
    '.kiissoossoossik.',
    '.kgksssrrrssskgk.',
    '.kyiksssrssskiyk.',
    '..kiikkssskkiik..',
    '..kkigwssswgikk..',
    '...kagwwswwgak...',
    '..kaagawwwagaak..',
    '.kaaaaggyggaaaak.',
    '.kgaaaggrggaaagk.',
  ],
  J: [
    '.............kk..',
    '.....kkkk...kyk..',
    '...kkaaaakkkyk...',
    '..kaaaayyayyk....',
    '..kaaaggggggk....',
    '...kkkkkkkkkkk...',
    '...kikssssssik...',
    '..kiissssssssik..',
    '..kiiskksskkssk..',
    '..ksssskssskssk..',
    '..ksossssoosssk..',
    '...kssskkkkssk...',
    '....ksssssssk....',
    '....ikkssskki....',
    '...kagwkkkwgak...',
    '..kaagawwwagaak..',
    '.kaaayagggaaayak.',
    '.kaaaagryrgaaaak.',
  ],
};
const pipPaths = Object.fromEntries(Object.entries(pips).map(([k, v]) => [k, mask(v)]));
const cache = new Map();
export function print(card) {
  const n = card.rank,
    key = card.mirror ? 'MIRROR' : card.suit + n;
  if (cache.has(key)) return cache.get(key);
  const red = isRedSuit(card.suit);
  const ink = red ? '#bd213c' : '#19152c';
  const symbol = pipPaths[card.suit];
  const glyph = mask(ranks[rankLabel(n)].map((row) => row.toString(2).padStart(n === 10 ? 8 : 5, '0')));
  const stamps = [];
  function add(path, color, x, y, sx = 1, sy = sx) {
    stamps.push({ path, color, x, y, sx, sy });
  }
  if (card.mirror) {
    const art = [
      '.......yy.......',
      '..yy..ywwy..yy..',
      '..yy.rkrpkk.yy..',
      '...rkkrrppkkp...',
      '..rrkkrrppkkpp..',
      '..rkkkkkkkkkkp..',
      '...kyyyyyyyyk...',
      '...kwwwwwwwwk...',
      '..kwkkkwwkkkwk..',
      '..kwkakwwkakwk..',
      '...kwwrrrrwwk...',
      '...kkwwkkwwkk...',
      '..yrpkkkkkkrpy..',
      '.yyyrrryypppyyy.',
      '..y..rywwyp..y..',
      '......yyyy......',
    ];
    for (const [key, color] of Object.entries({
      k: '#271641',
      r: '#f34265',
      p: '#7841d9',
      w: '#fff5e4',
      y: '#f99a24',
      a: '#74ffee',
    })) {
      add(mask(art.map((row) => [...row].map((c) => (c === key ? '1' : '0')).join(''))), color, 4, 15, 3);
    }
    const star = mask(['00100', '01110', '11111', '01110', '00100']);
    add(star, '#7841d9', 3, 3, 2.3);
    add(star, '#7841d9', 42, 64, 2.3);
    const word = mask([
      '10001011111011111011111011111011111',
      '11011000100010001010001010001010001',
      '10101000100011111011111010001011111',
      '10001000100010100010100010001010100',
      '10001011111010011010011011111010011',
    ]);
    add(word, '#46218b', 5, 66, 1, 1.4);
    cache.set(key, stamps);
    return stamps;
  }
  const scale = n === 10 ? 1.5 : 2;
  add(glyph, ink, 4, 4, scale, 2);
  add(glyph, ink, 52, 74, -scale, -2);
  add(symbol, ink, 4, 20);
  add(symbol, ink, 52, 58, -1);
  if (n === 14) {
    add(symbol, ink, 10, 21, 4);
    add('M0 0H2V2H0Z', '#da8d36', 26, 37, 2);
  } else if (n >= 11) {
    const sprite = court[rankLabel(n)];
    const palette = {
      k: '#1a1127',
      i: '#703349',
      s: '#ffa668',
      o: '#e36b52',
      r: '#d7253d',
      g: '#d77a23',
      y: '#ffd653',
      w: '#fff5d7',
      a: red ? '#c32b43' : '#21617b',
    };
    for (const [letter, color] of Object.entries(palette)) {
      const pattern = sprite.map((row) => [...row].map((c) => (c === letter ? '1' : '0')).join(''));
      add(mask(pattern), color, 13, 39 - sprite.length * 0.9, 1.75, 1.8);
    }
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
  `<svg class="face-art" aria-hidden="true" viewBox="0 0 56 78" shape-rendering="crispEdges">${print(c)
    .map(
      (s) => `<path fill="${s.color}" transform="translate(${s.x} ${s.y}) scale(${s.sx} ${s.sy})" d="${s.path}"/>`,
    )
    .join('')}</svg>`;
