// @ts-check
import { bonuses, cap, loadout } from './pvp.js';
import { check, colors } from './destem.js';
import { SUITS, hasSuit } from './cards.js';
import { createRng } from './rng.js';
import { chooseBot, leader, legalCards } from './trick.js';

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
    bid: 0,
    hand: [],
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
  m.players.forEach((p, i) => {
    p.hand = createRng(m.seed + '-' + m.deal + '-' + i)
      .shuffle(p.cards)
      .slice(0, 5);
    p.edge = 0;
    p.previous = -1;
    p.fired = [];
    p.wonSuits = [];
    p.bid = p.taken = p.delta = 0;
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
  const hit = p.taken >= p.bid;
  const base = hit ? 10 * p.bid + p.taken - p.bid : -10 * p.bid;
  return base * (contract ? 2 : 1) + (hit ? Math.min(cap, p.edge ?? 0) : 0);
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
      p.edgeHistory.push(p.taken >= p.bid ? p.edge : 0);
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
    m.turn = seat;
    m.phase = 'play';
    return;
  }
  check(type === 'play' && m.phase === 'play' && seat === m.turn, 'Wait for your turn.');
  const card = legalCards(p.hand, m.table, m.koz).find((c) => c.id === value);
  check(card, 'You can’t play that card. Choose a highlighted card.');
  p.hand = p.hand.filter((c) => c !== card);
  m.table.push({ seat, card });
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
      ready: !!p.bid,
    })),
    hand: me.hand,
  };
}

// A bot sees its own hand and the cards already played, never private bids or other hands.
function suitStrength(hand, suit) {
  return hand.filter((c) => hasSuit(c, suit)).reduce((sum, c) => sum + 1 + c.rank / 20, 0);
}
export function auto(m, i) {
  const p = m.players[i];
  if (m.phase === 'bid' && !p.bid) {
    const high = p.hand.filter((c) => c.rank >= 13).length;
    const long = SUITS.some((s) => p.hand.filter((c) => hasSuit(c, s)).length >= 3);
    const value = Math.min(4, (m.players.length <= 3 ? 2 : 1) + Math.floor(high / 2) + Number(long));
    action(m, i, { type: 'bid', value });
  } else if (m.phase === 'koz' && m.contract === i) {
    const best = [...SUITS].sort((a, b) => suitStrength(p.hand, b) - suitStrength(p.hand, a))[0];
    action(m, i, { type: 'koz', value: best });
  } else if (m.phase === 'play' && m.turn === i) {
    action(m, i, { type: 'play', value: chooseBot(p.hand, m.table, m.koz, i).id });
  }
}
