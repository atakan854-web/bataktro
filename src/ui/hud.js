import { surface, helm } from './surfaces.js';
import { orderFrom, blindName, circuit } from '../core/blinds.js';
import {
  finalCall,
  limit,
  allyOf,
  flightName,
  deckName,
  bossHint,
  bossReady,
  ployReady,
} from '../core/flight.js';
import { favorButton, playNote } from './expedition.js';
let displayingTrump = '';
// @ts-check
import './board.css';
import { call, canShift, shiftIndex, shadow, shadowCost } from '../core/escape.js';
import { rail, realm } from './insignia.js';
import { waitForTable } from './orientation.js';
import { crown } from './horizon.js';
import { cardFlight, flash, gather, dealIn } from './flight.js';
import { face, cheeringFrog } from './players.js';
import { keeper } from './keepers.js';
import { destination, crew, firePay, dawnDuel, tellLine, tells } from '../core/voyage.js';
import { token } from './tokens.js';
import { marks, markedName, hasSkill } from '../core/rivalry.js';
import { nightNo, goalText } from './journey.js';
import { jokers } from '../core/jokers.js';
import { HANDS } from '../core/evaluate.js';
import { distinctSuits, sortCards, rankLabel, SUIT_SYMBOL } from '../core/cards.js';
import {
  deckOf,
  bonusGoal,
  openingGoal,
  bonusLevel,
  canCounter,
  exitOffer,
  rescueCard,
  defend,
  stopped,
  defensePay,
  stopBonus,
  penalty,
  risk,
  traits,
  bosses,
  stages,
  scoreTrick,
  minimum,
  mustBid,
  refundSwaps,
  inDuel,
} from '../core/run.js';
import { leader, obligation, resolveCard, suitOf } from '../core/trick.js';
import { createSceneContext } from '../render/scene.js';
import { TableView } from '../render/table.js';
import {
  app,
  $,
  fmt,
  card,
  btn,
  ib,
  suit,
  top,
  jokerList,
  toast,
  tone,
  flick,
  winReason,
  suitNames,
} from './common.js';

const canvas = /** @type {HTMLCanvasElement} */ ($('scene'));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let names = crew(null);
const portrait = (i) => (run.classicTable ? face(i) : keeper(run.round.stop ?? 0, i));
let view,
  run,
  hand = [],
  selected = '',
  userPicked = false,
  busy = false,
  bySuit = true,
  fast = localStorage.getItem('bataktro.fast') === '1';
