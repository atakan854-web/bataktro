// @ts-check
// The four regulars at the pond. Each portrait is drawn at 120 units.
// The unpainted silhouettes beside the eyes are cutouts, not white strokes.
const ink = '#112421',
  butter = '#ffdf8c',
  paper = '#fff2cc';
const both = (part) => part + '<g transform="translate(120 0) scale(-1 1)">' + part + '</g>';
const stroke = `stroke="${ink}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const eye = (
  x,
  y,
  r,
  iris = ink,
  dx = 0,
  dy = 1,
) => `<g class="blink"><circle cx="${x}" cy="${y}" r="${r}" fill="${butter}" ${stroke}/>
 <g class="pupil"><ellipse cx="${x + dx}" cy="${y + dy}" rx="${r * 0.51}" ry="${r * 0.71}" fill="${iris}"/>
 <circle cx="${x + dx - 1}" cy="${y + dy - r * 0.37}" r="${r * 0.18}" fill="${paper}"/></g></g>`;
const scarf = `<path fill="#f36a45" ${stroke} d="M25 83C28 104 85 117 102 98Q91 91 99 83L78 86 41 84Z"/>
<path fill="#ffda80" d="M35 96l9-6 6 1-9 8zm17 6 12-10 7 1-13 11zm18 4 11-11 6 1-10 10z"/>`;
const frog = (
  sad = false,
  excited = false,
) => `<path ${stroke} fill="#75923b" d="M19 114C16 76 43 71 60 71S102 72 100 114Q61 122 19 114Z"/>
<path fill="#f5cf78" d="M38 114q1-24 22-24t22 24q-19 5-44 0"/>
${scarf}
<path fill="#afc93d" ${stroke} d="M13 47C9 32 19 16 34 17Q46 17 51 29Q61 26 70 29C82 3 114 19 107 47C124 69 109 91 65 94C29 95-11 80 13 47Z"/>
<path fill="#749537" d="M17 45C13 26 32 14 44 25C35 21 21 27 21 45L9 61Q8 55 17 45ZM99 70Q115 52 96 34L105 46Q123 70 96 82L74 79Z"/>
<path fill="#ffdc86" d="M10 66Q33 75 60 66Q87 75 110 65C104 102 15 99 10 66Z"/>
<path fill="#f48544" d="M12 58Q18 52 32 58L27 65L11 63ZM88 58Q98 52 108 58L109 63 91 65Z"/>
<path fill="#688136" d="M42 56l5-4 4 5zM68 56l5-5 5 4zM58 37l5 4-6 3-4-3zM34 51l4-1 2 3-4 1zM82 49l4 2-3 3-3-2z"/>
${
  sad
    ? `<path fill="none" ${stroke} d="M18 41q12 5 24-5m36 0q12 10 24 5M29 75q28-15 62 0"/>`
    : excited
      ? `<path fill="none" ${stroke} d="M19 43Q30 19 44 41M77 41Q89 19 101 43"/>
    <path fill="#541f32" ${stroke} d="M28 66Q60 72 94 65Q85 91 60 91Q39 90 28 66Z"/><path fill="#ff8675" d="M44 84Q59 71 79 83Q62 94 44 84Z"/>
    <path fill="#ffe467" stroke="#402c20" stroke-width="2" d="M50 20L41 1L56 9L61 -2L68 10L83 2L73 21Z"/>`
      : eye(31, 38, 15, ink, 3) +
        eye(89, 37, 15, ink, -3) +
        `<path fill="none" ${stroke} d="M14 68Q56 77 104 63m-4-2 7 5"/>`
}
<path fill="${ink}" d="M51 59l5 2-3 3-3-2zm14 2 5-3 1 4-4 2z"/>`;
// A heron in a cravat. The beak always lands a little off centre.
const heron = `<path fill="#89b1ac" ${stroke} d="M14 111Q13 92 51 81Q43 61 41 39L10 37Q17 31 29 28L6 18Q22 15 40 19L23 5Q43 5 54 15C79 3 103 26 92 52L84 78Q111 88 109 112Q58 122 14 111Z"/>
<path fill="#f3e8cb" d="M38 28C65 13 97 15 88 49L73 81 84 112 48 113 59 86Q50 61 38 28"/>
<path fill="#255857" d="M50 75l10 18-18-9 12 23-17-7 4 14-25-5q5-17 34-34zM87 83l-7 14 14-5-7 21 19-3q-1-18-19-27z"/>
<path fill="#152c2b" d="M28 20l30 8 16-2 21-14-6 20-28 15-21-8z"/>
${eye(53, 38, 10, ink, 2)}${eye(82, 36, 9, ink, -1)}
<path ${stroke} fill="#ffb23d" d="M66 41Q78 43 81 50L111 79 60 55Z"/>
<path d="M63 51l47 27-49-23z" fill="#9d452a"/>
<path fill="#e05033" ${stroke} d="M62 88L46 78 49 99 65 94 82 102 84 80Z"/>
<path fill="#f5c455" d="M60 86h9v9h-9z"/>`;
const newt = `<path fill="#d96860" ${stroke} d="M26 110Q27 82 58 78T95 111Q60 121 26 110Z"/>
<path ${stroke} fill="#ef9989" d="M17 50C23 13 102 12 103 50Q116 72 87 85Q64 98 29 85Q5 74 17 50Z"/>
${both(`<path ${stroke} fill="#d1453e" d="M19 70Q4 83 3 68L14 58Q-6 55 4 40L18 46Q0 22 17 17L28 39Z"/>
<path fill="#f98c60" d="M15 27l7 12-4-2zM5 47l9 6H7z"/>`)}
<path fill="#ffcf9a" d="M24 68Q37 55 60 62Q85 58 98 68Q74 106 24 68"/>
${eye(39, 53, 10, ink, -1, -1)}${eye(81, 53, 10, ink, 1, -1)}
<path fill="none" ${stroke} d="M49 70q10 10 22-1"/>
<path fill="#ce473b" d="M24 62l12 4-8 4zm71 0-10 4 7 4zM54 42l6-4 6 4-6 3z"/>
<path fill="#edb82f" ${stroke} d="M36 23Q34 11 49 16Q51 1 62 10Q72 1 77 16Q93 13 85 26Q78 42 63 28Q45 43 36 23Z"/>
<circle fill="#8f392b" cx="62" cy="20" r="7"/>
<path fill="#421f27" d="M35 94l16 14-8 5zm47-1-17 14 9 6z"/>`;
const moth = `${both(`<path fill="#e79431" ${stroke} d="M58 85C45 46 1 41 4 64Q6 112 45 111L58 96Z"/><path fill="#622f29" d="M11 61l33 22-23 14-8-15z"/><circle cx="23" cy="78" r="8" fill="#f6cc70"/><circle cx="23" cy="78" r="4" fill="#201c21"/>`)}
<path fill="#f2b556" ${stroke} d="M45 83L43 113Q60 119 77 112L73 82Z"/>
<path fill="#693f3b" d="M44 97h32v6H44zm0 12h32v5H44z"/>
${both(`<path fill="#edad51" ${stroke} d="M53 42Q20 24 22 6Q42 9 53 42Z"/><path d="M50 38L25 10M39 25l-11-2m13 2 1-10" stroke="${ink}" stroke-width="2"/>`)}
<path fill="#673b34" ${stroke} d="M60 32Q94 22 100 52L93 67 96 74 81 78 80 87 69 86 60 95 48 86 39 88 37 80 23 75 27 69Q3 26 60 32Z"/>
<path fill="#f3b242" d="M29 44L43 31 59 41 72 31 92 40 81 63 75 79 59 88 42 74Z"/>
${eye(41, 53, 16, ink, 0)}${eye(79, 53, 16, ink, -1)}
<path fill="#341f22" d="M53 66l7-4 8 4-8 9z"/>`;
const portraits = [frog(), heron, newt, moth];
export const face = (i) =>
  `<svg class="critter" viewBox="0 0 120 120" aria-hidden="true">${portraits[i]}</svg>`;
export const cheeringFrog = `<svg class="critter cheering" viewBox="0 0 120 120" aria-hidden="true">${frog(false, true)}</svg>`;
export const sadFrog = `<svg class="critter" viewBox="0 0 120 120" aria-hidden="true">${frog(true)}</svg>`;
export const hostArt = portraits[0];
