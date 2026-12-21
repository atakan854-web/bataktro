// @ts-check
import { wardenArt } from './wardens.js';
import { face } from './players.js';
const ink = '#11221f',
  milk = '#fff2c7';
const paints = [
  '#ed874a',
  '#94c266',
  '#d37282',
  '#b995ee',
  '#ffbd47',
  '#6ebeba',
  '#e7e2b2',
  '#8895d9',
  '#f68967',
];
const heads = [
  // fox, lynx, hare, beetle, owl, axolotl, ram, bear, gull, fish, mouse, bat
  'M16 62L7 8Q31 9 45 27Q61 22 75 27Q93 8 113 8L104 62L115 74L60 105L5 74Z',
  'M13 68L21 15L39 29Q60 22 81 29L99 15L107 68L116 79L91 80L99 89Q60 110 21 89L29 80L4 79Z',
  'M36 38C-2 -8 51 -18 53 30H67C69 -18 122 -8 84 38C124 112 -4 112 36 38Z',
  'M16 70C13 12 107 12 104 70Q98 102 60 97Q22 102 16 70Z',
  'M11 22L44 31Q60 25 76 31L109 22L100 46Q119 101 60 103Q1 101 20 46Z',
  'M28 42L8 25L18 52L3 47L20 66L6 78L29 76Q60 111 91 76L114 78L100 66L117 47L102 52L112 25L92 42Q60 15 28 42Z',
  'M22 46L5 43L24 65Q19 96 60 101Q101 96 96 65L115 43L98 46Q83 13 60 26Q37 13 22 46Z',
  'M18 46C-8 16 37 4 41 29Q60 22 79 29C83 4 128 16 102 46Q126 99 60 100Q-6 99 18 46',
  'M22 54Q22 32 52 29L36 12L69 23L86 8L81 31Q109 50 99 79L110 90L77 88L60 103L15 89Z',
  'M15 54L3 40L10 84L24 75Q60 113 99 74L112 87L117 43L99 54Q94 38 72 32L82 16L42 28Q21 33 15 54Z',
  'M24 48C-15 34 17 -10 41 32Q60 23 79 32C103 -10 135 34 96 48Q102 98 60 102Q18 98 24 48',
  'M24 53Q-3 45 9 8Q36 22 43 39Q60 34 77 39Q84 22 111 8Q123 45 96 53Q98 98 60 98Q22 98 24 53',
];
const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const pair = (part) => part + '<g transform="translate(120 0) scale(-1 1)">' + part + '</g>';
const ornaments = [
  '',
  path('M27 37Q42 16 66 23L86 17L92 31L68 38L61 35L42 41Z', '#c14b39'),
  path('M49 33Q32 8 53 17L60 25L66 11L72 28L90 21L78 34Z', '#ffcd4f'),
  path('M22 32L48 11L82 14L92 35Z', '#335e5d') + path('M22 32L102 27L98 39H16Z', '#f6bb4e'),
  path('M46 34Q49 19 65 29Q68 6 85 9L67 32L55 39Z', '#fa9474'),
];
function portrait(index, seat) {
  const kind = (index * 3 + seat - 4 + Math.floor(index / 4)) % heads.length;
  const skin = paints[(index * 2 + seat * 3) % paints.length];
  const trim = paints[(index + seat + 2) % paints.length];
  const eye = kind === 4 || kind === 11 ? 16 : kind === 1 ? 12 : 13;
  const horns =
    kind === 6
      ? pair(path('M33 46Q20 44 28 32L45 38Q44 5 16 17Q-7 54 33 60Z', '#dca054'))
      : kind === 3
        ? pair(path('M50 36L32 13M32 13a5 5 0 1 1 1 -1', trim))
        : '';
  const muzzle = [8, 4, 9].includes(kind)
    ? path('M45 75L59 65L77 76L60 90Z', '#ffb237')
    : path('M29 74Q34 70 60 73Q86 70 91 74Q87 94 60 96Q33 94 29 74Z', milk) +
      path('M53 75L67 75L60 81Z', ink) +
      path(seat === 1 ? 'M50 85Q60 91 70 85' : 'M52 87L68 85', 'none');
  const eyeArt = `<g class="blink"><circle cx="40" cy="57" r="${eye}" fill="${milk}"/><g class="pupil"><ellipse cx="42" cy="57" rx="${kind === 1 ? 3 : 6}" ry="8" fill="${ink}"/><circle cx="43" cy="54" r="2.5" stroke="none" fill="white"/></g></g>`;
  return `<svg class="critter" aria-hidden="true" viewBox="0 0 120 120" stroke="${ink}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
 ${path('M14 111Q24 72 60 81Q96 72 106 111Q60 123 14 111Z', trim)}
 ${path('M22 98L48 110L64 99L78 109L102 95L96 82H24Z', milk)}
 ${path(heads[kind], skin)}${horns}
 ${ornaments[(Math.floor(index / 3) + seat) % 5]}
 ${pair(eyeArt)}${muzzle}
 ${seat === 1 ? pair(path('M27 39L48 45', 'none')) : seat === 2 ? pair(path('M11 64L22 68L16 72Z', '#ff9f6b')) : path('M51 38L60 30L69 38L60 46Z', trim)}
 </svg>`;
}
const portraits = new Map();
export function keeper(step, seat) {
  const index = step % 18;
  if (seat === 1 && wardenArt[index]) return wardenArt[index];
  if (!index || !seat) return face(seat);
  const key = index * 4 + seat;
  if (!portraits.has(key)) portraits.set(key, portrait(index, seat));
  return portraits.get(key);
}
