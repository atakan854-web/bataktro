// @ts-check
// Small woodcuts for the run log, shop, album and table.
const yellow = '#ffd362',
  red = '#fc7050',
  paper = '#fff0bc',
  green = '#bcd54c',
  ink = '#10231e',
  blue = '#78b3a3';
const shape = (d, fill = yellow) => `<path d="${d}" fill="${fill}"/>`;
const bead = (cx, cy, r, fill = yellow) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
const spark = shape(
  'M30 2L34 17 43 13 41 23 56 27 41 32 45 42 34 39 30 54 25 39 12 44 17 32 2 27 18 22 14 12 25 17Z',
);
const minnow = (x, y, color) =>
  `<g transform="translate(${x} ${y})">${shape('M13 5L28 0Q13 19 0 11Z', color)}${bead(4, 8, 8, color)}${bead(1, 7, 2, paper)}</g>`;
const leaf = shape('M2 40Q4 25 26 27L21 38 34 27Q61 30 52 43Q30 57 7 47Z', green);
const glyphs = {
  cay:
    shape('M25 28C-15 16 17 -8 25 28M31 28C69 13 37 -8 31 28', paper) +
    bead(28, 37, 14) +
    bead(28, 23, 7, ink) +
    bead(24, 35, 3, paper),
  kibrit:
    shape('M9 16L38 9 49 44 21 51Z', red) +
    shape('M11 12L42 5 44 13 12 20ZM19 47L50 39 52 47 22 55Z') +
    shape('M27 40Q19 35 30 21Q30 29 38 31Q40 39 27 40', paper),
  dolmus:
    leaf +
    bead(16, 25, 11, blue) +
    bead(39, 26, 11, red) +
    bead(28, 31, 12) +
    bead(13, 24, 3, paper) +
    bead(41, 24, 3, paper) +
    bead(27, 31, 3, paper),
  merdiven:
    shape('M10 50L19 6 26 5 18 52ZM33 51L40 5 46 4 40 50Z', red) +
    shape('M15 14L45 11 45 17 14 20ZM12 28L43 24 43 30 12 34ZM10 40L41 36 41 42 9 46Z'),
  kale: minnow(10, 10, yellow) + minnow(19, 31, red),
  aga:
    shape('M8 40L3 10 18 23 28 4 39 24 53 10 48 40ZM9 41H47L45 49H11Z') +
    shape('M28 22L34 30 28 38 22 30Z', red),
  son: bead(29, 28, 23, red) + bead(23, 23, 17, ink) + bead(39, 14, 6, paper),
  gok:
    shape('M28 3L52 25 28 53 3 23Z', blue) +
    shape('M28 3V53L15 23Z', paper) +
    shape('M28 3L42 23 28 53Z', red) +
    shape('M3 23L28 3 15 23Z'),
  nazar:
    bead(27, 27, 18, blue) +
    shape('M5 29Q-3 52 40 30Q53 22 49 14Q66 28 28 41Q-7 52 5 29') +
    bead(42, 12, 7) +
    bead(22, 18, 4, paper),
  simit: bead(27, 28, 22) + bead(27, 28, 13, ink) + shape('M20 7L27 18 31 9 43 13 40 3Z', paper),
  lale:
    leaf +
    shape('M27 44Q8 44 3 17L17 24 14 10 22 16 28 4 36 16 47 10 42 23 54 18Q49 44 27 44Z', red) +
    shape('M28 39L17 24 24 26 28 15 33 26 41 24Z', paper),
  yildiz: spark + bead(29, 28, 10, red) + bead(29, 28, 4, paper),
  ihale:
    shape('M6 17L42 4 51 35 14 50Z', paper) +
    shape('M10 12L32 7 38 31 16 37Z', green) +
    bead(36, 35, 14) +
    shape('M36 26L42 35 36 44 30 35Z', red),
  fincan: leaf + bead(16, 34, 9, paper) + bead(39, 35, 10, red) + bead(26, 16, 12),
  level:
    shape('M5 12L31 7 39 47 13 52Z', red) +
    shape('M16 9L45 11 43 51 14 49Z', paper) +
    shape('M29 13L40 29 28 41 18 28Z', blue) +
    shape('M22 30L29 22 35 30 31 29 31 36 26 35 26 29Z', green) +
    shape('M44 1L47 9 55 12 47 15 44 23 41 15 34 12 41 9Z'),
  suit:
    shape('M6 11L36 5 44 44 13 51Z', paper) +
    shape('M23 38Q4 26 14 20Q19 16 22 21Q24 13 30 17Q39 22 23 38', red) +
    shape('M28 39L48 6Q54 1 54 8L35 41Z') +
    shape('M35 41Q33 53 16 52Q22 47 22 42Q24 36 29 36Z', blue),
  boost:
    shape('M6 9L37 4 46 44 15 51Z', paper) +
    '<g transform="translate(10 7) scale(.75)">' +
    spark +
    bead(29, 28, 7, red) +
    '</g>',
  copy:
    shape('M2 12L27 3 40 39 15 48Z', blue) +
    shape('M18 8L49 12 44 52 13 48Z', paper) +
    shape('M31 17L40 31 28 42 20 28Z', red),
  remove: shape('M9 6L40 9 39 46 6 43Z', paper) + shape('M5 23L52 29 48 37 4 31Z', red),
  usta: shape('M3 48L36 15 43 23 11 54Z', red) + shape('M19 12Q41 -3 53 19L46 32 34 21 30 24Z', paper),
};
const stamps = Object.fromEntries(
  Object.entries(glyphs).map(([id, art]) => [
    id,
    `<svg class="token" viewBox="-1 -1 58 58" aria-hidden="true" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round">${art}</svg>`,
  ]),
);
export const token = (id) => stamps[id] ?? stamps.usta;
