// @ts-check
// Silhouettes drawn at 160 units. Each moving part has its own pivot in felt.css.
const ink = '#1a1826',
  pearl = '#fff3cf',
  gold = '#ffcb42';
const p = (d, fill = 'none', stroke = ink, w = 4) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const paint = (d, c) => p(d, c, 'none');
const dot = (x, y, r, c = ink, w = 0) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${ink}" stroke-width="${w}"/>`;
const mirror = (s) => s + `<g transform="translate(160 0) scale(-1 1)">${s}</g>`;
const sprite = (name, s) =>
  `<svg class="critter warden ${name}" viewBox="0 0 160 160" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;

// The assessor keeps a spare stamp for taxing his own receipts.
const bram = sprite(
  'bram',
  mirror(
    p('M63 106C-5 91 3 23 31 49Q53 65 63 106Z', '#c5ebe3') +
      p('M53 99L25 62M42 84L26 80', 'none', '#59978c', 3),
  ) +
    p('M44 87L112 86L137 131L82 153L20 133Z', '#433244') +
    p('M47 106L79 144L114 100L83 119Z', pearl) +
    p('M63 117L72 148H86L96 116Z', '#d34b38') +
    p('M38 48Q34 110 80 117Q125 111 121 43Z', gold) +
    paint('M46 85L116 68L118 94L80 115Z', '#e98c25') +
    p('M18 59L19 48L46 42L31 14L102 5L103 34L132 34L131 46Z', '#343040') +
    p('M43 32L102 23L103 35L46 43Z', gold) +
    paint('M49 19L57 18L62 29L56 30Z', '#8b7682') +
    p('M53 62L75 72Q55 89 53 62Z', pearl) +
    dot(65, 72, 4) +
    p('M49 61L76 70', 'none', ink, 6) +
    `<g class="lens">${dot(99, 68, 19, '#ffdd6f', 5)}${dot(99, 68, 14, '#abdad5')}${dot(95, 69, 7)}${p('M89 65L100 57M102 76L109 71', 'none', pearl, 4)}</g>` +
    p('M115 78Q139 109 115 125', 'none', gold, 3) +
    p('M80 88C60 69 56 104 32 84Q41 117 79 100Q109 116 129 87C111 102 98 69 80 88Z', '#372031') +
    p('M6 120L24 115Q9 90 24 91Q37 90 33 111L44 109L48 126L10 137Z', '#cb4138') +
    p('M117 110L148 103L153 141L147 139L141 146L133 142L124 149Z', pearl) +
    p('M126 118L142 114M128 125L141 122', 'none', '#922638', 3) +
    dot(138, 134, 6, '#e24931'),
);

// Captain Skiff. The bell is safe. The ship is somewhere underneath it.
const skiff = sprite(
  'skiff',
  mirror(p('M64 112L30 121L17 140L38 133L30 151L57 133L64 151L73 128Z', '#e25142')) +
    p('M45 80Q90 59 123 81L131 108Q128 146 58 135L32 112Z', '#ff7354') +
    paint('M40 110Q82 131 131 99Q125 144 57 133Z', '#d84640') +
    p('M54 87L51 58M104 76L111 44', 'none', ink, 15) +
    p('M54 87L51 58M104 76L111 44', 'none', '#fb6742', 8) +
    dot(55, 66, 21, pearl, 4) +
    dot(112, 54, 16, pearl, 4) +
    '<g class="grinning">' +
    dot(63, 70, 9) +
    dot(109, 49, 7) +
    dot(66, 66, 3, 'white') +
    dot(112, 47, 2, 'white') +
    '</g>' +
    '<g class="stunned">' +
    dot(55, 68, 4) +
    dot(113, 55, 3) +
    dot(92, 102, 13, '#491835', 4) +
    paint('M86 110Q91 102 100 109Q92 116 86 110', '#ff9393') +
    p('M137 52Q135 69 143 71Q158 68 137 52Z', '#90eefb', ink, 3) +
    '</g>' +
    p('M32 52C-5 32 42 -3 61 12Q92 4 94 33L87 49Z', pearl) +
    p('M31 44L91 34L96 48L46 56Z', '#174460') +
    p('M57 17L61 35M48 29Q62 44 69 25M52 23L63 21', 'none', '#254865', 3) +
    '<g class="grinning">' +
    p('M65 93L118 81C116 134 73 129 65 93Z', '#501e34') +
    paint('M75 94L86 91L88 101L79 104ZM94 89L104 87L105 96L96 98Z', pearl) +
    paint('M84 115Q91 101 107 108Q100 121 84 115Z', '#ff8786') +
    '</g>' +
    `<g class="claw">${p('M43 119C-6 119 -2 69 19 56L26 84L42 65Q72 83 43 119Z', '#f95942')}${p('M13 78Q9 98 25 103', 'none', '#ffb266', 5)}</g>` +
    dot(135, 92, 8, gold, 3) +
    dot(139, 129, 7, gold, 4) +
    p('M121 128L124 119Q119 101 134 99Q148 98 148 115L155 122Z', gold) +
    paint('M128 114L130 106L135 105L133 114Z', pearl),
);

// Pyre, the Golden Beagle. A rust-tipped ear, white blaze and the key to the firebird.
const pyre = sprite(
  'pyre',
  `<g class="wag">${p('M103 126Q139 128 141 93C165 104 150 145 109 144Z', '#ee8b21')}${paint('M137 111L142 97Q153 103 149 116Z', pearl)}</g>` +
    p('M44 121Q36 88 74 86Q130 82 133 140Q88 154 39 144Z', '#f3a52c') +
    p('M55 105L84 143L101 108Z', pearl) +
    p('M41 93L120 87L112 109L83 118L43 111Z', '#da3a27') +
    dot(87, 119, 10, gold, 4) +
    dot(87, 118, 4, pearl) +
    mirror(
      p('M39 134Q55 124 73 136L74 149L37 150Q32 145 39 134Z', pearl) +
        p('M50 141L49 148M60 143V148', 'none', '#b38a63', 2),
    ) +
    `<g transform="rotate(-9 77 66)">
