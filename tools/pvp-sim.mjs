import { createMatch, join, action, auto } from '../src/core/match.js';
import { fresh } from '../src/core/destem.js';
const aces = Array.from({ length: 8 }, (_, i) => ({ kind: 'copy', id: 'S14#' + (i + 1) }));
const trim = ['H', 'C', 'D', 'S'].flatMap((s) => [2, 3, 4].map((n) => ({ kind: 'remove', id: s + n })));
const typical = ['cay', 'aga', 'ihale'].map((id) => ({ kind: 'joker', id }));
const n = Number(process.argv[2] || 1500);
for (const [label, changes] of Object.entries({
  fresh: [],
  jokers: typical,
  regular: [...typical, ...trim.slice(0, 4), ...aces.slice(0, 1)],
  trimmed: [...trim, ...typical],
  stack: [...aces, ...typical],
  both: [...aces, ...trim],
  wild: ['H', 'D', 'C'].flatMap((s) =>
    [14, 13, 12, 11, 10].map((n) => ({ kind: 'boost', id: s + n, value: 'wild' })),
  ),
})) {
  let wins = 0,
    draw = 0,
    edge = 0;
  for (let i = 0; i < n; i++)
    for (const seat of [0, 1]) {
      const m = createMatch('bench' + i);
      for (let j = 0; j < 2; j++) join(m, { ...fresh(), changes: seat === j ? changes : [] });
      action(m, 0, { type: 'start' });
      while (m.phase !== 'end') {
        if (m.phase === 'bid') {
          auto(m, 0);
          auto(m, 1);
        } else if (m.phase === 'koz') auto(m, m.contract);
        else if (m.phase === 'play') auto(m, m.turn);
        else action(m, 0, { type: 'next' });
      }
      const diff = m.players[seat].points - m.players[1 - seat].points;
      wins += Number(diff > 0);
      draw += Number(!diff);
      edge += m.players[seat].edgeHistory.reduce((a, b) => a + b);
    }
  console.log(label, n * 2, {
    wins,
    draw,
    share: (((wins + draw / 2) / n) * 50).toFixed(2),
    avgBonus: (edge / (2 * n)).toFixed(2),
  });
}
