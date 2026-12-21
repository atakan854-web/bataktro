// @ts-check
import { hostArt } from './players.js';

const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const curve = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const lily = `<g fill="#102e29">
  <path d="M-99 7C-90-22-5-20 3-15L-7 1L22-16C132-16 127 23 7 28Q-106 27-99 7"/>
  <path fill="#497049" d="M-99 3C-90-26-5-24 3-19L-7-3L22-20C132-20 127 19 7 24Q-106 23-99 3"/>
  <path d="M-4 0l-43 19L-15 0-77-8-9-3 72 5zM10-4l34-11-24 12Z" opacity=".64"/>
  <path fill="#95a348" d="M-96 2Q-90-15-22-21Q-67-14-96 2M21-20Q65-20 85-9L45-16Z"/>
</g>`;
const flower = `<g transform="translate(0 -3)">
  <path fill="#ca463f" d="M0 5Q-26 9-41-27Q-25-27-16-20Q-17-34-9-43L2-23Q17-40 30-44L26-20 42-25Q28 2 0 5"/>
  <path fill="#ff9b85" d="M-15-6Q-22-25-19-34L-6-26Q-1-43 6-49Q13-41 15-23L29-33 16-5Z"/>
  <path fill="#f6d777" d="M-9-6v-17l7 4 4-10 6 10 9-5-4 18z"/>
  <path fill="#ec6250" d="M0 5Q-21 6-34-21L-12-12-6-22 7-10 18-17 17-9 38-19Q27 5 0 5"/>
  <path fill="#ffa486" d="M-29-17L-6-1-11-10-5-17 4-4 22-10 10-1-3 2Z"/>
</g>`;

