// @ts-check
import { circuit, bossStep, orderFrom, opener, freeze } from './blinds.js';
import {
  beginFlight,
  finalCall,
  flightTarget,
  flightDeal,
  flightEffects,
  resolveFlight,
  bossReady,
  ployReply,
  crews,
  wardens,
  limit,
  setRoute,
} from './flight.js';
export const capacity = (r) => (r.flight ? 4 : 5);
import { canEscape, startEscape, judge, shadow, shadowCost, perfect } from './escape.js';
import { caught, hasSkill, announce, guard, capture, lockedLoss } from './rivalry.js';
import { markRelic, grantRelic } from './fables.js';
import { firePay, dawnDuel, safeNames, tactic, tell } from './voyage.js';
import { createRng } from './rng.js';
import { ENHANCEMENTS, SUITS } from './cards.js';
import { jokers, price, effects } from './jokers.js';
import { canEquip, apply, build, check } from './destem.js';
import { createRound } from './round.js';
import { scoreHand } from './scoring.js';
import { mirrorSlot, layCache, takeBid, tableOffer, finishTableDeal } from './auction.js';
import { leader, chooseBot, signature, legalCards, suitOf, resolveCard } from './trick.js';

export const traits = {
  rime: ['Rime', 'Win after a loss to double the score of that trick.'],
  bram: ['Bram', 'Once per deal, paint a past rival card onto the Sidecard. Score it on this trick for ×2.'],
  skiff: [
    'Skiff',
    'Once per deal when you lead, change trump for the rest of the deal. Win that trick for ×2.',
  ],
  tray: ['Moon Dust', 'Get 20 extra chips for each trick you win.'],
  tea: ['Pulse', 'Score ×1.25 on every trick you win.'],
  cut: ['Trump Drive', 'Score ×1.5 when you win with a trump.'],
  link: ['Satellite', 'Score ×1.6 when the Sidecard scores.'],
  chase: ['Pursuit', 'Score ×1.65 when you win a trick a rival started.'],
};
export const names = safeNames;
export const stages = ['Small Blind', 'Big Blind', 'Boss Blind'];
export const targets = [160, 1250, 4950, 9000, 16750, 30000];
export const bosses = {
  ...wardens,
  sessiz: ['Blackout', 'One swap. Score with the Sidecard to refill it.'],
  zor: ['The Pact', 'Make your bid or stop the rival bidder.'],
  sabir: ['Slow Burn', 'The first two tricks score half points. The next six score ×1.5.'],
  yanci: ['Twin Suns', 'Double your score when the Sidecard scores.'],
  final: ['Supernova', 'Win with a trump to score ×1.5.'],
  agir: ['Gravity', 'Target +25%. Trump wins score half, others double.'],
};
export const bids = ['Pass', '1 trick', ...Array.from({ length: 7 }, (_, i) => i + 2 + ' tricks')];
export const bonus = [0, 1, 3, 6, 9, 13, 18, 24, 32],
  penalty = [0, 1, 2, 3, 4, 5, 6, 7, 8];
export const stopBonus = 3;
// Each rival estimates a contract from their own cards. The human gets the last raise.
// Luna rounds down. Max and Kai risk rounding up on a strong hand.
function offer(hand, seat) {
  const choices = SUITS.map((koz) => {
    const trumps = hand.filter((c) => !c.mirror && suitOf(c, koz) === koz);
    const aces = hand.filter((c) => !c.mirror && c.rank === 14 && suitOf(c, koz) !== koz).length;
    const strength =
      trumps.length * 0.52 +
      trumps.filter((c) => c.rank >= 12).length * 0.48 +
      aces * 0.6 +
      0.65 +
      Number(hand.some((c) => c.mirror)) * 0.8;
    return {
      seat,
      koz,
      strength,
      bid: Math.max(1, Math.min(5, Math.floor(strength + (seat === 2 ? 0 : 0.5)))),
    };
  });
  return choices.sort((a, b) => b.strength - a.strength)[0];
}
export function challenge(s) {
  return s.others
    .map((hand, i) => offer(hand, i + 1))
    .sort((a, b) => b.bid - a.bid || b.strength - a.strength)[0];
}
export const defend = (s) => s.contract > 0;
export const stopped = (s) => defend(s) && s.taken[s.contract] + s.handsLeft < s.promise;
export const defensePay = (s) => s.taken[0] + (stopped(s) ? stopBonus : 0);

export const services = { boost: 'Enhance', copy: 'Copy', remove: 'Remove', suit: 'Change suit' };
function baseTarget(r, step) {
  const tier = r.tier >= 8 ? 1.5 : r.tier >= 2 ? 1.15 : 1;
  const gravity = bossAt(r, step) === 'agir' ? 1.25 : 1;
  if (step >= 18) return Math.round(70000 * 1.24 ** (step - 18) * tier * gravity);
  // The first shop and the first boss both unlock new sources of score.
  const factor = step === 2 ? 3.2 : step === 4 ? 2.4 : step === 5 ? 4 : [1, 1.5, 2][step % 3];
  return Math.round(tier * targets[Math.floor(step / 3)] * factor * gravity);
}
export const targetAt = (r, step = r.step, flare = r.flareAt === step) =>
  r.flight
    ? flightTarget(r, step, step === r.showdown?.step)
    : step === r.showdown?.step
      ? r.showdown.target
      : Math.round(baseTarget(r, step) * (step === r.huntAt ? 1.5 : flare ? 1.2 : 1));
export function huntOffer(r) {
  const step = r.step + 1;
  if (
    step < 4 ||
    step >= 17 ||
    step % 3 !== 1 ||
    r.endless ||
    !(r.lastCup === Math.floor(step / 3) || r.trophies >= 2)
  )
    return null;
  return { cost: 12, target: Math.round(baseTarget(r, step) * 1.5) };
}
export function challengeOffer(r) {
  const step = r.step + 1;
  if (
    step < 3 ||
    step >= 17 ||
    step % 3 === 2 ||
    r.endless ||
    (r.trophies || 0) >= 2 ||
    r.lastCup === Math.floor(step / 3)
  )
    return null;
  const preview = { ...r, step, showdown: null, flareAt: null };
  prepare(preview);
  const peak = Math.max(...r.round.history.map((t) => t.score || 0), 0);
  return {
    step,
    seat: preview.round.rival.seat,
    binding: true,
    target: Math.max(baseTarget(r, step) * 3, Math.min(peak, baseTarget(r, step) * 5)),
  };
}
export const inDuel = (r) => r.showdown?.step === r.step && !!r.showdown;
// Already accepted Showdowns keep the rules that were offered.
export const mustBid = (r) =>
  (circuit(r) && !!r.boss) || binding(r) || r.boss === 'zor' || (inDuel(r) && !!r.showdown.binding);
