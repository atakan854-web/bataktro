import { circuit, blindName, paths, limit } from './blinds.js';
// Solo campaign. The route index and the illustrated location are independent.
import { check } from './destem.js';
import { suitOf, legalCards } from './trick.js';
import { destination } from './voyage.js';
import { distinctSuits, SUITS, SUIT_SYMBOL, rankLabel } from './cards.js';
import { jokers } from './jokers.js';
import { trail } from './escape.js';

export const crews = {
  minnow: [
    'Minnow',
    'Two through seven',
    'Score +16 chips per low card on the table. Win with one to refill a swap once per deal.',
    'simit',
    'kibrit',
    'Low win also banks 2 ¤.',
  ],
  rook: [
    'Rook',
    'Take the high road',
    'Win without trump for ×2. A trump win scores ×0.7.',
    'gok',
    'lale',
    'A plain win with a face card earns a Focus.',
  ],
  moth: [
    'Moth',
    'Lose to build Grit',
    'Start with one swap. Losses give double Grit. Spend it all on your next win.',
    'son',
    'kale',
    'Three Grit turns your next win into ×2.',
  ],
  twin: [
    'Echo',
    'Pair your own card',
    'Match your rank to any other card for +6 mult. Start with Pair level 2.',
    'kale',
    'fincan',
    'Matching your own rank restores a swap.',
  ],
  fox: [
    'Fox',
    'Read the rival',
    'Start with two extra Focus. Fool a rival without a high card for 3 extra coins. Win after a ploy for ×2.',
    'ihale',
    'cay',
    'Successful bluffs refund Focus.',
  ],
  thief: [
    'Magpie',
    'Steal the Sidecard',
    'Take a trick a rival opened for +5 mult. Trade in a winning Sidecard even as bidder.',
    'nazar',
    'kibrit',
    'A win after a defensive trade scores ×2.',
  ],
  smith: [
    'Smith',
    'Temper a suit',
    'Start with three swaps. Each swap this deal adds +2 mult to wins.',
    'kibrit',
    'aga',
    'With two swaps spent, trump wins give +40 chips.',
  ],
  star: [
    'Stargazer',
    'Chase all four suits',
    'Three suits in the scoring five add 25 chips. All four add 70 instead.',
    'dolmus',
    'gok',
    'Four suits restore one Focus and one swap.',
  ],
};
export const wardens = {
  ice: ['Rime’s frost', 'Two neighbors fuse, up to Ace. Win with and without trump.'],
  loom: ['Lace’s thread', 'Win the last trick or take five tricks.'],
  wax: ['Bram’s hive', 'Break the wax with two different winning combos or three wins.'],
  tide: ['The tide bell', 'Trump rotates ♠ → ♥ → ♦ → ♣ after every two tricks.'],
  ember: ['Pyre’s cage', 'Win after a loss to open the cage. Four wins also break it.'],
  dawn: ['Vesper’s eclipse', 'Beat Vesper in suns. Each trick is worth one sun, the last is worth three.'],
};
export function wardenRule(r, id = r.boss) {
  if (circuit(r) && id === 'wax')
    return 'Win with 2 combos or win 4 tricks. Bram halves repeats of your last winning combo.';
  if (circuit(r) && id === 'ember')
    return 'Pyre fetches a new Sidecard after a loss. Win after losing, or win 4.';
  return wardens[id][1];
}
export const roads = {
  frost: {
    place: 9,
    boss: 11,
    id: 'ice',
    puzzle: 9,
    name: 'Cross the ice',
    story: 'A crown of ice drifts under your feet. Rime waits on the far shore.',
    gift: 'Snowcap',
    rule: 'Win without trump for ×1.8.',
  },
  kite: {
    place: 12,
    boss: 14,
    id: 'loom',
    puzzle: 12,
    name: 'Cut the kite loose',
    story: 'The thread leads straight to Lace. Follow it above the clouds.',
    gift: 'Tailwind',
    rule: 'Every trick you win adds +2 mult to later wins.',
  },
  honey: {
    place: 1,
    boss: 2,
    id: 'wax',
    puzzle: 1,
    name: 'Follow the bees',
    story: 'Pip stole a wax key. Steal it back before the hive wakes.',
    gift: 'Honeycomb',
    rule: 'When your Sidecard scores, add 30 chips.',
  },
  reef: {
    place: 7,
    boss: 8,
    id: 'tide',
    puzzle: 4,
    name: 'Dive into the reef',
    story: 'The tide bell is silent. Read the choir’s hands to find the missing note.',
    gift: 'Sea glass',
    rule: 'Win a trick you did not open for +3 mult.',
  },
  spark: {
    place: 3,
    boss: 5,
    id: 'ember',
    puzzle: 3,
    name: 'Free the firebird',
    story: 'Ash built a cage for the sun. Slip into the forge and steal the hinges.',
    gift: 'Cinder',
    rule: 'After a loss, your next win adds 45 chips.',
  },
  moon: {
    place: 15,
    boss: 17,
    id: 'dawn',
    puzzle: 4,
    name: 'Wake the moon',
    story: 'A night lily needs the dark. Promise Vesper a dawn that will leave room for dusk.',
    gift: 'Moon seed',
    rule: 'Opening a winning trick adds +4 mult.',
  },
};
export { limit };
export const progress = (r) => (blindName(r) || 'Gate') + ' ' + (r.step + 1) + '/' + limit(r);
export const place = (r) => r.round?.stop ?? r.step;
export const deckName = (r) => crews[r.flight?.deck]?.[0];
export function beginFlight(r, deck) {
  check(Object.hasOwn(crews, deck) && !r.round && !r.step && !r.daily && !r.classicTable && !r.flight);
  r.flight = { deck, focus: deck === 'fox' ? 5 : 3, roads: [], links: [], log: [], wins: 0 };
  if (deck === 'twin') r.levels.PAIR = 2;
}
export function choices(r) {
  const f = r.flight;
  if (!f || r.phase !== 'portal') return [];
  const stage = r.step + 1;
  if (circuit(r)) {
    if (stage === 1 || stage === 4) return paths(r, Number(stage === 4));
    if (stage === 5) return ['spy', 'purse'];
    if (stage % 4 === 2) return ['steady', 'raid'];
    return ['face', 'fire'];
  }
  if (stage === 1 && f.letter) return ['frost', 'kite'];
  if (stage === 1) return ['honey', 'reef'];
  if (stage === 3) return ['spark', 'moon'];
  if (stage === 4) return ['mirror', 'raid'];
  return [f.roads.at(-1), 'fire'];
}
export function routeInfo(r, id) {
  const stage = r.step + 1;
  const path = roads[r.flight.roads.at(-1)];
  if (circuit(r)) {
    if (stage === 1) {
      const road = roads[id];
      return {
        ...road,
        place: road.id === 'tide' ? 6 : road.place,
        puzzle: null,
        goal: 'Left seat opens the bid. Win 2+ tricks.',
      };
    }
    if (stage === 5 || stage % 4 === 2) {
      // The scouts patrol a different shore from the escape and its boss.
      const prior = { reef: 6, honey: 1, frost: 9 }[r.flight.roads[0]];
      const scouts = [1, 6, 9].filter((i) => i !== prior);
      const firstRight = prior === 9 ? [10, 7] : [7, 10];
      const spare = firstRight[Number(r.flight.log[1] !== 'raid')];
      const place =
        stage === 5
          ? scouts[Number(id === 'purse')]
          : stage === 2
            ? firstRight[Number(id === 'raid')]
            : id === 'raid'
              ? spare
              : path.boss - 1;
      const duel = id === 'raid',
        spy = id === 'spy' || id === 'steady';
      const side = stage === 5 ? 'Left' : 'Right';
      return {
        place,
        duel,
        name: duel ? 'Challenge the dealer' : spy ? 'Read the opening' : 'Raise the stakes',
        goal:
          side +
          ' opens. ' +
          (duel
            ? 'Beat the bidder on tricks. Meet any bid you make.'
            : 'Take at least ' + (stage === 5 ? 2 : 3) + ' tricks.'),
        story: duel
          ? 'Win a Vault pick at a higher target.'
          : spy
            ? 'Two rivals each reveal one card.'
            : 'The pot is yours if you win your bid or break theirs.',
        rule: duel
          ? '+1 Vault pick'
          : spy
            ? 'Two marked cards · +1 swap'
            : '+25% target · +7 ¤ for the contract',
      };
    }
  }
  if (stage === 1 || stage === (circuit(r) ? 4 : 3)) {
    const road = roads[id];
    const puzzle = trail(road.puzzle, stage === 1 && r.round.escape?.glass);
    return {
      ...road,
      puzzle,
      goal: puzzle.exact
        ? 'Take exactly one trick'
        : puzzle.glass
          ? 'See all cards. Win the last trick.'
          : [...puzzle.pattern].map((x) => (x === 'W' ? 'Win' : 'Lose')).join(' → ') +
            ' · match ' +
            puzzle.need,
    };
  }
  if (!circuit(r) && stage === 4) {
    if (id === 'raid')
      return {
        place: path.id === 'dawn' ? 16 : 4,
        name: 'Challenge the dealer',
        goal: 'Beat the bidder on tricks. If you raise, meet your bid.',
        story: 'Stake your safe passage for a permanent Vault pick.',
        rule: 'Win +1 Vault pick',
        duel: true,
      };
    return {
      place: path.id === 'dawn' ? 13 : 10,
      name: 'Slip past the guards',
      goal: 'See all cards. Win the last of four tricks.',
      puzzle: trail(10),
      story: 'The sentries play with open hands. Leave them a false trail.',
      rule: '+1 Focus on clear',
    };
  }
  const hot = id === 'fire';
  return {
    place: path.boss,
    boss: path.boss,
    name: hot ? 'Risk the fire' : 'Face ' + destination(path.boss).names[1],
    goal:
      (circuit(r)
        ? path.id === 'dawn'
          ? 'Win 3+ tricks. Meet any bid you make. '
          : 'Win 3+ tricks. Meet your bid or beat the boss on defense. '
        : '') + wardenRule(r, path.id),
    story:
      path.id === 'ice'
        ? 'Rime dares you to take the crown with two kinds of victory.'
        : path.id === 'loom'
          ? 'Lace will cut the final thread. Save one trick for her.'
          : path.id === 'wax'
            ? 'Bram has sealed the dawn in wax to feed the hive.'
            : path.id === 'tide'
              ? 'Skiff rings the bell. Every second trick turns the tide.'
              : path.id === 'ember'
                ? 'Pyre locks the door behind you. Let the firebird fly.'
                : 'Vesper wants one last night. Play for the hour of sunrise.',
    rule: hot
      ? (stage === limit(r) - 1 ? '+1 Vault pick' : circuit(r) ? '+6 ¤ and +1 Focus' : '+4 ¤ and +1 Focus') +
        ' if defending or bid met'
      : 'Standard stakes',
  };
}
export function setRoute(r, id) {
  check(choices(r).includes(id), 'That path is closed.');
  const next = routeInfo(r, id),
    f = r.flight;
  if (next.id) f.roads.push(id);
  f.place = next.place;
  f.plan = next.puzzle;
  f.log.push(id);
  const step = r.step + 1;
  if (next.puzzle) r.escapeAt = step;
  else delete r.escapeAt;
  if (next.boss != null && !next.id) r.order[Math.floor(step / 3)] = roads[f.roads.at(-1)].id;
  if (next.duel) r.showdown = { step, binding: true, target: flightTarget(r, step, true) };
  r.flareAt = id === 'fire' ? step : null;
}
export function flightTarget(r, step, raid = false, route = r.flight?.log?.[step - 1]) {
  const base = (
    circuit(r)
      ? [300, 680, 1250, 2400, 2100, 3700, 5400, 8500]
      : r.flight?.letter
        ? [360, 960, 2450]
        : [220, 480, 1050, 1500, 2400, 4800]
  )[step];
  // The first shops matter less with an established deck. Higher tiers front-load
  // the challenge without reading the player's inventory or changing a live deal.
  const pressure = [0, 1, 1.25, 1.5, 1.8, 2.1, 2.4, 3][(r.tier || 1) - 1];
  const tier = 1 + pressure * [4, 2.5, 1.6, 1.2, 1, 0.8, 0.75, 0.7][step];
  return Math.round(
    base *
      tier *
      (raid ? 1.35 : circuit(r) && step === 5 && route === 'purse' ? 1.25 : r.flareAt === step ? 1.2 : 1),
  );
}
export function flightDeal(r) {
  const f = r.flight,
    s = r.round;
  if (!f) return;
  if (circuit(r) && ['steady', 'spy'].includes(f.log.at(-1))) {
    s.spy = true;
    s.discardsLeft++;
  }
  if (f.deck === 'smith') s.discardsLeft++;
  if (f.deck === 'moth') s.discardsLeft = Math.max(1, s.discardsLeft - 1);
  // Draw a thematic Sidecard from actual reserves. Never touch a rival or the sealed four.
  const wants = {
    minnow: (c) => c.rank <= 5,
    rook: (c) => c.rank >= 11 && c.rank <= 13,
    moth: (c) => c.rank === 14,
    twin: (c) => s.hand.some((x) => x.rank === c.rank),
    fox: (c) => c.rank === 12,
    thief: (c) => c.rank >= 12,
    smith: (c) => c.suit === s.koz,
    star: (c) => !s.hand.some((x) => x.suit === c.suit),
  };
  const i = s.drawPile.findIndex((c) => !c.mirror && wants[f.deck](c));
  if (i >= 0) [s.side, s.drawPile[i]] = [s.drawPile[i], s.side];
}
export const linkActive = (r, held) => !!r.flight && held.includes(crews[r.flight.deck][4]);
const paired = (card, all) => all.some((c) => c.id !== card.id && c.rank === card.rank);
const low = (card) => card.rank <= 7;
export function giftStarts(r, id) {
  if (circuit(r)) return id === r.flight.roads[1] ? 5 : 2;
  return id === 'spark' || id === 'moon' ? 4 : 2;
}
export function flightEffects(r, table, held) {
  if (!r.flight) return [];
  const s = r.round,
    f = r.flight,
    deck = f.deck,
    own = table.find((x) => !x.seat).card;
  const cards = [...table.map((t) => t.card), s.side],
    trump = suitOf(own, s.koz) === s.koz;
  const opening = !table[0].seat;
  const link = linkActive(r, held);
  const hook = (id, name, fn) => ({ id, name, hooks: { onHandScored: fn } });
  const result = [
    hook('crew', crews[deck][0], () => {
      if (deck === 'minnow') return { chips: 16 * cards.filter(low).length };
      if (deck === 'rook') return { xmult: trump ? 0.7 : 2 };
      if (deck === 'twin' && paired(own, cards)) return { mult: 6 };
      if (deck === 'fox' && s.ploy) return { xmult: 2 };
      if (deck === 'thief' && !opening) return { mult: 5 };
      if (deck === 'smith') return { mult: 2 * s.discardsUsed };
      if (deck === 'star')
        return { chips: distinctSuits(cards) === 4 ? 70 : distinctSuits(cards) === 3 ? 25 : 0 };
    }),
  ];
  for (const id of f.roads) {
    if (r.step < giftStarts(r, id)) continue;
    result.push(
      hook(id, roads[id].gift, ({ scoringIds }) => {
        if (id === 'frost' && !trump) return { xmult: 1.8 };
        if (id === 'kite' && s.taken[0]) return { mult: 2 * s.taken[0] };
        if (id === 'honey' && scoringIds.includes(s.side.id)) return { chips: 30 };
        if (id === 'reef' && !opening) return { mult: 3 };
        if (id === 'spark' && s.misses) return { chips: 45 };
        if (id === 'moon' && opening) return { mult: 4 };
      }),
    );
  }
  if (s.allyAt === s.handsPlayed)
    result.push(
      hook('favor', 'Favor', ({ scoringIds }) => {
        if (r.traits.includes('skiff') || scoringIds.includes(s.side.id)) return { xmult: 2 };
      }),
    );
  if (link)
    result.push(
      hook('bond', crews[deck][0] + ' link', () => {
        if (deck === 'moth' && s.misses >= 3) return { xmult: 2 };
        if (deck === 'thief' && (s.tradedCard ?? s.trade?.incoming) === own.id) return { xmult: 2 };
        if (deck === 'smith' && s.discardsUsed >= 2 && trump) return { chips: 40 };
      }),
    );
  return result;
}
export function bossReady(r) {
  const s = r.round;
  if (r.boss === 'ice')
    return (
      new Set(
        s.history.filter((t) => !t.winner).map((t) => suitOf(t.table[t.before].card, t.trump) === t.trump),
      ).size === 2
    );
  if (r.boss === 'loom') return s.taken[0] >= 5 || (!s.handsLeft && s.history.at(-1)?.winner === 0);
  if (r.boss === 'wax')
    return (
      s.taken[0] >= (circuit(r) ? 4 : 3) ||
      new Set(s.history.filter((t) => !t.winner).map((t) => t.name)).size >= 2
    );
  if (r.boss === 'ember')
    return s.taken[0] >= 4 || s.history.some((t, i) => !t.winner && s.history[i - 1]?.winner > 0);
  return true;
}
export function bossHint(r) {
  const s = r.round;
  if (r.boss === 'ice') {
    const prev = s.history.find((t) => !t.winner);
    return bossReady(r)
      ? 'Ice broken ✓'
      : !prev
        ? 'Win with and without trump'
        : suitOf(prev.table[prev.before].card, prev.trump) === prev.trump
          ? 'Win without trump'
          : 'Win with trump';
  }
  if (r.boss === 'loom') return bossReady(r) ? 'Thread secured ✓' : 'Win the last trick or take 5';
  if (r.boss === 'wax') {
    const need = (circuit(r) ? 4 : 3) - s.taken[0];
    return bossReady(r)
      ? 'Wax broken ✓'
      : s.taken[0]
        ? 'New combo or ' + need + (need === 1 ? ' more win' : ' more wins')
        : circuit(r)
          ? 'Vary combos or win 4 · Repeat ×0.5'
          : 'Win with 2 combos or win 3';
  }
  if (r.boss === 'ember')
    return bossReady(r)
      ? 'Cage open ✓'
      : s.misses
        ? 'Win now to break the cage'
        : 'Win after a loss or win 4';
  if (r.boss === 'tide')
    return s.handsPlayed < 6
      ? 'Next trump ' +
          SUIT_SYMBOL[SUITS[(SUITS.indexOf(s.koz) + 1) % 4]] +
          ' in ' +
          (2 - (s.handsPlayed % 2))
      : 'Last tide';
  return '';
}
export const ployReady = (r) =>
  !!(
    r.flight &&
    r.phase === 'play' &&
    r.flight.focus &&
    !r.press &&
    !r.round.ploy &&
    !r.round.ployUsed &&
    r.round.table.length < 3
  );
