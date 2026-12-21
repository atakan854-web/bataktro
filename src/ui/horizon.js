// @ts-check
// A 240-pixel strip behind the pilots. The same mountain silhouettes and
// launch gantries carry through from the auction to the last trick.
const skies = [
  ['#221a53', '#473381', '#9d4b94', '#ef7273', '#ffcd78'],
  ['#0e244f', '#104763', '#2f818d', '#65d5b5', '#ffe3a5'],
  ['#311852', '#632a78', '#b74785', '#fa8265', '#ffe593'],
  ['#1a1d53', '#3e4799', '#8a7bd5', '#ed9ecb', '#fff1c3'],
];

function strip() {
  let state = 407;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h-${w}Z`;
  const paths = {};
  function paint(color, path) {
    paths[color] = (paths[color] || '') + path;
  }
  for (let i = 0; i < 68; i++) {
    const x = Math.floor(random() * 240),
      y = Math.floor(random() * 34);
    paint(i % 4 ? '#8474cb' : '#fff5cf', rect(x, y, 1, 1));
  }
  for (let i = 0; i < 64; i++) {
    const x = Math.floor(random() * 240),
      y = 24 + Math.floor(random() * 22);
    paint('var(--sky' + (y < 31 ? 1 : y < 39 ? 2 : 3) + ')', rect(x, y, Math.ceil(random() * 15), 1));
  }
  for (let layer = 0; layer < 3; layer++) {
    let ridge = 0;
    const rock = ['#512568', '#2a1a54', '#110e31'][layer];
    const light = ['var(--sky3)', '#8c467c', '#493371'][layer];
    for (let x = 0; x < 240; x += 2) {
      ridge = Math.max(-5, Math.min(6, ridge + Math.floor(random() * 5) - 2));
      const y = Math.round(42 + layer * 6 - Math.pow(Math.abs(x - 120) / 120, 3) * 16 + ridge);
      paint(rock, rect(x, y, 2, 64 - y));
      if (random() > 0.45) paint(light, rect(x, y, 2, random() > 0.55 ? 1 : 3));
    }
  }
  return Object.entries(paths)
    .map(([ink, path]) => `<path fill="${ink}" d="${path}"/>`)
    .join('');
}
const ranges = strip();
const tower = `<path fill="#100d2e" d="M0 64V38h4v-8h2V15h1v15h3v16h3V35h4v-9h1v9h3v11h4v5h3V40h1v11h7v13z"/>
<path fill="#655098" d="M5 30h5v2H5zm11 5h5v1h-5zm-3 4h2v1h-2zm9 7h3v1h-3z"/>
<path fill="#ffab61" d="M6 15h1v2H6zm1 19h2v4H7zm11 4h1v2h-1zm0 3h1v2h-1zm-3 7h2v1h-2zm3 0h3v1h-3z"/>`;
export function horizon(step = 0) {
  const palette = skies[step % 4].map((ink, i) => '--sky' + i + ':' + ink).join(';');
  return `<div class="horizon" aria-hidden="true" style="${palette}">
    <svg viewBox="0 0 240 64" preserveAspectRatio="none" shape-rendering="crispEdges">
      <path fill="var(--sky0)" d="M0 5h240v56H0z"/>
      <path fill="var(--sky1)" d="M0 21h240v34H0z"/>
      <path fill="var(--sky2)" d="M0 31h240v22H0z"/>
      <path fill="var(--sky3)" d="M0 38h240v17H0z"/>
      <path fill="var(--sky4)" d="M0 44h240v12H0z"/>
      ${ranges}
      ${tower}<g transform="translate(240 -4) scale(-1 1)">${tower}</g>
      <path fill="#0d0c29" d="M0 58h240v6H0z"/>
    </svg><i></i><i></i>
  </div>`;
}

export const crown = `<svg class="crown" aria-hidden="true" viewBox="0 0 15 11" shape-rendering="crispEdges"><path fill="#a65040" d="M1 3h13v7H1z"/><path fill="#ffb83d" d="M0 1h2v2h2v1h1V3h1V1h1V0h1v1h1v2h1v1h1V3h2V1h2v4h-1v3H1V5H0zM1 9h13v1H1z"/><path fill="#fff6ac" d="M1 5h1v2H1zm6-4h1v2H7zM1 9h5v1H1z"/><path fill="#ac3e53" d="M6 5h3v2H6z"/></svg>`;
