// Compare visible-card strategies on the same short routes, separate from manual playtests.
// A basic policy takes the highest card before fourth seat and the cheapest winner at fourth.
// The second policy tries to give away Lose steps. The third also changes an impossible call when last.
// The fourth prefers Switch to spending Shadow on a loss, saving Shadow for later.
import { newRun, enterGate, play } from '../src/core/run.js';
import { canShift, shift, shadow, perfect } from '../src/core/escape.js';
import { leader, legalCards, suitOf, resolveCard } from '../src/core/trick.js';
const count = Number(process.argv[2] || 1000);
for (const step of [1, 3, 6, 9, 12, 15]) {
  for (const policy of ['high', 'call', 'switch', 'save']) {
    let cleared = 0,
      perfects = 0,
      forced = 0,
      turns = 0,
      switches = 0;
    for (let i = 0; i < count; i++) {
      const r = Object.assign(newRun('LOCK' + i, [{ kind: 'joker', id: 'simit' }]), {
        phase: 'portal',
        cleared: step,
        step: step - 1,
      });
      enterGate(r, 'escape');
      const s = r.round;
      while (r.phase === 'play') {
        const cost = (c) => (c.mirror ? 50 : c.rank + (suitOf(c, s.koz) === s.koz ? 16 : 0));
        const cards = [...legalCards(s.hand, s.table, s.koz)].sort((a, b) => cost(a) - cost(b));
        const canWin = (c) =>
          leader([...s.table, { seat: 0, card: resolveCard(c, s.table, s.koz) }], s.koz).seat === 0;
        let win = policy === 'high' || s.escape.pattern[s.handsPlayed] === 'W';
        const copy = shadow(r);
        if (cards.length === 1 && !copy && !canShift(s)) forced++;
        turns++;
        if (
          (policy === 'switch' || policy === 'save') &&
          s.table.length === 3 &&
          canShift(s) &&
          !cards.some((c) => canWin(c) === win) &&
          !(win && copy) &&
          (policy === 'save' || !(!win && copy?.duck))
        ) {
          win = !win;
          shift(r);
          switches++;
        }
        const card = win
          ? s.table.length === 3
            ? cards.find(canWin) || cards[0]
            : cards.at(-1)
          : cards.find((c) => !canWin(c)) || cards[0];
        play(r, [card.id], false, !!((win && copy && !canWin(card)) || (!win && copy?.duck)));
      }
      cleared += Number(s.status === 'won');
      perfects += Number(perfect(s));
    }
    console.log({ gate: step + 1, policy, count, cleared, perfects, switches, forced, turns });
  }
}