export const blocked = () => busy;
export const active = () => !!run;
export const ordered = () => (selected ? [selected] : []);
export function clearBoard() {
  $('floaters').replaceChildren();
  canvas.hidden = true;
  view?.clear();
  selected = '';
  hand = [];
  run = null;
  delete app.dataset.ready;
  app.classList.remove('playing', 'classic-table');
}
function anchors() {
  const box = $('space')?.getBoundingClientRect();
  return box
    ? { top: box.top, bottom: box.bottom, colLeft: box.left, colWidth: box.width }
    : { top: 0, bottom: 600, colLeft: 0, colWidth: 400 };
}
function layout() {
  if (!run) return;
  const useHtml =
    (run.classicTable && $('space').clientWidth < 610) || $('space').clientHeight < 139 || innerHeight <= 570;
  if (!useHtml && view === undefined) {
    try {
      view = new TableView(createSceneContext(canvas), anchors);
      view.onCardTap = select;
    } catch {
      view = null;
    }
  }
  // Keep the same touch layout for the whole deal, even as the hand shrinks.
  canvas.hidden = !view || useHtml;
  $('keys').classList.toggle('assist', !canvas.hidden);
  if (!canvas.hidden) {
    view.selected = new Set(ordered());
    const entering = !view.handIds.length;
    view.setHand(hand, entering ? hand.map((c) => c.id) : []);
  }
}
const label = (c) => (c.mirror ? 'Mirror Joker' : rankLabel(c.rank) + SUIT_SYMBOL[c.suit] + '︎');
const legalMoves = (s) => obligation(hand, s.table, s.koz, run.classicTable && !s.trumpBroken);
const trickCount = (s) => 'Trick ' + (s.handsPlayed + 1) + '/' + (s.handsPlayed + s.handsLeft);
const ordinals = ['1st', '2nd', '3rd', '4th'];
function prompt(o, s) {
  const name = suitNames[o.suit];
  if (o.rule === 'match') return 'Match the ' + rankLabel(o.rank) + ' to lead';
  if (o.match)
    return (
      'Match ' +
      rankLabel(o.rank) +
      (o.rule === 'cut' ? ' or play trump' : ' or raise in ' + SUIT_SYMBOL[o.suit] + '︎')
    );
  switch (o.rule) {
    case 'locked':
      return 'Lead with a non-trump';
    case 'raise':
      return 'Beat ' + rankLabel(o.rank) + ' in ' + name;
    case 'follow':
      return 'Follow ' + name;
    case 'cut':
      return 'Play trump · ' + name;
    case 'free':
      return 'Play any card';
    default:
      return s.handsPlayed ? 'You won · Lead again' : 'Lead with one card';
  }
}
// Explain why a reply is unique, even when a power can change its result.
function onlyReply(o, pick) {
  const rule = { match: 'matches', raise: 'can raise', follow: 'can follow', cut: 'can cut' }[o.rule];
  return rule ? 'Only ' + label(pick) + ' ' + rule : 'Last card · ' + label(pick);
}
function contractProgress(s) {
  if (s.escape?.glass) return s.taken[0];
  if (s.escape) return s.escape.hits + ' / ' + s.escape.need;
  const seat = s.contract > 0 ? s.contract : 0;
  const goal = defend(s) ? s.promise : run.bid;
  return (
    s.taken[seat] +
    (goal ? ' / ' + goal : '') +
    (goal && s.taken[seat] >= goal ? ' ✓' : stopped(s) ? ' ✕' : '')
  );
}
function runningPoints(s, i) {
  const secured = s.taken[i] * 10;
  if (i !== s.contract || s.taken[i] >= s.promise) return run.points[i] + secured;
  return run.points[i] - (s.taken[i] + s.handsLeft < s.promise ? s.promise * 10 : 0);
}
function mission() {
  const s = run.round;
  if (run.classicTable) {
    const target = s.promise - s.taken[s.contract];
    if (defend(s)) {
      if (stopped(s)) return 'Bid broken · Each win earns 10 points';
      if (target <= 0) return names[s.contract] + ' made the bid · +10 per win';
      return names[s.contract] + ' needs ' + target + ' of ' + s.handsLeft + ' · +10 per win for you';
    }
    if (target <= 0) return 'Bid made · Each win earns 10 points';
    if (target > s.handsLeft) {
      const rival = [1, 2, 3].sort((a, b) => runningPoints(s, b) - runningPoints(s, a))[0];
      return (
        '−' +
        s.promise * 10 +
        ' locked · ' +
        (s.handsLeft ? 'Deny ' + names[rival] + ' another 10' : 'Deal over')
      );
    }
    return 'Win ' + target + ' of ' + s.handsLeft + ' or lose ' + s.promise * 10 + ' points';
  }
  if (s.escape) {
    const e = s.escape;
    if (s.status !== 'playing') return s.loss ? 'Caught!' : e.name + ' ✓';
    if (e.foe) return 'Beat ' + names[e.foe] + ' · You ' + s.taken[0] + '–' + s.taken[e.foe] + ' · Ties lose';
    if (e.exact)
      return s.taken[0]
        ? 'Key taken · Lose every remaining trick'
        : s.handsLeft === 1
          ? 'Take this trick for the key'
          : 'Take exactly 1 trick · A second wakes Pip';
    if (e.glass)
      return s.handsLeft === 1
        ? 'Win this trick or lose the gate'
        : 'Win the last trick · All rival cards visible';
    const task = e.pattern[s.handsPlayed] === 'W' ? 'Win this trick' : 'Let a rival win this trick';
    return task + (e.hits === e.need ? ' · Go for perfect' : ' · Match ' + e.need + ' to escape');
  }
  if (s.loss === 'warden') return 'Gate lost · ' + (dawnDuel(run) ? 'Vesper held the dawn' : bossHint(run));
  if (s.loss === 'outpaced') return names[s.rival.seat] + ' is out of reach · Showdown lost';
  if (s.loss)
    return s.loss === 'stopped'
      ? 'The Pact ended · ' + names[s.contract] + ' made the bid'
      : 'Gate lost · Bid out of reach';
  if (run.press)
    return (
      'Bonus Trick · ' + HANDS[run.press.id].name + ' Lv. ' + bonusLevel(run) + ' or −' + risk(run) + ' ¤'
    );
  const duel = dawnDuel(run);
  if (duel && innerHeight <= 490)
    return 'Suns · You ' + duel.you + '–' + duel.them + ' ' + duel.name + ' · Last trick +3';
  const needed = run.bid - s.taken[0],
    required = Math.max(0, minimum(run) - s.taken[0], !defend(s) && mustBid(run) ? needed : 0);
  const extra = {
    sessiz: s.discardsLeft ? '1 swap lit' : 'Score Sidecard to relight',
    sabir: s.handsPlayed < 2 ? 'First two tricks ×0.5' : 'Last six tricks ×1.5',
    yanci: 'Sidecard scores ×2',
    final: 'Win with trump ×1.5',
  }[run.boss];
  const left = required ? required + (required === 1 ? ' more win needed' : ' more wins needed') : '';
  if (defend(s) && duel) return left || 'Win on suns · Ties lose';
  if (defend(s) && circuit(run) && run.boss)
    return (
      'Beat ' +
      names[s.contract] +
      ' · You ' +
      s.taken[0] +
      '–' +
      s.taken[s.contract] +
      ' · ' +
      (left || 'Ties lose')
    );
  if (defend(s)) {
    const name = names[s.contract],
      needs = s.promise - s.taken[s.contract];
    if (run.boss === 'zor' && !stopped(s))
      return (
        (needs <= 0
          ? 'The Pact failed · ' + name + ' made the bid'
          : 'The Pact · Stop ' + name + ' or lose the gate') + (left ? ' · ' + left : '')
      );
    const goal = stopped(s)
      ? 'Bid broken · +' + stopBonus + ' ¤'
      : needs <= 0
        ? 'Each win +1 ¤'
        : s.handsLeft === 1
          ? name + ' needs the last trick'
          : 'Stop ' + name + ' · Needs ' + needs + ' of ' + s.handsLeft;
    const gain =
      s.misses && needs <= 0 ? 'Next win +' + s.misses + ' mult' : 'Earned ' + defensePay(s) + ' ¤';
    return [goal, left || gain, extra].filter(Boolean).join(' · ');
  }
  if (mustBid(run) && needed > 0) {
    const rule = inDuel(run) ? 'Showdown' : run.boss === 'zor' ? 'The Pact' : 'Binding bid';
    return (
      rule +
      ' · ' +
      (needed > s.handsLeft
        ? 'Bid missed · Gate lost'
        : 'Win ' + needed + ' of ' + s.handsLeft + ' or lose the gate')
    );
  }
  const stake = !run.bid
    ? ''
    : needed <= 0
      ? 'Bid made ✓'
      : needed > s.handsLeft
        ? 'Bid missed · −' +
          penalty[run.bid] +
          ' ¤' +
          (run.flight && !required && s.score >= s.target && !duel && (!run.boss || bossReady(run))
            ? ' · Gate safe'
            : '')
        : (s.handsLeft === 1 ? 'Win this trick' : 'Win ' + needed + ' of ' + s.handsLeft) +
          ' or lose ' +
          penalty[run.bid] +
          ' ¤';
  if (run.flight && required && !run.boss && needed > 0 && needed <= s.handsLeft)
    return 'Gate · Win ' + required + ' more   /   Bid miss −' + penalty[run.bid] + ' ¤';
  return [
    (required && minimum(run) > 1 && run.boss !== 'zor' ? 'Gate needs ' + required + ' more · ' : '') + stake,
    extra,
  ]
    .filter(Boolean)
    .join(' · ');
}
function updateMission(s) {
  const el = $('mission');
  const n = s.taken[s.contract] || 0;
  $('pegs').innerHTML = Array.from(
    { length: s.promise || 0 },
    (_, i) => '<i class="' + (i < n ? 'full' : i < n + s.handsLeft ? '' : 'broken') + '"></i>',
  ).join('');
  el.textContent = mission();
  const exit = !busy && exitOffer(run);
  if (exit) el.innerHTML = btn('exitOffer', 'Gate safe · Take +' + exit.total + ' ¤ & leave ↗', 'safe-exit');
  el.hidden = !el.textContent;
  el.classList.toggle('missed', run.bid > s.taken[0] + s.handsLeft);
}
function updateCounters(live, s) {
  if (run.classicTable) return;
  function count(id, value, max, boost) {
    const button = app.querySelector('[data-go="joker:' + id + '"]');
    if (!(button instanceof HTMLButtonElement)) return;
    const ratio = value + '/' + max;
    const text = jokers[id][0] + ' · ' + ratio + ' → ×' + boost;
    button.lastChild.textContent = text;
    button.dataset.pips = ratio;
    button.classList.toggle('charged', value === max);
    button.title = text + ' · ' + jokers[id][2];
    button.setAttribute('aria-label', button.title);
  }
  count('gok', distinctSuits(live), 4, 3);
  count('nazar', Math.min(2, live.filter((c) => suitOf(c, s.koz) === s.koz).length), 2, 2);
}
function refresh(opening = false) {
  const s = opening ? { ...run.round, table: [] } : run.round,
    o = legalMoves(s);
  const illegal = hand.filter((c) => !opening && !o.cards.includes(c)).map((c) => c.id);
  view?.markUnused(illegal);
  const pick = hand.find((c) => c.id === selected);
  const played = pick && resolveCard(pick, s.table, s.koz);
  const refund = pick && refundSwaps(s, pick.id);
  const swap = !run.classicTable && (s.discardsLeft || refund) && !s.table.length;
  const turn = !run.classicTable && s.discardsLeft && s.table.length;
  const help = !opening && turn && rescueCard(run);
  const live = [s.side, ...s.table.map((t) => t.card), ...(played ? [played] : [])];
  updateCounters(live, s);
  updateMission(s);
  $('keys').innerHTML = hand
    .map((c, i) =>
      btn(
        'card:' + i,
        card(c),
        c === pick ? 'chosen' : '',
        illegal.includes(c.id),
        c.mirror ? 'Mirror Joker' : rankLabel(c.rank) + ' ' + suitNames[c.suit],
      ),
    )
    .join('');
  const copy = !opening && pick && shadow(run, pick.id);
  const cost = copy && shadowCost(run);
  const payment = cost === 'grit' ? '3 Grit' : cost === 'seal' ? '1 seal' : '';
  const burn = typeof cost === 'number' ? cost : 0;
  $('buttons').innerHTML =
    ib('sort', 'sort', bySuit ? 'Sort by rank' : 'Sort by suit') +
    (run.classicTable
      ? ''
      : help
        ? btn(
            'rescue',
            'Rescue → ' + label(help),
            'turn-side goldbtn',
            false,
            'Free rescue · Draw ' + label(help) + ' to Sidecard',
          )
        : turn
          ? btn(
              'turnSide',
              'Redraw → ' + label(s.drawPile[0]),
              'turn-side',
              false,
              'Replace Sidecard · ' + s.discardsLeft + (s.discardsLeft === 1 ? ' swap left' : ' swaps left'),
            )
          : btn(
              'discard',
              refund
                ? 'Undo · +' + refund
                : pick?.mirror && swap
                  ? 'No swap'
                  : pick && swap
                    ? 'Swap for ' + label(s.side)
                    : 'Swap · ' + s.discardsLeft,
              '',
              !swap || !pick || pick.mirror,
              refund
                ? 'Undo and refund ' + refund + ' swaps'
                : pick?.mirror
                  ? 'Mirror must be played'
                  : 'Trade your card for the Sidecard',
            )) +
    (copy
      ? btn(
          'shadow',
          payment ? payment + ' → ' + label(copy) : burn ? 'Burn ' + fmt(burn) : 'Shadow ' + label(copy),
          'shadow-play',
          false,
          payment
            ? 'Spend ' + payment + ' for Shadow ' + label(copy)
            : burn
              ? 'Burn ' + fmt(burn) + ' points for Shadow ' + label(copy)
              : 'Shadow ' + label(copy) + ' · Use ' + label(pick) + ' as a Mirror once for free',
        )
      : '') +
    btn('play', played ? 'Play ' + label(played) : 'Play', 'goldbtn', !pick);
  const lead = leader(s.table, s.koz);
  let playScore = 0;
  let hint = lead
    ? names[lead.seat] + ' leads · ' + label(lead.card)
    : swap
      ? 'Pick a card. Three rivals play next.'
      : 'Pick a card. Highest trump wins.';
  if (pick) {
    const trial = [...s.table, { card: played, seat: 0 }];
    const win = leader(trial, s.koz).seat === 0;
    if (!win) hint = names[lead.seat] + ' still leads with ' + label(lead.card);
    else if (trial.length === 4 && run.classicTable) {
      hint = 'You win and open the next trick';
      if (s.handsLeft === 1) hint = 'You win the final trick';
    } else if (trial.length === 4) {
      const result = scoreTrick({ ...run, round: { ...s, hand: hand.filter((c) => c !== pick) } }, trial);
      playScore = result.score;
      hint =
        result.handName + ' · ' + fmt(result.chips) + ' × ' + fmt(result.mult) + ' → +' + fmt(result.score);
      if (turn) {
        const alt = scoreTrick(
          {
            ...run,
            round: {
              ...s,
              side: s.drawPile[0],
              trade: undefined,
              discardsUsed: s.discardsUsed + 1,
              discardsLeft: s.discardsLeft - 1,
              hand: hand.filter((c) => c !== pick),
            },
          },
          trial,
        );
        hint =
          result.score === alt.score
            ? label(played) + ' wins ' + fmt(result.score) + ' · Redraw adds 0'
            : 'Keep ' + fmt(result.score) + ' · Redraw ' + fmt(alt.score);
      }
    } else
      hint =
        (s.table.length ? 'You take the lead' : 'You lead') + ' · ' + (3 - s.table.length) + ' still to play';
  }
  if (
    !run.classicTable &&
    pick &&
    s.table.length < 3 &&
    (!s.table.length || leader([...s.table, { seat: 0, card: played }], s.koz).seat === 0)
  ) {
    if (played.rank === s.side.rank) hint = 'Win for a Pair or better · Sidecard ' + label(s.side);
    else if (
      !s.table.length &&
      !pick.mirror &&
      hand.some((c) => c !== pick && !c.mirror && c.rank === pick.rank) &&
      swap
    )
      hint = 'Swap this onto the side to set up a Pair';
  }
  if (refund)
    hint = 'Undo restores ' + refund + ' swap' + (refund === 1 ? '' : 's') + ' and reverses bonuses';
  const side = /** @type {HTMLButtonElement} */ (app.querySelector('.side'));
  const counter = !run.classicTable && !opening && !pick?.mirror && canCounter(run);
  if (side) {
    side.classList.toggle('counter', counter);
    side.querySelector('span').textContent = s.trade ? 'Undo' : counter ? 'Swap in' : 'Sidecard';
    side.dataset.go = s.trade ? 'undoCounter' : counter ? 'counter' : 'sideInfo';
    side.title = s.trade
      ? 'Undo trade and refund one swap'
      : counter
        ? 'Swap in ' + label(s.side) + ' to take the lead'
        : 'What is the Sidecard?';
    side.setAttribute('aria-label', side.title);
  }
  const forced = o.cards.length === 1 && pick && !swap;
  $('cue').textContent = forced ? onlyReply(o, pick) : prompt(o, s);
  if (played && o.match && played.rank === o.match && s.table.length < 3 && !forced)
    hint = 'Latest match leads · ' + (3 - s.table.length) + ' still to play';
  if (forced && s.table.length < 3) {
    hint = !lead
      ? 'You open · Three rivals play next'
      : leader([...s.table, { seat: 0, card: played }], s.koz).seat === 0
        ? 'You take the lead · ' + (3 - s.table.length) + ' still to play'
        : o.rule === 'free'
          ? names[lead.seat] + ' leads with ' + label(lead.card)
          : prompt(o, s) + ' · ' + names[lead.seat] + ' leads';
  }
  if (o.rule === 'locked' && !pick) hint = 'Trump must be played on a trick first';
  if (!pick && lead && o.cards.some((c) => c.mirror))
    hint = 'Mirror Joker copies ' + label(lead.card) + ' to take the lead';
  if (turn && (!pick || s.table.length < 3))
    hint +=
      !defend(s) && !hasSkill(run, 4) && run.flight?.deck !== 'thief'
        ? ' · Redraw only'
        : ' · ' + s.discardsLeft + (s.discardsLeft === 1 ? ' swap' : ' swaps');
  if (run.press && !pick)
    hint = 'Win to level up ' + HANDS[run.press.id].name + ' · Lose −' + risk(run) + ' ¤';
  if (counter) {
    $('cue').textContent = pick
      ? 'Swap in ' + label(s.side) + ' or play ' + label(pick)
      : 'Pick a card to play or swap';
    hint = pick ? 'Tap ' + label(s.side) + ' above · Costs 1 swap' : label(s.side) + ' can take the lead';
    if (pick && s.table.length === 3) {
      const trial = [...s.table, { seat: 0, card: resolveCard(s.side, s.table, s.koz) }];
      const reply = scoreTrick(
        {
          ...run,
          round: {
            ...s,
            hand: hand.filter((c) => c !== pick),
            side: pick,
            tradedCard: s.side.id,
            discardsUsed: s.discardsUsed + 1,
            discardsLeft: s.discardsLeft - 1,
          },
        },
        trial,
      );
      hint =
        'Play +' +
        fmt(playScore) +
        ' · Swap +' +
        fmt(reply.score) +
        (playScore === reply.score ? ' · Save the swap' : ' · Tap ' + label(s.side) + ' above');
    }
  } else if (s.trade && pick?.id === s.trade.incoming) {
    $('cue').textContent = label(pick) + ' ready · Play or undo';
  }
  if (pick?.mirror) {
    $('cue').textContent = 'Mirror Joker → ' + label(played);
    if (!s.table.length) hint = swap ? 'Trump ace · Mirror must be played' : 'Opens as the trump ace';
    else if (s.table.length < 3) hint = 'You copy ' + names[lead.seat] + ' and take the lead';
  }
  if (help) {
    $('cue').textContent = 'Rescue · ' + label(help) + ' can lead';
    hint = 'Free draw · Swap in for 1 · Tap side for redraw';
  }
  if (!opening && s.escape?.glass && !pick && !s.shadowUsed && s.table.length && o.cards.length > 1)
    hint = o.cards.length + ' legal cards · Shadow needs just one';
  if (copy?.duck) {
    $('cue').textContent = 'Shadow lets ' + names[lead.seat] + ' win';
    hint = 'Play wins · Copy ' + label(copy) + ' to lose';
  } else if (copy) {
    $('cue').textContent = o.cards.length > 1 ? 'No card beats the lead' : onlyReply(o, pick);
    const wins = leader([...s.table, { seat: 0, card: played }], s.koz).seat === 0;
    hint =
      'Shadow ×1 · ' +
      (s.table.length === 3
        ? wins
          ? 'Both win'
          : 'Shadow wins'
        : s.table.length
          ? 'Copy the lead'
          : 'Open as trump ace');
    if (s.table.length === 3 && !run.classicTable) {
      const alt = scoreTrick(
        {
          ...run,
          round: { ...s, misses: s.misses - (cost === 'grit' ? 3 : 0), hand: hand.filter((c) => c !== pick) },
        },
        [...s.table, { seat: 0, card: copy }],
      );
      hint =
        (wins ? 'Play +' + fmt(playScore) : 'Play loses') +
        ' · Shadow +' +
        fmt(alt.score) +
        (payment ? ' · Costs ' + payment : ' · One use');
    }
    if (burn)
      hint = 'Burn ' + fmt(burn) + ' points to copy ' + label(copy) + ' · ' + fmt(s.score - burn) + ' left';
    else if (help) hint = 'Rescue ' + label(help) + ' for 1 swap · Shadow once free';
    else if (counter && s.table.length < 3)
      hint = 'Swap in ' + label(s.side) + ' or copy ' + label(copy) + ' once';
  }
  if (run.flight && !s.table.length && !pick && !s.escape && !run.press) {
    const need = Math.max(0, Math.max(minimum(run), mustBid(run) ? run.bid : 0) - s.taken[0]);
    const plan = defend(s) ? 'Lead to defend' : need ? 'Win ' + need + ' more' : 'Keep the lead';
    const boss = bossHint(run);
    if (boss) {
      if (run.boss === 'tide' && innerHeight <= 500) hint = plan + ' · ' + boss;
      else if (run.boss === 'ember' && !defend(s) && run.bid >= 4 && !bossReady(run))
        hint = 'Meet your bid to open the cage';
      else hint = plan + ' · ' + s.handsLeft + ' tricks left';
    } else if (run.bid > s.taken[0] && run.bid - s.taken[0] <= s.handsLeft)
      hint =
        (mustBid(run) ? 'Binding bid' : 'Bid bonus') +
        ' · Win ' +
        (run.bid - s.taken[0]) +
        ' of ' +
        s.handsLeft +
        ' left';
  }
  const tideLabel = app.querySelector('.tide-clock span');
  if (tideLabel && run.flight)
    tideLabel.textContent = hint.includes(bossHint(run))
      ? 'Skiff changes trump every 2 tricks'
      : bossHint(run);
  $('hint').textContent = hint;
}
function select(id) {
  if (!run || busy || !id) return;
  const s = run.round,
    o = legalMoves(s);
  if (!o.cards.some((c) => c.id === id)) return toast(prompt(o, s));
  // A suggested or restored selection is not the player's first tap.
  if (selected === id && userPicked)
    return document
      .querySelector('button[data-go="play"]')
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
  selected = id;
  userPicked = true;
  tone(415);
  view?.setSelected(ordered());
  refresh();
}
export function handAction(a, n) {
  if (!run || busy) return;
  if (a === 'renew') {
    app.querySelector('.side>div').innerHTML = card(run.round.side);
    app.querySelector('.side .paper').animate([{ transform: 'rotateY(90deg)' }, { transform: 'none' }], {
      duration: reduced.matches ? 0 : 230,
    });
    tone(690);
    return refresh();
  }
  if (a === 'card') return select(hand[n]?.id);
  if (a === 'speed') {
    fast = !fast;
    localStorage.setItem('bataktro.fast', fast ? '1' : '0');
    $('tempo').textContent = fast ? '×2' : '×1';
    return;
  }
  if (a === 'clear') {
    selected = '';
    userPicked = false;
    view?.setSelected([]);
  }
  if (a === 'sort') {
    bySuit = !bySuit;
    hand = sortCards(hand, bySuit ? 'suit' : 'rank');
    layout();
  }
  refresh();
}
// Reading order follows the lead. Physical chairs never move during the deal.
function seatRow(s) {
  const first = s.table[0]?.seat ?? 0;
  const chairs = s.clockwise ? ['south', 'north', 'west', 'east'] : ['south', 'west', 'north', 'east'];
  const seats = orderFrom(s, first)
    .map(
      (i, index) => `<div class="seat p${i} ${chairs[i]}">
    <span class="occupant ${i === s.rival?.seat ? 'duel-mark' : ''}">${i === 1 && s.stop === 8 ? helm : ''}${portrait(i)}<span>${names[i]} <b aria-label="${s.taken[i]} tricks won">${s.taken[i]}</b></span></span>
    <small class="position">${ordinals[index]}</small>
    <div id="spot${i}" class="waiting"></div>
    <small class="role"></small></div>`,
    )
    .join('');
  return (
    seats +
    (run.classicTable
      ? ''
      : btn(
          'sideInfo',
          `<span>Sidecard</span><div>${card(s.side)}</div>`,
          'bare seat side',
          false,
          'What is the Sidecard?',
        ))
  );
}
function markTurns(pile) {
  const best = leader(pile, displayingTrump || run.round.koz);
  const highIndex = pile.indexOf(best);
  app.querySelectorAll('.baize .seat:not(.side)').forEach((seat, i) => {
    /** @type {HTMLElement} */ (seat).style.setProperty(
      '--look',
      (highIndex < 0 ? 0 : Math.sign(highIndex - i) * 3) + 'px',
    );
    const now = i === pile.length;
    const next = i === pile.length + 1;
    const high = best && pile[i] === best;
    seat.classList.toggle('leading', !!high);
    seat.classList.toggle('on-turn', now);
    seat.classList.toggle('on-deck', next);
    const role = seat.querySelector('.role');
    if (now) role.textContent = seat.classList.contains('p0') ? 'Turn' : i ? 'Now' : 'Opens';
    else if (next) role.textContent = 'Next';
    else if (high) role.textContent = pile.length === 4 ? 'Wins' : 'Leads';
    else if (pile[i]?.card.copied) role.textContent = 'Mirror';
    else if (
      pile[i] &&
      suitOf(pile[i].card, displayingTrump || run.round.koz) === (displayingTrump || run.round.koz)
    )
      role.textContent = 'Trump';
    else role.textContent = i ? '' : 'Opened';
  });
}
function throwCard(t, pile, animate = true) {
  const el = $('spot' + t.seat);
  el.innerHTML = card(t.card) + crown;
  const mark = marks(run.round).find((m) => m.seat === t.seat);
  if (mark && mark.seat === t.seat && mark.card.id === t.card.id)
    el.firstElementChild.classList.add('marked-card');
  el.classList.remove('waiting', 'defending');
  if (animate) el.classList.add('arriving');
  markTurns(pile);
}
function historyText(last, s) {
  if (!last) return 'History';
  if (run.classicTable) return names[last.winner] + ' won';
  if (run.flight && last.winner) {
    const reason = winReason(last.table, last.winner, last.trump ?? s.koz);
    const win = last.table.find((t) => t.seat === last.winner).card;
    if (win.copied) return names[last.winner] + ' · Mirror ' + label(win);
    if (reason.startsWith('Last')) return names[last.winner] + ' · last ' + label(win);
  }
  return last.winner
    ? names[last.winner] + ' won · Grit +' + s.misses
    : (last.record ? '★ ' : '') + last.name + ' +' + fmt(last.score);
}
function trailStrip(s) {
  const e = s.escape;
  if (e.glass)
    return (
      '<div class="glass-hands">' +
      (s.clockwise ? [1, 0, 2] : [0, 1, 2])
        .map((i) => {
          const cards = s.others[i];
          return (
            '<section><small>' +
            names[i + 1] +
            '</small><div>' +
            (cards
              .map(
                (c) =>
                  '<b class="' +
                  (c.mirror || suitOf(c, s.koz) === s.koz ? 'gold' : '') +
                  '">' +
                  (c.mirror ? '✦' : label(c)) +
                  '</b>',
              )
              .join('') || 'Played') +
            '</div></section>'
          );
        })
        .join('') +
      '</div>' +
      (s.others.some((cards) => cards.some((c) => c.mirror))
        ? '<small class="mirror-note">✦ Mirror copies the leader and takes the tie</small>'
        : '')
    );
  const steps = [...e.pattern]
    .map(
      (m, i) =>
        `<b class="${i === s.handsPlayed ? 'current' : s.history[i]?.hit ? 'hit' : i < s.handsPlayed ? 'miss' : ''}">${s.history[i] ? (s.history[i].hit ? '✓' : '×') : call(m)}</b>`,
    )
    .join('');
  const change =
    e.previous && e.switchedAt === s.handsPlayed
      ? btn('undoShift', 'Undo switch', 'switch')
      : canShift(s)
        ? btn('shift', 'Switch ' + (s.handsPlayed + 1) + ' ↔ ' + (shiftIndex(s) + 1), 'switch')
        : '';
  return `<div class="trail">${steps}${change}</div>`;
}
export function board(r, opening = false, restoredPick = '') {
  const entering = !app.classList.contains('playing');
  run = r;
  names = crew(r.round);
  selected = r.round.trade?.incoming ?? restoredPick;
  userPicked = false;
  const s = r.round,
    h = r.classicTable ? [] : deckOf(r).held;
  hand = sortCards(s.hand, bySuit ? 'suit' : 'rank');
  const last = s.history.at(-1);
  const legal = opening ? hand : legalMoves(s).cards;
  if (!opening && legal.length === 1 && (s.table.length || !s.discardsLeft || shadow(r)))
    selected = legal[0].id;
  if (!opening && !selected && legal.length > 1 && s.escape && shadow(r)) selected = legal[0].id;
  app.className = r.classicTable ? 'playing classic-table' : 'playing';
  const theme = realm(r.classicTable ? 0 : (s.stop ?? r.step));
  const place = s.escape?.name || destination(s.stop ?? r.step).place;
  const why = last?.winner ? winReason(last.table, last.winner, last.trump ?? s.koz) : '';
  const bounty = s.spy
    ? marks(s)
        .filter((m) => m.claimed === null)
        .map((m) => names[m.seat] + ' ' + markedName(m))
        .join(' · ')
    : s.hunt
      ? marks(s)
          .filter((m) => m.claimed === null)
          .map(markedName)
          .join(' · ') || 'Hunt complete'
      : s.mark?.claimed === null
        ? names[s.mark.seat] + ' · Take ' + markedName(s.mark) + ' for +3 ¤'
        : s.mark?.claimed === 0
          ? defend(s)
            ? 'Capture ✓ · +3 ¤ on clear'
            : 'Capture ✓ · +3 ¤ if bid met'
          : '';
  const bet = r.step === 7 && finalCall(r);
  const winsLeft = r.flight ? Math.max(minimum(r), mustBid(r) && !defend(s) ? r.bid : 0) - s.taken[0] : 0;
  const read =
    (s.spy && bounty) ||
    (why.startsWith('Last') || why.startsWith('Mirror') ? 'Previous trick · ' + why : '') ||
    playNote(last, names) ||
    bounty ||
    (!s.handsPlayed && r.flight && !r.step ? 'Last equal rank wins · Trump beats other suits' : '') ||
    (s.rival ? names[s.rival.seat] + ' · ' + tellLine(s.stop ?? r.step, s.rival.seat) : '');
  const duel = dawnDuel(r);
  const extra =
    !r.classicTable &&
    (!r.flight || (s.taken[0] >= minimum(r) && bossReady(r))) &&
    s.score >= s.target &&
    bonusGoal(r);
  app.innerHTML = `${top(r.classicTable ? 'Batak · Deal ' + (r.step + 1) + '/4' : place, 'pause')}
 <div class="line flow">
 ${btn('history', historyText(last, s) + ' ↗', 'text', false, 'Trick history')}
 ${btn(r.classicTable ? 'tableScores' : 'journal', r.classicTable ? 'Scores ↗' : (r.flight ? deckName(r) + ' ' + (r.step + 1) + '/' + limit(r) : nightNo(r.step)) + ' · ' + r.money + ' ¤', 'ledger')}
 ${btn('speed', `<span id="tempo">${fast ? '×2' : '×1'}</span>`, 'small', false, 'Game speed')}</div>
 <div class="power-row">${r.flight && !r.press ? btn('ploy', s.ploy ? s.ploy.kind + ' · ' + names[s.ploy.seat] + ' ×' : (s.ployUsed ? 'Spent' : s.escape?.glass ? 'Predict / Bait' : s.table.length ? 'Bait' : 'Bluff / Bait') + ' · ' + r.flight.focus, 'tag ploy', !s.ploy && !ployReady(r)) : ''}${jokerList(h)}${allyOf(r) ? favorButton(r) : !r.classicTable && r.traits.length ? btn('history', r.traits.length === 1 ? traits[r.traits[0]][0] : 'Perks · ' + r.traits.length + ' ↗', 'tag perks-tag') : ''}</div>
 <div class="platform ${theme}">${r.classicTable ? '' : surface(theme, s.stop)}${rail(theme)}
 <div class="trick-no"><small>${blindName(r)}</small><span id="trick">${trickCount(s)}</span>${bet ? '<small class="bet-count">Vault ' + Math.min(2, bet.count) + '/2<br>' + bet.goal + '</small>' : ''}</div>
 <div class="hub">
 <div class="tally">
 <div class="score-cell">${token(r.classicTable ? 'ihale' : 'yildiz')}<div><small>${r.flight && !s.escape && s.score >= s.target && winsLeft > 0 ? 'Need ' + winsLeft + ' more win' + (winsLeft === 1 ? '' : 's') : s.escape?.glass ? 'For bonus' : s.escape ? 'Loot score' : r.classicTable ? 'Your points' : extra ? (openingGoal(r) ? (s.score >= extra ? (defend(s) || s.taken[0] >= r.bid ? 'Vault +1 ✓' : 'Now meet bid') : 'Bonus · Vault +1') : s.score >= extra ? 'Free reroll ✓' : '✓ For reroll') : r.press ? 'Bonus trick' : r.flareAt === r.step ? (r.flight && r.step === limit(r) - 1 ? 'Fire +1 Vault' : 'Fire · +' + firePay(r.step) + ' ¤') : 'Goal'}</small>
 ${r.classicTable ? `<strong id="wins">${runningPoints(s, 0)}</strong>` : `<strong><span id="score">${fmt(s.score)}</span>${s.escape && !s.escape.glass ? '' : '<em>/' + fmt(extra || s.target) + '</em>'}</strong>`}</div></div>
 <div class="pledge"><small>${s.escape?.glass ? 'Wins' : s.escape ? 'Matches' : defend(s) ? names[s.contract] + "'s bid" : r.bid ? 'Bid' : 'Wins'}</small><strong id="contract">${contractProgress(s)}</strong><span id="pegs"></span></div>
 <div class="trump-cell">${suit(s.koz)}<div><small id="trump-label">${s.escape?.glass && !s.handsPlayed && s.allyAt == null ? btn('chooseTrump', 'Trump ↗', 'text suit-change', false, 'Change trump · ' + suitNames[s.koz]) : r.classicTable && !opening && legalMoves(s).rule === 'locked' ? 'Trump locked' : 'Trump'}</small><strong>${suitNames[s.koz]}</strong></div></div>
 </div>
 ${s.escape ? trailStrip(s) : `<progress style="--segments:${r.classicTable ? s.promise : 1}" max="${r.classicTable ? s.promise : extra || s.target}" value="${r.classicTable ? s.taken[s.contract] : s.score}" aria-label="${r.classicTable ? 'Bid progress' : extra ? 'Free reroll progress' : 'Score progress'}"></progress>`}
 <div id="mission" hidden></div>
 ${s.escape ? '' : r.classicTable ? '' : `<div class="duel-caption${r.boss === 'tide' ? ' tide-clock' : ''}${duel ? ' sun-duel' : ''}"><button class="text" data-go="journal">${duel ? 'Suns · You ' + duel.you + '–' + duel.them + ' ' + duel.name : read}</button><span>${duel ? 'Win the duel · Last trick +3' : r.boss === 'ember' && !bossReady(r) ? 'Cage · Win after a loss or win 4' : bossHint(r) || goalText(r)}</span></div>`}
 </div>
 <section class="baize" aria-label="Play order">${seatRow(s)}</section>
 </div>
 <div class="signal" aria-live="polite"><b id="cue"></b><span id="hint"></span></div>
 <div id="space"><div id="keys" class="fan"></div></div><div id="buttons"></div>`;
  if (!opening && s.table.length) s.table.forEach((t) => throwCard(t, s.table, false));
  else markTurns([]);
  refresh(opening);
  layout();
  view?.markUnused(hand.filter((c) => !legal.includes(c)).map((c) => c.id));
  if (entering) dealIn(app, fast);
  if (!opening) app.dataset.ready = 'true';
}
window.addEventListener('resize', () => {
  if (run && !busy) {
    layout();
    refresh();
  }
});
const wait = async (ms) => {
  await new Promise((resolve) => setTimeout(resolve, reduced.matches ? 0 : fast ? ms / 2 : ms));
  await waitForTable();
};
function collect(result) {
  if (reduced.matches) return;
  const dest = $('score').getBoundingClientRect();
  const endX = dest.left + dest.width / 2,
    endY = dest.top + dest.height / 2;
  const from = [...app.querySelectorAll('.scored')];
  if (!from.length) return;
  const rare = from.length >= 3;
  // The winning cards jump in score order. Matching stars travel out from each card.
  from.forEach((slot, i) => {
    const speed = fast ? 0.5 : 1,
      delay = i * 50 * speed;
    slot
      .querySelector('.paper')
      .animate([{ translate: '0 0' }, { translate: '0 -8px', offset: 0.34 }, { translate: '0 0' }], {
        duration: 340 * speed,
        delay,
        easing: 'steps(7)',
      });
    const box = slot.getBoundingClientRect();
    if (from.length < 2) return;
    for (let j = 0; j < (rare ? 6 : 4); j++) {
      const star = document.createElement('i');
      star.className = 'combo-star';
      star.style.color = ['#ffc55b', '#ff765b', '#80ffdf', '#fff5ce'][(i + j) % 4];
      star.style.left = box.left + box.width * (j % 2 ? 0.9 : 0.1) + 'px';
      star.style.top = box.top + box.height * (0.1 + Math.floor(j / 2) * 0.4) + 'px';
      $('floaters').append(star);
      const x = (j % 2 ? 1 : -1) * (10 + 5 * (j % 3)),
        y = -15 - (j % 3) * 9;
      star.animate(
        [
          { transform: 'scale(.1)' },
          { transform: 'scale(1.2)', offset: 0.3 },
          { transform: `translate(${x}px,${y}px) scale(.2)`, opacity: 0 },
        ],
        { delay, duration: 520 * speed, fill: 'both', easing: 'steps(10)' },
      ).onfinish = () => star.remove();
    }
  });
  for (let i = 0; i < Math.min(10, 3 + Math.floor(Math.log2(result.score + 1) / 2)); i++) {
    const { x, y, width, height } = from[i % from.length].getBoundingClientRect();
    const startX = x + width / 2,
      startY = y + height / 2;
    const chip = document.createElement('i');
    chip.className = 'tally-chip';
    $('floaters').append(chip);
    const at = (x, y, k) => `translate(${x}px,${y}px) scale(${k})`;
    const speed = fast ? 0.5 : 1;
    const motion = chip.animate(
      [
        { transform: at(startX, startY, 0.65), opacity: 0 },
        {
          transform: at(startX + ((i % 3) - 1) * 24, startY - 24 - (i % 4) * 7, 1),
          opacity: 1,
          offset: 0.28,
        },
        { transform: at(endX, endY, 0.5), opacity: 1 },
      ],
      { duration: 380 * speed, delay: i * 32 * speed, easing: 'ease-in-out' },
    );
    motion.onfinish = () => chip.remove();
  }
}
const leading = (seat) => (seat === 0 ? 'You lead' : names[seat] + ' leads');
export async function openDefense(r) {
  board(r, true);
  busy = true;
  delete app.dataset.ready;
  try {
    const s = r.round;
    const backs = document.createElement('div');
    backs.className = 'closed-cache';
    backs.setAttribute('aria-hidden', 'true');
    backs.innerHTML = '<i class="cache-back"></i>'.repeat(4);
    $('spot' + s.contract).append(backs);
    $('cue').textContent = names[s.contract] + ' takes 4 hidden cards';
    $('hint').textContent = 'Winning bid · ' + s.promise + ' tricks';
    flick();
    await wait(650);
    backs.classList.add('buried');
    $('cue').textContent = names[s.contract] + ' chooses cards';
    $('hint').textContent = 'Chooses ' + suitNames[s.koz] + ' as trump and opens';
    flick();
    await wait(700);
    backs.remove();
    await reveal(r.round.table, 0);
  } finally {
    busy = false;
    board(r);
  }
}
async function reveal(pile, start, source = null) {
  for (let i = start; i < pile.length; i++) {
    const t = pile[i],
      visible = pile.slice(0, i + 1);
    throwCard(t, visible);
    updateCounters([run.round.side, ...visible.map(({ card }) => card)], run.round);
    const best = leader(visible, displayingTrump || run.round.koz);
    flick();
    tone(best === t ? 360 + i * 75 : 245, 0.09);
    $('cue').textContent = names[t.seat] + (!i ? (t.seat ? ' opens' : ' open') : '') + ' · ' + label(t.card);
    const previous = leader(visible.slice(0, -1), displayingTrump || run.round.koz)?.card;
    const cut =
      previous &&
      suitOf(t.card, displayingTrump || run.round.koz) === (displayingTrump || run.round.koz) &&
      suitOf(previous, displayingTrump || run.round.koz) !== (displayingTrump || run.round.koz);
    const matched = previous?.rank === t.card.rank && best === t && !cut;
    const special = cut || matched || t.card.copied;
    const spot = $('spot' + t.seat);
    const kind = t.card.copied ? 'mirror' : cut ? 'trump' : matched ? 'match' : '';
    cardFlight(
      spot,
      t.seat ? null : source,
      t.seat,
      kind,
      fast,
      run.classicTable ? null : realm(run.round.stop),
    );
    if (!i) $('trump-label').textContent = 'TRUMP';
    if (special) {
      const role = t.card.duck ? 'Shadow' : t.card.copied ? 'Mirror' : cut ? 'Trump' : 'Match';
      spot.parentElement.querySelector('.role').textContent = role;
      spot.dataset.move = kind;
      if (!t.card.duck) spot.classList.add('takeover');
      tone(cut ? 784 : 660, 0.13);
    }
    $('hint').textContent = t.card.duck
      ? 'Shadow copied ' + label(t.card) + ' to let ' + names[best.seat] + ' win'
      : t.card.copied
        ? !i
          ? 'Mirror Joker opens as the trump ace'
          : 'Mirror Joker copies ' + label(previous) + ' · Last match leads'
        : !i
          ? suitNames[suitOf(t.card, displayingTrump || run.round.koz)] + ' led'
          : best === t
            ? (cut ? 'Trumped' : matched ? 'Matched ' + rankLabel(t.card.rank) : 'Raised') +
              ' · ' +
              leading(t.seat)
            : leading(best.seat) + ' · ' + label(best.card);
    if (t.move != null && !matched && !t.card.copied) {
      $('cue').textContent = names[t.seat] + ' · ' + tells[t.move][0] + ' · ' + label(t.card);
      $('hint').textContent = tells[t.move][1] + ' · ' + leading(best.seat);
      spot.parentElement.querySelector('.role').textContent = tells[t.move][0];
    }
    await wait(special || t.move != null ? 650 : i === 3 ? 315 : 380);
    spot.classList.remove('arriving');
    spot.classList.remove('takeover');
  }
}
// Replay the scoring ledger in calculation order. The hand and score engine
// have already resolved, so motion settings can never change the award.
async function countTrick(detail) {
  if (reduced.matches) return;
  const plate = document.createElement('div');
  plate.className = 'reckoning';
  plate.innerHTML = '<small></small><strong><b></b> × <em></em></strong>';
  const hub = app.querySelector('.hub');
  hub.append(plate);
  const score = detail.result;
  const entries = score.events.filter((e) => e.kind !== 'total');
  const span = Math.min(2050, 390 + entries.length * 145);
  const cost = (e) => (e.kind === 'joker' ? 1.7 : e.kind === 'hand' ? 1.3 : 1);
  const tick = span / entries.reduce((v, e) => v + cost(e), 0);
  try {
    for (const [i, e] of entries.entries()) {
      const t = detail.table.find((t) => t.card.id === e.cardId);
      const id = e.jokerId;
      const target = id
        ? (app.querySelector('[data-go="joker:' + id + '"]') ??
          (id === 'favor' || traits[id] ? app.querySelector('.perks-tag') : null))
        : t
          ? $('spot' + t.seat)
          : e.cardId === detail.side.id
            ? app.querySelector('.side>div')
            : null;
      const name = id
        ? flightName(run, id) ||
          jokers[id]?.[0] ||
          traits[id]?.[0] ||
          { pot: 'Trick', style: 'Deck', boss: bosses[run.boss]?.[0] || 'Boss' }[id] ||
          ''
        : e.kind === 'card'
          ? t
            ? label(t.card)
            : 'Sidecard'
          : '';
      plate.querySelector('small').textContent = (
        name +
        ' ' +
        e.label.replace(' multiplier', ' mult')
      ).trim();
      plate.querySelector('b').textContent = fmt(e.chips);
      plate.querySelector('em').textContent = fmt(e.mult);
      const duration = Math.max(105, tick * cost(e)) * (fast ? 0.5 : 1);
      const pop = [
        { transform: 'scale(1)' },
        { transform: 'scale(1.16) translateY(-4%)', filter: 'brightness(1.32)', offset: 0.36 },
        { transform: 'scale(1)' },
      ];
      target?.animate(pop, { duration });
      if (id) target?.classList.add('lit');
      plate.querySelector(e.addMult || e.xMult ? 'em' : 'b').animate(pop, { duration });
      tone(Math.min(1430, 355 * Math.pow(2, i / 10)) * (e.xMult ? 1.22 : 1), 0.075);
      await wait(tick * cost(e));
    }
    plate.querySelector('small').textContent = score.handName;
    plate.querySelector('strong').textContent = '+' + fmt(detail.score);
    plate.classList.add('paid');
    collect(score);
    tone(1175, 0.14);
    await wait(325);
  } finally {
    plate.remove();
  }
}
export async function animate(ids, detail, total) {
  displayingTrump = detail?.trump || '';
  busy = true;
  delete app.dataset.ready;
  try {
    const s = run.round;
    app.querySelectorAll('button').forEach((b) => (b.disabled = true));
    const el = $('keys').querySelector('.chosen')?.getBoundingClientRect();
    const origin = canvas.hidden
      ? el && { x: el.x + el.width / 2, y: el.y + el.height / 2, width: el.width }
      : view?.handOrigin(ids[0]);
    const source = origin && { ...origin, scale: origin.width / $('spot0').offsetWidth };
    hand = hand.filter((c) => !ids.includes(c.id));
    selected = '';
    layout();
    $('keys').querySelector('.chosen')?.remove();
    if (!detail) {
      tone(660);
      $('cue').textContent = $('buttons').querySelector('[data-go=discard]')?.textContent.startsWith('Undo')
        ? 'Swap undone'
        : 'New Sidecard';
      $('hint').textContent = 'Still your turn';
      await wait(390);
      return;
    }
    await reveal(detail.table, detail.before, source);
    const { winner, result } = detail;
    updateMission(s);
    if (!run.classicTable) {
      app.querySelector('.side').classList.remove('counter');
      app.querySelector('.side>span').textContent = 'Sidecard';
    }
    $('contract').textContent = contractProgress(s);
    $('spot' + winner).parentElement.querySelector('b').textContent = s.taken[winner];
    app.querySelector('.flow .text').textContent = historyText(detail, s);
    $('buttons').querySelector('[data-go=play]').textContent = 'Play';

    const cleared = run.flight && s.status === 'won' && !s.escape && !run.press;
    if (cleared) $('buttons').classList.add('settled');
    const winningSeat = $('spot' + winner).parentElement;
    winningSeat.classList.add('scooped');
    winningSeat.insertAdjacentHTML(
      'beforeend',
      `<i aria-hidden="true" class="champion">${portrait(winner)}${crown}</i>`,
    );
    flash($('spot' + winner), winner ? 'match' : 'win', fast);
    winningSeat.querySelector('.role').textContent = 'Wins';
    if (run.classicTable) {
      $('wins').textContent = runningPoints(s, 0);
      app.querySelector('progress').value = s.taken[s.contract];
      const winCard = detail.table.find((t) => t.seat === winner).card;
      $('cue').textContent = (winner ? names[winner] + ' wins' : 'You win') + ' · ' + label(winCard);
      $('hint').textContent = s.handsLeft
        ? (winner ? names[winner] + ' opens' : 'You open') + ' the next trick'
        : 'Deal complete';
      if (!winner) {
        $('wins').classList.add('pop');
        if (!s.contract && s.taken[0] + s.handsLeft < s.promise) {
          const challenger = leader(
            detail.table.filter((t) => t.seat !== 0),
            s.koz,
          );
          if (detail.table[0].seat !== 0)
            $('hint').textContent = 'Kept 10 points from ' + names[challenger.seat];
        }
      }
      tone(winner ? 245 : 784, 0.16);
      if (!winner && !reduced.matches) {
        await wait(85);
        tone(1046, 0.16);
      }
    } else if (!winner) {
      const scored = result.scoringIds;
      detail.table.forEach((t) => {
        if (scored.includes(t.card.id)) $('spot' + t.seat).classList.add('scored');
      });
      if (scored.includes(detail.side.id)) app.querySelector('.baize .side>div').classList.add('scored');
      $('cue').textContent = run.press
        ? run.press.won
          ? 'Bonus Trick won!'
          : 'Bonus Trick'
        : (detail.hirs >= 3 ? 'Comeback!' : detail.record || 'You win') + ' · ' + detail.name;
      if (detail.hirs >= 3) app.querySelector('.signal').classList.add('comeback');
      if (detail.discovered)
        app.querySelector('.flow .text').textContent = 'Combos · ' + detail.discovered + '/9 ◆';
      $('hint').textContent =
        'Counting ' +
        result.scoringIds.length +
        ' scoring card' +
        (result.scoringIds.length === 1 ? '' : 's');
      await countTrick(detail);
      $('hint').textContent =
        fmt(result.chips) + ' × ' + fmt(result.mult) + ' → +' + fmt(detail.score) + ' points';
      $('score').textContent = fmt(total);
      $('score').classList.add('pop');
      if (!s.escape) app.querySelector('progress').value = total;
      tone(total >= s.target ? 1318 : 988, 0.14);
    } else {
      const winCard = detail.table.find((t) => t.seat === winner).card;
      $('cue').textContent =
        names[winner] +
        (suitOf(winCard, detail.trump ?? s.koz) === (detail.trump ?? s.koz) ? ' won with trump' : ' won') +
        ' · ' +
        label(winCard);
      $('hint').textContent = run.press
        ? 'Bonus Trick · −' + run.reward.stake + ' ¤'
        : s.handsLeft
          ? 'Grit · Next win +' + s.misses + ' multiplier'
          : 'Final trick complete';
      tone(185, 0.17);
    }
    if (detail.gritSpent) $('cue').textContent = 'Shadow · −3 Grit';
    if (detail.sealSpent) $('cue').textContent = 'Shadow · −1 seal';
    if (detail.burn) {
      $('score').textContent = fmt(total);
      app.querySelector('progress').value = total;
      $('cue').textContent = 'Shadow · −' + fmt(detail.burn) + ' points';
    }
    if (s.escape?.foe) {
      const foe = s.escape.foe;
      $('hint').textContent =
        (s.handsLeft ? 'You' : s.loss ? 'Lost' : 'Won') +
        ' ' +
        s.taken[0] +
        '–' +
        s.taken[foe] +
        ' ' +
        names[foe];
    } else if (s.escape?.exact) {
      $('hint').textContent = s.loss
        ? s.taken[0]
          ? 'A second win woke Pip'
          : 'You left the key behind'
        : !s.handsLeft
          ? 'Key stolen · +' + run.reward.total + ' ¤'
          : s.taken[0]
            ? 'Key taken · Let the others win'
            : 'Take exactly one trick';
    } else if (s.escape?.glass) {
      $('hint').textContent = s.loss
        ? 'Last trick lost'
        : !s.handsLeft
          ? 'Last trick won · +' + run.reward.total + ' ¤'
          : s.handsLeft === 1
            ? 'Next trick decides the gate'
            : 'Save a winner for the last trick';
    } else if (s.escape) {
      $('cue').textContent =
        call(detail.call) +
        (detail.hit ? ' ✓' : ' ×') +
        ' · ' +
        (winner ? names[winner] + ' won' : 'You won');
      $('hint').textContent =
        s.escape.hits +
        ' matched' +
        (s.status === 'won'
          ? ' · Escape +' + run.reward.total + ' ¤'
          : s.loss
            ? ' · Caught'
            : ' · Next: ' + call(s.escape.pattern[s.handsPlayed]));
      app.querySelector('.trail').children[s.handsPlayed - 1].textContent = detail.hit ? '✓' : '×';
      tone(detail.hit ? 1046 : 180, 0.17);
    } else if (!run.classicTable) {
      const duel = dawnDuel(run);
      app.querySelector('.duel-caption .text').textContent = duel
        ? 'Suns · You ' + duel.you + '–' + duel.them + ' ' + duel.name
        : s.rival
          ? names[s.rival.seat] + ' · ' + tellLine(s.stop ?? run.step, s.rival.seat)
          : '';
      const note = app.querySelector('.duel-caption span');
      note.textContent = detail.found
        ? detail.found + ' ✓ · ' + detail.name
        : winReason(detail.table, winner, detail.trump ?? s.koz);
      if (winner && !run.press)
        $('hint').textContent = winReason(detail.table, winner, detail.trump ?? s.koz);
    }
    if (detail.undertow) $('cue').textContent = detail.name + ' · Undertow +1 swap';
    if (detail.capture) {
      $('cue').textContent = s.hunt
        ? 'Hunt · ' + detail.name + ' +' + detail.targets
        : s.spy && s.marks.some((m) => m.claimed === 0 && !detail.table.some((t) => t.card.id === m.card.id))
          ? 'Second capture' + (detail.refill ? ' · Swap restored' : '')
          : 'Bounty! · ' +
            markedName(s.spy ? s.marks.find((m) => m.claimed === 0) : s.mark) +
            (defend(s) ? ' · +3 ¤ on clear' : ' · +3 ¤ if bid met');
      $('hint').textContent =
        (detail.undertow ? '+2 swaps · ' : detail.refill ? 'Swap restored · ' : '') +
        detail.name +
        ' +' +
        fmt(detail.score);
      tone(1175, 0.18);
    }
    if (detail.relit) $('cue').textContent = 'Sidecard scored · Swap restored';
    if (cleared && !reduced.matches) {
      const rival = s.rival.seat;
      const duel = dawnDuel(run);
      const line = duel
        ? 'Suns · You ' + duel.you + '–' + duel.them + ' ' + duel.name
        : 'You ' + s.taken[0] + '–' + s.taken[rival] + ' ' + names[rival];
      const stamp = document.createElement('div');
      stamp.className = 'reckoning cleared';
      stamp.innerHTML = '<small></small><strong></strong><span></span>';
      stamp.querySelector('small').textContent =
        run.cleared === limit(run)
          ? 'Sun recovered'
          : blindName(run)
            ? blindName(run) + ' cleared'
            : 'Gate cleared';
      stamp.querySelector('strong').textContent = fmt(s.score) + ' / ' + fmt(s.target);
      stamp.querySelector('span').textContent = line;
      app.querySelector('.hub').append(stamp);
      app.querySelector('.platform').classList.add('victory-table');
      app.querySelector('.seat.p0 .occupant .critter').outerHTML = cheeringFrog;
      if (run.cleared > run.step && s.taken[0] > s.taken[rival]) {
        const seal = document.createElement('div');
        seal.className = 'seal-flight';
        seal.innerHTML = `<span>◆</span> Seal won · ${run.seals}`;
        app.append(seal);
      }
      tone(659, 0.15);
      await wait(135);
      tone(988, 0.18);
      await wait(130);
      tone(1318, 0.28);
    }
    await wait(cleared ? 930 : run.classicTable ? 555 : winner ? 880 : 710);
    gather(app.querySelector('.baize'), $('spot' + winner), fast);
    await wait(402);
    const missed = run.classicTable && !s.contract && winner && s.taken[0] + s.handsLeft === s.promise - 1;
    if (detail.brokeBid || detail.madeBid || missed) {
      const good = !missed && (detail.brokeBid ? !!s.contract : !s.contract);
      app.querySelector('.signal').classList.add(good ? 'success' : 'failure');

      $('cue').textContent = missed
        ? 'You fell short!'
        : detail.brokeBid
          ? names[s.contract] + ' fell short!'
          : winner
            ? names[winner] + ' made the bid'
            : 'You made your bid!';
      $('hint').textContent = run.classicTable
        ? missed
          ? 'You lose ' + s.promise * 10 + ' points'
          : detail.brokeBid
            ? names[s.contract] + ' loses ' + s.promise * 10 + ' points'
            : 'Each trick won earns 10 points'
        : detail.brokeBid
          ? 'Stop bonus +' + stopBonus + ' ¤ · Defense +' + defensePay(s) + ' ¤ total'
          : winner
            ? s.handsLeft
              ? 'Keep winning tricks for 1 ¤ each'
              : 'Defense +' + defensePay(s) + ' ¤'
            : s.score < s.target
              ? fmt(s.target - s.score) + ' points to go'
              : 'Score target met';
      if (s.loss)
        $('hint').textContent =
          s.loss === 'warden'
            ? 'Boss condition missed'
            : s.loss === 'stopped'
              ? 'The Pact ended · Defense +' + defensePay(s) + ' ¤'
              : 'Bid out of reach';
      flash($('cue'), good ? 'win' : 'miss', fast);
      tone(good ? 880 : 220, 0.18);
      await wait(950);
      app.querySelector('.signal').classList.remove('success', 'failure');
    }
    const outcome = playNote(detail, names);
    if (outcome) {
      $('cue').textContent = outcome;
      $('hint').textContent = detail.link
        ? 'Deck link activated'
        : detail.ploy
          ? 'Ploy resolved'
          : 'Deck skill';
      await wait(1070);
    }
    displayingTrump = '';
    if (detail.fetched) {
      const side = app.querySelector('.side>div');
      side.innerHTML = card(detail.fetched);
      $('cue').textContent = 'Pyre fetched ' + label(detail.fetched);
      $('hint').textContent = 'New Sidecard';
      if (!reduced.matches)
        side.animate(
          [
            { transform: 'translateY(-24px) rotate(-19deg)', opacity: 0 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: fast ? 150 : 290 },
        );
      await wait(685);
    }
    if (detail.trump && detail.trump !== s.koz) {
      app
        .querySelector('.helm')
        ?.animate([{ rotate: '0deg' }, { rotate: '108deg' }], { duration: 780, easing: 'ease-out' });
      $('cue').textContent = 'Tide turns · ' + suitNames[s.koz];
      $('hint').textContent = 'New trump';
      $('trump-label').parentElement.parentElement.innerHTML =
        suit(s.koz) +
        '<div><small id="trump-label">Trump</small><strong>' +
        suitNames[s.koz] +
        '</strong></div>';
      await wait(900);
    }
    if (s.table.length || (!winner && detail.before && run.phase === 'play')) {
      const row = app.querySelector('.baize');
      row.innerHTML = seatRow(s);
      markTurns([]);
      const opener = $('spot' + winner);
      opener.insertAdjacentHTML('beforeend', crown);
      opener.classList.add('defending');
      $('trick').textContent = trickCount(s);
      $('cue').textContent = winner ? names[winner] + ' won · Opens next' : 'You won · Lead again';
      $('hint').textContent = winner
        ? 'You play ' + ordinals[s.table.length] + ' this trick'
        : 'You open the next trick';
      await wait(winner ? 410 : 312);
      if (s.table.length) await reveal(s.table, 0);
    }
  } finally {
    displayingTrump = '';
    busy = false;
  }
}