export const bossAt = (r, step = r.step) =>
  bossStep(r, step) ? r.order[Math.floor(step / 3) % r.order.length] : '';
export function newRun(seed, changes, dev = false, style = 'classic', tier = 1, crew = '') {
  const run = {
    seed,
    style,
    tier,
    owned: [],
    daily: '',
    changes: [...changes],
    initial: [...changes],
    dev,
    step: 0,
    cleared: 0,
    seals: 0,
    broken: 0,
    duels: [],
    money: tier >= 3 ? 1 : 4,
    levels: style === 'pair' ? { PAIR: 3, TWO_PAIR: 3 } : {},
    picked: [],
    offers: [],
    refresh: 0,
    order: createRng(seed).shuffle(['sessiz', 'zor', 'agir']).concat(['sabir', 'yanci', 'final']),
    phase: '',
    round: null,
    bid: 0,
    boss: '',
    reward: null,
    lastHand: null,
    purchased: [],
    traits: [],
    retry: tier >= 7 ? 0 : 1,
    format: 2,
  };
  if (crew) beginFlight(run, crew);
  prepare(run);
  return run;
}

// The live edition adds a four-table blind rotation. Restored six-gate flights
// retain their contracted routes, shop state and previously revealed cards.
export function dawnRun(seed, changes, tier, deck) {
  const r = newRun(seed, changes, false, 'classic', tier, deck);
  r.flight.circuit = true;
  prepare(r);
  return r;
}
export function deckOf(run) {
  const deck = build(run.changes, false);
  if (run.dev) {
    const cards = createRng(run.seed + ':dev').shuffle(deck.cards);
    cards
      .slice(0, 16)
      .forEach(
        (c, i) =>
          (c.enhancement ??= /** @type {import('./cards.js').Enhancement[]} */ (Object.keys(ENHANCEMENTS))[
            i % 4
          ]),
      );
  }
  return deck;
}
// Claim a single Vault delivery. Daily and seeded games leave it queued.
export function takeDelivery(p, r) {
  if (!p.openingCard || r.classicTable || r.daily || r.dev || r.step !== 0 || r.phase !== 'bid') return;
  if (deckOf(r).cards.some((c) => c.id === p.openingCard)) {
    r.delivery = { step: 0, id: p.openingCard };
    prepare(r);
  }
  delete p.openingCard;
}
export function prepare(r, second = false) {
  if (r.round?.status === 'won') r.previousScore = r.round.score;
  r.press = null;
  r.boss = bossAt(r);
  const round = createRound({
    seed: r.seed + ':' + r.step + (second ? ':again' : ''),
    deck: deckOf(r).cards,
    target: targetAt(r),
    hands: 8,
    discards:
      r.boss === 'sessiz'
        ? 1
        : (r.style === 'trader' ? 4 : 2) + Number(hasSkill(r, 5)) - (r.tier >= 4 ? 1 : 0),
  });
  // The last Lab edit goes to a fixed slot before anyone sees the deal.
  // Keep the same Mirror distribution, including the four sealed cards.
  const lab = r.delivery?.step === r.step && !second ? r.delivery.id : null;
  if (lab) {
    const deck = [...round.hand, ...round.drawPile];
    const index = deck.findIndex((c) => c.id === lab);
    if (index >= 0) {
      const slot = mirrorSlot(r.seed + ':' + r.step, round.hand.length) === 0 ? 1 : 0;
      [deck[slot], deck[index]] = [deck[index], deck[slot]];
      round.hand = deck.slice(0, 8);
      round.drawPile = deck.slice(8);
    }
  }
  const value = (k) => round.hand.reduce((n, c) => n + (suitOf(c, k) === k ? 16 + c.rank : 0), 0);
  round.koz = [...SUITS].sort((a, b) => value(b) - value(a))[0];
  const others = [1, 2, 3].map(() => round.drawPile.splice(0, 8));
  const side = round.drawPile.shift();
  r.round = {
    ...round,
    stop: r.flight?.place ?? r.step,
    hunt: r.huntAt === r.step,
    lab,
    others,
    side,
    table: [],
    taken: [0, 0, 0, 0],
    misses: 0,
    history: [],
  };
  layCache(r.round, r.seed + ':' + r.step + (second ? ':again' : ''));
  // A rematch deals a new hand to the opponent named on the portal.
  flightDeal(r);
  if ((r.flight || r.seated) && r.round.stop % 3 === 2) r.round.clockwise = true;
  if (r.flight && r.boss === 'ice') freeze(r.round);
  const rival =
    r.flight?.letter && !r.step
      ? r.flight.letter.seat
      : r.flight && r.boss
        ? 1
        : opener(r) || (inDuel(r) && r.showdown.seat);
  r.round.rival = rival ? offer(others[rival - 1], rival) : challenge(r.round);
  if (r.flight && inDuel(r)) r.showdown.seat = r.round.rival.seat;
  r.bid = 0;
  r.lastHand = null;
  r.reward = null;
  r.phase = 'bid';
  if (r.escapeAt === r.step) startEscape(r);
}
// v1.2 has no opponent cards. Preserve the opening hand and inventory;
// only an interrupted poker table needs to be dealt again.
export function upgrade(r) {
  if (!r) return false;
  r.style ??= 'classic';
  r.tier ??= 1;
  if (r.order?.length === 3) r.order.push('sabir', 'yanci', 'final');
  if (r.format === 2) {
    if (!r.classicTable && r.round) r.round.stop ??= r.step;
    // Preserve existing plays and the old bidder when upgrading a live table.
    if (r.phase === 'bid') {
      if (!r.round.cache) {
        // A v1.6 player may have inspected this hand already. Leave the visible cards alone.
        const original = r.round.hand;
        r.round.hand = [...original];
        layCache(r.round, r.seed + ':' + r.step);
        if (r.round.hand.some((c) => c.mirror)) r.round.cache[0] = r.round.hand.find((c) => c.mirror);
        r.round.hand = original;
      }
      r.round.rival ??= challenge(r.round);
    }
    if (r.phase === 'play' || r.phase === 'claim') {
      r.round.contract ??= r.bid ? 0 : -1;
      r.round.promise ??= r.bid;
    }
    return false;
  }
  r.format = 2;
  r.traits = [];
  r.retry = 1;
  if (r.phase === 'bid' || r.phase === 'play') prepare(r);
  return true;
}
export function retry(r) {
  check(r.phase === 'bank' && r.retry && r.round.status === 'lost' && !finalPicks(r) && r.round.others);
  r.retry--;
  if (r.flight) r.flight.wins += r.round.taken[0];
  prepare(r, true);
}
// The fourth perk rotates after each boss. The conditional boosts have a two-pick limit.
export const perkOptions = (r) => [
  ...(r.flight ? [r.boss === 'wax' ? 'bram' : r.boss === 'ice' ? 'rime' : 'skiff'] : []),
  'tray',
  'tea',
  'cut',
  Math.floor(r.step / 3) % 2 ? 'chase' : 'link',
];
export const perkLimit = (id) => (['cut', 'link', 'chase'].includes(id) ? 2 : Infinity);
export function pickTrait(r, id) {
  check(
    r.phase === 'trait' &&
      perkOptions(r).includes(id) &&
      r.traits.filter((t) => t === id).length < perkLimit(id),
  );
  r.traits.push(id);
  r.phase = 'shop';
}
export function bid(r, n) {
  const s = r.round;
  if (r.classicTable) tableOffer(r, n);
  else {
    check(
      r.phase === 'bid' && Number.isInteger(n) && (n === 0 || (n > s.rival.bid && n <= 8)),
      'Raise the current bid or pass.',
    );
    takeBid(r, n ? 0 : s.rival.seat, n || s.rival.bid);
    if (n === 0 && r.step > 0) announce(s);
  }
  if (r.phase === 'play' && s.contract > 0) openTrick(s, s.contract);
}
// Spend surplus coins before bidding to plan a combo with the actual reserve.
export const scanCost = (r) => (hasSkill(r, 3) ? 0 : 10 + 2 * Math.floor(r.step / 3));
export const canScan = (r) =>
  r.phase === 'bid' && (r.step >= 3 || hasSkill(r, 3)) && r.boss !== 'sessiz' && !r.round.scanned;
