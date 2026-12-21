// @ts-check
import './board.css';
import gsap from 'gsap';
import { sortCards, SUIT_SYMBOL, rankLabel } from '../core/cards.js';
import { scoreHand } from '../core/scoring.js';
import { effects, jokers } from '../core/jokers.js';
import { deckOf } from '../core/run.js';
import { createSceneContext } from '../render/scene.js';
import { TableView } from '../render/table.js';
import { sign } from './pixels.js';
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
      if (label) $('impact').textContent = label.replace('Mult', 'çarpan');
      $('math').textContent = fmt(chips) + ' × ' + fmt(mult);
    },
    flashTotal(label) {
      $('math').textContent = '+' + label;
      gsap.fromTo($('math'), { scale: 1.25 }, { scale: 1, duration: 0.3 });
    },
    float(label, x, y, kind) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const el = document.createElement('span');
      el.className = 'floater ' + kind;
      // Replace a previous tick in the same lane instead of overprinting it.
      const host = $('floaters');
      el.textContent = label.replace('Mult', 'çarpan');
      host.append(el);
      const half = el.offsetWidth / 2 + 8;
      const center = Math.min(innerWidth - half, Math.max(half, x));
      el.style.left = center + 'px';
      el.style.top = Math.max(y + 8, $('space').getBoundingClientRect().top + 34) + 'px';
      for (const old of [...host.children]) {
        if (old === el) continue;
        const box = old.getBoundingClientRect();
        if (box.right > center - half && box.left < center + half) {
          gsap.killTweensOf(old);
          old.remove();
        }
      }
      gsap.to(el, { y: -13, opacity: 0, duration: 0.58, ease: 'power2.in', onComplete: () => el.remove() });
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
  const level = result ? (context.handLevels?.[result.handType] ?? 1) : 1;
  const skipped = picked.filter((c) => !result.scoringIds.includes(c.id));
  view?.markUnused(skipped.map((c) => c.id));
  const remaining = context.remaining - (result?.score || 0);
  $('combo').textContent = result ? result.handName + (level > 1 ? ' · Sv. ' + level : '') : '1–5 kart seç';
  $('math').textContent = result ? `${fmt(result.chips)} × ${fmt(result.mult)} = ${fmt(result.score)}` : '';
  const goal =
    mode === 'solo'
      ? remaining <= 0
        ? 'Hedef tamam ✓'
        : 'Hedefe ' + fmt(remaining) + (result ? ' kalır' : ' kaldı')
      : '';
  const cards = skipped.length ? skipped.length + ' kart puansız' : result ? picked.length + ' kart puanlı' : '';
  $('impact').textContent = [goal, cards].filter(Boolean).join(' · ') || 'En yüksek puan löveyi alır';
  $('impact').classList.toggle('reached', mode === 'solo' && remaining <= 0);
  $('clear-slot').innerHTML = btn(
    'clear',
    'Temizle',
    'text clear-btn',
    busy || !ids.length,
    'Kart seçimini temizle',
  );
  $('keys').innerHTML = hand
    .map((c, i) =>
      btn(
        'card:' + i,
        card(c),
        selected.includes(c.id) ? (result.scoringIds.includes(c.id) ? 'chosen' : 'chosen unused') : '',
        busy,
        rankLabel(c.rank) + SUIT_SYMBOL[c.suit],
      ),
    )
    .join('');
  $('keys')
    .querySelectorAll('button')
    .forEach((button, i) => {
      button.setAttribute('aria-pressed', String(selected.includes(hand[i].id)));
    });
  $('buttons').innerHTML =
    ib('sort', 'sort', bySuit ? 'Değere göre sırala' : 'Simgeye göre sırala') +
    btn('discard', 'Değiştir · ' + context.left, 'vermilion', busy || !ids.length || !context.left) +
    btn('play', mode === 'solo' ? 'Oyna' : 'Kilitle', 'goldbtn', busy || !ids.length);
}
function initView() {
  if (view !== undefined) return;
  try {
    const ctx = createSceneContext(canvas);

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
  if (a === 'clear') {
    selected = [];
    view?.setSelected(selected);
    refresh();
  }
  if (a === 'sort') {
    bySuit = !bySuit;
    hand = sortCards(hand, bySuit ? 'suit' : 'rank');
    view?.setHand(hand);
    refresh();
  }
}
function metaSolo(r, s) {
  const left = r.bid - s.handsPlayed;
  const bid = !r.bid
    ? 'Pas'
    : left <= 0
      ? 'İhale kaçtı'
      : left === 1
        ? 'İhale · son el'
        : 'İhale · ' + left + ' el kaldı';
  return `<progress max="${s.target}" value="${s.score}"></progress>
    <div class="line meta"><b>${s.handsLeft} el</b><span class="${r.bid && left <= 0 ? 'missed' : ''}">${bid}</span>${btn('pile', s.drawPile.length + ' kart', 'text')}<span>${r.money} ₺</span></div>`;
}

function metaMatch(m) {
  const offline = m.players.filter((p) => p.offline).length;
  const holder = m.players[m.contract];
  return `<div class="line meta">
    <span>${m.players.filter((p) => p.ready).length}/${m.players.length} hazır</span>
    <span class="bidder">İhale · ${m.contract === m.seat ? 'Sen' : esc(holder.name)}</span>
    ${btn('seats', offline ? offline + ' kopuk · Oyuncular' : 'Oyuncular', 'text')}
  </div>`;
}

export function board(r, m = null) {
  const solo = !m;
  mode = solo ? 'solo' : 'match';
  const s = solo ? r.round : m;
  const held = solo ? deckOf(r).held : m.players[m.seat].held;
  context = {
    koz: s.koz,
    remaining: solo ? s.target - s.score : 0,
    left: solo ? s.discardsLeft : m.left,
    handLevels: r?.levels,
    jokers: effects(held, solo ? s : { handsLeft: 6 - m.trick, discardsUsed: m.used }),
  };
  app.className = 'playing';
  app.innerHTML = `${top(solo ? 'Yalnız' : 'Masa · ' + esc(m.code), solo ? 'pause' : 'leave')}
    <div class="status"><div><small>${solo ? title(r) : 'El ' + m.deal + ' / 3 · Löve ' + m.trick + ' / 5'}</small>
    <strong>${solo ? `<span id="score">${fmt(s.score)}</span> / ${fmt(s.target)}` : `${m.players[m.seat].taken} / ${m.players[m.seat].bid} löve`}</strong></div>
    <div class="kozum"><small>KOZ</small>${suit(s.koz)}</div></div>
    ${solo ? metaSolo(r, s) : metaMatch(m)}
    <div class="row wrap held">${jokerList(held)}</div>
    <div class="formula" aria-live="polite">
      <b id="combo"></b><strong id="math"></strong>
      <span id="impact"></span><div id="clear-slot"></div>
    </div>
    <div id="space"><div id="stamp" aria-hidden="true">${sign}</div><div id="keys" class="fan"></div></div><div id="buttons"></div>`;
  initView();
  const old = hand.map((c) => c.id);
  hand = sortCards(s.hand, bySuit ? 'suit' : 'rank');
  selected = selected.filter((id) => hand.some((c) => c.id === id));
  refresh();
  layoutCards(old);
}

window.addEventListener('resize', () => {
  if (!mode || busy || !view) return;
  layoutCards(hand.map((c) => c.id));
  refresh();
});

function layoutCards(old) {
  const hasCanvas = view && $('space').clientHeight > 200 && innerHeight >= 540;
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
    $('impact').textContent = result ? 'Puan hesaplanıyor…' : 'Kartlar değişiyor…';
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
      const bar = app.querySelector('progress');
      if (bar) {
        bar.value = score;
        $('impact').textContent = score >= bar.max ? 'Hedef tamam ✓' : 'Hedefe ' + fmt(bar.max - score) + ' kaldı';
      }
      gsap.from($('score'), { opacity: 0.25, duration: 0.2 });
    }
    if (!canvas.hidden) await view.sweepAway(ids);
    else view?.clear();
  } finally {
    busy = false;
    selected = [];
  }
}