${p('M33 38C40 4 109 -5 123 45L121 76Q111 105 73 104Q17 102 33 38Z', '#ffb329')}
${paint('M76 12Q62 22 64 39L53 65L99 67Q77 44 83 32L88 13Z', pearl)}
${p('M40 30C13 19 -2 106 23 103C42 102 42 64 40 30Z', '#a7481d')}
<g class="ear">${p('M110 29C129 19 165 88 134 100C107 109 105 50 110 29Z', '#ae491e')}${paint('M117 33Q142 61 136 88Q126 79 117 33Z', '#d76d26')}</g>
${p('M49 36L56 34M92 31L100 34', 'none', '#8d421b', 5)}
${dot(53, 50, 8)}${dot(95, 48, 9)}${dot(55, 47, 3, 'white')}${dot(97, 45, 3, 'white')}
${p('M72 63C42 48 32 94 53 98Q73 112 97 96C116 77 93 53 72 63Z', pearl)}
${p('M58 63Q59 54 83 57Q95 61 72 77Q61 74 58 63Z', ink)}${paint('M63 62Q67 58 76 61L67 65Z', '#9b8181')}
${p('M72 76V84M47 82Q59 95 72 84Q85 95 99 79')}
${dot(53, 74, 2)}${dot(92, 71, 2)}${dot(58, 79, 2)}
${p('M33 85H131V109H121V99H113V105H104V95H33Z', '#ff8b16')}
${p('M41 89H126', 'none', '#fff3a2', 4)}${dot(27, 90, 15, gold, 4)}${dot(27, 90, 7, '#93361d', 3)}
${paint('M51 81L62 85L58 92ZM86 84L96 80L91 92Z', pearl)}
</g>`,
);

const vesper = sprite(
  'vesper',
  p('M127 14C47 -26 -20 96 67 134C-2 80 76 1 127 14Z', '#ffdf79') +
    p('M96 13L131 75L119 89L148 134L105 126L88 154L65 127L20 140L49 89L40 74Z', '#5e4c9c') +
    paint('M96 19L94 69L114 91L139 129L95 110L87 145L63 119L36 133L67 89Z', '#302954') +
    p('M54 78L95 39L119 79L85 119Z', '#15182d') +
    paint('M70 71Q87 80 104 66Q93 90 70 71Z', gold) +
    dot(88, 74, 4, ink) +
    p('M43 81Q72 110 121 92Q95 119 43 81Z', '#e4bffb') +
    paint(
      'M94 44L99 53L95 64L90 53ZM124 33L128 45L140 49L128 53L124 65L120 53L110 49L120 45ZM34 84L38 96L47 99L38 102L34 115L30 102L19 99L30 96Z',
      '#fff2ac',
    ) +
    p('M48 94L44 116M121 88L128 105', 'none', gold, 2) +
    dot(44, 118, 5, gold, 2) +
    dot(129, 107, 5, gold, 2),
);

const rime = sprite(
  'rime',
  p('M13 118L6 71L34 47L24 18L60 35L78 5L96 38L142 15L130 56L154 78L140 129L94 152L35 143Z', '#4884af') +
    paint('M9 73L36 53L50 85L35 137L17 115ZM120 66L149 80L126 100L127 131L98 145L107 94Z', '#28527d') +
    p('M37 56L27 19L63 39L78 6L96 39L141 17L121 66L106 126L76 144L49 122Z', '#93e6f6') +
    paint('M38 54L31 26L59 42L76 13L67 50L123 43L135 26L116 62ZM52 96L77 107L73 137Z', '#f5ffff') +
    p('M38 60L77 71L126 57L104 95L53 92Z', '#132841') +
    paint('M57 76L82 80L106 74L94 84L64 84Z', '#ffe052') +
    p('M79 11L84 36L74 48L83 64M82 102L93 111L84 116L89 132', 'none', '#326b9c', 4) +
    p('M9 136L5 97L19 77L35 80L41 92L56 96L62 112L49 144Z', '#97e0fc') +
    p('M8 102L27 98L42 105L50 125L59 116M26 99L35 81M18 118L25 139M32 114L39 140', 'none', '#275177', 4) +
    paint('M9 97L21 82L31 84L24 95Z', pearl),
);

const lace = sprite(
  'lace',
  p('M8 47Q29 60 15 109C4 148 82 161 132 140Q155 129 140 108', 'none', '#f97d9b', 4) +
    mirror(
      p('M65 100L30 85L13 103M61 111L32 115L21 136M70 118L58 130L54 149M54 89L26 73L18 47', 'none', ink, 8) +
        p(
          'M65 100L30 85L13 103M61 111L32 115L21 136M70 118L58 130L54 149M54 89L26 73L18 47',
          'none',
          '#ffb9ce',
          3,
        ),
    ) +
    p('M79 15C140 20 131 90 80 121C26 87 20 23 79 15Z', '#aa3663') +
    mirror(p('M80 36Q15 63 37 6Q65 10 80 36Z', '#f878a4') + paint('M77 33L48 23L48 34Z', '#811c51')) +
    dot(80, 34, 9, gold, 4) +
    p('M37 80L45 55L80 69L115 55L123 80Q122 115 80 132Q39 116 37 80Z', '#342043') +
    mirror(dot(63, 94, 12, pearl) + dot(65, 91, 7) + dot(57, 76, 5, '#faadd2') + dot(47, 83, 3, gold)) +
    paint('M72 112L80 116L88 112L85 120H76Z', pearl) +
    p('M27 124L142 20Q158 12 148 30Z', '#f9e2ad', ink, 3) +
    p('M148 19Q127 7 129 45Q128 62 152 69', 'none', '#ff719b', 4),
);
export const wardenArt = { 2: bram, 5: pyre, 8: skiff, 11: rime, 14: lace, 17: vesper };