export function setPloy(r, kind, seat) {
  const s = r.round;
  check(
    ployReady(r) &&
      ['bait', s.escape?.glass ? 'predict' : 'bluff'].includes(kind) &&
      Number.isInteger(seat) &&
      seat >= 1 &&
      seat <= 3 &&
      !s.table.some((x) => x.seat === seat),
  );
  check(kind !== 'bluff' || !s.table.length, 'Bluff only when leading.');
  s.ploy = { kind, seat };
}
export function ployReply(s, seat) {
  const p = s.ploy;
  if (!p || p.seat !== seat || p.kind === 'predict') return;
  const hand = s.others[seat - 1],
    options = legalCards(hand, s.table, s.koz);
  const lead = suitOf(s.table[0].card, s.koz);
  // A bluff claims a second high card behind the lead. A rival with a face in suit calls it.
  p.called = p.kind === 'bluff' && hand.some((c) => !c.mirror && suitOf(c, s.koz) === lead && c.rank >= 11);
  p.trueClaim = s.hand.some((c) => !c.mirror && suitOf(c, s.koz) === lead && c.rank >= 11);
  const strength = (c) => (c.mirror ? 100 : c.rank + (suitOf(c, s.koz) === s.koz ? 20 : 0));
  const sorted = [...options].sort((a, b) => strength(a) - strength(b));
  const chosen = p.kind === 'bait' || p.called ? sorted.at(-1) : sorted[0];
  p.card = chosen.mirror ? 'Mirror' : rankLabel(chosen.rank) + SUIT_SYMBOL[chosen.suit];
  return chosen;
}
export function resolveFlight(r, t, held) {
  if (!r.flight) return;
  const s = r.round,
    f = r.flight,
    deck = f.deck;
  const own = t.table[t.before].card;
  if (s.allyAt === s.handsPlayed - 1) t.ally = r.traits.includes('bram') ? 'Bram' : 'Skiff';
  const cards = [...t.table.map((x) => x.card), s.side];
  const link = linkActive(r, held);
  let cash = 0,
    energy = 0,
    swap = 0;
  if (s.ploy) {
    const p = s.ploy;
    f.focus--;
    s.ployUsed = true;
    if (p.kind === 'predict') cash += t.winner === p.seat ? 5 : -3;
    if (p.kind === 'bluff') {
      const ok = !p.called || (p.trueClaim && t.winner === 0);
      cash += ok ? (deck === 'fox' && !p.trueClaim ? 6 : 3) : -3;
      if (link && deck === 'fox' && ok) energy++;
    }
    t.ploy = { ...p, coins: cash };
    delete s.ploy;
  }
  if (!t.winner) {
    if (deck === 'minnow' && low(own) && !s.lowWon) {
      s.lowWon = true;
      swap++;
      if (link) cash += 2;
    }
    if (
      link &&
      deck === 'rook' &&
      suitOf(own, s.koz) !== s.koz &&
      cards.some((c) => c.rank >= 11 && c.rank <= 13)
    )
      energy++;
    if (link && deck === 'twin' && paired(own, cards)) swap++;
    if (link && deck === 'star' && distinctSuits(cards) === 4) {
      energy++;
      swap++;
    }
    if (link && (t.result.events.some((e) => e.jokerId === 'bond') || energy || swap)) t.link = true;
  }
  if (link && (t.link || energy) && !f.links.includes(deck)) f.links.push(deck);
  if (energy) {
    energy = Math.min(6 - f.focus, energy);
    f.focus += energy;
  }
  if (cash) r.money += cash;
  if (!s.handsLeft) swap = 0;
  if (swap) s.discardsLeft += swap;
  t.earned = { cash, swap, energy };
  t.trump = s.koz;
  if (circuit(r) && r.boss === 'ember' && t.winner && s.handsLeft && s.drawPile.length) {
    s.drawPile.push(s.side);
    s.side = s.drawPile.shift();
    t.fetched = s.side;
  }
  delete s.tradedCard;
  if (r.boss === 'tide' && s.handsLeft && s.handsPlayed % 2 === 0)
    s.koz = SUITS[(SUITS.indexOf(s.koz) + 1) % 4];
}
export const bondText = (r) =>
  crews[r.flight.deck][0] + ' + ' + jokers[crews[r.flight.deck][4]][0] + ' · ' + crews[r.flight.deck][5];