const bottle = `<g transform="translate(-17 -32) rotate(18)" stroke="#0b2019" stroke-width="4" stroke-linejoin="round">
 <path d="M3 -42H25L22 -25H6Z" fill="#b66b34"/>
 <path d="M-1 -32H28V-24L23 -21V-10Q41 -5 41 16V49Q17 63 -13 49V13Q-13 -4 6 -10V-21L-1 -24Z" fill="#397363"/>
 <path d="M-4 10Q8 15 29 5L34 39L3 45Z" fill="#d79952"/>
 <path stroke-width="2" d="M0 11Q27 -5 30 4Q22 14 0 11Z" fill="#ffdc83"/>
 <path fill="#b13b28" stroke="none" d="M14 32Q0 22 8 20L14 22Q30 14 14 32Z"/>
 <path d="M-5 -1L0 -5L-4 4ZM-6 9V28M7 -26H13" stroke="#aad397" stroke-width="3"/>
</g><path d="M-57 9Q0 -2 48 4L31 22H-42" fill="#0d251f"/><path d="M-77 6Q7 2 63 8M-35 15H17" stroke="#578264" fill="none" stroke-width="3"/>`;
function bank(seed) {
  let n = seed;
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const reeds = repeat(25, (i) => {
    const x = ~~(rnd() * 278) - 24,
      y = ~~(rnd() * 245) + 693,
      a = Math.round(rnd() * 51) - 29,
      h = ~~(rnd() * 320) + 95;
    return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${(0.52 + rnd() * 0.6).toFixed(2)})">
    <path fill="${i % 3 === 0 ? '#2c5940' : '#09221f'}" d="M-12 4Q-37-120 10-${h}Q-3-95 15 3"/>
    ${i % 4 === 0 ? `<path d="M0 0Q20-110 25-${h}" stroke="#729149" stroke-width="4" fill="none"/><rect fill="#9c4528" x="17" y="-${h + 66}" width="16" height="77" rx="8"/><path d="M20-${h + 9}v-49" stroke="#f28646" stroke-width="3"/>` : ''}
  </g>`;
  });
  const willow = repeat(34, (i) => {
    const x = ~~(rnd() * 492),
      y = ~~(rnd() * 272 * (1 - x / 500)) + 24;
    return `<path fill="${i % 4 ? '#081e1a' : '#13352c'}" d="M${x} -10q-55 ${y * 0.45} -38 ${y + 18}q5 -${y * 0.63} 54 -${y + 18}z"/>`;
  });
  const leaves = repeat(17, (i) => {
    const x = ~~(rnd() * 218),
      y = ~~(rnd() * 168) + 748,
      a = ~~(rnd() * 163) - 112;
    return `<g transform="translate(${x} ${y}) rotate(${a})"><path fill="${['#27563d', '#163c32', '#0b221f'][i % 3]}" d="M0 0Q-78-94-7-206Q65-88 0 0Z"/><path fill="#9ba447" opacity=".32" d="M0 0L-9-186-4-99 24-157-5-88-21-130Z"/></g>`;
  });
  const right = seed === 479;
  return (
    willow +
    reeds +
    leaves +
    `<g class="bank-flower ${right ? 'letter' : ''}" transform="translate(${right ? '249 840' : '218 829'})">${right ? bottle : lily + flower}</g><g transform="translate(${right ? '376 813' : '325 863'}) scale(${right ? 0.4 : 0.64})">${lily}</g>`
  );
}
let seed = 88765;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const water = repeat(168, (i) => {
  const x = ~~(random() * 1470) - 30,
    y = ~~(random() * 355) + 545;
  const w = ~~(random() * 140) + 15;
  return curve(
    `M${x} ${y}q${w / 2} -${2 + (i % 5)} ${w} 0q-${w / 2} ${i % 8} -${w} 0`,
    i % 3 ? '#255449' : '#091e1d',
  );
});
const cypress = repeat(52, (i) => {
  const x = ~~(random() * 1440),
    h = ~~(random() * 270) + 30;
  return curve(
    `M${x - 38} 540q42 -${h * 0.26} 38 -${h}q8 ${h * 0.72} 39 ${h}`,
    i % 3 ? '#16433d' : '#113931',
  );
});
export const marsh = `<div class="marsh" aria-hidden="true">
<svg viewBox="0 0 1440 900" preserveAspectRatio="none">
 <defs>
  <linearGradient id="delta" x2="0" y2="1">
    <stop stop-color="#0a201e"/><stop offset=".48" stop-color="#225747"/><stop offset=".59" stop-color="#51836a"/>
    <stop offset=".6" stop-color="#173c34"/><stop offset="1" stop-color="#071e1c"/>
  </linearGradient>
 </defs>
 <path fill="url(#delta)" d="M0 0h1440v900H0z"/>
 ${cypress}
 <path fill="#12382f" d="M0 490Q333 548 777 507T1440 513V546L0 541Z"/>
 <g opacity=".56">${water}</g>
 <path fill="#102922" d="M0 0H232C138 244 231 489 352 561L0 595ZM1440 0H1300Q1420 369 1101 523L1440 569Z"/>
 <path d="M0 0H163Q138 177 396 178Q203 203 157 130Q147 426 274 523L158 499 225 547 109 509 0 551Z" fill="#091f1b"/>
 <g>${bank(101)}</g><g transform="translate(1440 0) scale(-1 1)">${bank(479)}</g>
</svg>
${repeat(22, (i) => `<i style="left:${(i % 2 ? 100 - random() * 19 : random() * 19).toFixed(1)}%;top:${Math.round(random() * 82) + 7}%;--delay:-${i * 0.65}s"></i>`)}
</div>`;

export const crown = `<svg class="crown" aria-hidden="true" viewBox="0 0 46 32"><path fill="#ffbd3c" stroke="#342512" stroke-width="2" d="M5 29L2 5l12 10L23 2l8 13L44 4l-5 25Z"/><path d="M9 25l28-2M6 12l1 7" stroke="#fff69c" stroke-width="3"/><path fill="#c1472c" d="M20 17l3-5 4 4-3 5Z"/></svg>`;
export function horizon(step = 0) {
  return `<div class="pond" aria-hidden="true" data-phase="${step % 4}">
  <svg viewBox="0 0 400 130" preserveAspectRatio="none">
  <path fill="#275547" d="M8 77Q24 19 200 17C382 12 407 66 386 90Q349 126 194 122Q12 122 8 77Z"/>
  <path fill="none" stroke="#92a755" stroke-width="1.25" d="M51 46Q185 0 341 43M32 86Q61 110 152 114M232 114Q340 110 374 84"/>
  <g transform="translate(42 72) scale(.4)">${lily}${flower}</g>
  <g transform="translate(367 54) scale(.32)">${lily}</g>
  </svg></div>`;
}
const fan = repeat(
  4,
  (i) => `<g transform="rotate(${(i - 1.5) * 17} 190 220)" style="--card:${i}">
  <rect x="158" y="127" width="64" height="93" rx="5" fill="#ffe9b7" stroke="#13241e" stroke-width="4"/>
  <rect x="164" y="133" width="52" height="81" rx="2" fill="#b53b28"/>
  <path fill="none" d="M190 136l24 37-24 37-24-37Z" stroke="#f5ac53" stroke-width="1.6"/>
  <g transform="translate(190 179) scale(.44)">${flower}</g></g>`,
);
export const host = `<svg class="house" viewBox="0 0 380 350" aria-hidden="true">
  <circle cx="188" cy="158" r="153" fill="#ffce65"/>
  <path fill="#e8963d" d="M60 120Q67 74 119 45L96 69 136 51Q76 89 60 120M310 105Q331 180 294 222L305 189 286 205Q322 150 310 105"/>
  <path fill="#ffed9f" d="M124 53Q168 16 248 42L240 48 205 43 216 47Q173 37 124 53"/>
  <g transform="translate(187 283) scale(1.78 1.53)">${lily}</g>
  <path fill="#718537" stroke="#112421" stroke-width="9" d="M138 277Q68 310 45 233Q40 181 88 193L139 229M236 257Q308 307 334 230Q341 181 289 186L226 218"/>
  <g class="croak"><g transform="translate(42 -6) scale(2.47)">${hostArt}</g>
    <g transform="translate(136 2) rotate(-9 40 30) scale(1.9)">${crown.replace(/<\/?svg[^>]*>/g, '')}</g>
  </g>
  <g transform="translate(88 165) rotate(-126)">
    <g class="tongue">
      <path stroke="#112421" d="M0 0Q51 10 107 0" fill="none" stroke-linecap="round" stroke-width="15"/>
      <path stroke="#ff7361" d="M0 0Q51 10 107 0" fill="none" stroke-linecap="round" stroke-width="9"/>
      <circle cx="108" r="8" fill="#fe6852"/>
    </g>
  </g>
  <g transform="translate(25 78)">
    <g class="snack">
      <path d="M-1 -3Q-20 -9 -13 -15Q-6 -18 -1 -3M1 -3Q2 -23 11 -17Q16 -12 1 -3" stroke="#112421" stroke-width="2" fill="#e2f8ce"/>
      <circle r="7" fill="#ffda4f" stroke="#112421" stroke-width="3"/><circle cx="-1" cy="-1" r="3" fill="#fffbd3"/>
    </g>
  </g>
  <g class="house-hand" transform="translate(0 44) translate(190 220) scale(1.11) translate(-190 -220)">${fan}</g>
  ${[0, 1]
    .map(
      (i) => `<g transform="translate(${i ? 354 : 26} 0) scale(${i ? -1 : 1} 1)">
    <path fill="#9dbe3c" stroke="#112421" stroke-width="7" d="M70 231Q15 231 32 204Q41 189 79 209L109 208Q127 220 109 228Q142 226 132 242L117 246Q132 260 111 262Q97 270 70 231Z"/>
    <path d="M107 229l-17-1m27 18-23-5" fill="none" stroke="#112421" stroke-width="5" stroke-linecap="round"/></g>`,
    )
    .join('')}
  <g transform="translate(300 286) scale(.65)">${lily}${flower}</g>
  <g fill="none" stroke="#88ae7b" stroke-linecap="round" stroke-width="2">
    <path d="M29 309Q71 319 132 319M158 325Q256 328 331 311M113 337Q178 340 249 336"/>
  </g>
</svg>`;
