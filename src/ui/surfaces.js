// @ts-check
// Hand-drawn scenery, rendered beneath the seats in table coordinates.
const row = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const tile = (x, y, s, art, r = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${art}</g>`;
const leaf = `<ellipse cy="6" rx="45" ry="21" fill="#092629"/>
<path fill="#679044" d="M-44 3Q-50 -26 4 -20Q44 -19 45 2L7 -1L36 14Q-30 33 -44 3"/>
<path fill="#42633b" d="M-37 5L-6 -2L-17 -16L2 -3L23 -12L6 1L33 13Q-24 27 -37 5"/>
<path fill="#adc74c" d="M-42 -1Q-39 -22 10 -18L-25 -11Z"/>`;
const bloom = `<path fill="#fa7188" d="M-4 0Q-23 0 -29 -23L-13 -17L-10 -32L-3 -22L8 -36L11 -18L26 -25L20 -13L32 -15Q18 4 -4 0"/>
<path fill="#ffb493" d="M-20 -14L-8 -10L-3 -21L5 -9L19 -16L10 -3H-11Z"/><path fill="#ffeb77" d="M-8 -9L-3 -17L2 -10L9 -13L5 -5H-5Z"/>`;
const wave = `<path fill="#246e93" d="M-3 37Q17 -14 57 -10Q37 2 43 14Q66 -8 89 0Q65 15 69 24Q87 16 114 29L94 38Z"/>
<path fill="#74def1" d="M0 37Q13 -16 57 -10Q37 -2 42 7L34 5L29 15L21 13L20 20L14 20L9 32ZM46 15Q66 -11 89 0Q73 0 69 9L62 7L55 16ZM83 22L99 22L117 31L95 27Z"/>
<path fill="#d8ffff" d="M15 5Q32 -17 58 -10L37 -6L28 1L23 -1Z"/><circle cx="13" cy="-10" r="4" fill="#ddfdf5"/><circle cx="29" cy="-22" r="3" fill="#75dbff"/>`;
const spray = `<path fill="none" stroke="#65f1ff" opacity=".4" stroke-width="3" d="M-96 6Q-142 -6 -71 -15M-35 15Q87 20 102 1M52 -16L81 -11"/><ellipse cy="2" rx="78" ry="9" fill="#061337" opacity=".4"/>`;
const pool = (
  sea,
) => `<path fill="${sea ? '#112d5b' : '#0d3a39'}" d="M11 117Q63 33 137 51Q201 0 344 41Q428 9 543 28Q663 8 745 40Q921 17 966 99C1002 143 998 281 963 298Q927 391 766 362Q630 402 462 374Q327 398 221 367Q34 396 13 298Q-18 248 11 117"/>
<path fill="${sea ? '#145477' : '#18534d'}" d="M20 146Q108 17 320 64Q436 7 673 62Q894 23 977 144Q996 266 916 317Q785 382 623 340Q469 390 333 340Q99 381 24 269Z"/>
<g class="current" fill="${sea ? '#55c3ce' : '#71ba89'}">
${row(71, (i) => tile(36 + ((i * 79) % 925), 42 + ((i * 37) % 326), 0.3 + (i % 5) * 0.2, `<path opacity=".28" d="M-29 0L10 -2L34 1L-20 2Z"/>`))}
</g>
${[
  [86, 241],
  [425, 366],
  [914, 241],
  [416, 108],
]
  .map(([x, y]) => tile(x, y, 0.85, spray))
  .join('')}
${
  sea
    ? `<g fill="none" stroke="#85f0ff" opacity=".5">${row(18, (i) => `<circle cx="${i % 2 ? 935 - i * 8 : 60 + i * 9}" cy="${290 + ((i * 39) % 96)}" r="${3 + (i % 6)}" stroke-width="2"/>`)}</g>
<g class="swell">${tile(34, 317, 1, wave)}${tile(200, 350, 0.66, wave)}${tile(722, 56, 0.66, wave)}<g transform="translate(1000 0) scale(-1 1)">${tile(28, 321, 1.14, wave)}${tile(260, 338, 0.63, wave)}${tile(735, 52, 0.6, wave)}</g></g>`
    : [
        [46, 298, 1],
        [84, 333, 0.9],
        [126, 359, 0.53],
        [210, 368, 0.8],
        [735, 41, 0.82],
        [959, 285, 1],
        [921, 338, 1.25],
        [812, 369, 0.66],
        [233, 51, 0.72],
        [44, 100, 0.67],
      ]
        .map(([x, y, s], i) => tile(x, y, s, leaf + (i % 3 === 0 ? bloom : ''), i % 2 ? 9 : -7))
        .join('')
}`;
const star = `<path d="M-8 0L-2 -2L0 -12L2 -2L8 0L2 2L0 12L-2 2Z" fill="#fff1ab"/>`;
const space = `<g fill="none" stroke="#bcafff" stroke-width="2"><ellipse cx="500" cy="200" rx="462" ry="133" transform="rotate(-12 500 200)" opacity=".32"/><ellipse cx="500" cy="200" rx="442" ry="128" transform="rotate(12 500 200)" opacity=".21"/></g>
${row(170, (i) => `<circle fill="#d7eaff" opacity="${0.22 + (i % 6) * 0.1}" cx="${(i * 97) % 1000}" cy="${(i * i * 7) % 393}" r="${0.7 + (i % 3) * 0.36}"/>`)}
<g class="twinkle">${row(15, (i) => tile((i * 179) % 984, 31 + ((i * 79) % 341), i % 2 ? 0.45 : 0.8, star))}</g>
<path fill="#ffde84" d="M150 294C78 282 88 387 171 357C105 357 132 296 150 294"/>
<g transform="translate(850 325) rotate(-20)"><circle r="37" fill="#6d4c94"/><path d="M-34 -12Q-5 4 36 -8Q18 -57 -24 -28Z" fill="#d38fa3"/><path fill="#dda3ed" d="M-33 -8C-183 7 164 15 34 -9C201 26 -205 28 -33 -8"/></g>`;
const ice = `<defs><linearGradient id="floe" x2=".22" y2="1"><stop stop-color="#416c9a"/><stop offset=".35" stop-color="#265580"/><stop offset=".88" stop-color="#1c3961"/><stop offset="1" stop-color="#356488"/></linearGradient></defs>
<path fill="#123054" d="M18 223L101 365L244 340L367 385L489 399L615 389L823 370L975 284L964 308L820 388L603 403L490 416L355 399L239 354L98 380L18 240Z"/>
<path fill="#57acc9" d="M95 348L148 353L163 369L99 378ZM245 340L367 385L359 397L239 354ZM615 383L814 367L776 390L603 403Z"/>
<path fill="#7ee9ff" opacity=".8" d="M44 116L126 18L303 49L407 6L561 3L665 36L736 22L947 70L975 284L823 370L615 389L489 399L367 385L244 340L101 365L18 223Z"/>
<path fill="url(#floe)" d="M73 124L132 30L296 57L413 15L568 12L665 45L740 31L937 78L965 276L821 353L605 376L489 388L371 372L242 324L112 355L34 219Z"/>
<path fill="#a9eeff" opacity=".13" d="M128 36L277 57L105 202L42 221ZM302 63L345 45L287 102L229 123ZM736 38L932 87L635 313L670 222L482 323ZM649 80L565 102L174 314L228 309ZM953 218L798 339L895 312Z"/>
<path fill="#ddfeff" d="M44 116L126 18L213 36L133 33ZM303 49L407 6L514 4L412 16ZM101 365L242 324L363 373L245 340ZM734 22L938 66L814 55Z"/>
<path stroke="#a7f8ff" fill="none" stroke-width="3" opacity=".45" d="M66 279L151 301L218 274L178 331L209 338M152 300L133 350M740 31L768 69L723 104L812 81L855 119M814 81L835 44M339 345L305 303L344 282L282 278"/>`;
const forge = `<defs><radialGradient id="furnace"><stop stop-color="#33182a"/><stop offset=".81" stop-color="#582133"/><stop offset="1" stop-color="#852c2d"/></radialGradient></defs><path fill="#fa461e" d="M23 238L123 383L233 357L498 393L696 364L776 382L946 312L964 126Z"/><path fill="none" stroke="#fb6b36" stroke-width="8" d="M82 104L160 18L353 31L427 18L764 39L882 19L964 126L946 295L776 366L700 344L498 376L233 342L123 376L23 238Z"/>
<path fill="url(#furnace)" d="M82 104L160 18L353 31L427 18L764 39L882 19L964 126L946 295L776 366L700 344L498 376L233 342L123 376L23 238Z"/>
<path fill="#ffb329" d="M25 242L125 369L179 355L124 379ZM132 310L159 334L214 321L264 344L207 330L161 345ZM291 348L361 321L402 335L376 328L350 331ZM746 66L764 39L884 16L910 63L883 32L767 46ZM641 353L679 310L720 320L737 299L701 308L676 302ZM876 326L910 273L921 216L907 266L883 286ZM124 63L172 13L353 31L175 24Z"/>
<path opacity=".56" fill="#321628" d="M197 15L312 8L293 32L242 52L181 38ZM37 244L99 262L103 301ZM728 320L771 270L830 299L786 353Z"/>
<g class="twinkle">${row(41, (i) => tile(35 + ((i * 117) % 940), 310 + ((i * 23) % 83), 0.18 + (i % 6) * 0.073, star))}</g>`;
// Skiff's bell, ship's wheel and brass-trimmed gunwales frame his own table.
const wheel = `<g stroke="#261c32" stroke-width="3" fill="#9d492c">
${row(10, (i) => `<g transform="rotate(${i * 36})"><path d="M-4 -4L-5 -70Q-12 -81 0 -86Q12 -81 5 -70L4 -4Z"/><path fill="#f4af52" d="M-7 -61H7V-53H-7Z"/></g>`)}
<circle r="54" stroke="#37233a" fill="none" stroke-width="20"/><circle r="54" stroke="#cb783a" fill="none" stroke-width="14"/>
<circle r="57" fill="none" stroke="#f9c071"/>${row(10, (i) => `<circle transform="rotate(${i * 36})" cy="-53" r="4" fill="#ffdf86"/>`)}
</g>`;
const lantern = `<path fill="none" d="M0 -60V-21M-7 -10Q-11 -28 0 -28Q11 -28 7 -10" stroke="#292138" stroke-width="4"/>
<circle r="43" fill="url(#lamp-glow)"/><g stroke-linejoin="round" stroke="#361f29" stroke-width="3">
<path fill="#ab552d" d="M-20 -7L-6 -20H6L20 -7L12 21H-12Z"/><path fill="#ffd368" d="M-16 -7H16L10 14H-10Z"/>
<path fill="#fff9c3" stroke="none" d="M-9 -4L-1 -6V12H-6Z"/></g>`;
const rail = `<path fill="#703639" stroke="#281c34" stroke-width="5" d="M-12 216L21 294Q115 362 302 365L269 388Q96 382 6 307Z"/>
<path fill="none" stroke="#efa450" stroke-width="6" d="M-6 223L21 294Q115 362 302 365"/>
<path fill="none" stroke="#bb6845" stroke-width="4" d="M21 309Q115 372 271 376"/>
${row(5, (i) => tile(51 + 46 * i, 321 + 21 * i - i * i * 2.45, 0.9, '<circle r="9" fill="#172b44" stroke="#f1bd67" stroke-width="4"/>'))}
<path fill="none" stroke="#472736" stroke-width="5" d="M-10 2Q132 59 338 -10"/><path fill="none" stroke="#d7884b" stroke-width="2.5" stroke-dasharray="5 2" d="M-10 2Q132 59 338 -10"/>
${tile(250, 56, 0.64, lantern)}`;
export const helm = `<svg class="helm" viewBox="-90 -90 180 180" aria-hidden="true">${wheel}</svg>`;
const deck = `<defs><radialGradient id="lamp-glow"><stop stop-color="#ffd565" stop-opacity=".8"/><stop offset="1" stop-color="#ff9545" stop-opacity="0"/></radialGradient></defs>
${rail}<g transform="translate(1000 0) scale(-1 1)">${rail}</g>`;
// Broken twin gates for the firebird's prison. The ward sits below each lock.
const keep = `<path d="M33 134L60 49H80V28H104V48H130V28H154V49H183V28H207V53L235 129Z" fill="#33152c" stroke="#f8843f" stroke-width="4"/>
<path fill="#7a2837" d="M59 62H206L211 73H53ZM42 106H178L147 116H41Z"/>
<path fill="#ffc54d" d="M91 77H100L97 96H87ZM130 77H139L138 96H128ZM168 77H177L179 96H169Z" opacity=".58"/>
<path d="M32 249L70 326L219 376L333 337L283 307L133 288Z" fill="#481b2b" stroke="#ec6a38" stroke-width="5"/>
<g transform="translate(209 316) rotate(14)">
${row(7, (i) => `<ellipse cx="${(i - 3) * 33}" rx="25" ry="${i % 2 ? 6 : 13}" fill="#4c1c30" stroke="#b15333" stroke-width="6"/>`)}
<path d="M-23 -7V-27A23 23 0 1 1 23 -27V-7" fill="none" stroke="#ffc04e" stroke-width="10"/>
<path d="M-35 -16L-29 26 0 39 29 26 35 -16Z" fill="#f99634" stroke="#481527" stroke-width="5"/>
<path d="M-29 -10H30L7 27L-8 27Z" fill="#ffda68"/><path fill="#5a192f" d="M-5 10a9 9 0 1 1 10 0L9 23H-9Z"/>
</g>`;
const gates = `<g opacity=".88">${keep}<g transform="translate(1000 0) scale(-1 1)">${keep}</g></g>`;
const seas = {
  pond: pool(false),
  tide: pool(true),
  ice,
  ember: forge,
  dusk: space,
  loom: `<path d="M50 36Q495 274 956 36M50 366Q495 126 956 366M55 30Q105 205 55 375M945 30Q895 205 945 375" stroke="#ffb8de" stroke-width="3" fill="none" stroke-dasharray="7 5" opacity=".5"/>`,
  wax: '',
};
export function surface(theme, stop) {
  return seas[theme]
    ? `<svg aria-hidden="true" class="habitat" viewBox="0 0 1000 400" preserveAspectRatio="none">${seas[theme]}${stop === 8 ? deck : stop === 5 ? gates : ''}</svg>`
    : '';
}