export function chooseSide(r, index) {
  const s = r.round;
  check(
    canScan(r) &&
      Number.isInteger(index) &&
      index >= 0 &&
      index < 3 &&
      s.drawPile[index] &&
      (!scanCost(r) || r.money >= scanCost(r)),
  );
  [s.side, s.drawPile[index]] = [s.drawPile[index], s.side];
  s.scanned = true;
  r.money -= scanCost(r);
}
export function trump(r, koz) {
  check(r.phase === 'cache' && SUITS.includes(koz));
  r.round.koz = koz;
}

export function scoreTrick(r, table) {
  const s = r.round;
  const held = deckOf(r).held;
  const perks = r.traits
    .filter((id) => id !== 'bram' && id !== 'skiff')
    .map((id) => ({
      name: traits[id][0],
      id,
      hooks: {
        onHandScored: ({ scoringIds }) =>
          id === 'rime'
            ? s.misses
              ? { xmult: 2 }
              : null
            : id === 'link'
              ? scoringIds.includes(s.side.id)
                ? { xmult: 1.6 }
                : null
              : id === 'chase'
                ? table[0].seat !== 0
                  ? { xmult: 1.65 }
                  : null
                : id === 'tray'
                  ? { chips: 20 }
                  : id === 'tea'
                    ? { xmult: 1.25 }
                    : suitOf(leader(table, s.koz).card, s.koz) === s.koz
                      ? { xmult: 1.5 }
                      : null,
      },
    }));
  const base = { id: 'pot', name: 'Trick', hooks: { onHandScored: () => ({ chips: 20, mult: s.misses }) } };
  const style = {
    id: 'style',
    name: 'Style',
    hooks: {
      onHandScored: ({ handType }) => {
        if (r.style === 'pair' && handType === 'HIGH_CARD') return { xmult: 0.5 };
        if (r.style === 'comeback' && s.history.at(-1)?.winner === 0) return { xmult: 0.5 };
        if (r.style === 'plain')
          return { xmult: suitOf(leader(table, s.koz).card, s.koz) === s.koz ? 0.75 : 2 };
        if (r.style === 'opening') return { xmult: table[0].seat === 0 ? 2 : 0.75 };
      },
    },
  };
  const extra = {
    id: 'boss',
    name: bosses[r.boss]?.[0],
    hooks: {
      onHandScored: ({ scoringIds, handType }) => {
        if (
          circuit(r) &&
          r.boss === 'wax' &&
          s.history.findLast((t) => !t.winner)?.result?.handType === handType
        )
          return { xmult: 0.5 };
        if (r.boss === 'agir') return { xmult: suitOf(leader(table, s.koz).card, s.koz) === s.koz ? 0.5 : 2 };
        if (r.boss === 'sabir') return { xmult: s.handsPlayed < 2 ? 0.5 : 1.5 };
        if (r.boss === 'yanci' && scoringIds.includes(s.side.id)) return { xmult: 2 };
        if (r.boss === 'final' && suitOf(leader(table, s.koz).card, s.koz) === s.koz) return { xmult: 1.5 };
      },
    },
  };
  return scoreHand([...table.map((t) => t.card), s.side], s.hand, {
    koz: s.koz,
    handLevels: r.levels,
    jokers: [base, ...flightEffects(r, table, held), ...effects(held, s), ...perks, style, extra],
  });
}
function throwToTable(s, seat, card) {
  const played = resolveCard(card, s.table, s.koz);
  if (s.trumpBroken === false && suitOf(played, s.koz) === s.koz) s.trumpBroken = true;
  s.table.push({ seat, card: played });
}
function openTrick(s, first) {
  for (const seat of orderFrom(s, first)) {
    if (seat === 0) break;
    respond(s, seat);
  }
}
function respond(s, seat) {
  const cards = s.others[seat - 1];
  const move = s.stop == null ? null : tell(s.stop, seat);
  const guardCard = ployReply(s, seat) ?? guard(s, seat);
  const special = move == null || guardCard ? null : signature(cards, s.table, s.koz, seat, move);
  const card =
    guardCard ??
    special ??
    chooseBot(
      cards,
      s.table,
      s.koz,
      seat,
      s.contract,
      s.table.length === 3,
      s.trumpBroken === false,
      s.stop == null ? seat % 3 : tactic(s.stop, seat),
    );
  throwToTable(s, seat, card);
  if (special) s.table.at(-1).move = move;
  cards.splice(cards.indexOf(card), 1);
}
// A defender can spend a swap to bring a winning reply into hand.
// Evaluate it before removing anything, so ditching the last led suit can't enable a cut.
export function canCounter(r) {
  const s = r.round;
  return (
    r.phase === 'play' &&
    !s.trade &&
    (defend(s) || hasSkill(r, 4) || r.flight?.deck === 'thief') &&
    s.table.length > 0 &&
    s.discardsLeft > 0 &&
    legalCards([...s.hand, s.side], s.table, s.koz).includes(s.side) &&
    leader([...s.table, { seat: 0, card: s.side }], s.koz).seat === 0
  );
}
export function counter(r, id) {
  const s = r.round;
  check(canCounter(r), 'The Sidecard must be a legal winning reply.');
  const out = legalCards(s.hand, s.table, s.koz).find((c) => c.id === id);
  check(out && !out.mirror, 'Pick a playable card to swap.');
  s.trade = { incoming: s.side.id, outgoing: out.id };
  exchange(s, out);
}
export function undoCounter(r) {
  const s = r.round;
  const incoming = s.hand.find((c) => c.id === s.trade?.incoming);
  check(r.phase === 'play' && incoming && s.side.id === s.trade.outgoing, 'No trade to undo.');
  exchange(s, incoming, -1);
  delete s.trade;
}
function exchange(s, card, cost = 1) {
  delete s.allyBefore;
  s.hand[s.hand.indexOf(card)] = s.side;
  s.side = card;
  s.discardsLeft -= cost;
  s.discardsUsed += cost;
}
// If stuck on defense, offer one visible winning reserve reply per deal.
// The trade that follows still costs a swap and obeys the original follow rules.
export function rescueCard(r) {
  const s = r.round;
  if (
    r.classicTable ||
    r.phase !== 'play' ||
    !defend(s) ||
    s.rescued ||
    s.trade ||
    s.discardsLeft < 1 ||
    !s.table.length ||
    s.history.length < 2 ||
    s.history.slice(-2).some((t) => t.winner === 0) ||
    canCounter(r)
  )
    return;
  const wins = (card) =>
    leader([...s.table, { seat: 0, card: resolveCard(card, s.table, s.koz) }], s.koz).seat === 0;
  if (legalCards(s.hand, s.table, s.koz).some(wins)) return;
  return s.drawPile.find((c) => wins(c) && legalCards([...s.hand, c], s.table, s.koz).includes(c));
}
export function rescue(r) {
  const s = r.round,
    next = rescueCard(r);
  check(next, 'No legal rescue is available.');
  delete s.allyBefore;
  s.rescued = true;
  s.drawPile.splice(s.drawPile.indexOf(next), 1);
  s.drawPile.push(s.side);
  s.side = next;
}
// When following, spend one swap on the scoring card, never on the lead or your legal cards.
export function turnSide(r) {
  const s = r.round;
  check(r.phase === 'play' && s.table.length && s.discardsLeft && s.drawPile.length);
  delete s.trade;
  delete s.allyBefore;
  s.drawPile.push(s.side);
  s.side = s.drawPile.shift();
  s.discardsLeft--;
  s.discardsUsed++;
}
// A broken promise raises the minimum on the next raise. Passing
// resets the streak once that defensive deal clears.
export const binding = (r) => (r.broken || 0) >= 2;
export function redeem(r) {
  check(r.phase === 'bid' && binding(r) && r.seals >= 3, 'You need three seals and two missed bids.');
  r.broken = 0;
  r.seals -= 3;
}
export function minimum(r, raising = !defend(r.round), step = r.step) {
  const base =
    circuit(r) && step % 4 >= 2 ? 3 : r.flight || r.echo || step >= 2 || (step === 1 && r.fireFloor) ? 2 : 1;
  return raising && r.broken ? base + 1 : base;
}
// Before a lead, returning to an earlier Sidecard unwinds that part of
// the exchange chain. It spends neither swaps nor bonus chips.
export function refundSwaps(s, id) {
  if (!s.leadSwaps || s.table.length || s.allyBefore) return 0;
  const index = s.leadSwaps.indexOf(id);
  return index < 0 ? 0 : s.leadSwaps.length - index;
}
export function play(r, ids, swap = false, copy = false) {
  check(r.phase === 'play' && ids.length === 1, 'Play one card on your turn.');
  const s = r.round;
  const card = legalCards(s.hand, s.table, s.koz, s.trumpBroken === false).find((c) => c.id === ids[0]);
  check(card, 'Match the leading rank or raise in the first suit if you can.');
  const shadowCard = copy && shadow(r, card.id);
  if (
    copy &&
    !shadowCard &&
    s.escape?.glass &&
    !s.shadowUsed &&
    legalCards(s.hand, s.table, s.koz).length > 1
  )
    check(false, 'Shadow needs one legal card. You can play several.');
  check(!copy || (shadowCard && !swap), 'Shadow is unavailable.');
  const index = s.hand.indexOf(card);
  if (swap) {
    check(!card.mirror, 'Play the Mirror Joker instead of trading it.');
    const refund = refundSwaps(s, card.id);
    if (refund) {
      exchange(s, card, -refund);
      s.leadSwaps.length -= refund;
      return null;
    }
    check(
      s.discardsLeft > 0 && !s.table.length,
      'You can only swap a card from your hand when you play first.',
    );
    if (circuit(r)) {
      if (s.allyBefore) delete s.leadSwaps;
      (s.leadSwaps ??= []).push(s.side.id);
    }
    exchange(s, card);
    return null;
  }
  delete s.leadSwaps;
  if (s.trade && r.flight) s.tradedCard = s.trade.incoming;
  delete s.trade;
  delete s.allyBefore;
  const before = s.table.length;
  const cost = shadowCard ? shadowCost(r) : 0;
  s.hand.splice(index, 1);
  const burn = typeof cost === 'number' ? cost : 0;
  if (cost === 'grit') {
    s.misses -= 3;
    s.gritSpent = true;
  }
  if (cost === 'seal') {
    r.seals--;
    s.sealSpent = true;
  }
  if (burn) {
    s.burned = burn;
    s.score -= burn;
  }
  if (shadowCard) s.shadowUsed = true;
  throwToTable(s, 0, shadowCard || card);
  for (const seat of orderFrom(s, 0).slice(1)) {
    if (s.table.length === 4) break;
    respond(s, seat);
  }
  const winner = leader(s.table, s.koz).seat;
  const result = winner === 0 && !r.classicTable ? scoreTrick(r, s.table) : null;
  const wasStopped = stopped(s);
  const points = r.classicTable && !winner ? 10 : (result?.score ?? 0);
  s.taken[winner]++;
  s.score += points;
  s.misses = winner
    ? Math.min(
        r.style === 'trader' ? 2 : Infinity,
        s.misses + (r.style === 'comeback' || r.flight?.deck === 'moth' ? 2 : 1),
      )
    : 0;
  s.handsPlayed++;
  s.handsLeft--;
  const detail = {
    winner,
    table: s.table,
    side: s.side,
    score: points,
    brokeBid: !wasStopped && stopped(s),
    madeBid: s.contract === winner && s.taken[winner] === s.promise,
    name: result?.handName ?? '',
    result,
    before,
    hirs: !result ? 0 : result.events.find((e) => e.jokerId === 'pot')?.addMult || 0,
  };
  if (shadowCard) detail.shadow = card;
  if (burn) detail.burn = burn;
  if (cost === 'grit') detail.gritSpent = true;
  if (cost === 'seal') detail.sealSpent = true;
  if (!r.classicTable) {
    capture(r, detail);
    if (
      r.boss === 'sessiz' &&
      !s.discardsLeft &&
      s.handsLeft &&
      !r.press &&
      result?.scoringIds.includes(s.side.id)
    ) {
      s.discardsLeft = 1;
      detail.relit = true;
    }
    if (
      !winner &&
      hasSkill(r, 1) &&
      s.handsLeft &&
      !r.press &&
      r.boss !== 'sessiz' &&
      !s.undertow &&
      suitOf(s.table[before].card, s.koz) === s.koz
    ) {
      s.undertow = true;
      s.discardsLeft++;
      detail.undertow = true;
    }
    if (r.flight) resolveFlight(r, detail, deckOf(r).held);
    else if (!inDuel(r) && !s.hunt && !s.escape) markRelic(r, detail);
  }
  s.history.push(detail);
  r.lastHand = detail;
  s.usedPile.push(...s.table.map((t) => t.card));
  s.table = [];
  if (r.classicTable) {
    if (!s.handsLeft) finishTableDeal(r);
    else if (winner) openTrick(s, winner);
    return detail;
  }
  if (s.escape) {
    judge(s, detail);
    if (s.status === 'won') settle(r, true);
    else if (s.status === 'lost') r.phase = 'bank';
    else if (winner) openTrick(s, winner);
    return detail;
  }
  const hit = defend(s) ? stopped(s) : s.taken[0] >= r.bid;
  const duel = dawnDuel(r);
  const decided = lockedLoss(r);
  const us = s.taken[0],
    them = s.taken[s.rival?.seat] ?? 0;
  const sealAlive = !!s.rival && us <= them && us + s.handsLeft > them;
  const ahead = !!duel || !(inDuel(r) || (circuit(r) && r.boss && defend(s))) || us > them + s.handsLeft;
  const hunting =
    s.hunt && s.marks?.some((m) => m.claimed === null) && (defend(s) || us + s.handsLeft >= r.bid);
  const reached =
    bossReady(r) && !hunting && s.score >= s.target && ahead && (!duel || (!s.handsLeft && duel.won));
  if (r.press) {
    r.press.won = winner === 0;
    if (!winner) r.levels[r.press.id] = (r.levels[r.press.id] ?? 1) + 1;
    s.status = 'won';
    settle(r, true);
  } else if (
    !r.flight &&
    !defend(s) &&
    reached &&
    s.taken[0] + s.handsLeft < r.bid &&
    !mustBid(r) &&
    !sealAlive &&
    s.taken[0] >= minimum(r)
  ) {
    // No outstanding score or contract decision. Unplayed tricks cannot earn a bonus.
    s.status = 'won';
    settle(r, false);
  } else if (
    reached &&
    s.taken[0] >= minimum(r) &&
    (!defend(s) || !s.handsLeft) &&
    (hit || (!s.handsLeft && r.boss !== 'zor' && (defend(s) || !mustBid(r))))
  ) {
    s.status = 'won';
    if (!winner && s.handsLeft && r.step !== limit(r) - 1) r.phase = 'claim';
    else settle(r, hit);
  } else if (!s.handsLeft || decided) {
    if (decided) s.loss = decided;
    else if (!bossReady(r) || (duel && !duel.won)) s.loss = 'warden';
    s.status = 'lost';
    // The contract settles even if the score target was missed. A retry keeps this balance.
    s.contractPay = payout(r, hit).wager;
    r.money += s.contractPay;
    r.phase = 'bank';
  } else if (winner !== 0) {
    openTrick(s, winner);
  }
  return detail;
}
// Walk away once the gate is safe. The bidder takes every remaining trick.
// Never award unused-trick pay, an unearned stop or a provisional seal.
export function exitOffer(r) {
  const s = r.round;
  if (
    r.phase !== 'play' ||
    r.classicTable ||
    !defend(s) ||
    !s.handsLeft ||
    s.score < s.target ||
    s.taken[0] < minimum(r) ||
    (circuit(r) && r.boss && s.taken[0] <= s.taken[s.contract] + s.handsLeft) ||
    r.step === limit(r) - 1 ||
    !bossReady(r) ||
    s.ploy ||
    (r.boss === 'zor' && !stopped(s))
  )
    return;
  const them = s.taken[s.contract] + s.handsLeft;
  const seal = s.taken[0] > them;
  if (inDuel(r) && !seal) return;
  const { total, spare } = payout(r, stopped(s));
  return { seal, them, total: total - spare };
}
export function walkAway(r) {
  const s = r.round;
  const offer = exitOffer(r);
  check(offer, 'The gate is not safe.');
  s.yielded = s.handsLeft;
  s.taken[s.contract] = offer.them;
  s.handsLeft = 0;
  s.status = 'won';
  settle(r, stopped(s));
}
// Show the same promised level at the offer, on the table and after settlement.
// The level before pressing is kept separately from subsequent shop upgrades.
export function bonusLevel(r) {
  const id = r.press?.id ?? r.lastHand.result.handType;
  return (
    (r.press?.level ?? r.levels[id] ?? 1) +
    1 +
    Number(r.round.keepsake?.id === id) +
    (r.round.hunt ? caught(r.round).filter((m) => m.combo === id).length : 0)
  );
}
// A cleared blind is safe. Risk part of the payout on a single extra lead.
export function claim(r, press = false) {
  check(r.phase === 'claim' && r.round.handsLeft > 0);
  if (!press) return settle(r, true);
  r.press = { id: r.lastHand.result.handType, won: null, level: r.levels[r.lastHand.result.handType] ?? 1 };
  r.round.status = 'playing';
  r.phase = 'play';
}
export const risk = (r) =>
  Math.min(
    3 + Math.floor(r.step / 3) * 2,
    3 + (r.step % 3) + bonus[r.bid] + Math.min(r.tier >= 5 ? 2 : 5, Math.max(0, Math.floor(r.money / 5))),
  );
