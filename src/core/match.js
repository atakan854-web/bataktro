// @ts-check
import { build, check, colors } from './destem.js';
import { SUITS, hasSuit } from './cards.js';
import { createRound, discardCards, playCards } from './round.js';
import { effects } from './jokers.js';

export function createMatch(seed) {
  return { seed, phase: 'lobby', players: [], deal: 0, trick: 0, koz: null, contract: -1, reveal: [], winner: -1 };
}
export function join(m, { name, color, changes }) {
  check(m.phase === 'lobby' && m.players.length < 6, 'Masa dolu veya maç başladı.');
  check(
    typeof name === 'string' && name.trim() && name.length <= 18 && colors.includes(color),
    'Geçersiz oyuncu.',
  );
  const { cards, held, budget } = build(changes);
  let label = name;
  for (let n = 2; m.players.some((p) => p.name === label); n++) label = name + ' ' + n;
  m.players.push({
    name: label,
    color,
    cards,
    held,
    budget,
    points: 0,
    history: [],
    taken: 0,
    bid: 0,
    locked: null,
    delta: 0,
  });
}
function deal(m) {
  m.phase = 'bid';
  m.deal++;
  m.trick = 1;
  m.contract = -1;
  m.koz = null;
  m.reveal = [];
  m.players.forEach((p, i) => {
    p.round = createRound({ deck: p.cards, seed: m.seed + '-' + m.deal + '-' + i, target: Infinity, hands: 5 });
    p.bid = p.taken = p.delta = 0;
    p.locked = null;
  });
}
export function settlement(p, contract) {
  const hit = p.taken >= p.bid;
  const base = hit ? 10 * p.bid * (p.held.includes('ihale') ? 2 : 1) + p.taken - p.bid : -10 * p.bid;
  return base * (contract ? 2 : 1);
}
// Only the owner sees this until every player has committed.
function lockedPlay(p) {
  const cards = p.locked.map((id) => p.round.hand.find((c) => c.id === id));
  const { result, state } = playCards(p.round, p.locked, { jokers: effects(p.held, p.round) });
  return { shown: { cards, result }, state };
}
function resolve(m) {
  m.phase = 'reveal';
  m.reveal = m.players.map((p) => {
    const { shown, state } = lockedPlay(p);
    p.round = state;
    return shown;
  });
  const scores = m.reveal.map((r) => r.result.score);
  m.winner = scores.indexOf(Math.max(...scores));
  m.players[m.winner].taken++;
  if (m.trick === 5) {
    m.players.forEach((p, i) => {
      p.delta = settlement(p, i === m.contract);
      p.points += p.delta;
      p.history.push(p.delta);
    });
  }
}
export function action(m, seat, { type, value = null }) {
  const p = m.players[seat],
    all = m.players;
  check(p);
  if (type === 'start') {
    check(!seat && m.phase === 'lobby' && all.length >= 2);
    return deal(m);
  }
  if (type === 'next') {
    check(!seat && m.phase === 'reveal');
    if (m.trick === 5) {
      if (m.deal === 3) m.phase = 'end';
      else deal(m);
    } else {
      m.phase = 'play';
      m.trick++;
      m.reveal = [];
      all.forEach((x) => (x.locked = null));
    }
    return;
  }
  if (type === 'bid') {
    check(m.phase === 'bid' && !p.bid && [1, 2, 3, 4, 5].includes(value));
    p.bid = value;
    if (all.every((x) => x.bid)) {
      const bids = all.map((x) => x.bid);
      m.contract = bids.indexOf(Math.max(...bids));
      m.phase = 'koz';
    }
    return;
  }
  if (type === 'koz') {
    check(m.phase === 'koz' && seat === m.contract && SUITS.includes(value));
    m.koz = value;
    all.forEach((x) => (x.round.koz = value));
    m.phase = 'play';
    return;
  }
  check(m.phase === 'play' && !p.locked && Array.isArray(value));
  // Reserve at least one card per remaining trick, even with a 40-card deck.
  check(
    p.round.hand.length + p.round.drawPile.length - value.length >= p.round.handsLeft - Number(type === 'lock'),
    'Sonraki lövelere kart bırak.',
  );
  if (type === 'discard') p.round = discardCards(p.round, value).state;
  else {
    check(
      type === 'lock' &&
        value.length >= 1 &&
        value.length <= 5 &&
        new Set(value).size === value.length &&
        value.every((id) => p.round.hand.some((c) => c.id === id)),
    );
    p.locked = value;
    if (all.every((x) => x.locked)) resolve(m);
  }
}
export function viewFor(m, seat) {
  const { phase, deal, trick, koz, contract, reveal, winner } = m;
  const me = m.players[seat];
  return {
    seat,
    phase,
    deal,
    trick,
    koz,
    contract,
    reveal,
    winner,
    players: m.players.map((p, i) => ({
      name: p.name,
      color: p.color,
      held: p.held,
      budget: p.budget,
      points: p.points,
      history: [...p.history],
      taken: p.taken,
      delta: p.delta,
      bid: phase === 'bid' && seat !== i ? null : p.bid,
      ready: phase === 'bid' ? !!p.bid : !!p.locked,
    })),
    mine: phase === 'play' && me.locked ? lockedPlay(me).shown : null,
    hand: me.round?.hand,
    left: me.round?.discardsLeft,
    used: me.round?.discardsUsed,
  };
}

export function auto(m, i) {
  const p = m.players[i];
  if (m.phase === 'bid' && !p.bid) {
    const hand = p.round.hand;
    const pairs = hand.length - new Set(hand.map((c) => c.rank)).size;
    const suited = Math.max(...SUITS.map((s) => hand.filter((c) => hasSuit(c, s)).length));
    // A big table leaves fewer tricks per person. Do not inspect opponents' cards or bids.
    const strong = pairs >= 2 || suited >= 5;
    const bid = m.players.length <= 3 ? (strong ? 3 : 2) : strong || suited === 4 ? 2 : 1;
    action(m, i, { type: 'bid', value: bid });
  }
  if (m.phase === 'koz' && m.contract === i) {
    const count = (s) => p.round.hand.filter((c) => hasSuit(c, s)).length;
    action(m, i, { type: 'koz', value: [...SUITS].sort((a, b) => count(b) - count(a))[0] });
  }
  if (m.phase === 'play' && !p.locked) {
    const { hand } = p.round;
    let best = 0,
      ids = [];
    const jokers = effects(p.held, p.round);
    for (let n = 1; n < 2 ** hand.length; n++) {
      const pick = hand.filter((_, k) => n & (1 << k)).map((c) => c.id);
      if (pick.length > 5) continue;
      const { result } = playCards(p.round, pick, { jokers });
      if (result.score > best) {
        best = result.score;
        ids = pick;
      }
    }
    action(m, i, { type: 'lock', value: ids });
  }
}
