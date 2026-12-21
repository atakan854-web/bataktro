// @ts-check
import gsap from 'gsap';
import { sortCards, SUIT_SYMBOL, rankLabel } from '../core/cards.js';
import { scoreHand } from '../core/scoring.js';
import { effects, jokers } from '../core/jokers.js';
import { deckOf, bids } from '../core/run.js';
import { createSceneContext } from '../render/scene.js';
import { TableView } from '../render/table.js';
import { createBackground } from '../render/background.js';
import { playback } from '../render/playback.js';
import { app, $, fmt, card, btn, ib, suit, top, jokerList, toast, tone, esc } from './common.js';
import { title } from './solo.js';

const canvas = /** @type {HTMLCanvasElement} */ ($('scene'));
let view,
  selected = [],
  hand = [],
  context,
  bySuit = false,
  busy = false,
  mode = '';
export const blocked = () => busy;
export const active = () => !!mode;
export const ordered = () => hand.map((c) => c.id).filter((id) => selected.includes(id));
export function clearBoard() {
  $('floaters').replaceChildren();
  canvas.hidden = true;
  view?.clear();
  selected = [];
  hand = [];
  mode = '';
  app.classList.remove('playing');
}
function anchors() {
  const box = $('space')?.getBoundingClientRect();
  return box
    ? { top: box.top, bottom: box.bottom, colLeft: box.left, colWidth: box.width }
    : { top: 0, bottom: 600, colLeft: 0, colWidth: 400 };
}
export function createHud() {
  return {
    jokerName: (id) => jokers[id][0],
    setChipsMult(chips, mult, label = undefined) {
      if (label) $('combo').textContent = label;
      $('math').textContent = fmt(chips) + ' × ' + fmt(mult);
    },
    flashTotal(label) {
      $('math').textContent = '+' + label;
      gsap.fromTo($('math'), { scale: 1.25 }, { scale: 1, duration: 0.3 });
    },
    float(label, x, y, kind) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const el = document.createElement('span');
      el.textContent = label;
      el.className = 'floater ' + kind;
      el.style.left = Math.min(innerWidth - 36, Math.max(36, x)) + 'px';
      el.style.top = y + 'px';
      $('floaters').append(el);
      gsap.to(el, { y: -40, opacity: 0, duration: 0.75, onComplete: () => el.remove() });
    },
  };
}
function refresh() {
  const ids = ordered(),
    picked = hand.filter((c) => ids.includes(c.id));
  const result = ids.length
    ? scoreHand(
        picked,
        hand.filter((c) => !ids.includes(c.id)),
        context,
      )
    : null;
  $('stamp').hidden = busy || canvas.hidden;
  $('combo').textContent = result?.handName || '1–5 kart seç';
  $('math').textContent = result ? `${result.chips} × ${result.mult} = ${fmt(result.score)}` : '';
  $('keys').innerHTML = hand
    .map((c, i) =>
      btn(
        'card:' + i,
        card(c),
        selected.includes(c.id) ? 'chosen' : '',
        busy,
        rankLabel(c.rank) + SUIT_SYMBOL[c.suit],
      ),
    )
    .join('');
  $('buttons').innerHTML =
    ib('sort', 'sort', bySuit ? 'Değere göre sırala' : 'Simgeye göre sırala') +
    btn('discard', 'Değiştir · ' + context.left, 'vermilion', busy || !ids.length || !context.left) +
    btn('play', mode === 'solo' ? 'Oyna' : 'Kilitle', 'goldbtn', busy || !ids.length);
}
function initView() {
  if (view !== undefined) return;
  try {
    const ctx = createSceneContext(canvas);
    createBackground(ctx);
    view = new TableView(ctx, anchors);
    view.onCardTap = (id) => select(id);
  } catch {
    view = null;
  }
}
export function select(id) {
  if (!mode || busy || !id) return;
  if (selected.includes(id)) selected = selected.filter((x) => x !== id);
  else if (selected.length < 5) selected.push(id);
  else return toast('En fazla beş kart seçebilirsin.');
  tone(280 + selected.length * 55);
  view?.setSelected(selected);
  refresh();
}
export function handAction(a, n) {
  if (busy || !mode) return;
  if (a === 'card') select(hand[n]?.id);
  if (a === 'sort') {
    bySuit = !bySuit;
    hand = sortCards(hand, bySuit ? 'suit' : 'rank');
    view?.setHand(hand);
    refresh();
  }
}
export function board(r, m = null) {
  const solo = !m;
  mode = solo ? 'solo' : 'match';
  const s = solo ? r.round : m;
  const held = solo ? deckOf(r).held : m.players[m.seat].held;
  context = {
    koz: s.koz,
    left: solo ? s.discardsLeft : m.left,
    handLevels: r?.levels,
    jokers: effects(held, solo ? s : { handsLeft: 6 - m.trick, discardsUsed: m.used }),
  };
  app.className = 'playing';
  app.innerHTML = `${top(solo ? 'Yalnız' : 'Masa · ' + esc(m.code), solo ? 'pause' : 'leave')}
    <div class="status"><div><small>${solo ? title(r) : 'El ' + m.deal + ' / 3 · Löve ' + m.trick + ' / 5'}</small>
    <strong>${solo ? `<span id="score">${fmt(s.score)}</span> / ${fmt(s.target)}` : `${m.players[m.seat].taken} / ${m.players[m.seat].bid} löve`}</strong></div>
    <div class="kozum"><small>KOZ</small>${suit(s.koz)}</div></div>
    ${
      solo
        ? `<progress max="${s.target}" value="${s.score}"></progress><div class="line meta"><span>${s.handsLeft} el</span><span>İhale · ${bids[r.bid]}</span>${btn('pile', s.drawPile.length + ' kart', 'text')}<span>${r.money} ₺</span></div>`
        : `<div class="line meta"><span>${m.players.filter((p) => p.ready).length} / ${m.players.length} hazır</span>${btn('seats', 'Oyuncular', 'text')}</div>`
    }
    <div class="row wrap">${jokerList(held)}</div>
    <div class="formula" aria-live="polite"><b id="combo"></b><strong id="math"></strong></div>
    <div id="space"><div id="stamp" aria-hidden="true"><span>♠ ♥ ♣ ♦</span>Bataktro</div><div id="keys" class="fan"></div></div><div id="buttons"></div>`;
  initView();
  const old = hand.map((c) => c.id);
  hand = sortCards(s.hand, bySuit ? 'suit' : 'rank');
  selected = selected.filter((id) => hand.some((c) => c.id === id));
  refresh();
  const hasCanvas = view && $('space').clientHeight > 200;
  canvas.hidden = !hasCanvas;
  $('stamp').hidden = !hasCanvas;
  $('keys').classList.toggle('assist', !!hasCanvas);
  if (hasCanvas) {
    view.selected = new Set(selected);
    view.setHand(
      hand,
      hand.filter((c) => !old.includes(c.id)).map((c) => c.id),
    );
  }
}
export async function animate(ids, result, score) {
  busy = true;
  try {
    refresh();
    if (!canvas.hidden && result) await view.moveToPlay(ids, result.scoringIds);
    if (result) {
      await playback(result.events, {
        view: canvas.hidden
          ? {
              pop() {},
              screenPosAbove() {
                return null;
              },
            }
          : view,
        hud: createHud(),
      });
      $('score').textContent = fmt(score);
      gsap.from($('score'), { opacity: 0.25, duration: 0.2 });
    }
    if (!canvas.hidden) await view.sweepAway(ids);
    else view?.clear();
  } finally {
    busy = false;
    selected = [];
  }
}
