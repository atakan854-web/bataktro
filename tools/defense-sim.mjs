// Same 500 deals for each decision. This policy uses public cards and never peeks at opposing hands.
import { newRun, play, bid, canCounter, counter, stopped } from '../src/core/run.js';
import { planHand, bury } from '../src/core/auction.js';
import { leader, legalCards, suitOf, resolveCard } from '../src/core/trick.js';
const count = Number(process.argv[2] || 500);
for (const mode of ['pass', 'counter', 'bid']) {
  let cleared = 0,
    stops = 0,
    forced = 0,
    counters = 0,
    turns = 0,
    made = 0;
  for (let i = 0; i < count; i++) {
    const r = newRun('KOZ' + i, []),
      s = r.round;
    bid(r, mode === 'bid' ? s.rival.bid + 1 : 0);
    if (r.phase === 'cache') {
      const { ids, koz } = planHand([...s.hand, ...s.cache]);
      bury(r, ids, koz);
    }
    while (r.phase === 'play') {
      const cost = (c) => c.rank + (suitOf(c, s.koz) === s.koz ? 16 : 0);
      const cards = [...legalCards(s.hand, s.table, s.koz)].sort((a, b) => cost(a) - cost(b));
      const win = cards.find(
        (c) => leader([...s.table, { seat: 0, card: resolveCard(c, s.table, s.koz) }], s.koz).seat === 0,
      );
      const available = mode === 'counter' && canCounter(r);
      forced += Number(cards.length === 1 && !available);
      turns++;
      if (available && !win) {
        const take = s.side.id;
        counter(r, cards[0].id);
        play(r, [take]);
        counters++;
      } else {
        const card = s.table.length ? win : cards.find((c) => c.rank === 14);
        play(r, [(card ?? cards[0]).id]);
      }
    }
    made += Number(r.bid > 0 && s.taken[0] >= r.bid);
    cleared += Number(s.status === 'won');
    stops += Number(stopped(s));
  }
  console.log(mode, { count, cleared, stops, forced, turns, counters, made });
}