export function payout(r, hit = true) {
  const s = r.round;
  if (s.escape) {
    const blind = 4 + s.escape.hits;
    const loot = Math.min(5, Math.floor((3 * s.score) / s.target));
    const clean = perfect(s) ? 5 : 0;
    return { blind, loot, clean, wager: 0, interest: 0, total: blind + loot + clean };
  }
  const wager = defend(s)
    ? defensePay(s)
    : hit
      ? bonus[r.bid] * (deckOf(r).held.includes('ihale') ? 2 : 1)
      : -penalty[r.bid];
  // A missed contract never qualifies for base pay, interest or fire.
  // The swap was already awarded at the table. Coins require a good contract.
  const missed = !defend(s) && !hit && r.bid > 0;
  const pot = circuit(r) && r.flight.log.at(-1) === 'purse' && hit ? 7 : 0;
  const blind = missed ? 0 : 3 + (r.step % 3) + pot;
  const interest = missed ? 0 : Math.min(r.tier >= 5 ? 2 : 5, Math.max(0, Math.floor(r.money / 5)));
  const spare = !hit ? 0 : Math.floor((s.handsLeft + Number(!!r.press)) / 2);
  const stake = r.press?.won === false ? risk(r) : 0;
  const gate = !missed && r.flareAt === r.step && (!r.flight || r.step < limit(r) - 1) ? firePay(r.step) : 0;
  const pinPay = hit && !defend(s) && r.bid && hasSkill(r, 2) ? 3 : 0;
  const bounty = !missed && (s.spy ? caught(s).length > 0 : s.mark?.claimed === 0) ? 3 : 0;
  const total = blind + spare + interest + wager - stake + gate + bounty + pinPay;
  return { blind, wager, interest, spare, total, stake, gate, bounty, pinPay, pot };
}
export const openingGoal = (r) => (!r.flight && r.step === 0 && r.echo && !r.round.escape ? 2400 : 0);
export const bonusGoal = (r) => openingGoal(r) || (r.boss && r.step < limit(r) - 1 ? r.round.target * 3 : 0);
export const freeRoll = (r) => !!r.reward?.over && !r.refresh;
function settle(r, hit) {
  r.reward = payout(r, hit);
  if (perfect(r.round)) {
    const best = r.round.history.filter((t) => t.result).sort((a, b) => b.score - a.score)[0];
    if (best) {
      const id = best.result.handType;
      r.levels[id] = (r.levels[id] ?? 1) + 1;
      r.reward.trailLevel = id;
    }
  }
  if (inDuel(r) || (perfect(r.round) && !r.round.escape.glass && r.step >= 3 && (r.trophies || 0) < 2)) {
    r.trophies = (r.trophies || 0) + 1;
    r.lastCup = Math.floor(r.step / 3);
    r.reward.trophy = true;
  }
  if (openingGoal(r)) {
    if (r.round.score >= openingGoal(r) && (hit || defend(r.round)))
      r.reward.challenge = r.openingPrize = true;
  } else if (bonusGoal(r) && r.round.score >= bonusGoal(r)) r.reward.over = true;
  r.money += r.reward.total;
  if (!r.round.escape) r.broken = !hit && !defend(r.round) ? (r.broken || 0) + 1 : 0;
  if (r.round.hunt && !r.broken) {
    r.reward.hunt = caught(r.round).map((m) => m.combo);
    for (const id of r.reward.hunt) r.levels[id] = (r.levels[id] ?? 1) + 1;
  }
  if (!r.broken && !r.flight) r.reward.relic = grantRelic(r);
  const rival = r.round.rival?.seat;
  if (rival) {
    const [you, them] = [r.round.taken[0], r.round.taken[rival]];
    (r.duels ??= [])[r.step] = {
      rival,
      ...(r.flight ? { stop: r.round.stop } : {}),
      you,
      them,
      broken: r.broken,
      fire: r.flareAt === r.step,
      ...(r.reward.hunt ? { hunted: caught(r.round).map((m) => m.seat) } : {}),
      relic: r.reward.relic,
    };
    if (you > them) r.seals = (r.seals ?? 0) + 1;
  }
  if (!r.broken && r.step === limit(r) - 1 && r.flareAt === r.step) r.fireVault = true;
  if (r.flight) {
    const f = r.flight;
    f.wins += r.round.taken[0];
    if ((r.boss && r.step < limit(r) - 1 && !r.broken && r.flareAt === r.step) || f.log.at(-1) === 'mirror')
      f.focus = Math.min(6, f.focus + 1);
  }
  r.cleared++;
  r.phase = r.cleared === limit(r) ? 'bank' : r.boss ? 'trait' : 'shop';
  r.refresh = 0;
  if (r.phase !== 'bank') dealShop(r);
  if (r.round.escape && r.step > 0) openPortal(r);
}
export function afterHours(r) {
  check(
    r.phase === 'bank' &&
      r.cleared === 18 &&
      r.step === 17 &&
      !r.endless &&
      !finalPicks(r) &&
      r.round.status === 'won',
  );
  r.endless = true;
  r.phase = 'trait';
  dealShop(r);
}
export function openPortal(r) {
  check(r.phase === 'shop' && !r.classicTable && r.cleared === r.step + 1);
  r.phase = 'portal';
}
// Keep the original interface for saved play traces and balance tools.
export function nextRound(r, flare = false, duel = false, hunt = false) {
  check([flare, duel, hunt].filter(Boolean).length <= 1);
  enterGate(r, flare ? 'flare' : duel ? 'showdown' : hunt ? 'hunt' : 'next');
}
export function enterGate(r, route) {
  if (r.flight) {
    setRoute(r, route);
    r.step++;
    prepare(r);
    return;
  }
  check(['next', 'flare', 'showdown', 'hunt', 'escape'].includes(route));
  check(r.phase === 'portal' || (r.phase === 'shop' && route === 'next'));
  const flare = route === 'flare';
  if (route === 'escape') {
    const routePlan = canEscape(r);
    check(routePlan);
    r.quietTheft = !!routePlan.exact;
    r.escapeAt = r.step + 1;
  } else delete r.escapeAt;
  if (route === 'hunt') {
    const offer = huntOffer(r);
    check(offer && r.money >= offer.cost);
    r.money -= offer.cost;
    r.huntAt = r.step + 1;
  } else delete r.huntAt;
  if (route === 'showdown') {
    const offer = challengeOffer(r);
    check(offer);
    r.showdown = offer;
  } else delete r.showdown;
  r.step++;
  r.flareAt = flare ? r.step : null;
  // Preserve the terms of a fire route accepted in an older save.
  r.fireFloor = flare && r.step === 1;
  prepare(r);
}

