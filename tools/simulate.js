import { newRun, bid, play, nextRound, buy, deckOf } from '../src/core/run.js';
import { effects } from '../src/core/jokers.js';
import { scoreHand } from '../src/core/scoring.js';

// Greedy player: chase the best immediately available hand, keep scoring cards
// on a weak draw, spend on permanent power before consumables.
export function simulate(seed, changes = [], trace = []) {
  const r = newRun(seed, changes);
  while (r.phase !== 'bank') {
    if (r.phase === 'bid') {
      trace.push('bid:2');
      bid(r, 2);
    }
    if (r.phase === 'shop') {
      for (const i of [0, 1, 2]) {
        const o = r.offers[i];
        if (o.price > r.money) continue;
        if (o.kind === 'joker' && deckOf(r).held.length === 5) continue;
        trace.push('buy:' + i);
        buy(r, i);
      }
      trace.push('next');
      nextRound(r);
      continue;
    }
    const { hand, koz, target, score, handsLeft, discardsLeft } = r.round;
    const jokers = effects(deckOf(r).held, r.round);
    let best = 0,
      ids = [];
    for (let n = 1; n < 2 ** hand.length; n++) {
      const cards = hand.filter((_, k) => n & (1 << k));
      if (cards.length > 5) continue;
      const s = scoreHand(cards, [], { jokers, koz, handLevels: r.levels });
      if (s.score > best) {
        best = s.score;
        ids = cards.map((c) => c.id);
      }
    }
    if (discardsLeft && best < ((target - score) / handsLeft) * 1.25 && score + best < target) {
      const discard = hand
        .filter((c) => !ids.includes(c.id))
        .slice(0, 5)
        .map((c) => c.id);
      trace.push({ ids: discard, action: 'discard' });
      play(r, discard, true);
    } else {
      trace.push({ ids, action: 'play' });
      play(r, ids);
    }
  }
  return r;
}
if (globalThis.process.argv[1]?.endsWith('simulate.js')) {
  const n = Number(globalThis.process.argv[2] || 100);
  for (const ids of [[], ['cay', 'yildiz', 'fincan']]) {
    const counts = Array(18).fill(0);
    for (let i = 0; i < n; i++) {
      const r = simulate(
        'KOZ' + i,
        ids.map((id) => ({ kind: 'joker', id })),
      );
      for (let j = 0; j < r.cleared; j++) counts[j]++;
    }
    console.log(ids.join(',') || 'Başlangıç', counts);
  }
}
