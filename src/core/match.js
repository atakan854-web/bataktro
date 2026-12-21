// @ts-check
import { bonuses, cap, loadout } from './pvp.js';
import { check, colors } from './destem.js';
import { SUITS, hasSuit, mirrorCard } from './cards.js';
import { createRng } from './rng.js';
import { chooseBot, leader, legalCards, resolveCard } from './trick.js';

export function createMatch(seed) {
  return {
    seed,
    phase: 'lobby',
    players: [],
    deal: 0,
    trick: 0,
    koz: null,
    contract: -1,
    table: [],
    turn: -1,
    winner: -1,
    triggers: [],
  };
}
export function join(m, { name, color, changes }) {
  check(m.phase === 'lobby' && m.players.length < 6, 'The room is full or the game has already started.');
  check(
    typeof name === 'string' && name.trim() && name.length <= 18 && colors.includes(color),
    'Choose a name and a player color.',
  );
  const { cards, held, budget, used } = loadout(changes);
  let label = name;
  for (let n = 2; m.players.some((p) => p.name === label); n++) label = name + ' ' + n;
  m.players.push({
    name: label,
    color,
    cards,
    held,
    budget,
    used,
    points: 0,
    history: [],
    taken: 0,
    bid: null,
    hand: [],
    cache: [],
    delta: 0,
    edge: 0,
    edgeHistory: [],
    fired: [],
    wonSuits: [],
    previous: -1,
  });
}
function deal(m) {
  m.phase = 'bid';
  m.deal++;
  m.trick = 1;
  m.contract = -1;
  m.koz = null;
  m.table = [];
  m.turn = m.winner = -1;
  // One shared slot, independent of deck upgrades. The cache has no owner yet.
  const dealt = m.players.length * 5;
  const slot = createRng(m.seed + ':mirror:' + m.deal).int(dealt + 4);
  m.cacheMirror = slot - dealt;
  m.players.forEach((p, i) => {
    const deck = createRng(m.seed + '-' + m.deal + '-' + i).shuffle(p.cards);
    p.hand = deck.slice(0, 5);
    p.cache = deck.slice(5, 9);
    if (i === Math.floor(slot / 5)) p.hand[slot % 5] = mirrorCard();
    p.edge = 0;
    p.previous = -1;
    p.fired = [];
    p.wonSuits = [];
    p.bid = null;
    p.taken = p.delta = 0;
  });
}
export function rematch(m) {
  check(m.phase === 'end');
  m.seed += ':again';
  m.deal = 0;
  for (const p of m.players) {
    p.points = 0;
    p.history = [];
    p.edgeHistory = [];
  }
  deal(m);
}
export function settlement(p, contract) {
  const bonus = Math.min(cap, p.edge ?? 0);
  if (!contract) return p.taken * 10 + bonus;
  if (p.taken < p.bid) return -20 * p.bid;
  return 20 * p.bid + 2 * (p.taken - p.bid) + bonus;
}
function resolve(m) {
  m.phase = 'reveal';
  m.winner = leader(m.table, m.koz).seat;
  m.turn = -1;
  const won = m.players[m.winner];
  won.taken++;
  m.triggers = bonuses(won, m, m.table.find((t) => t.seat === m.winner).card);
  if (m.trick === 5) {
    m.players.forEach((p, i) => {
      p.delta = settlement(p, i === m.contract);
      p.points += p.delta;
      p.history.push(p.delta);
      p.edgeHistory.push(p.delta < 0 ? 0 : p.edge);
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
      m.table = [];
      m.turn = m.winner;
      m.winner = -1;
    }
    return;
  }
  if (type === 'bid') {
    check(m.phase === 'bid' && p.bid === null && [0, 1, 2, 3, 4, 5].includes(value));
    p.bid = value;
    if (all.every((x) => x.bid !== null)) {
      const highest = Math.max(...all.map((x) => x.bid));
      m.contract = highest ? all.findIndex((x) => x.bid === highest) : -1;
      // An all-pass opener picks trump and leads without taking on a bid.
      m.turn = m.contract < 0 ? (m.deal - 1) % all.length : m.contract;
      m.phase = m.contract < 0 ? 'koz' : 'cache';
      all.forEach((player, i) => {
        if (i !== m.contract) player.cache = [];
        else if (m.cacheMirror >= 0) player.cache[m.cacheMirror] = mirrorCard();
      });
    }
    return;
  }
  if (type === 'bury') {
    check(m.phase === 'cache' && seat === m.contract, 'Only the lead bidder can bury cards.');
    const pool = [...p.hand, ...p.cache];
    check(
      Array.isArray(value) &&
        value.length === 4 &&
        new Set(value).size === 4 &&
        value.every((id) => pool.some((c) => c.id === id)),
      'Choose four different cards to bury.',
    );
    p.hand = pool.filter((c) => !value.includes(c.id));
    p.cache = [];
    m.phase = 'koz';
    return;
  }
  if (type === 'koz') {
    check(m.phase === 'koz' && seat === m.turn && SUITS.includes(value));
    m.koz = value;
    m.phase = 'play';
    return;
  }
  check(type === 'play' && m.phase === 'play' && seat === m.turn, 'Wait for your turn.');
  const card = legalCards(p.hand, m.table, m.koz).find((c) => c.id === value);
  check(card, 'You can’t play that card. Choose a highlighted card.');
  p.hand = p.hand.filter((c) => c !== card);
  m.table.push({ seat, card: resolveCard(card, m.table, m.koz) });
  if (m.table.length === all.length) resolve(m);
  else m.turn = (seat + 1) % all.length;
}
export function viewFor(m, seat) {
  const { phase, deal, trick, koz, contract, table, turn, winner } = m;
  const me = m.players[seat];
  return {
    seat,
    phase,
    deal,
    trick,
    koz,
    contract,
    table: [...table],
    turn,
    winner,
    triggers: phase === 'reveal' ? [...m.triggers] : [],
    players: m.players.map((p, i) => ({
      name: p.name,
      color: p.color,
      held: p.held,
      edge: p.edge,
      edgeHistory: [...p.edgeHistory],
      fired: [...p.fired],
      budget: p.budget,
      used: p.used,
      points: p.points,
      history: [...p.history],
      taken: p.taken,
      delta: p.delta,
      bid: phase === 'bid' && seat !== i ? null : p.bid,
      ready: p.bid !== null,
    })),
    hand: me.hand,
    ...(phase === 'cache' && contract === seat ? { cache: me.cache } : {}),
  };
}

// A bot sees its own hand and the cards already played, never private bids or other hands.
function strongestFive(cards) {
  // Compare a five-card hand for each possible trump suit. Aces outside
  // trump are worth keeping over the lowest trumps.
  return SUITS.map((suit) => {
    const strength = (c) =>
      c.mirror ? 30 : c.rank + (hasSuit(c, suit) ? 10 : c.rank === 14 ? 4 : 0) + (c.enhancement ? 0.5 : 0);
    const kept = [...cards].sort((a, b) => strength(b) - strength(a)).slice(0, 5);
    return { suit, kept, total: kept.reduce((n, c) => n + strength(c), 0) };
  }).reduce((a, b) => (b.total > a.total ? b : a));
}
export function auto(m, i) {
  const p = m.players[i];
  if (m.phase === 'bid' && p.bid === null) {
    const high = p.hand.filter((c) => c.mirror || c.rank >= 13).length;
    const long = SUITS.some((s) => p.hand.filter((c) => hasSuit(c, s)).length >= 3);
    const weak = !high && !long && !p.hand.some((c) => c.rank === 12);
    const value = weak
      ? 0
      : Math.min(4, (m.players.length <= 3 ? 2 : 1) + Math.floor(high / 2) + Number(long));
    action(m, i, { type: 'bid', value });
  } else if (m.phase === 'cache' && m.turn === i) {
    const pool = [...p.hand, ...p.cache];
    const { kept } = strongestFive(pool);
    action(m, i, { type: 'bury', value: pool.filter((c) => !kept.includes(c)).map((c) => c.id) });
  } else if (m.phase === 'koz' && m.turn === i) {
    const { suit: best } = strongestFive(p.hand);
    action(m, i, { type: 'koz', value: best });
  } else if (m.phase === 'play' && m.turn === i) {
    const lastSeat = m.table.length === m.players.length - 1;
    const card = chooseBot(p.hand, m.table, m.koz, i, m.contract, lastSeat);
    action(m, i, { type: 'play', value: card.id });
  }
}
