// @ts-check
import { hasSuit, rankLabel, sortCards } from '../core/cards.js';
import { swapPlan } from '../core/swap.js';
import { card, esc, suitNames } from './common.js';

export function swapView(s, selected) {
  const { take, give, kept, ids } = swapPlan(s, selected);
  const gap = Math.abs(take - give);
  const action = take > give ? 'Give' : 'Take';
  const prompt = gap ? action + ' ' + gap + ' more' : take ? 'Swap ' + take : 'Keep hand';
  const hint = gap
    ? prompt + (take > give ? ' from your hand.' : ' from the table.')
    : take ? 'Tap a marked card to undo.' : 'Take and give the same number.';
  function row(fresh) {
    const cards = fresh ? s.cache : sortCards(s.hand, 'suit');
    return cards.map((c, i) => {
      const on = selected.includes(c.id);
      const full = !on && !fresh && give === 4;
      const name = c.mirror ? 'Mirror Joker' : rankLabel(c.rank) + ' of ' + suitNames[c.suit];
      const style = on ? (fresh ? 'take' : 'cut') : s.koz && hasSuit(c, s.koz) ? 'favored' : '';
      return `<button class="bare bury-card ${style}" data-go="buryCard:${esc(c.id)}" aria-pressed="${on}" aria-label="${fresh ? 'Take' : 'Give'} ${name}" style="--i:${i}" ${full ? 'disabled' : ''}>${card(c)}</button>`;
    }).join('');
  }
  return { take, give, kept, ids, prompt, hint, row };
}