export const gift = (r, i) => (i === 0 || i === 1) && !!r.reward?.gift;
export const shopPrice = (r, id, slots = deckOf(r).held.length) =>
  price(id) +
  Math.floor(slots / 2) +
  Number(r.tier >= 6) +
  (r.endless ? 5 + Math.floor(Math.max(0, r.step - 17) / 2) : 0);
function dealShop(r, request = '') {
  const rng = createRng([r.seed, r.step, 'shop', r.refresh].join(':'));
  const { held } = deckOf(r);
  const ids = rng.shuffle(Object.keys(jokers).filter((id) => !held.includes(id)));
  const kind = rng.pick(Object.keys(services));
  const combos = [...new Set(r.round.history?.map((t) => t.result?.handType).filter(Boolean))];
  const hand = rng.pick(
    combos.length ? combos : [r.lastHand?.result?.handType || r.lastHand?.handType || 'HIGH_CARD'],
  );
  if (r.step === 0 && r.refresh === 0) {
    // A guaranteed choice between a swap / suit synergy and a combo build.
    const first = ids.find((id) => ['kibrit', 'aga', 'nazar', 'lale'].includes(id));
    const second = ids.find((id) => ['simit', 'kale', 'fincan', 'gok', 'dolmus'].includes(id));
    if (first && second) {
      ids.splice(0, ids.length, first, second, ...ids.filter((id) => id !== first && id !== second));
      r.reward.gift = true;
    }
  }
  if (r.step === 0 && !r.refresh && r.round.escape?.glass) {
    // Glass uses the five Jokers outside the normal opening pool, if available.
    const special = ids.filter((id) => ['son', 'merdiven', 'ihale', 'cay', 'yildiz'].includes(id));
    ids.splice(0, ids.length, ...special, ...ids.filter((id) => !special.includes(id)));
    r.reward.gift = true;
  }
  if (r.flight && !r.refresh) {
    const link = crews[r.flight.deck][4];
    if (r.step === 0 && ids.includes(link)) ids.unshift(...ids.splice(ids.indexOf(link), 1));
    if (r.step === 0) r.reward.gift = true;
  }
  if (request) ids.unshift(...ids.splice(ids.indexOf(request), 1));
  r.purchased = [];
  r.offers = [
    ...ids.slice(0, 2).map((id) => ({ kind: 'joker', id, price: shopPrice(r, id, held.length) })),
    { kind: 'level', id: hand, price: 2 + (r.levels[hand] || 1) },
    { kind, price: { remove: 4, copy: 6, suit: 4, boost: 5 }[kind] },
  ];
  if (r.tier >= 6) r.offers.slice(2).forEach((o) => o.price++);
  if (r.endless) {
    const nights = Math.max(0, r.step - 17);
    for (const o of r.offers.slice(2))
      o.price += o.kind === 'level' ? 12 + nights : 5 + Math.floor(nights / 2);
  }
}
export function reroll(r, request = '') {
  check(r.phase === 'shop');
  if (request)
    check(
      !freeRoll(r) && r.seals >= 3 && Object.hasOwn(jokers, request) && !deckOf(r).held.includes(request),
    );
  if (!freeRoll(r)) {
    if (r.seals >= 3) r.seals -= 3;
    else {
      check(r.money >= 5 + r.refresh);
      r.money -= 5 + r.refresh;
    }
  }
  r.refresh++;
  dealShop(r, request);
}
export function sell(r, id) {
  check(r.phase === 'shop' && deckOf(r).held.includes(id));
  r.changes = r.changes.filter((c) => c.kind !== 'joker' || c.id !== id);
  r.money += Math.floor(price(id) / 2);
}
export function tradeIn(r, i, id) {
  check(r.phase === 'shop' && r.offers[i]?.kind === 'joker' && deckOf(r).held.length === capacity(r));
  // Only commit after both operations succeed.
  const draft = { ...r, offers: [...r.offers], purchased: [...(r.purchased ?? [])] };
  sell(draft, id);
  buy(draft, i);
  draft.purchased[i].traded = id;
  draft.purchased[i].price = r.money - draft.money;
  Object.assign(r, draft);
}
// A seal can cover one unaffordable Lab service. It never pays off debt.
export const labSeal = (r, i) =>
  i === 3 &&
  r.phase === 'shop' &&
  r.seals > 0 &&
  r.labSealAt !== r.step &&
  !!r.offers[i] &&
  Object.hasOwn(services, r.offers[i].kind) &&
  r.money < r.offers[i].price;
