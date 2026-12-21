// Painted side scenery sits behind the cards. Reuse a single print throughout
// the deal so its small movements survive the next trick and a HUD refresh.
import './wings.css';
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const at = (x, y, s, body, a = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${body}</g>`;
const both = (left, right = left) => left + `<g transform="translate(1440 0) scale(-1 1)">${right}</g>`;
const ray = `<path d="M-10 0L-2 -3L0 -15L2 -3L10 0L2 3L0 15L-2 3Z" fill="#fff3c6"/>`;
const glints = `<g class="gleams">${repeat(49, (i) => at((i * 117) % 1440, (i * i * 19) % 830, 0.14 + (i % 7) * 0.07, ray))}</g>`;
const shard = `<path fill="#0d365c" d="M-34 0L-38 -99L-10 -159L24 -117L39 -16L24 0Z"/><path fill="#328bac" d="M-29 -10L-32 -96L-9 -151L-4 -102Z"/><path fill="#64cfda" d="M-32 -96L-9 -151L18 -119L-5 -94Z"/><path fill="#225e89" d="M-4 -96L18 -119L33 -22L20 -7Z"/><path fill="#c0fff9" d="M-32 -96L-9 -151L-18 -116ZM-12 -82L-2 -85L-21 -38Z"/>`;
const crystal = `<g>${at(47, 0, 0.85, shard, 28)}${at(-46, 10, 1, shard, -12)}${at(0, 12, 1.45, shard, 8)}${at(-20, 34, 0.68, shard, -36)}${at(59, 17, 0.46, shard, 47)}</g>`;
const pine = `<path fill="#102138" d="M-10 0L-9 -34L-63 -24L-26 -75L-46 -68L-13 -125L-30 -120L0 -210L31 -120L15 -126L49 -66L24 -76L66 -28L8 -33L10 0Z"/><path fill="#264865" d="M-20 -117L-1 -200L-2 -151L18 -129L-4 -137ZM-31 -80L-5 -126L5 -98L25 -84L-3 -94ZM-49 -37L-12 -87L-13 -58L6 -49L-19 -54Z"/>`;
const ice = `<path class="skywash" fill="url(#curtain)" d="M-100 29Q450 409 935 52T1590 225L1520 407Q1276 -29 927 271Q410 592 -100 170Z"/>
<path fill="#264367" d="M0 250L200 423L276 351L358 476L1030 401L1100 479L1274 289L1344 365L1440 238V800H0Z"/>
<path fill="#437895" d="M0 250L200 423L103 385L65 309L0 364ZM1274 289L1193 405L1260 377L1298 392L1279 322L1344 365L1440 238L1393 394L1327 392Z"/>
<path fill="#101e3a" d="M0 495L411 635L682 553L921 625L1440 461V800H0Z"/>
${both(repeat(8, (i) => at(16 + 53 * i, 635 + i * 22, 0.4 + (8 - i) * 0.1, pine)))}
${both(at(31, 808, 1.3, crystal, 9) + at(177, 868, 0.86, crystal, 19), at(65, 855, 1.65, crystal, -4) + at(199, 866, 0.88, crystal, 10))}
<g class="flurry" fill="#baf7ff">${repeat(115, (i) => `<circle cx="${(i * 437) % 1440}" cy="${((i * i * 217) % 840) - 45}" r="${(i % 3) + 1}" opacity=".${(i % 6) + 2}"/>`)}</g>`;
const rock = `<path fill="#191629" d="M-41 5L-34 -105L-1 -137L39 -100L31 -13Z"/><path fill="#61273a" d="M-33 -95L-1 -137L38 -99L0 -75Z"/><path fill="#ac3737" d="M-31 -101L-1 -137L27 -109L-3 -120Z"/><path fill="#3b1d33" d="M1 -72L38 -100L32 -22L0 -18Z"/>`;
const flame = `<path fill="#ed5127" d="M-23 4Q-43 -18 -27 -57L-17 -33Q11 -59 -1 -100Q44 -55 19 -24L38 -51Q43 -12 25 6Z"/><path fill="#ffa62b" d="M-14 4Q-19 -20 -1 -40L3 -25L18 -50Q25 -21 11 4Z"/><path fill="#ffe06c" d="M-8 2L5 -20L8 1Z"/>`;
const ember = `<path fill="#932b36" d="M0 358L148 572L245 480L508 621L1070 595L1440 290V800H0Z"/>
<path fill="#d54122" d="M0 510L168 659L413 623L700 682L1259 603L1440 502V800H0Z"/>
<path fill="#ff9237" d="M0 535L118 634L35 608L206 684L70 661L20 709L0 670ZM1440 524L1270 634L1385 599L1272 687L1440 620Z"/>
${both(repeat(8, (i) => at(63 * i, 723 + Math.sin(i) * 53 + i * 29, 1.6 - i * 0.12, rock, 18 - i * 4)))}
${both(at(45, 740, 1.34, flame, -10) + at(242, 779, 0.6, flame, 10), at(121, 731, 1.8, flame, 11) + at(29, 707, 0.73, flame, -10))}
${both(repeat(8, (i) => at(52 * i, 828 + i * 11, 1.12 + Math.sin(i) * 0.21, rock)))}
<g class="cinders" fill="#ffb248">${repeat(108, (i) => `<path d="M${(i * 83) % 1440} ${310 + ((i * i * 23) % 540)}l4 -8l-1 11l-4 1Z"/>`)}</g>`;
const kelp = `<path fill="#126567" d="M-9 0Q-40 -82 2 -138Q-36 -211 14 -287Q-1 -224 27 -176Q44 -135 2 -91L17 -68L28 -38L16 0Z"/><path fill="#209880" d="M0 -80Q-70 -106 -32 -170Q-26 -107 0 -119ZM12 -77Q48 -143 73 -115Q46 -110 17 -50ZM-15 -166Q-41 -215 7 -270Q-24 -211 -15 -166Z"/>`;
const fish = `<path fill="#52bdae" d="M-52 -18L-31 -4Q-4 -33 39 -5L48 1Q7 33 -31 6L-54 22L-46 0Z"/><path d="M-12 -14L-4 0L-12 16M10 -13L16 0L9 14" fill="none" stroke="#18506b" stroke-width="6"/><circle cx="28" cy="-3" r="3.5" fill="#101d42"/>`;
const coral = `<path fill="none" stroke="#dd6858" stroke-linecap="round" stroke-width="13" d="M0 0Q-34 -78 -16 -149M-18 -73Q-65 -93 -61 -134M-8 -34Q51 -62 39 -120M32 -75L59 -104M-22 -110L4 -138M-52 -103L-79 -113"/>`;
const tide = `<g fill="#61f5dc" opacity=".12" class="skywash"><path d="M52 0H229L-130 630ZM274 0H325L-16 663ZM1242 0H1416L899 860ZM1483 0H1547L1246 706Z"/></g>
<g class="shoal">${both(
  repeat(6, (i) => at(38 + 53 * i, 580 + i * 21 + Math.sin(i) * 47, 0.33 + 0.066 * i, fish, 11)),
  repeat(5, (i) => at(60 + 54 * i, 625 + Math.cos(i) * 47, 0.72 - 0.084 * i, fish, -10)),
)}</g>
${both(repeat(7, (i) => at(i * 39, 850, 1.11 - i * 0.09, kelp, i % 2 ? -15 : 12)))}
${both(at(130, 814, 1.1, coral, 9), at(47, 807, 1.68, coral, -6) + at(213, 836, 0.94, coral, 13))}
<path fill="#091a30" d="M0 715Q112 818 216 759L523 813H953L1122 773L1342 767L1440 736V815H0Z"/>
<g class="cinders" fill="none" stroke="#5bdaca" stroke-width="2">${both(repeat(17, (i) => `<circle cx="${(i * 77) % 260}" cy="${354 + ((i * 73) % 449)}" r="${3 + (i % 7)}"/>`))}</g>`;
const moon = `<g transform="translate(135 770) rotate(-19)"><circle r="146" fill="#5a4d9e"/><path fill="#a5688b" d="M-144 -25Q0 -4 142 -32Q85 -155 -55 -135Q-130 -103 -144 -25"/><path fill="#ecac90" d="M-128 -70Q20 -42 130 -67Q105 -104 83 -117Q4 -85 -85 -117Z"/><path d="M-122 -80C-600 -39 602 84 139 -56" fill="none" stroke="#f5c27a" stroke-width="14"/><path d="M-112 -65C-530 -22 534 84 137 -52" fill="none" stroke="#b387db" stroke-width="5"/></g>`;
const dusk = `<g fill="#e2d1ee">${repeat(220, (i) => `<circle cx="${(i * 71) % 1440}" cy="${(i * i * 31) % 800}" opacity=".${2 + (i % 7)}" r="${1 + (i % 3) * 0.6}"/>`)}</g>${moon}
<path fill="#37245d" d="M1037 800Q1163 676 1255 719Q1306 586 1440 602V800Z"/><path fill="#73529d" d="M1310 673Q1350 621 1440 602V647Z"/><path d="M1185 758Q1326 726 1440 671V800H1096Z" fill="#191732"/>`;
const wax = `<g stroke="#be722c" stroke-width="5" fill="#844021">${both(repeat(13, (i) => at((i % 3) * 91 + (Math.floor(i / 3) % 2) * 45, 512 + Math.floor(i / 3) * 79 + (i % 3) * 47, 1, `<path d="M0 -49L42 -24V25L0 49L-42 24V-24Z"/><path fill="#ffbe3d" stroke="none" d="M-35 -21L0 -41L28 -28L-1 -32L-31 -13Z"/>`)))}</g>`;
const loom = both(
  `<g fill="none" stroke="#f89fcf" stroke-width="3" opacity=".74">${repeat(6, (i) => at(0, 800, 0.31 + i * 0.25, `<path d="M0 -300Q49 -225 132 -248Q177 -155 252 -138Q217 -81 303 0"/>`))}<path d="M0 800L425 0M0 800L1440 40M0 800L708 407"/></g>`,
);
const art = { ice, tide, ember, dusk, loom, wax };
const colors = {
  ice: ['101c39', '21567b', '0b182b'],
  tide: ['0c203b', '135674', '0b1232'],
  ember: ['291323', '681e34', '291122'],
  dusk: ['130f30', '3b245f', '191530'],
  loom: ['201534', '593365', '221331'],
  wax: ['271929', '844422', '281924'],
};
export function wings(key) {
  if (!art[key]) return '';
  const [a, b, c] = colors[key];
  return `<svg class="wings ${key}" viewBox="0 0 1440 800" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="depth" x2="0" y2="1"><stop stop-color="#${a}"/><stop offset=".64" stop-color="#${b}"/><stop offset="1" stop-color="#${c}"/></linearGradient>
 <linearGradient id="curtain" x2="0" y2="1"><stop stop-color="#3df1d2" stop-opacity="0"/><stop offset=".55" stop-color="#61ffbd" stop-opacity=".5"/><stop offset="1" stop-color="#a0deff" stop-opacity="0"/></linearGradient></defs>
 <path fill="url(#depth)" d="M0 0H1440V800H0Z"/>${art[key]}${glints}</svg>`;
}
