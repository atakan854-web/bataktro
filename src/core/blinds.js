// @ts-check
import { sortCards } from './cards.js';
import { createRng } from './rng.js';

export const circuit = (r) => !!r?.flight?.circuit && !r.flight.letter;
export const limit = (r) => (r?.flight?.letter ? 3 : circuit(r) ? 8 : r?.flight ? 6 : 18);
export const blindName = (r, step = r.step) =>
  circuit(r) ? ['Opening', 'Small Blind', 'Big Blind', 'Boss Blind'][step % 4] : '';
export const bossStep = (r, step) => (circuit(r) ? step % 4 === 3 : step % 3 === 2);
export const opener = (r) => (circuit(r) ? [0, 1, 3, 1][r.step % 4] : 0);
// Pick two different encounters per chapter. The pair is stable across reloads.
export function paths(r, chapter) {
  const pool = chapter ? ['spark', 'moon', 'kite'] : ['honey', 'reef', 'frost'];
  return createRng(r.seed + ':roads:' + chapter)
    .shuffle(pool)
    .slice(0, 2);
}
export function ring(s) {
  return s.clockwise ? [0, 2, 1, 3] : [0, 1, 2, 3];
}
export function orderFrom(s, first) {
  const seats = ring(s),
    i = seats.indexOf(first);
  return [...seats.slice(i), ...seats.slice(0, i)];
}
// Rime takes the closest pair to nine before auction. No protected slot, Mirror,
// bid cache or saved deck is modified. A reserve draw keeps the deal at eight.
export function freeze(s) {
  const sorted = sortCards(s.hand, 'suit');
  const pairs = sorted
    .slice(1)
    .map((right, i) => [sorted[i], right])
    .filter((pair) => pair.every((c) => !c.mirror && c.id !== s.lab));
  if (!s.drawPile.length || !pairs.length) return;
  const sum = (pair) => pair[0].rank + pair[1].rank;
  const [a, b] = pairs.sort((x, y) => Math.abs(9 - sum(x)) - Math.abs(9 - sum(y)))[0];
  const joined = { ...a, rank: Math.min(14, a.rank + b.rank), frozen: true };
  const draw = s.drawPile.shift();
  s.frost = { a, b, joined, draw };
  s.hand = s.hand.map((c) => (c === a ? joined : c === b ? draw : c));
  s.usedPile.push(b);
}