// Commit before seeing the second chapter's cards. Unused predictions expire
// with the run. A lost bet never voids a normal win or an earlier Vault pick.
export const stakeCost = 18;
export function callFinal(r, kind) {
  check(circuit(r) && r.phase === 'shop' && r.step === 3 && r.cleared === 4);
  const f = r.flight;
  if (kind === 'cancel') {
    check(f.call);
    delete f.call;
    r.money += stakeCost;
    return;
  }
  check(!f.call && ['trump', 'plain'].includes(kind) && r.money >= stakeCost);
  r.money -= stakeCost;
  f.call = kind;
}
export function finalCall(r) {
  const kind = r.flight?.call;
  if (!kind || !circuit(r)) return;
  const trump = kind === 'trump';
  const count =
    r.step === 7
      ? r.round.history.filter(
          (t) => !t.winner && (suitOf(t.table[t.before].card, t.trump) === t.trump) === trump,
        ).length
      : 0;
  return { count, goal: trump ? 'with trump' : 'without trump', won: count >= 2 && r.cleared === 8 };
}
export function restoreFocus(r) {
  check(r.flight && r.phase === 'shop' && r.money >= 6 && r.flight.focus < 6);
  r.flight.focus++;
  r.money -= 6;
}
export const flightName = (r, id) =>
  id === 'crew' ? deckName(r) : id === 'bond' ? 'Link' : id === 'favor' ? 'Favor' : roads[id]?.gift;
