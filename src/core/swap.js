// @ts-check
import { check } from './destem.js';

// A marked hand card leaves. A marked table card comes in. The other table
// cards stay face down, so the final discard pile always contains four.
export function swapPlan({ hand, cache }, selected) {
  const marked = (c) => selected.includes(c.id);
  const take = cache.filter(marked);
  const give = hand.filter(marked);
  const kept = [...hand.filter((c) => !marked(c)), ...take];
  const balanced = take.length === give.length && take.length + give.length === selected.length;
  const ids = balanced ? [...give, ...cache.filter((c) => !marked(c))].map((c) => c.id) : null;
  return { take: take.length, give: give.length, kept, ids };
}

export function swapsForDiscard({ hand, cache }, discarded) {
  const marked = (c) => discarded.includes(c.id);
  return [...hand.filter(marked), ...cache.filter((c) => !marked(c))].map((c) => c.id);
}

// Preserve confirmed choices in older saves. Partial selections only specify
// cards to discard, so leave the incoming cards for the player to choose.
export function swapSelection(s) {
  if (s.swapIds) return s.swapIds;
  const old = s.buryIds || [];
  if (old.length === 4) return swapsForDiscard(s, old);
  return s.hand.filter((c) => old.includes(c.id)).map((c) => c.id);
}

export function toggleSwap(s, selected, id) {
  if (selected.includes(id)) return selected.filter((x) => x !== id);
  const group = s.cache.some((c) => c.id === id) ? s.cache : s.hand;
  check(group.some((c) => c.id === id), 'Select a card on the table or in your hand.');
  check(group.filter((c) => selected.includes(c.id)).length < 4, 'You can swap up to four cards.');
  return [...selected, id];
}
