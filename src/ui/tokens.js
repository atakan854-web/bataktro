// @ts-check
// Tiny shop illustrations. One square per stitch, shared across price tickets and held jokers.
import { mask } from './pixels.js';

const inks = {
  k: '#211739',
  w: '#fff6de',
  y: '#ffcc46',
  g: '#cc7022',
  r: '#c72746',
  p: '#ff7761',
  b: '#265098',
  a: '#6dd6cd',
  m: '#9d4398',
  t: '#27865e',
};
const goods = {
  cay: '...w..w.../..w....w../...wwww.../...krrk.../...kprk.../...krrk.../..kprrrk../..krrrgk../...kkkk.../.wwwwwwww./..bbbbbb..',
  kibrit:
    '.......r../......ryr./.....ryyr./.....ryrr./.....kkk../....kgk.../...kgk..../..kgk...../.kgk....../.kk.......',
  dolmus:
    '..kkkkkk../.kyyyyyyk./kyyyyyyyyk/kwaakaawwk/kwaakaawwk/kyyyyyyyyk/krkkkkyyrk/kyywwwwyyk/.kkkkkkkk./..kk..kk..',
  merdiven:
    '.......kk./......kggk/......kyyk/....kkkyyk/....kggyyk/..kkkyyyyk/..kggyyyyk/kkkyyyyyyk/kggyyyyyyk/kkkkkkkkkk',
  kale: 'kbkbk.bkbkb/kwwwk.kwwwk/kwbwk.kwbwk/.kbk...kbk./.kwk...kwk./.kwk...kwk./.kwk...kwk./kwwwk.kwwwk/kbbbk.kbbbk/kkkkk.kkkkk',
  aga: '.....y...../.g..gyg..g./.yygyrygyy./.ggggggggg./..yyyyyyy../.....k...../....kkk..../...kkkkk.../..kkkkkkk../..kk.k.kk../....kkk....',
  son: '..kkkkkkk../..kyyyyyk../...kwywk.../....kyk..../.....k...../....kwk..../...kwywk.../..kgyyygk../..kkkkkkk..',
  gok: '...rrrrr.../..ryyyyyr../.ryaaaaayr./ryabbbbbayr/ryabmmmbayr/ryabm.mbayr/ryab...bayr/www.....www',
  nazar:
    '...bbbbb.../..bbwwwbb../.bwwwaaawb./bbwyaaaywbb/bwyaakkaywb/bwyakkkaywb/bwyaakkaywb/bbwyaaaywbb/.bwwyyywwb./..bbwwwbb../...bbbbb...',
  simit:
    '...gggg.../..gywyyg../.gwyyyywg./gyyg..gyyg/gyg....gwg/gwg....gyg/gyyg..gyyg/.gwyyyywg./..gyywyg../...gggg...',
  lale: '..r..r..r../..rprrrpr../..rprrrpr../..rrrrrrr../...rrrrr.../....rrr..../.....t...../.t...t...t./..tt.t.tt../....ttt..../.....t.....',
  yildiz:
    '.....k...../....kyk..../....kyk..../kkkkyyykkkk/kyywyyyyyyk/.kgyyyyygk./..kgyyygk../..kyyyyyk../.kyygkgyyk./.kgk...kgk./.kk.....kk.',
  ihale:
    '..kkkk..../.kyyyyk.../kyyyygk.../kyyygk..../.kkkgk..../....kgk.../.....kgk../......kgk./.kkkk..kkk/kggggk..kk',
  fincan:
    '..w..w..../.w..w...../..w..w..../kkkkkkkk../krrrrrrkkk/kwwwwwwkwk/kwbwkbwkkk/.kwwwwk.../..kkkk..../wwwwwwwww./.bbbbbbb..',
  level:
    '....mmm..../..mmaaamm../.mawwaaabm./.mawaayabm./maaayyyabbm/maaaayabbbm/.maaaabbmm./..mmmbbmm../...kkkkk.../..kyyyyyk../.kkkkkkkkk.',
  usta: '..kkkk..../.kaaaak.../kbwwwabkkk/kkkkaaaawk/...kggkkkk/...kyk..../..kyk...../.kyk....../kyk......./kk........',
};
const sprites = Object.fromEntries(
  Object.entries(goods).map(([id, pattern]) => {
    const rows = pattern.split('/');
    const art = Object.entries(inks)
      .map(([key, value]) => {
        const path = mask(rows.map((row) => [...row].map((c) => (c === key ? '1' : '0')).join('')));
        return path ? `<path fill="${value}" d="${path}"/>` : '';
      })
      .join('');
    return [
      id,
      `<svg class="token" viewBox="0 0 11 11" shape-rendering="crispEdges" aria-hidden="true">${art}</svg>`,
    ];
  }),
);
export const token = (id) => sprites[id] ?? sprites.usta;