export function buy(r, i, id = '', value = '') {
  const o = r.offers[i];
  const free = gift(r, i);
  const seal = labSeal(r, i);
  check(r.phase === 'shop' && o && (free || seal || r.money >= o.price));
  const { cards } = deckOf(r);
  let changes = r.changes;
  let delivery = '';
  if (o.kind === 'level') {
    r.levels[o.id] = (r.levels[o.id] ?? 1) + 1;
  } else if (o.kind === 'joker') {
    check(deckOf(r).held.length < capacity(r), 'Trade a Joker first.');
    changes = apply(changes, { kind: 'joker', id: o.id });
  } else {
    const card = cards.find((c) => c.id === id);
    check(card);
    if (o.kind === 'copy') {
      const root = id.split('#')[0];
      let n = 1;
      while ([...r.initial, ...changes].some((c) => c.id === root + '#' + n)) n++;
      const copy = root + '#' + n;
      delivery = copy;
      changes = apply(changes, { kind: 'copy', id: copy });
      if (card.suit !== root[0]) changes = apply(changes, { kind: 'suit', id: copy, value: card.suit });
      if (card.enhancement) changes = apply(changes, { kind: 'boost', id: copy, value: card.enhancement });
    } else {
      if (o.kind === 'boost')
        check(
          value !== card.enhancement && Object.hasOwn(ENHANCEMENTS, value),
          'Choose a different enhancement.',
        );
      if (o.kind === 'suit')
        check(value !== card.suit && SUITS.some((s) => s === value), 'Choose a different suit.');
      changes = apply(changes, { kind: o.kind, id, value });
      if (o.kind !== 'remove') delivery = id;
    }
  }
  build(changes, false);
  r.changes = changes;
  if (delivery) r.delivery = { id: delivery, step: r.step + 1 };
  if (o.kind === 'remove' && r.delivery?.id === id) delete r.delivery;
  if (free) r.reward.gift = false;
  else if (seal) {
    r.seals--;
    r.labSealAt = r.step;
  } else r.money -= o.price;
  r.purchased ??= [];
  r.purchased[i] = {
    ...o,
    price: free || seal ? 0 : o.price,
    cardId: id,
    value,
    ...(seal ? { seal: true } : {}),
  };
  r.offers[i] = null;
}

