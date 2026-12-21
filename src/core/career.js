import { letterFor, limit } from './flight.js';
// @ts-check
import { HANDS } from './evaluate.js';
import { hashSeed } from './rng.js';
export const styles = {
  classic: ['Paddler', 'A balanced start with two swaps per blind.', 'cay'],
  pair: ['Tadpoles', 'Pair and Two Pair start at level 3. High Card scores half points.', 'kale'],
  trader: ['Trader', 'Get two extra swaps. Grit caps at +2.', 'dolmus'],
  comeback: ['Newt', 'Gain Grit twice as fast. After a win, the next trick scores half points.', 'kibrit'],
  plain: ['Drifter', 'Score ×2 if you win without a trump, ×0.75 if you win with one.', 'simit'],
  opening: ['Scout', 'Win a trick you started for ×2. Win one a rival started for ×0.75.', 'yildiz'],
};
export const locks = {
  classic: ['', () => true],
  pair: ['Finish a run', (p) => p.stats.runs > 0],
  trader: ['Collect 2 Jokers', (p) => p.album.length >= 2],
  comeback: ['Reach Night 3', (p) => p.stats.best >= 3],
  plain: ['Collect 8 Jokers', (p) => p.album.length >= 8],
  opening: ['Win with 2 styles', (p) => Object.keys(styles).filter((id) => p.stamps[id] > 0).length >= 2],
};
export const rules = [
  'Standard run',
  'Targets rise by 15%',
  'Start with 1 ¤',
  'One fewer swap',
  'Earn up to 2 ¤ in interest',
  'Shop items cost 1 ¤ more',
  'No retries',
  'Targets rise by 50% in total',
];
export const stampCount = (p) => Object.keys(styles).reduce((sum, id) => sum + (p.stamps[id] || 0), 0);
export const tierLimit = (p, id) => Math.min(8, 1 + (p.stamps[id] || 0));
export const dailyStyle = (day) => Object.keys(styles)[hashSeed(day) % Object.keys(styles).length];
export const dayKey = (date = new Date()) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
export const carriedCard = (r) => r.picked?.findLast((c) => ['copy', 'boost', 'suit'].includes(c.kind))?.id;
export function record(p, r) {
  if (r.dev) return;
  if (!r.daily && carriedCard(r)) p.openingCard = carriedCard(r);
  if (!r.daily && r.highlight?.handType && r.cleared > 0) p.echo = r.highlight.handType;
  const id = r.style || 'classic';
  if (r.flight) {
    const key = (r.flight.letter ? 'return' : 'flight') + r.flight.deck;
    if (r.cleared || r.round.status === 'lost') p.letter = letterFor(r);
    if (r.cleared === limit(r)) p.stamps[key] = Math.max(p.stamps[key] || 0, r.tier || 1);
    for (const id of r.flight.links) p.stamps['link' + id] = 1;
    return;
  }
  if (r.endless) p.longest = Math.max(p.longest || 0, r.cleared - 18);
  if (r.cleared >= 18) p.stamps[id] = Math.max(p.stamps[id] || 0, r.tier || 1);
  if (r.daily && (!p.daily || p.daily.day <= r.daily))
    p.daily = {
      day: r.daily,
      best: Math.max(Math.min(18, r.cleared), p.daily?.day === r.daily ? p.daily.best : 0),
    };
}
// Save only the scoring cards of each personal best. No seed or opponent data is needed.
export function collectCombo(p, run, trick) {
  if (run.dev || !trick?.result) return;
  const { score, handType, scoringIds } = trick.result;
  if (!run.highlight || run.highlight.score < score) {
    run.highlight = {
      score,
      handType,
      step: run.step,
      stop: run.round?.stop ?? run.step,
      table: trick.table,
      side: trick.side,
      scoringIds,
      chips: trick.result.chips,
      mult: trick.result.mult,
    };
  }
  const best = p.combos[handType];
  if (best && best.score >= score) {
    best.wins++;
    return;
  }
  const cards = [...trick.table.map((t) => t.card), trick.side]
    .filter((c) => scoringIds.includes(c.id))
    .map(({ rank, suit, enhancement }) => ({ rank, suit, enhancement }));
  const { events = [], chips, mult } = trick.result;
  const effects = events
    .filter((e) => e.jokerId && e.jokerId !== 'pot')
    .map((e) =>
      e.jokerId === 'style'
        ? run.style
        : e.jokerId === 'boss'
          ? run.boss
          : e.jokerId === 'crew'
            ? run.flight.deck
            : e.jokerId,
    );
  p.combos[handType] = {
    score,
    cards,
    wins: (best?.wins || 0) + 1,
    previous: best?.score ?? 0,
    chips: chips ?? 0,
    mult: mult ?? 0,
    effects,
  };
  trick.record = best ? 'Personal best' : 'New combo';
  if (!best) trick.discovered = Object.keys(p.combos).length;
}
export function applyEcho(p, r) {
  if (r.daily || !p.echo || !Object.hasOwn(HANDS, p.echo) || r.echo || r.dev) return;
  r.echo = p.echo;
  r.levels[r.echo] = (r.levels[r.echo] || 1) + 1;
}
