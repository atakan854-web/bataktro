// A balance check, not a player review. Both policies see the same starting deals.
// Trade changes one decision at a full shop. It is not a best-play estimate.
import { simulate } from './simulate.js';
import { jokers } from '../src/core/jokers.js';

const count = Number(process.argv[2] || 1000);
if (!Number.isSafeInteger(count) || count < 1) throw Error('Provide a positive number of deals.');
const rows = [];
for (const id of [null, ...Object.keys(jokers)]) {
  const changes = id ? [{ kind: 'joker', id }] : [];
  for (const trade of id ? [false, true] : [false]) {
    const wins = [];
    let first = 0,
      second = 0;
    for (let i = 0; i < count; i++) {
      const r = simulate('KOZ' + i, changes, [], 'classic', 1, [], trade);
      if (r.cleared >= 3) first++;
      if (r.cleared >= 6) second++;
      if (r.cleared === 18) wins.push(r.money);
    }
    wins.sort((a, b) => a - b);
    rows.push({
      start: id ? jokers[id][0] : 'Empty',
      trade,
      deals: count,
      first,
      second,
      wins: wins.length,
      medianPurse: wins.length
        ? (wins[Math.floor((wins.length - 1) / 2)] + wins[Math.floor(wins.length / 2)]) / 2
        : null,
    });
  }
}
console.table(rows);