export const picks = (r) =>
  1 +
  (r.trophies || 0) +
  Number(!!r.openingPrize) +
  Number(!!finalCall(r)?.won) +
  Math.min(3, Math.floor(r.cleared / 6)) +
  Number(r.cleared >= 18 || (!!r.flight?.letter && r.cleared === 3)) +
  Number(!!r.fireVault && r.cleared >= limit(r)) -
  r.picked.length;
export function options(r) {
  const same = (a, b) => a.id === b.id && a.kind === b.kind;
  const out = r.changes.filter(
    (c) =>
      !(c.kind === 'joker' && r.owned?.includes(c.id)) &&
      !r.initial.some((x) => same(c, x) && x.value === c.value),
  );
  for (const c of r.initial) {
    if (c.kind === 'copy' && !r.changes.some((x) => same(x, c))) out.push({ kind: 'drop', id: c.id });
    if (c.kind === 'suit' && !r.changes.some((x) => same(x, c)) && deckOf(r).cards.some((x) => x.id === c.id))
      out.push({ ...c, value: c.id[0] });
  }
  return out.filter((c) => !r.picked.some((x) => same(x, c)));
}
export const finalPicks = (r) => r.picked.some((c) => c.earlyAt == null);
export const trophyAvailable = (r) =>
  (r.phase === 'shop' || r.phase === 'portal') &&
  r.reward?.trophy &&
  !r.picked.some((c) => c.earlyAt === r.step);
