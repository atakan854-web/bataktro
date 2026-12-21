// Fully public puzzle check. Only Glass tables expose these hands.
// Compare the same deals with two simple lead policies. Then look for a winning
// sequence. Only try an opening swap if all four suits failed. This is a lower bound on solvable tables.
import { newRun, enterGate, play } from '../src/core/run.js';
import { legalCards, suitOf } from '../src/core/trick.js';
import { SUITS } from '../src/core/cards.js';
import { shadow, glassTrump } from '../src/core/escape.js';

function moves(r) {
  const s = r.round;
  const value = (c) => (c.mirror ? 40 : (suitOf(c, s.koz) === s.koz ? 16 : 0) + c.rank);
  return [...legalCards(s.hand, s.table, s.koz)].sort((a, b) => value(a) - value(b));
}
function tryLine(r, style) {
  if (r.phase !== 'play') return r.round.status === 'won';
  const choices = moves(r);
  const copy = !!shadow(r);
  if (style === 'all') {
    for (const card of choices) {
      const next = structuredClone(r);
      play(next, [card.id]);
      if (tryLine(next, style)) return true;
    }
    if (!copy) return false;
    play(r, [choices[0].id], false, true);
  } else {
    const last = r.round.handsLeft === 1;
    const card = last || style === 'high' ? choices.at(-1) : choices[0];
    play(r, [card.id], false, last && copy);
  }
  return tryLine(r, style);
}
const count = Number(process.argv[2] || 200);
for (const step of [1, 4, 10]) {
  let high = 0,
    save = 0,
    solvable = 0,
    changeSuit = 0,
    firstSwap = 0;
  for (let i = 0; i < count; i++) {
    const r = Object.assign(newRun('GLASS' + i, []), { phase: 'portal', cleared: step, step: step - 1 });
    if (step === 1) r.round.escape = { glass: true };
    enterGate(r, 'escape');
    if (!r.round.escape.glass) throw Error('Expected Glass table');
    const a = tryLine(structuredClone(r), 'high');
    const b = tryLine(structuredClone(r), 'save');
    high += Number(a);
    save += Number(b);
    const defaultWin = a || b || tryLine(structuredClone(r), 'all');
    solvable += Number(defaultWin);
    if (defaultWin) continue;
    if (
      SUITS.filter((suit) => suit !== r.round.koz).some((suit) => {
        const next = structuredClone(r);
        glassTrump(next, suit);
        return tryLine(next, 'all');
      })
    ) {
      changeSuit++;
      continue;
    }
    if (
      r.round.hand.some(
        (c) =>
          !c.mirror &&
          SUITS.some((suit) => {
            const next = structuredClone(r);
            play(next, [c.id], true);
            glassTrump(next, suit);
            return tryLine(next, 'all');
          }),
      )
    )
      firstSwap++;
  }
  console.log({ gate: step + 1, count, high, save, solvable, changeSuit, firstSwap });
}
