// @ts-check
import './board.css';
import { face } from './players.js';
import { factors } from './solo.js';
import { HANDS } from '../core/evaluate.js';
import { sortCards, rankLabel, SUIT_SYMBOL } from '../core/cards.js';
import {
  deckOf,
  canCounter,
  defend,
  stopped,
  defensePay,
  stopBonus,
  penalty,
  risk,
  names,
  traits,
  bosses,
  stages,
  scoreTrick,
} from '../core/run.js';
import { leader, obligation, suitOf } from '../core/trick.js';
import { createSceneContext } from '../render/scene.js';
import { TableView } from '../render/table.js';
import { app, $, fmt, card, btn, ib, suit, top, jokerList, toast, tone, flick, suitNames } from './common.js';

const canvas = /** @type {HTMLCanvasElement} */ ($('scene'));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let view,
  run,
  hand = [],
  selected = '',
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
  app.classList.remove('playing');
}
function anchors() {
  const box = $('space')?.getBoundingClientRect();
  return box
    ? { top: box.top, bottom: box.bottom, colLeft: box.left, colWidth: box.width }
    : { top: 0, bottom: 600, colLeft: 0, colWidth: 400 };
}
function layout() {
  if (!run) return;
  if (view === undefined) {
    try {
      view = new TableView(createSceneContext(canvas), anchors);
      view.onCardTap = select;
    } catch {
      view = null;
    }
  }
  canvas.hidden = !view || $('space').clientHeight < 139 || innerHeight < 570;
  $('keys').classList.toggle('assist', !canvas.hidden);
  if (!canvas.hidden) {
    view.selected = new Set(ordered());
    view.setHand(hand);
  }
}
const label = (c) => rankLabel(c.rank) + SUIT_SYMBOL[c.suit] + '︎';
function prompt(o, s) {
  const name = suitNames[o.suit];
  if (o.rule === 'match') return 'Match the ' + rankLabel(o.rank) + ' to lead';
  if (o.match)
    return 'Match ' + rankLabel(o.rank) + (o.rule === 'cut' ? ' or play trump' : ' or raise in ' + name);
  switch (o.rule) {
    case 'raise':
      return 'Beat ' + rankLabel(o.rank) + ' in ' + name;
    case 'follow':
      return 'Follow ' + name;
    case 'cut':
      return 'Play trump · ' + name;
    case 'free':
      return 'Play any card';
    default:
      return s.handsPlayed ? 'Your trick · Lead again' : 'Lead with one card';
  }
}
function contractProgress(s) {
  const seat = s.contract > 0 ? s.contract : 0;
  const goal = defend(s) ? s.promise : run.bid;
  return (
    s.taken[seat] + (goal ? ' / ' + goal : '') + (goal && s.taken[seat] >= goal ? ' ✓' : stopped(s) ? ' ✕' : '')
  );
}
function mission() {
  const s = run.round;
  if (run.press)
    return (
      'Bonus Trick · ' + HANDS[run.press.id].name + ' Lv. ' + (run.press.level + 1) + ' or −' + risk(run) + ' ¤'
    );
  const needed = run.bid - s.taken[0],
    required = Math.max(0, run.boss ? 2 - s.taken[0] : 0, run.boss === 'zor' ? needed : 0);
  const extra = {
    sabir: s.handsPlayed < 2 ? 'First two tricks ×0.5' : 'Last six tricks ×1.5',
    yanci: 'Sidecard scores ×2',
    final: 'Win with trump ×1.5',
  }[run.boss];
  const left = required ? required + (required === 1 ? ' more win needed' : ' more wins needed') : '';
  if (defend(s)) {
    const name = names[s.contract],
      needs = s.promise - s.taken[s.contract];
    const goal = stopped(s)
      ? 'Bid broken · +' + stopBonus + ' ¤'
      : needs <= 0
        ? 'Each win +1 ¤'
        : s.handsLeft === 1
          ? 'Stop ' + name + ' now for +' + stopBonus + ' ¤'
          : 'Stop ' + name + ' · Needs ' + needs + ' of ' + s.handsLeft;
    const gain = s.misses && needs <= 0 ? 'Next win +' + s.misses + ' mult' : 'Earned ' + defensePay(s) + ' ¤';
    return [goal, left || gain, extra].filter(Boolean).join(' · ');
  }
  const stake = !run.bid
    ? ''
    : needed <= 0
      ? 'Bid made ✓'
      : needed > s.handsLeft
        ? 'Bid missed · −' + penalty[run.bid] + ' ¤'
        : (s.handsLeft === 1 ? 'Win this trick' : 'Win ' + needed + ' of ' + s.handsLeft) +
          ' or lose ' +
          penalty[run.bid] +
          ' ¤';
  return [left || stake, extra].filter(Boolean).join(' · ');
}
function updateCounters(live, s) {
  const spectrum = app.querySelector('[data-go="joker:gok"]');
  if (spectrum) spectrum.lastChild.textContent = 'Prism · ' + new Set(live.map((c) => c.suit)).size + '/4 → ×3';
  const nazar = app.querySelector('[data-go="joker:nazar"]');
  if (nazar)
    nazar.lastChild.textContent =
      'Orbit · ' + Math.min(2, live.filter((c) => suitOf(c, s.koz) === s.koz).length) + '/2 → ×2';
}
function refresh(opening = false) {
  const s = opening ? { ...run.round, table: [] } : run.round,
    o = obligation(hand, s.table, s.koz);
  const illegal = hand.filter((c) => !o.cards.includes(c)).map((c) => c.id);
  view?.markUnused(illegal);
  const pick = hand.find((c) => c.id === selected);
  const swap = s.discardsLeft && !s.table.length;
  const turn = s.discardsLeft && s.table.length;
  const live = [s.side, ...s.table.map((t) => t.card), ...(pick ? [pick] : [])];
  updateCounters(live, s);
  $('mission').textContent = mission();
  $('mission').hidden = !$('mission').textContent;
  $('keys').innerHTML = hand
    .map((c, i) =>
      btn(
        'card:' + i,
        card(c),
        c === pick ? 'chosen' : '',
        illegal.includes(c.id),
        rankLabel(c.rank) + ' ' + suitNames[c.suit],
      ),
    )
    .join('');
  $('buttons').innerHTML =
    ib('sort', 'sort', bySuit ? 'Sort by rank' : 'Sort by suit') +
    (turn
      ? btn(
          'turnSide',
          'Redraw → ' + label(s.drawPile[0]),
          'turn-side',
          false,
          'Replace Sidecard · ' + s.discardsLeft + (s.discardsLeft === 1 ? ' swap left' : ' swaps left'),
        )
      : btn(
          'discard',
          pick && swap ? 'Swap for ' + label(s.side) : 'Swap · ' + s.discardsLeft,
          '',
          !swap || !pick,
          'Trade your card for the Sidecard',
        )) +
    btn('play', pick ? 'Play ' + label(pick) : 'Play', 'goldbtn', !pick);
  const lead = leader(s.table, s.koz);
  let playScore = 0;
  let hint = lead
    ? names[lead.seat] + ' leads · ' + label(lead.card)
    : swap
      ? 'Pick a card. Three rivals play next.'
      : 'Pick a card. Highest trump wins.';
  if (pick) {
    const trial = [...s.table, { card: pick, seat: 0 }];
    const win = leader(trial, s.koz).seat === 0;
    if (!win) hint = names[lead.seat] + ' still leads with ' + label(lead.card);
    else if (trial.length === 4) {
      const result = scoreTrick({ ...run, round: { ...s, hand: hand.filter((c) => c !== pick) } }, trial);
      playScore = result.score;
      hint = result.handName + ' · ' + fmt(result.chips) + ' × ' + fmt(result.mult) + ' → +' + fmt(result.score);
      if (turn) {
        const alt = scoreTrick(
          {
            ...run,
            round: {
              ...s,
              side: s.drawPile[0],
              discardsUsed: s.discardsUsed + 1,
              discardsLeft: s.discardsLeft - 1,
              hand: hand.filter((c) => c !== pick),
            },
          },
          trial,
        );
        hint =
          result.score === alt.score
            ? label(pick) + ' wins ' + fmt(result.score) + ' · Redraw adds 0'
            : 'Keep ' + fmt(result.score) + ' · Redraw ' + fmt(alt.score);
      }
    } else
      hint = (s.table.length ? 'You take the lead' : 'You lead') + ' · ' + (3 - s.table.length) + ' still to play';
  }
  if (
    pick &&
    s.table.length < 3 &&
    (!s.table.length || leader([...s.table, { seat: 0, card: pick }], s.koz).seat === 0)
  ) {
    if (pick.rank === s.side.rank) hint = 'Win for a Pair or better · Sidecard ' + label(s.side);
    else if (!s.table.length && hand.some((c) => c !== pick && c.rank === pick.rank) && swap)
      hint = 'Swap this onto the side to set up a Pair';
  }
  const side = /** @type {HTMLButtonElement} */ (app.querySelector('.side'));
  const counter = !opening && canCounter(run);
  side.classList.toggle('counter', counter);
  side.querySelector('span').textContent = s.trade ? 'Undo' : counter ? 'Swap in' : 'Sidecard';
  side.dataset.go = s.trade ? 'undoCounter' : counter ? 'counter' : 'sideInfo';
  side.title = s.trade
    ? 'Undo trade and refund one swap'
    : counter
      ? 'Swap in ' + label(s.side) + ' to take the lead'
      : 'What is the Sidecard?';
  side.setAttribute('aria-label', side.title);
  const forced = o.cards.length === 1 && pick && !swap;
  $('cue').textContent = forced ? 'Only move · ' + label(pick) : prompt(o, s);
  if (pick && o.match && pick.rank === o.match && s.table.length < 3 && !forced)
    hint = 'Latest match leads · ' + (3 - s.table.length) + ' still to play';
  if (forced && s.table.length < 3)
    hint = prompt(o, s) + ' · ' + (lead ? names[lead.seat] + ' leads' : 'You lead');
  if (turn && (!pick || s.table.length < 3))
    hint += ' · ' + s.discardsLeft + (s.discardsLeft === 1 ? ' swap' : ' swaps');
  if (run.press && !pick) hint = 'Win to level up ' + HANDS[run.press.id].name + ' · Lose −' + risk(run) + ' ¤';
  if (counter) {
    $('cue').textContent = pick
      ? 'Swap in ' + label(s.side) + ' or play ' + label(pick)
      : 'Pick a card to play or swap';
    hint = pick ? 'Tap ' + label(s.side) + ' above · Costs 1 swap' : label(s.side) + ' can take the lead';
    if (pick && s.table.length === 3) {
      const trial = [...s.table, { seat: 0, card: s.side }];
      const reply = scoreTrick(
        {
          ...run,
          round: {
            ...s,
            hand: hand.filter((c) => c !== pick),
            side: pick,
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
  $('hint').textContent = hint;
}
function select(id) {
  if (!run || busy || !id) return;
  const s = run.round,
    o = obligation(hand, s.table, s.koz);
  if (!o.cards.some((c) => c.id === id)) return toast(prompt(o, s));
  if (selected === id)
    return document
      .querySelector('button[data-go="play"]')
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
  selected = id;
  tone(415);
  view?.setSelected(ordered());
  refresh();
}
export function handAction(a, n) {
  if (!run || busy) return;
  if (a === 'renew') {
    app.querySelector('.side>div').innerHTML = card(run.round.side);
    app
      .querySelector('.side .paper')
      .animate([{ transform: 'rotateY(90deg)' }, { transform: 'none' }], { duration: reduced.matches ? 0 : 230 });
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
    view?.setSelected([]);
  }
  if (a === 'sort') {
    bySuit = !bySuit;
    hand = sortCards(hand, bySuit ? 'suit' : 'rank');
    layout();
  }
  refresh();
}
function throwCard(t, pile, animate = true) {
  const el = $('spot' + t.seat);
  el.innerHTML = card(t.card);
  el.classList.remove('waiting');
  if (animate) el.classList.add('thrown');
  const best = leader(pile, run.round.koz);
  names.forEach((_, i) => $('spot' + i).parentElement.classList.toggle('leading', best.seat === i));
}
export function board(r, opening = false, restoredPick = '') {
  run = r;
  selected = r.round.trade?.incoming ?? restoredPick;
  const s = r.round,
    h = deckOf(r).held;
  hand = sortCards(s.hand, bySuit ? 'suit' : 'rank');
  const last = s.history.at(-1);
  const legal = opening ? hand : obligation(hand, s.table, s.koz).cards;
  if (!opening && legal.length === 1 && (s.table.length || !s.discardsLeft)) selected = legal[0].id;
  app.className = 'playing';
  app.innerHTML = `${top((r.endless ? 'Endless ' + (r.step - 17) : 'Sector ' + (Math.floor(r.step / 3) + 1)) + ' · ' + (r.boss ? bosses[r.boss][0] : stages[r.step % 3]), 'pause')}
 <div class="tally"><div><small>${r.press ? 'BONUS TRICK' : 'SCORE TARGET'}</small><strong><span id="score">${fmt(s.score)}</span> / ${fmt(s.target)}</strong></div>
 <div><small>${defend(s) ? names[s.contract].toUpperCase() + "'S BID" : r.bid ? 'YOUR BID' : 'WINS'}</small><strong id="contract">${contractProgress(s)}</strong></div>
 <div><small>TRUMP</small><strong>${suit(s.koz)} ${suitNames[s.koz]}</strong></div></div>
 <progress max="${s.target}" value="${s.score}"></progress>
 <div class="line flow"><span id="trick">Trick ${s.handsPlayed + 1}/8</span>
 ${btn('history', last ? (last.winner ? names[last.winner] + ' won · Grit +' + s.misses : (last.record ? '★ ' : '') + last.name + ' +' + fmt(last.score)) + ' ↗' : 'History ↗', 'text', false, 'Trick history')}
 ${btn('speed', `<span id="tempo">${fast ? '×2' : '×1'}</span>`, 'small', false, 'Game speed')}</div>
 <div class="power-row">${jokerList(h)}${r.traits.length ? btn('history', r.traits.length === 1 ? traits[r.traits[0]][0] : 'Perks · ' + r.traits.length + ' ↗', 'tag perks-tag') : ''}</div>
 <div id="mission" hidden></div>
 <section class="baize">${names.map((name, i) => `<div class="seat p${i}"><span>${name} <b>${s.taken[i]}</b></span><div id="spot${i}" class="waiting">${face(i)}</div></div>`).join('')}
 ${btn('sideInfo', `<span>Sidecard</span><div>${card(s.side)}</div>`, 'bare seat side', false, 'What is the Sidecard?')}</section>
 <div class="signal" aria-live="polite"><b id="cue"></b><span id="hint"></span></div>
 <div id="space"><div id="keys" class="fan"></div></div><div id="buttons"></div>`;
  if (!opening) s.table.forEach((t) => throwCard(t, s.table, false));
  refresh(opening);
  layout();
  view?.markUnused(hand.filter((c) => !legal.includes(c)).map((c) => c.id));
  if (!opening) app.dataset.ready = 'true';
}
window.addEventListener('resize', () => {
  if (run && !busy) {
    layout();
    refresh();
  }
});
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, reduced.matches ? 0 : fast ? ms / 2 : ms));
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
        { transform: at(startX + ((i % 3) - 1) * 24, startY - 24 - (i % 4) * 7, 1), opacity: 1, offset: 0.28 },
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
    $('cue').textContent = names[r.round.contract] + ' takes the bid';
    $('hint').textContent = suitNames[r.round.koz] + ' are trump · Win tricks to stop the bid';
    await wait(710);
    await reveal(r.round.table, 0);
  } finally {
    busy = false;
    board(r);
  }
}
async function reveal(pile, start) {
  for (let i = start; i < pile.length; i++) {
    const t = pile[i],
      visible = pile.slice(0, i + 1);
    throwCard(t, visible);
    updateCounters([run.round.side, ...visible.map(({ card }) => card)], run.round);
    const best = leader(visible, run.round.koz);
    flick();
    tone(best === t ? 360 + i * 75 : 245, 0.09);
    $('cue').textContent = (t.seat ? names[t.seat] : 'You') + ' · ' + label(t.card);
    const previous = leader(visible.slice(0, -1), run.round.koz)?.card;
    const cut =
      previous &&
      suitOf(t.card, run.round.koz) === run.round.koz &&
      suitOf(previous, run.round.koz) !== run.round.koz;
    const matched = previous?.rank === t.card.rank;
    $('hint').textContent = !i
      ? suitNames[suitOf(t.card, run.round.koz)] + ' led'
      : best === t
        ? (cut ? 'Trumped' : matched ? 'Matched ' + rankLabel(t.card.rank) : 'Raised') + ' · ' + leading(t.seat)
        : leading(best.seat) + ' · ' + label(best.card);
    await wait(best === t && (matched || cut) && !fast ? 650 : i === 3 ? 220 : 335);
  }
}
export async function animate(ids, detail, total) {
  busy = true;
  delete app.dataset.ready;
  try {
    const s = run.round;
    app.querySelectorAll('button').forEach((b) => (b.disabled = true));
    hand = hand.filter((c) => !ids.includes(c.id));
    selected = '';
    layout();
    $('keys').querySelector('.chosen')?.remove();
    if (!detail) {
      tone(660);
      $('cue').textContent = 'New Sidecard';
      $('hint').textContent = 'Still your turn';
      await wait(390);
      return;
    }
    await reveal(detail.table, detail.before);
    const { winner, result } = detail;
    $('mission').textContent = mission();
    app.querySelector('.side').classList.remove('counter');
    app.querySelector('.side>span').textContent = 'Sidecard';
    $('contract').textContent = contractProgress(s);
    $('spot' + winner).parentElement.querySelector('b').textContent = s.taken[winner];
    app.querySelector('.flow .text').textContent = winner
      ? names[winner] + ' won · Grit +' + s.misses
      : detail.name + ' +' + fmt(detail.score);
    $('buttons').querySelector('[data-go=play]').textContent = 'Play';

    $('spot' + winner).parentElement.classList.add('scooped');
    if (!winner) {
      const scored = result.scoringIds;
      detail.table.forEach((t) => {
        if (scored.includes(t.card.id)) $('spot' + t.seat).classList.add('scored');
      });
      if (scored.includes(detail.side.id)) app.querySelector('.baize .side>div').classList.add('scored');
      $('cue').textContent = run.press
        ? run.press.won
          ? 'Bonus Trick won!'
          : 'Bonus Trick'
        : (detail.record || 'You win') + ' · ' + detail.name;
      if (detail.discovered)
        app.querySelector('.flow .text').textContent = 'Combos · ' + detail.discovered + '/9 ◆';
      $('hint').textContent =
        fmt(result.chips) + ' × ' + fmt(result.mult) + ' → +' + fmt(detail.score) + ' points';
      const glow = document.createElement('small');
      glow.className = 'boosts';
      const tray = result.events.filter((e) => e.jokerId === 'tray').length;
      glow.textContent = (tray ? 'Moon Dust +' + 20 * tray + ' chips · ' : '') + factors(result, run);
      if (tray || result.events.some((e) => e.kind === 'joker' && (e.addMult || e.xMult))) $('hint').after(glow);
      for (const e of result.events) {
        if (Object.hasOwn(traits, e.jokerId)) app.querySelector('.perks-tag')?.classList.add('lit');
        if (e.jokerId) app.querySelector('[data-go="joker:' + e.jokerId + '"]')?.classList.add('lit');
      }
      $('score').textContent = fmt(total);
      $('score').classList.add('pop');
      app.querySelector('progress').value = total;
      collect(result);
      const chord =
        scored.length >= 4
          ? [523, 659, 784, 988, 1175]
          : scored.length >= 2
            ? [440, 659, 880, 1046]
            : [392, 523, 659];
      if (total >= s.target && run.phase !== 'play') chord.push(1318);
      for (const hz of chord) {
        tone(hz, 0.14);
        await wait(88);
      }
    } else {
      const winCard = detail.table.find((t) => t.seat === winner).card;
      $('cue').textContent =
        names[winner] + (suitOf(winCard, s.koz) === s.koz ? ' won with trump' : ' won') + ' · ' + label(winCard);
      $('hint').textContent = run.press
        ? 'Bonus Trick · −' + run.reward.stake + ' ¤'
        : s.handsLeft
          ? 'Grit · Next win +' + s.misses + ' multiplier'
          : 'Final trick complete';
      tone(185, 0.17);
    }
    const effects = result?.events.filter((e) => e.kind === 'joker' && e.jokerId !== 'pot').length || 0;
    await wait(
      winner
        ? 815
        : 1250 +
            (fast
              ? 0
              : Math.min(1350, Math.max(0, effects - 2) * 165 + (result.scoringIds.length >= 3 ? 400 : 0))),
    );
    if (detail.brokeBid || detail.madeBid) {
      $('cue').textContent = detail.brokeBid
        ? names[s.contract] + ' fell short!'
        : winner
          ? names[winner] + ' made the bid'
          : 'You made your bid!';
      $('hint').textContent = detail.brokeBid
        ? 'Stop bonus +' + stopBonus + ' ¤ · Defense +' + defensePay(s) + ' ¤ total'
        : winner
          ? s.handsLeft
            ? 'Keep winning tricks for 1 ¤ each'
            : 'Defense +' + defensePay(s) + ' ¤'
          : s.score < s.target
            ? fmt(s.target - s.score) + ' points to go'
            : 'Score target met';
      tone(detail.brokeBid || !winner ? 880 : 330, 0.18);
      await wait(950);
    }
    if (s.table.length) {
      names.forEach((_, i) => {
        const spot = $('spot' + i);
        spot.className = 'waiting';
        spot.innerHTML = face(i);
        spot.parentElement.classList.remove('leading', 'scooped');
      });
      $('trick').textContent = 'Trick ' + (s.handsPlayed + 1) + '/8';
      await wait(120);
      await reveal(s.table, 0);
    }
  } finally {
    busy = false;
  }
}
