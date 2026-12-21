// @ts-check
import { createRng } from './rng.js';
import { ENHANCEMENTS, SUITS } from './cards.js';
import { HANDS } from './evaluate.js';
import { jokers, price, effects } from './jokers.js';
import { apply, build, check } from './destem.js';
import { createRound, playCards, discardCards } from './round.js';

const targets = [300, 800, 1600, 3000, 5200, 8000];
export const stages = ['Açılış', 'Büyük oyun', 'Usta masası'];
export const bosses = {
  sessiz: ['Sessiz masa', 'Kart değiştiremezsin.'],
  zor: ['Zorunlu ihale', 'En fazla iki el için teklif ver.'],
  agir: ['Ağır masa', 'Hedef %50 daha yüksek. Bir el fazladan oynarsın.'],
};
export const bids = ['Pas', '1 el', '2 el', '3 el'];
export const bonus = [0, 7, 4, 2],
  penalty = [0, 3, 2, 1];
export const services = { boost: 'Güçlendir', copy: 'Kopyala', remove: 'Çıkar', suit: 'Simgeyi değiştir' };

export function newRun(seed, changes, dev = false) {
  const run = {
    seed,
    changes: [...changes],
    initial: [...changes],
    dev,
    step: 0,
    cleared: 0,
    money: 4,
    levels: {},
    picked: [],
    offers: [],
    refresh: 0,
    order: createRng(seed).shuffle(Object.keys(bosses)),
    phase: '',
    round: null,
    bid: 0,
    boss: '',
    reward: null,
    lastHand: null,
    purchased: [],
  };
  prepare(run);
  return run;
}
export function deckOf(run) {
  const deck = build(run.changes, false);
  if (run.dev) {
    const cards = createRng(run.seed + ':dev').shuffle(deck.cards);
    cards
      .slice(0, 16)
      .forEach(
        (c, i) =>
          (c.enhancement ??= /** @type {import('./cards.js').Enhancement[]} */ (Object.keys(ENHANCEMENTS))[i % 4]),
      );
  }
  return deck;
}
function prepare(r) {
  const ante = Math.floor(r.step / 3),
    phase = r.step % 3;
  r.boss = phase === 2 ? r.order[ante % 3] : '';
  const heavy = r.boss === 'agir';
  r.round = createRound({
    seed: r.seed + ':' + r.step,
    deck: deckOf(r).cards,
    target: targets[ante] * (heavy ? 3 : [1, 1.5, 2][phase]),
    hands: heavy ? 5 : 4,
    discards: r.boss === 'sessiz' ? 0 : 3,
  });
  r.lastHand = null;
  r.phase = 'bid';
}
export function bid(r, n) {
  check(r.phase === 'bid' && [0, 1, 2, 3].includes(n) && (r.boss !== 'zor' || [1, 2].includes(n)));
  r.bid = n;
  r.phase = 'play';
}

export function play(r, ids, discard = false) {
  check(r.phase === 'play');
  if (discard) {
    r.round = discardCards(r.round, ids).state;
    return;
  }
  const { held } = deckOf(r);
  const { state, result } = playCards(r.round, ids, { jokers: effects(held, r.round), handLevels: r.levels });
  r.lastHand = { name: result.handName, score: result.score, cards: state.usedPile.slice(-ids.length) };
  r.round = state;
  if (state.status === 'lost') r.phase = 'bank';
  if (state.status === 'won') {
    const wager = state.handsPlayed <= r.bid ? bonus[r.bid] * (held.includes('ihale') ? 2 : 1) : -penalty[r.bid];
    const interest = Math.min(5, Math.floor(r.money / 5));
    const total = 3 + (r.step % 3) + state.handsLeft + interest + wager;
    r.reward = { wager, interest, total };
    r.money += total;
    r.cleared++;
    r.phase = r.cleared === 18 ? 'bank' : 'shop';
    r.refresh = 0;
    if (r.phase === 'shop') dealShop(r);
  }
  return result;
}
export function nextRound(r) {
  check(r.phase === 'shop');
  r.step++;
  prepare(r);
}

