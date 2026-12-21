// @ts-check
import { markRelic, grantRelic } from './fables.js';
import { firePay, dawnDuel, safeNames, tactic, tell } from './voyage.js';
import { createRng } from './rng.js';
import { ENHANCEMENTS, SUITS } from './cards.js';
import { jokers, price, effects } from './jokers.js';
import { canEquip, apply, build, check } from './destem.js';
import { createRound } from './round.js';
import { scoreHand } from './scoring.js';
import { layCache, takeBid, tableOffer, finishTableDeal } from './auction.js';
import { leader, chooseBot, signature, legalCards, suitOf, resolveCard } from './trick.js';

export const traits = {
  tray: ['Moon Dust', 'Get 20 extra chips for each trick you win.'],
  tea: ['Pulse', 'Score ×1.25 on every trick you win.'],
  cut: ['Trump Drive', 'Score ×1.5 when you win with a trump.'],
  link: ['Satellite', 'Score ×1.6 when the Sidecard scores.'],
  chase: ['Pursuit', 'Score ×1.65 when you win a trick a rival started.'],
};
export const names = safeNames;
export const stages = ['Small Blind', 'Big Blind', 'Boss Blind'];
export const targets = [160, 600, 1850, 5500, 14000, 30000];
export const bosses = {
  sessiz: ['Blackout', 'The Sidecard is locked. No swaps.'],
  zor: ['The Pact', 'Make your bid or stop the rival bidder.'],
  sabir: ['Slow Burn', 'The first two tricks score half points. The next six score ×1.5.'],
  yanci: ['Twin Suns', 'Double your score when the Sidecard scores.'],
  final: ['Supernova', 'Win with a trump to score ×1.5.'],
  agir: ['Gravity', 'The Boss target is 25% higher than usual.'],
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
const baseTarget = (r, step) =>
  step >= 18
    ? Math.round(
        70000 *
          1.24 ** (step - 18) *
          (r.tier >= 8 ? 1.5 : r.tier >= 2 ? 1.15 : 1) *
          (bossAt(r, step) === 'agir' ? 1.25 : 1),
      )
    : Math.round(
        (r.tier >= 8 ? 1.5 : r.tier >= 2 ? 1.15 : 1) *
          targets[Math.floor(step / 3)] *
          (step % 3 === 2 && r.order[Math.floor(step / 3) % r.order.length] === 'agir'
            ? 2.5
            : [1, 1.5, 2][step % 3]),
      );
export const targetAt = (r, step = r.step, flare = r.flareAt === step) =>
  Math.round(baseTarget(r, step) * (flare ? 1.2 : 1));
export const bossAt = (r, step = r.step) =>
  step % 3 === 2 ? r.order[Math.floor(step / 3) % r.order.length] : '';
export function newRun(seed, changes, dev = false, style = 'classic', tier = 1) {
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
          (c.enhancement ??= /** @type {import('./cards.js').Enhancement[]} */ (Object.keys(ENHANCEMENTS))[
            i % 4
          ]),
      );
  }
  return deck;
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
    discards: r.boss === 'sessiz' ? 0 : (r.style === 'trader' ? 4 : 2) - (r.tier >= 4 ? 1 : 0),
  });
  const value = (k) => round.hand.reduce((n, c) => n + (suitOf(c, k) === k ? 16 + c.rank : 0), 0);
  round.koz = [...SUITS].sort((a, b) => value(b) - value(a))[0];
  const others = [1, 2, 3].map(() => round.drawPile.splice(0, 8));
  const side = round.drawPile.shift();
  r.round = { ...round, stop: r.step, others, side, table: [], taken: [0, 0, 0, 0], misses: 0, history: [] };
  layCache(r.round, r.seed + ':' + r.step + (second ? ':again' : ''));
  r.round.rival = challenge(r.round);
  r.bid = 0;
  r.lastHand = null;
  r.reward = null;
  r.phase = 'bid';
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
  check(r.phase === 'bank' && r.retry && r.round.status === 'lost' && !r.picked.length && r.round.others);
  r.retry--;
  prepare(r, true);
}
// The fourth perk rotates after each boss. The conditional boosts have a two-pick limit.
export const perkOptions = (r) => ['tray', 'tea', 'cut', Math.floor(r.step / 3) % 2 ? 'chase' : 'link'];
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
  }
  if (r.phase === 'play' && s.contract > 0) for (let seat = s.contract; seat < 4; seat++) respond(s, seat);
}
// Spend surplus coins before bidding to plan a combo with the actual reserve.
export const scanCost = (r) => 10 + 2 * Math.floor(r.step / 3);
export const canScan = (r) => r.phase === 'bid' && r.step >= 3 && r.boss !== 'sessiz' && !r.round.scanned;
export function chooseSide(r, index) {
  const s = r.round;
  check(
    canScan(r) &&
      Number.isInteger(index) &&
      index >= 0 &&
      index < 3 &&
      s.drawPile[index] &&
      r.money >= scanCost(r),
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
  const perks = r.traits.map((id) => ({
    name: traits[id][0],
    id,
    hooks: {
      onHandScored: ({ scoringIds }) =>
        id === 'link'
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
      onHandScored: ({ scoringIds }) => {
        if (r.boss === 'sabir') return { xmult: s.handsPlayed < 2 ? 0.5 : 1.5 };
        if (r.boss === 'yanci' && scoringIds.includes(s.side.id)) return { xmult: 2 };
        if (r.boss === 'final' && suitOf(leader(table, s.koz).card, s.koz) === s.koz) return { xmult: 1.5 };
      },
    },
  };
  return scoreHand([...table.map((t) => t.card), s.side], s.hand, {
    koz: s.koz,
    handLevels: r.levels,
    jokers: [base, ...effects(held, s), ...perks, style, extra],
  });
}
function throwToTable(s, seat, card) {
  const played = resolveCard(card, s.table, s.koz);
  if (s.trumpBroken === false && suitOf(played, s.koz) === s.koz) s.trumpBroken = true;
  s.table.push({ seat, card: played });
}
function respond(s, seat) {
  const cards = s.others[seat - 1];
  const move = s.stop == null ? null : tell(s.stop, seat);
  const special = move == null ? null : signature(cards, s.table, s.koz, seat, move);
  const card =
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
    defend(s) &&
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
  s.hand[s.hand.indexOf(card)] = s.side;
  s.side = card;
  s.discardsLeft -= cost;
  s.discardsUsed += cost;
}
// When following, spend one swap on the scoring card, never on the lead or your legal cards.
export function turnSide(r) {
  const s = r.round;
  check(r.phase === 'play' && s.table.length && s.discardsLeft && s.drawPile.length);
  delete s.trade;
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
  const base = step % 3 === 2 || step >= 6 ? 2 : 1;
  return raising && r.broken ? base + 1 : base;
}
export function play(r, ids, swap = false) {
  check(r.phase === 'play' && ids.length === 1, 'Play one card on your turn.');
  const s = r.round;
  const card = legalCards(s.hand, s.table, s.koz, s.trumpBroken === false).find((c) => c.id === ids[0]);
  check(card, 'Match the leading rank or raise in the first suit if you can.');
  const index = s.hand.indexOf(card);
  if (swap) {
    check(!card.mirror, 'Play the Mirror Joker instead of trading it.');
    check(
      s.discardsLeft > 0 && !s.table.length,
      'You can only swap a card from your hand when you play first.',
    );
    exchange(s, card);
    return null;
  }
  delete s.trade;
  const before = s.table.length;
  s.hand.splice(index, 1);
  throwToTable(s, 0, card);
  for (let seat = 1; s.table.length < 4; seat++) respond(s, seat);
  const winner = leader(s.table, s.koz).seat;
  const result = winner === 0 && !r.classicTable ? scoreTrick(r, s.table) : null;
  const wasStopped = stopped(s);
  const points = r.classicTable && !winner ? 10 : (result?.score ?? 0);
  s.taken[winner]++;
  s.score += points;
  s.misses = winner
    ? Math.min(r.style === 'trader' ? 2 : Infinity, s.misses + (r.style === 'comeback' ? 2 : 1))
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
  if (!r.classicTable) markRelic(r, detail);
  s.history.push(detail);
  r.lastHand = detail;
  s.usedPile.push(...s.table.map((t) => t.card));
  s.table = [];
  if (r.classicTable) {
    if (!s.handsLeft) finishTableDeal(r);
    else if (winner) for (let seat = winner; seat < 4; seat++) respond(s, seat);
    return detail;
  }
  const hit = defend(s) ? stopped(s) : s.taken[0] >= r.bid;
  const duel = dawnDuel(r);
  const reached = s.score >= s.target && (!duel || (!s.handsLeft && duel.won));
  if (r.press) {
    r.press.won = winner === 0;
    if (!winner) r.levels[r.press.id] = (r.levels[r.press.id] ?? 1) + 1;
    s.status = 'won';
    settle(r, true);
  } else if (
    !defend(s) &&
    reached &&
    s.taken[0] + s.handsLeft < r.bid &&
    r.boss !== 'zor' &&
    !binding(r) &&
    s.taken[0] >= minimum(r)
  ) {
    // No outstanding score or contract decision. Unplayed tricks cannot earn a bonus.
    s.status = 'won';
    settle(r, false);
  } else if (
    reached &&
    s.taken[0] >= minimum(r) &&
    (!defend(s) || !s.handsLeft) &&
    (hit || (!s.handsLeft && r.boss !== 'zor' && (defend(s) || !binding(r))))
  ) {
    s.status = 'won';
    if (s.handsLeft && r.step !== 17) r.phase = 'claim';
    else settle(r, hit);
  } else if (!s.handsLeft) {
    s.status = 'lost';
    // The contract settles even if the score target was missed. A retry keeps this balance.
    s.contractPay = payout(r, hit).wager;
    r.money += s.contractPay;
    r.phase = 'bank';
  } else if (winner !== 0) {
    for (let seat = winner; seat < 4; seat++) respond(s, seat);
  }
  return detail;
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
  const wager = defend(s)
    ? defensePay(s)
    : hit
      ? bonus[r.bid] * (deckOf(r).held.includes('ihale') ? 2 : 1)
      : -penalty[r.bid];
  const interest = Math.min(r.tier >= 5 ? 2 : 5, Math.max(0, Math.floor(r.money / 5)));
  const spare = !hit ? 0 : Math.floor((s.handsLeft + Number(!!r.press)) / 2);
  const stake = r.press?.won === false ? risk(r) : 0;
  const gate = r.flareAt === r.step ? firePay(r.step) : 0;
  const total = 3 + (r.step % 3) + spare + interest + wager - stake + gate;
  return { wager, interest, spare, total, stake, gate };
}
export const bonusGoal = (r) => (r.boss && r.step < 17 ? r.round.target * 3 : 0);
export const freeRoll = (r) => !!r.reward?.over && !r.refresh;
function settle(r, hit) {
  r.reward = payout(r, hit);
  if (bonusGoal(r) && r.round.score >= bonusGoal(r)) r.reward.over = true;
  r.money += r.reward.total;
  r.broken = !hit && !defend(r.round) ? (r.broken || 0) + 1 : 0;
  if (!r.broken) r.reward.relic = grantRelic(r);
  const rival = r.round.rival?.seat;
  if (rival) {
    const [you, them] = [r.round.taken[0], r.round.taken[rival]];
    (r.duels ??= [])[r.step] = {
      rival,
      you,
      them,
      broken: r.broken,
      fire: r.flareAt === r.step,
      relic: r.reward.relic,
    };
    if (you > them) r.seals = (r.seals ?? 0) + 1;
  }
  if (r.step === 17 && r.flareAt === 17) r.fireVault = true;
  r.cleared++;
  r.phase = r.cleared === 18 ? 'bank' : r.boss ? 'trait' : 'shop';
  r.refresh = 0;
  if (r.phase !== 'bank') dealShop(r);
}
export function afterHours(r) {
  check(
    r.phase === 'bank' &&
      r.cleared === 18 &&
      r.step === 17 &&
      !r.endless &&
      !r.picked.length &&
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
export function nextRound(r, flare = false) {
  check(r.phase === 'portal' || (!flare && r.phase === 'shop'));
  r.step++;
  r.flareAt = flare ? r.step : null;
  prepare(r);
}

function dealShop(r) {
  const rng = createRng([r.seed, r.step, 'shop', r.refresh].join(':'));
  const { held } = deckOf(r);
  const ids = rng.shuffle(Object.keys(jokers).filter((id) => !held.includes(id)));
  const kind = rng.pick(Object.keys(services));
  const hand = rng.pick([
    ...new Set(
      r.round.history?.map((t) => t.result?.handType).filter(Boolean) ?? [
        r.lastHand?.handType || 'HIGH_CARD',
      ],
    ),
  ]);
  r.purchased = [];
  r.offers = [
    ...ids.slice(0, 2).map((id) => ({ kind: 'joker', id, price: price(id) + Math.floor(held.length / 2) })),
    { kind: 'level', id: hand, price: 2 + (r.levels[hand] || 1) },
    { kind, price: { remove: 4, copy: 6, suit: 4, boost: 5 }[kind] },
  ];
  if (r.tier >= 6) r.offers.forEach((o) => o.price++);
  if (r.endless) {
    const nights = Math.max(0, r.step - 17);
    for (const o of r.offers) o.price += o.kind === 'level' ? 12 + nights : 5 + Math.floor(nights / 2);
  }
}
export function reroll(r) {
  check(r.phase === 'shop');
  if (!freeRoll(r)) {
    if (r.seals >= 3) r.seals -= 3;
    else {
      check(r.money >= 5 + r.refresh);
      r.money -= 5 + r.refresh;
    }
  }
  r.refresh++;
  dealShop(r);
}
export function sell(r, id) {
  check(r.phase === 'shop' && deckOf(r).held.includes(id));
  r.changes = r.changes.filter((c) => c.kind !== 'joker' || c.id !== id);
  r.money += Math.floor(price(id) / 2);
}
export function tradeIn(r, i, id) {
  check(r.phase === 'shop' && r.offers[i]?.kind === 'joker' && deckOf(r).held.length === 5);
  // Only commit after both operations succeed.
  const draft = { ...r, offers: [...r.offers], purchased: [...(r.purchased ?? [])] };
  sell(draft, id);
  buy(draft, i);
  draft.purchased[i].traded = id;
  draft.purchased[i].price = r.money - draft.money;
  Object.assign(r, draft);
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
        check(
          value !== card.enhancement && Object.hasOwn(ENHANCEMENTS, value),
          'Choose a different enhancement.',
        );
      if (o.kind === 'suit')
        check(value !== card.suit && SUITS.some((s) => s === value), 'Choose a different suit.');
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

export const picks = (r) =>
  1 +
  Math.min(3, Math.floor(r.cleared / 6)) +
  Number(r.cleared >= 18) +
  Number(!!r.fireVault && r.cleared >= 18) -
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
export function bank(r, profile, index) {
  const c = options(r)[index];
  check(r.phase === 'bank' && picks(r) > 0 && c);
  const before = profile.changes.filter((x) => affected(c, x));
  const stored = c.kind === 'joker' && !canEquip(profile, c.id);
  const next = stored ? profile.changes : apply(profile.changes, c);
  build(next);
  profile.changes = next;
  const unlocked = c.kind === 'joker' && !profile.album.includes(c.id);
  if (unlocked) profile.album.push(c.id);
  r.picked.push({ ...c, previous: before, unlocked, stored });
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
  check(run.phase === 'bank' && pick);
  const previous = pick.previous ?? run.initial.filter((c) => affected(pick, c));
  const next = [...profile.changes.filter((c) => !affected(pick, c)), ...previous];
  build(next);
  profile.changes = next;
  if (pick.unlocked) profile.album = profile.album.filter((id) => id !== pick.id);
  run.picked = run.picked.filter((c) => !affected(pick, c));
}
