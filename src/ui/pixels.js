// @ts-check
// Each row is a strip of pixels. These same suit patterns go to WebGL and the DOM.
export const pips = {
  H: ['011101110', '111111111', '111111111', '111111111', '011111110', '001111100', '000111000', '000010000'],
  D: [
    '000010000',
    '000111000',
    '001111100',
    '011111110',
    '111111111',
    '011111110',
    '001111100',
    '000111000',
    '000010000',
  ],
  C: [
    '000111000',
    '001111100',
    '001111100',
    '000111000',
    '011101110',
    '111111111',
    '111111111',
    '011101110',
    '000111000',
  ],
  S: [
    '000010000',
    '000111000',
    '001111100',
    '011111110',
    '111111111',
    '111111111',
    '111111111',
    '011101110',
    '000111000',
  ],
};
export function mask(rows) {
  return rows
    .map((row, y) =>
      Array.from(row.matchAll(/1+/g), (m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}Z`).join(''),
    )
    .join('');
}
export const pip = (key) =>
  `<svg aria-hidden="true" viewBox="0 0 9 9" shape-rendering="crispEdges"><path fill="currentColor" d="${mask(pips[key])}"/></svg>`;

// Hand lettering for the sign. Top highlights, carved facets and a lacquered lower edge.
const letters = {
  B: [
    '111111110',
    '111111111',
    '111000111',
    '111000111',
    '111000111',
    '111111110',
    '111111110',
    '111000111',
    '111000111',
    '111000111',
    '111000111',
    '111111111',
    '111111110',
  ],
  A: [
    '001111100',
    '011111110',
    '111101111',
    '111000111',
    '111000111',
    '111000111',
    '111111111',
    '111111111',
    '111000111',
    '111000111',
    '111000111',
    '111000111',
    '111000111',
  ],
  T: [
    '111111111',
    '111111111',
    '111111111',
    '000111000',
    '000111000',
    '000111000',
    '000111000',
    '000111000',
    '000111000',
    '000111000',
    '000111000',
    '000111000',
    '000111000',
  ],
  K: [
    '111000111',
    '111000111',
    '111001111',
    '111001110',
    '111011100',
    '111111100',
    '111111000',
    '111111100',
    '111011100',
    '111001110',
    '111001111',
    '111000111',
    '111000111',
  ],
  R: [
    '111111110',
    '111111111',
    '111000111',
    '111000111',
    '111000111',
    '111000111',
    '111111111',
    '111111110',
    '111011100',
    '111001110',
    '111001111',
    '111000111',
    '111000111',
  ],
  O: [
    '011111110',
    '111111111',
    '111000111',
    '111000111',
    '111000111',
    '111000111',
    '111000111',
    '111000111',
    '111000111',
    '111000111',
    '111000111',
    '111111111',
    '011111110',
  ],
};
function wordmark() {
  const rows = letters.B.map((_, i) => [...'BATAKTRO'].map((k) => letters[k][i]).join('0'));
  const silhouette = mask(rows);
  const paint = (d, color, shift = 0) => `<path transform="translate(0 ${shift})" d="${d}" fill="${color}"/>`;
  const edge = rows.map((row, y) =>
    [...row].map((c, x) => (c === '1' && rows[y - 1]?.[x] !== '1' ? '1' : '0')).join(''),
  );
  return `<svg viewBox="-3 -3 85 22" shape-rendering="crispEdges" aria-hidden="true">
 ${[3, 0].map((y) => `<path transform="translate(0 ${y})" d="${silhouette}" stroke-width="3" stroke="#0c071e"/>`).join('')}
 ${paint(silhouette, '#812240', 3)}${paint(silhouette, '#d64631', 2)}${paint(silhouette, '#ff863d', 1)}
 ${paint(silhouette, '#ffbd3d')}${paint(mask(rows.slice(0, 7)), '#ffdb65')}${paint(mask(edge), '#fff5bd')}
 <path fill="#fff9d7" d="M1 1h1v3H1zM22 1h2v1h-2zM51 1h2v1h-2zM71 2h1v2h-1z"/></svg>`;
}
export const sign = wordmark();
const paths = {
  sound:
    'M1 6H4V5H6V3H8V2H9V14H8V13H6V11H4V10H1Z M11 5H12V6H13V10H12V11H11ZM13 3H14V4H15V6H16V10H15V12H14V13H13V11H14V5H13Z',
  mute: 'M1 6H4V5H6V3H8V2H9V14H8V13H6V11H4V10H1ZM10 5H12V7H14V5H16V7H14V9H16V11H14V9H12V11H10V9H12V7H10Z',
  help: 'M4 2H11V3H13V7H12V8H10V9H9V11H6V8H7V7H9V6H10V4H5V6H2V4H3V3H4ZM6 12H9V15H6Z',
  back: 'M6 2H9V4H7V6H5V7H15V10H5V11H7V13H9V15H6V14H5V13H4V12H3V11H2V10H1V7H2V6H3V5H4V4H5V3H6Z',
  arrow: 'M4 1H6V2H8V4H10V6H12V7H14V9H12V10H10V12H8V14H6V15H4Z',
  close: 'M2 2H5V4H7V6H9V4H11V2H14V5H12V7H10V9H12V11H14V14H11V12H9V10H7V12H5V14H2V11H4V9H6V7H4V5H2Z',
  sort: 'M3 2H5V10H8V12H6V14H5V15H3V14H2V12H0V10H3ZM11 1H13V2H14V4H16V6H13V14H11V6H8V4H10V2H11Z',
  book: 'M1 2H7V3H9V2H15V3H16V14H10V15H6V14H0V3H1ZM2 4V12H6V13H7V5H6V4ZM10 4V5H9V13H10V12H14V4Z',
  user: 'M6 1H10V2H11V7H10V8H6V7H5V2H6ZM5 9H11V10H13V11H14V15H2V11H3V10H5Z',
};
export const icon = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="${paths[k]}"/></svg>`;
const art = {
  solo: `<path fill="#c6855d" d="M4 2h13v18H4z"/><path fill="#fff3ca" d="M3 1h13v17H3z"/><path fill="#df334c" transform="translate(5 6)" d="${mask(pips.H)}"/><path fill="#d63d45" d="M4 2h2v2H4zm9 13h2v2h-2z"/>`,
  batak: `<path fill="#7943a5" d="M1 3h12v16H1z"/><path fill="#edb150" d="M4 1h15v18H4z"/><path fill="#fff5d4" d="M4 0h15v17H4z"/><path fill="#352045" transform="translate(7 4)" d="${mask(pips.S)}"/><path fill="#e14853" d="M0 8h4v2h2v3H4v2H2v-2H0z"/>`,
  masa: `<path fill="#6ebccc" d="M12 4h5v1h1v5h-1v1h-5v-1h-1V5h1zM14 12h4v1h2v5h-5v-5h-1z"/><path fill="#fab740" d="M4 2h5v1h1v6H9v1H4V9H3V3h1zM3 11h7v1h2v2h1v5H0v-5h1v-2h2z"/><path fill="#ffe8a6" d="M4 3h4v1H5v3H4zM1 14h2v-2h5v1H4v2H1z"/>`,
  deck: `<path fill="#db9577" d="M1 5h14v15H1z"/><path fill="#fff4c9" d="M1 4h14v14H1zM5 0h14v16H5z"/><path fill="#764987" d="M6 1h12v14H6z"/><path fill="#fee391" transform="translate(7.5 3.5)" d="${mask(pips.S)}"/>`,
};
export const menuArt = (k) =>
  `<svg viewBox="-1 -1 22 22" aria-hidden="true" shape-rendering="crispEdges">${art[k]}</svg>`;
