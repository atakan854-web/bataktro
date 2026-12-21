// Same deals for each decision. This policy uses public cards and never peeks at opposing hands.
import {
  newRun,
  nextRound,
  play,
  bid,
  canCounter,
  counter,
  rescue,
  rescueCard,
  stopped,
  exitOffer,
  walkAway,
} from '../src/core/run.js';
import { shadow } from '../src/core/escape.js';
import { planHand, bury } from '../src/core/auction.js';
import { leader, legalCards, suitOf, resolveCard } from '../src/core/trick.js';
const count = Number(process.argv[2] || 500);
// Replicate gate two after a missed bid and a free Halo, with no further purchases.
const fireTrial = process.argv.includes('--fire');
for (const mode of fireTrial
  ? ['map', 'prior-fire', 'fire', 'fire-shadow', 'fire-exit']
  : ['pass', 'counter', 'rescue', 'shadow', 'bid']) {
  let cleared = 0,
    stops = 0,
    forced = 0,
    counters = 0,
    rescues = 0,
    turns = 0,
    copies = 0,
    burns = 0,
    exits = 0,
    made = 0;
  for (let i = 0; i < count; i++) {
    const r = newRun('KOZ' + i, fireTrial ? [{ kind: 'joker', id: 'simit' }] : []);
    if (fireTrial) {
      Object.assign(r, { phase: 'portal', cleared: 1, broken: 1, money: -1 });
      nextRound(r, mode !== 'map');
      if (mode === 'prior-fire') delete r.fireFloor;
    }
    const s = r.round;
    bid(r, mode === 'bid' ? s.rival.bid + 1 : 0);
    if (r.phase === 'cache') {
      const { ids, koz } = planHand([...s.hand, ...s.cache]);
      bury(r, ids, koz);
    }
    while (r.phase === 'play') {
      if (mode === 'fire-exit' && exitOffer(r)) {
        walkAway(r);
        exits++;
        break;
      }
      const cost = (c) => c.rank + (suitOf(c, s.koz) === s.koz ? 16 : 0);
      const cards = [...legalCards(s.hand, s.table, s.koz)].sort((a, b) => cost(a) - cost(b));
      const win = cards.find(
        (c) => leader([...s.table, { seat: 0, card: resolveCard(c, s.table, s.koz) }], s.koz).seat === 0,
      );
      if ((fireTrial || mode === 'rescue' || mode === 'shadow') && rescueCard(r)) {
        rescue(r);
        rescues++;
      }
      const available =
        (fireTrial || mode === 'counter' || mode === 'rescue' || mode === 'shadow') && canCounter(r);
      const copy = ['shadow', 'fire-shadow', 'fire-exit'].includes(mode) && shadow(r);
      forced += Number(cards.length === 1 && !available && !copy);
      turns++;
      if (available && !win) {
        const take = s.side.id;
        counter(r, cards[0].id);
        play(r, [take]);
        counters++;
      } else if (copy && !win && s.table.length) {
        if (play(r, [cards[0].id], false, true).burn) burns++;
        copies++;
      } else {
        const card = s.table.length ? win : cards.find((c) => c.rank === 14);
        play(r, [(card ?? cards[0]).id]);
      }
    }
    made += Number(r.bid > 0 && s.taken[0] >= r.bid);
    cleared += Number(s.status === 'won');
    stops += Number(stopped(s));
  }
  console.log(mode, { count, cleared, stops, forced, turns, counters, rescues, copies, burns, exits, made });
}
