// @ts-check
import { destination } from '../core/voyage.js';
import { wings } from './wings.js';
import { realm, marks } from './insignia.js';
import { keeper } from './keepers.js';
// Ink, middle distance, sky, light, horizon and brightest accent.
const dyes = [
  '0a231e 1d5248 256b5b ffd26b 83ad69 ffdf87',
  '201931 503355 965668 ffca78 f68b6b f8a2be',
  '302114 77451d c67925 fff4aa fdbd42 ffd457',
  '22161c 622735 b24337 ffcd6f eb7240 ff9969',
  '351d35 8b4560 d67565 ffefb5 f5a760 ffce80',
  '1c1525 461d3b 8e2e46 ffc146 ef5329 ff9060',
  '111d34 244475 3f85a4 ffd3a1 9bd3ca 89d5ff',
  '122434 215668 339289 ffb981 76e6bd ffabac',
  '111733 353472 6666a2 fddc99 90afef a2dfff',
  '0f2430 235264 5195a5 ffeabe cce3e0 b8ecff',
  '0e2331 224768 366f83 b6f5b9 7dd3b2 9cfdda',
  '1c2039 393f82 656bb9 fff2c0 b8c8f9 b8d6ff',
  '102e37 256674 6aa9a4 fff1ae ffd38d ffda85',
  '302343 694975 b67498 ffe49b f7b19d ffabcd',
  '201935 422970 78579a f9e2a0 e782ad cba7ff',
  '321c2d 7d3f4d cc6270 fff0c9 ffb1a3 ffb49b',
  '2c202a 754339 be7042 fff6b0 f9ba54 ffd271',
  '302022 9a4a35 dd8342 fffad4 ffea80 ffd453',
].map((v) => v.split(' ').map((c) => '#' + c));
const series = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const path = (d, c) => `<path d="${d}" fill="${c}"/>`;
const circle = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const place = (art, x, y, s = 1, a = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${art}</g>`;
const drawings = new Map();
function print(index) {
  if (drawings.has(index)) return drawings.get(index);
  const [ink, far, sky, sun, haze, accent] = dyes[index];
  const chapter = Math.floor(index / 3);
  const pine = path(
    'M0 -120L-21 -74L-11 -77L-32 -39L-19 -40L-41 -7H-5V0H5V-7H41L19 -40L32 -39L11 -77L21 -74Z',
    far,
  );
  const reed =
    path('M-2 0Q1 -51 -23 -90Q2 -70 3 -30L15 -63L5 0', ink) +
    path('M2 -55L-4 -102Q2 -115 7 -103L6 -55Z', far);
  const coral = path(
    'M-6 0L-9 -35Q-41 -46 -31 -81L-23 -60L-13 -56L-6 -110L2 -88L3 -39L16 -51L25 -98L27 -54L6 -26L7 0',
    far,
  );
  const puff = circle(-19, -9, 20, sun) + circle(5, -20, 27, sun) + circle(35, -5, 15, sun);
  const flower =
    path('M-6 0L-4 -83H4L6 0', far) +
    series(6, (i) =>
      place(path('M0 2C-30 -24 -6 -56 6 -37L13 -17Z', i % 2 ? accent : sun), 0, -74, 0.85, i * 60),
    ) +
    circle(0, -74, 13, ink);
  const tower =
    path('M-34 0L-24 -95L-32 -106H-16L0 -149L16 -106H32L24 -95L34 0Z', far) +
    path('M-7 -69V-91Q0 -106 7 -91V-69ZM-15 -33V-47H-7V-33ZM6 -33V-47H14V-33Z', sun);
  const kite =
    path('M0 -40L26 -15L0 25L-26 -15Z', ink) +
    path('M0 -36V-13H-20ZM2 -12V17L21 -12Z', accent) +
    path('M0 22Q-29 44 3 70Q-22 39 6 22Z', ink);
  const bell = path('M-37 0Q-16 -7 -20 -42Q0 -78 20 -42Q17 -7 37 0Z', accent) + circle(0, 1, 7, sun);
  const sail = path('M-36 0H36L21 14H-22ZM-5 -4V-76L-37 -4Z', ink) + path('M0 -5L3 -65 34 -6Z', sun);
  const arch =
    path('M-53 0V-77C-54 -169 54 -169 53 -77V0H34V-79C34 -137 -34 -137 -34 -79V0Z', ink) +
    circle(0, -123, 9, accent);
  const wind =
    series(4, (i) => place(path('M-3 0L-9 -49L6 -66L4 -27Z', sun), 0, 0, 1, i * 90)) + circle(0, 0, 6, ink);
  const features = [
    place(reed, 98, 208, 1.14, -17) + place(reed, 290, 189, 1.24, 28),
    place(flower, 124, 203, 0.89, -15) + place(flower, 271, 189, 0.72, 11),
    series(6, (i) =>
      place(
        path('M-22 -13V13L0 27L22 13V-13L0 -27Z', i % 2 ? far : sun),
        200 + 47 * Math.sin((i * Math.PI) / 3),
        108 + 47 * Math.cos((i * Math.PI) / 3),
        0.88,
      ),
    ),
    series(5, (i) => place(tower, 105 + i * 45, 200, 0.57 + (i % 2) * 0.34)),
    series(4, (i) =>
      place(
        path('M-36 0L0 -107L26 -29L19 0Z', far) + path('M0 -107L4 -36L-21 -18Z', accent),
        130 + i * 46,
        198,
        1.1 - (i % 2) * 0.5,
        i * 14 - 21,
      ),
    ),
    place(tower, 160, 191, 0.86) + place(tower, 245, 188, 1.06) + place(arch, 202, 202, 0.68),
    place(sail, 144, 184, 0.87) + place(sail, 262, 194, 1.12),
    series(7, (i) => place(coral, 70 + i * 42, 200, 0.7 + (i % 3) * 0.23, i % 2 ? 12 : -12)),
    place(arch, 200, 206, 1.1) + place(bell, 200, 144, 0.8),
    series(7, (i) => place(pine, 67 + i * 44, 205, 0.61 + (i % 3) * 0.23)),
    path('M50 55Q128 163 214 60T349 54Q290 16 213 99T50 55', sun),
    place(tower, 204, 194, 1.18) + place(tower, 146, 203, 0.73) + place(tower, 265, 204, 0.67),
    place(kite, 135, 102, 0.9, -14) + place(kite, 266, 90, 0.68, 21),
    place(tower, 197, 201, 0.94) + place(wind, 197, 110, 1.05, 19),
    series(8, (i) =>
      place(
        path('M-3 -32L4 -6L24 0L4 5L0 30L-6 7L-26 0L-4 -6Z', sun),
        73 + i * 34,
        65 + ((i * 41) % 100),
        0.28 + (i % 3) * 0.13,
      ),
    ),
    place(flower, 166, 201, 1.3, -8) + place(flower, 255, 199, 0.84, 15),
    series(12, (i) => place(path('M-4 -82L0 -113L4 -82Z', ink), 200, 166, 1, i * 15 - 83)) +
      path('M181 187L223 76L211 187Z', far),
    place(arch, 200, 206, 1.12) + place(flower, 92, 192, 0.67) + place(flower, 309, 191, 0.67),
  ];
  const tree = [reed, tower, coral, pine, puff, flower][chapter];
  const plate = `<svg viewBox="0 0 400 274" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  ${path('M0 0H400V274H0Z', sky)}
  ${circle(202, 114, 90, haze)}${circle(202, 114, 70, sun)}
  ${series(23, (i) => circle((i * 67 + 23) % 400, 8 + ((i * 33) % 119), i % 2 ? 1 : 2, sun))}
  ${path('M0 122L54 64L102 130L151 86L215 166L306 76L343 123L400 47V224H0Z', far)}
  ${path('M0 169Q129 138 210 168T400 149V274H0Z', haze)}
  ${series(18, (i) => path('M' + (94 + ((i * 53) % 193)) + ' ' + (171 + i * 4) + 'h' + ((i % 4) * 12 + 6) + 'l-17 3Z', sun))}
  ${features[index]}
  ${index ? `<g fill="${sun}" fill-rule="evenodd" opacity=".84" transform="translate(290 59) rotate(14) scale(.64)"><path d="${marks[realm(index)]}"/></g>` : ''}
  ${series(8, (i) => place(tree, i < 4 ? i * 21 : 402 - (i - 4) * 22, 182 + (i % 3) * 12, 0.63 + ((i * 7) % 4) * 0.25, i < 4 ? -9 : 9))}
  ${path('M0 0L41 0Q14 104 84 172L62 179L151 212Q195 204 240 217L361 161L353 144L400 88V274H0Z', ink)}
 </svg>`;
  drawings.set(index, plate);
  return plate;
}
export function gate(step) {
  const { index } = destination(step);
  return `<div class="sun-gate" aria-hidden="true"><div class="vista">${print(index)}</div>
 <svg class="rim" viewBox="0 0 300 300">
 <circle cx="150" cy="150" r="138" fill="none" stroke="#101d1c" stroke-width="18"/>
 <circle cx="150" cy="150" r="139" fill="none" stroke="currentColor" stroke-width="9" stroke-dasharray="1 8.1"/>
 <circle cx="150" cy="150" r="131" fill="none" stroke="currentColor" stroke-width="3"/>
 ${series(8, (i) => place(path('M0 -150L8 -138L0 -122L-8 -138Z', '#fff0a6'), 150, 150, 1, i * 45))}
 </svg></div>`;
}
export function company(step, lead = 0) {
  const { names } = destination(step);
  return `<div class="company">${(step % 3 === 2 ? [2, 1, 3] : [1, 2, 3]).map((n) => `<button type="button" data-go="meet:${n}" aria-label="Meet ${names[n]}" class="${lead === n ? 'front' : ''}">${keeper(step, n)}<b>${names[n]}</b></button>`).join('')}</div>`;
}
export function setWorld(step = null) {
  const bg = document.querySelector('.marsh');
  if (step === null) {
    if (!bg.hasAttribute('data-stop')) return;
    bg.removeAttribute('data-stop');
    bg.querySelector('.land')?.remove();
    for (const key of ['deep', 'mid', 'light', 'sun', 'sky']) document.body.style.removeProperty('--' + key);
    return;
  }
  const { index } = destination(step);
  if (bg.getAttribute('data-stop') === String(index)) return;
  bg.setAttribute('data-stop', String(index));
  const [deep, mid, sky, sun, , light] = dyes[index];
  for (const [k, v] of Object.entries({ deep, mid, light, sun, sky }))
    document.body.style.setProperty('--' + k, v);
  bg.querySelector('.land')?.remove();
  if (index)
    bg.insertAdjacentHTML('afterbegin', `<div class="land">${print(index)}${wings(realm(index))}</div>`);
}
export function landscape(step) {
  return '<div class="postcard">' + print(step % 18) + '</div>';
}
// Six hollow sockets around the horizon. Each new ray flies out of
// the last scoring card, and the lily turns outwards at the sixth.
export function dawn(count) {
  const closing = count >= 6;
  return `<svg class="sunrise" aria-hidden="true" viewBox="0 0 340 132">
 <path d="M8 106 Q170 -60 332 106 L294 98 Q170 -6 46 98Z" fill="var(--sky)" opacity=".65"/>
 <g class="new-sun">${circle(170, 99, 57, '#f49053')}${circle(170, 99, 49, '#ffda73')}${circle(170, 99, 38, '#fff2c6')}</g>
 ${series(6, (i) => {
   const a = (i - 2.5) * 0.54,
     x = 170 + 135 * Math.sin(a),
     y = 75 - 60 * Math.cos(a);
   return `<g transform="translate(${x} ${y}) rotate(${(i - 2.5) * 29})">
 <path d="M0 -16L8 0L0 16L-8 0Z" fill="var(--deep)" stroke="var(--light)" stroke-width="2"/>
 ${i < count ? `<path class="${i === count - 1 ? 'fresh-ray' : ''}" d="M0 -17L9 0L0 17L-9 0Z" fill="#ffdc4d" stroke="#fffbd1" stroke-width="2"/>` : ''}</g>`;
 })}
 <path fill="var(--mid)" d="M10 101L53 62L72 83L94 68L141 99L197 99L243 67L261 83L289 65L331 101Q170 158 10 101"/>
 <path fill="var(--deep)" d="M4 91Q56 108 129 105L175 99L220 104Q287 103 336 90Q176 171 4 91"/>
 ${series(5, (i) => path('M' + (128 + 13 * (i % 2)) + ' ' + (104 + i * 5) + 'h' + (83 - i * 10) + 'l-9 2h-47Z', '#fcbf5b'))}
 ${
   closing
     ? `<g transform="translate(170,111)">
 <ellipse cx="0" cy="2" rx="60" ry="10" fill="#79a847"/>
 ${series(7, (i) => `<path class="bloom" style="--splay:${(i - 3) * 25}deg" fill="${['#fa7e74', '#ffad96', '#fff0d1'][i % 3]}" stroke="#913948" stroke-width="1.8" d="M0 0Q-24 -12 0 -47Q24 -12 0 0"/>`)}
 ${circle(0, -6, 8, '#ffd747')}</g>`
     : ''
 }</svg>`;
}