export function bank(r, profile, index) {
  const c = options(r)[index];
  const early = trophyAvailable(r);
  check((r.phase === 'bank' || early) && picks(r) > 0 && c);
  const before = profile.changes.filter((x) => affected(c, x));
  const stored = c.kind === 'joker' && !canEquip(profile, c.id);
  const next = stored ? profile.changes : apply(profile.changes, c);
  build(next);
  profile.changes = next;
  const unlocked = c.kind === 'joker' && !profile.album.includes(c.id);
  if (unlocked) profile.album.push(c.id);
  r.picked.push({ ...c, previous: before, unlocked, stored, ...(early ? { earlyAt: r.step } : {}) });
}

// Store only the edits displaced by each pick. Undoing one pick must preserve
// unrelated permanent edits and picks, including changes made after a reload.
function affected(pick, change) {
  return (
    pick.id === change.id && (['drop', 'remove', 'copy'].includes(pick.kind) || pick.kind === change.kind)
  );
}

export function unbank(run, profile, index) {
  const pick = run.picked[index];
  check(
    pick && (run.phase === 'bank' || (['shop', 'portal'].includes(run.phase) && pick.earlyAt === run.step)),
  );
  const previous = pick.previous ?? run.initial.filter((c) => affected(pick, c));
  const next = [...profile.changes.filter((c) => !affected(pick, c)), ...previous];
  build(next);
  profile.changes = next;
  if (pick.unlocked) profile.album = profile.album.filter((id) => id !== pick.id);
  run.picked = run.picked.filter((c) => !affected(pick, c));
}
