// @ts-check
import { mask } from './pixels.js';

// 18 px flight portraits. Helmet, visor and expression stay distinct at 2×.
const cuts = [
  // Pilot — twin coral stripes and a dish antenna.
  [
    '...............yk.',
    '............y.kyy.',
    '.....kkkkkk..ygy..',
    '...kwwwrwrwwkyg...',
    '..kwiiwrwrwwwckk..',
    '..kiwwprprwwwwck..',
    '.kwwkkkkkkkkkkwck.',
    '.kwkvvkkkkkkkvkck.',
    'kykvkkkkkkkkkkkkyk',
    'kwkvkaakkkkaakkkwk',
    'kykkkaakkkkaakkkyk',
    'kgkkkaakkkkaakkkgk',
    '.kckkkkakkakkkksk.',
    '..kckkkkaakkkksk..',
    '..kswwwwwwwwwcsk..',
    '...kkccrrrccckk...',
    '...kwkvvvvkvvwk...',
    '..kiwwrwrwwwccsk..',
  ],
  // Max — forward fins, a blue shell and a racing visor.
  [
    '...b..........b...',
    '..kdbk......kbdk..',
    '..kdbbkkkkkkbbdk..',
    '..kdbbbdddbbbbdk..',
    '..kbdddbbbdddbbk..',
    '.kdibbddbddbbbbvk.',
    '.kdddbbbbbbbbbvvk.',
    '..kbbbbbbbbbbbvk..',
    '.krkkkkkkkkkkkkrk.',
    '.kpkkykkkkkkykkpk.',
    '.krkkyyykkyyykkrk.',
    '.krkkkyykkyykkkrk.',
    '.kvkkkkkkkkkkkkvk.',
    '..kvkkkkyyykkkvk..',
    '...kbbvvvvvvbbk...',
    '....kkbbbbbbkk....',
    '..kddbkrrrrkbddk..',
    '.kbdbbvvyvvvbbdbk.',
  ],
  // Luna — lilac cat ears and closed, smiling eyes.
  [
    '..................',
    '...k..........k...',
    '..klk........klk..',
    '..klpk.kkkk.kplk..',
    '..klrllliilllrpk..',
    '..klllliwlllllmk..',
    '.kliilwwwwllllmmk.',
    '.klmkkkkkkkkkkmmk.',
    'kwmkkvvkkkkkkkkmwk',
    'klmkkppkkkkppkkmlk',
    'klkkpkkpkkpkkpkkmk',
    'kmkkkkkkkkkkkkkkmk',
    '.kmkmmkkppkkmmkmk.',
    '..kmkkkkkkkkkkmk..',
    '..kmllwwwwwwllmk..',
    '...kmmllllllmmk...',
    '...kllkkppkkllk...',
    '..kmlmllwwllmlmk..',
  ],
  // Kai — a floating beacon and a single cyan camera lens.
  [
    '.......kyyk.......',
    '.......kwwk.......',
    '........gg........',
    '....kkkkggkkkk....',
    '...kyyyyyyyyygk...',
    '..kywwyyyyyyyggk..',
    '..kyyykkkkkkyggk..',
    '.kyyykvaaaavkyggk.',
    '.kyykvaddddavkggk.',
    'kgggkadiikkdakgggk',
    'kgrgkadikkkdakgrgk',
    'kgggkadkkkkdakgggk',
    '.kgykvaddddavkggk.',
    '..kgykvaaaavkggk..',
    '...kggkkkkkkggk...',
    '....kkggggggkk....',
    '...kyykkrrkkyyk...',
    '..kgyyggwwggyygk..',
  ],
];
const inks = {
  k: '#100d2a',
  v: '#4e376f',
  i: '#fffdf5',
  w: '#ffe8bb',
  c: '#e8ad8d',
  s: '#a05c72',
  y: '#ffca4a',
  g: '#d77826',
  p: '#ff9b88',
  r: '#ff5740',
  a: '#79ffd2',
  d: '#66dafa',
  b: '#3674ce',
  l: '#d599ff',
  m: '#9250bd',
};
const disappointed = cuts[0].slice();
disappointed.splice(
  9,
  4,
  'kwkvkkkkkkkkkkkvwk',
  'kykkaaakkkkaaakkyk',
  'kgkkkkkkkkkkkkkkgk',
  '.kckkkkaaakkkkksk.',
);
const faces = [...cuts, disappointed].map(
  (rows) =>
    `<svg viewBox="0 0 18 18" aria-hidden="true" shape-rendering="crispEdges">${Object.entries(inks)
      .map(([key, color]) => {
        const path = mask(rows.map((r) => [...r].map((c) => (c === key ? '1' : '0')).join('')));
        return path ? `<path fill="${color}" d="${path}"/>` : '';
      })
      .join('')}</svg>`,
);
export const face = (i) => faces[i];
export const sadPilot = faces[4];