function dealShop(r) {
  const rng = createRng([r.seed, r.step, 'shop', r.refresh].join(':'));
  const { held } = deckOf(r);
  const ids = rng.shuffle(Object.keys(jokers).filter((id) => !held.includes(id)));
  const kind = rng.pick(Object.keys(services));
  const hand = rng.pick(Object.keys(HANDS));
  r.purchased = [];
  r.offers = [
    ...ids.slice(0, 2).map((id) => ({ kind: 'joker', id, price: price(id) })),
    { kind: 'level', id: hand, price: 3 },
    { kind, price: { remove: 4, copy: 6, suit: 4, boost: 5 }[kind] },
  ];
}
export function reroll(r) {
  check(r.phase === 'shop' && r.money >= 5 + r.refresh);
  r.money -= 5 + r.refresh++;
  dealShop(r);
}
export function sell(r, id) {
  check(r.phase === 'shop' && deckOf(r).held.includes(id));
  r.changes = r.changes.filter((c) => c.kind !== 'joker' || c.id !== id);
  r.money += Math.floor(price(id) / 2);
}
export function buy(r, i, id = '', value = '') {
  const o = r.offers[i];
  check(r.phase === 'shop' && o && r.money >= o.price);
  const { cards } = deckOf(r);
  let changes = r.changes;
  if (o.kind === 'level') {
    r.levels[o.id] = (r.levels[o.id] ?? 1) + 1;
  } else if (o.kind === 'joker') {
    changes = apply(changes, { kind: 'joker', id: o.id });
  } else {
    const card = cards.find((c) => c.id === id);
    check(card);
    if (o.kind === 'copy') {
      const root = id.split('#')[0];
      let n = 1;
      while ([...r.initial, ...changes].some((c) => c.id === root + '#' + n)) n++;
      const copy = root + '#' + n;
      changes = apply(changes, { kind: 'copy', id: copy });
      if (card.suit !== root[0]) changes = apply(changes, { kind: 'suit', id: copy, value: card.suit });
      if (card.enhancement) changes = apply(changes, { kind: 'boost', id: copy, value: card.enhancement });
    } else {
      if (o.kind === 'boost')
        check(value !== card.enhancement && Object.hasOwn(ENHANCEMENTS, value), 'Başka bir güç seç');
      if (o.kind === 'suit') check(value !== card.suit && SUITS.some((s) => s === value), 'Başka bir simge seç');
      changes = apply(changes, { kind: o.kind, id, value });
    }
  }
  build(changes, false);
  r.changes = changes;
  r.money -= o.price;
  r.purchased ??= [];
  r.purchased[i] = { ...o, cardId: id, value };
  r.offers[i] = null;
}

export const picks = (r) => 1 + Math.floor(r.cleared / 6) + Number(r.cleared === 18) - r.picked.length;
export function options(r) {
  const same = (a, b) => a.id === b.id && a.kind === b.kind;
  const out = r.changes.filter((c) => !r.initial.some((x) => same(c, x) && x.value === c.value));
  for (const c of r.initial) {
    if (c.kind === 'copy' && !r.changes.some((x) => same(x, c))) out.push({ kind: 'drop', id: c.id });
    if (c.kind === 'suit' && !r.changes.some((x) => same(x, c)) && deckOf(r).cards.some((x) => x.id === c.id))
      out.push({ ...c, value: c.id[0] });
  }
  return out.filter((c) => !r.picked.some((x) => same(x, c)));
}
export function bank(r, profile, index) {
  const c = options(r)[index];
  check(r.phase === 'bank' && picks(r) > 0 && c);
  const before = profile.changes.filter((x) => affected(c, x));
  const next = apply(profile.changes, c);
  build(next);
  profile.changes = next;
  r.picked.push({ ...c, previous: before });
}

// Store only the edits displaced by each pick. Undoing one pick must preserve
// unrelated permanent edits and picks, including changes made after a reload.
function affected(pick, change) {
  return pick.id === change.id && (['drop', 'remove', 'copy'].includes(pick.kind) || pick.kind === change.kind);
}

export function unbank(run, profile, index) {
  const pick = run.picked[index];
  check(run.phase === 'bank' && pick);
  const previous = pick.previous ?? run.initial.filter((c) => affected(pick, c));
  const next = [...profile.changes.filter((c) => !affected(pick, c)), ...previous];
  build(next);
  profile.changes = next;
  run.picked = run.picked.filter((c) => !affected(pick, c));
}