export const allyOf = (r) => r.flight && r.traits.find((id) => id === 'bram' || id === 'skiff');
// The artist can only paint a face that has been seen. No reserve or future hand leaks.
export function favors(r) {
  const s = r.round,
    ally = allyOf(r);
  if (!ally || r.phase !== 'play' || s.allyAt != null || s.trade || r.press) return [];
  if (ally === 'skiff') return s.table.length ? [] : SUITS.filter((k) => k !== s.koz);
  const seen = new Map();
  for (const { table } of s.history)
    for (const t of table) {
      if (!t.seat) continue;
      const { rank, suit } = t.card;
      if (rank !== s.side.rank || suit !== s.side.suit) seen.set(suit + rank, { suit, rank, seat: t.seat });
    }
  return [...seen.values()];
}
export function summon(r, index) {
  const s = r.round,
    option = favors(r)[index];
  check(Number.isInteger(index) && option, 'No favor available.');
  s.allyBefore = { side: s.side, koz: s.koz };
  s.allyAt = s.handsPlayed;
  if (typeof option === 'string') s.koz = option;
  else s.side = { ...s.side, suit: option.suit, rank: option.rank, enhancement: null, painted: true };
}
export function undoFavor(r) {
  const s = r.round;
  check(r.phase === 'play' && s.allyBefore && s.allyAt === s.handsPlayed);
  s.side = s.allyBefore.side;
  s.koz = s.allyBefore.koz;
  delete s.allyAt;
  delete s.allyBefore;
}
export const letterFor = (r) =>
  r.flight && r.round.rival ? { place: place(r), seat: r.round.rival.seat, deck: r.flight.deck } : null;
export function acceptLetter(r, letter) {
  check(r.flight && !r.step && r.phase === 'bid' && letter && Object.hasOwn(crews, letter.deck));
  const person = destination(letter.place).names[letter.seat];
  Object.assign(r.flight, {
    letter,
    place: letter.place,
    plan: {
      glass: true,
      name: person + '’s challenge',
      pattern: '---',
      need: 1,
      foe: letter.seat,
      story: 'Win more tricks than ' + person + ' in three open tricks. Ties lose.',
    },
  });
  r.escapeAt = 0;
}
