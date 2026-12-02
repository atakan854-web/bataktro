// @ts-check
/**
 * DOM overlay: everything with text lives here, not in WebGL.
 */
import gsap from 'gsap';
import { isRedSuit, SUIT_NAME, SUIT_SYMBOL } from '../core/cards.js';

/** @typedef {import('../core/round.js').RoundState} RoundState */
/** @typedef {import('../core/scoring.js').ScoreResult} ScoreResult */

/** @param {number} n */
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
/** @param {number} m */
const fmtMult = (m) => (Number.isInteger(m) ? fmt(m) : m.toFixed(1));

/** @param {string} id */
const el = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** @param {Element} node */
function pulse(node) {
  gsap.fromTo(node, { scale: 1.28 }, { scale: 1, duration: 0.3, ease: 'back.out(3)' });
}

export function createHud() {
  const els = {
    column: el('hud'),
    counters: el('counters'),
    footer: el('actions'),
    target: el('target'),
    roundScore: el('round-score'),
    handName: el('hand-name'),
    chips: el('chips'),
    mult: el('mult'),
    handsLeft: el('hands-left'),
    discardsLeft: el('discards-left'),
    deckCount: el('deck-count'),
    koz: el('koz'),
    kozSuit: el('koz-suit'),
    seed: el('seed'),
    floaters: el('floaters'),
    toast: el('toast'),
    overlay: el('overlay'),
    btnPlay: /** @type {HTMLButtonElement} */ (el('btn-play')),
    btnDiscard: /** @type {HTMLButtonElement} */ (el('btn-discard')),
    btnSort: /** @type {HTMLButtonElement} */ (el('btn-sort')),
  };

  let shownChips = 0;
  let shownMult = 0;

  const hud = {
    els,

    /** Where the 3D cards may go, in CSS px. */
    anchors() {
      const col = els.column.getBoundingClientRect();
      return {
        top: els.counters.getBoundingClientRect().bottom,
        bottom: els.footer.getBoundingClientRect().top,
        colLeft: col.left,
        colWidth: col.width,
      };
    },

    /**
     * @param {RoundState} state
     * @param {{ busy: boolean, selectedCount: number, preview: ScoreResult | null, seed: string, sortMode: 'rank' | 'suit' }} ui
     */
    update(state, ui) {
      els.target.textContent = fmt(state.target);
      if (!ui.busy) els.roundScore.textContent = fmt(state.score);
      els.handsLeft.textContent = String(state.handsLeft);
      els.discardsLeft.textContent = String(state.discardsLeft);
      els.deckCount.textContent = String(state.drawPile.length);
      els.kozSuit.textContent = SUIT_SYMBOL[state.koz] + '︎';
      els.koz.classList.toggle('red', isRedSuit(state.koz));
      els.koz.title = `Koz (trump): ${SUIT_NAME[state.koz]} — trump cards score double chips`;
      els.seed.textContent = ui.seed;
      els.btnSort.textContent = ui.sortMode === 'rank' ? 'Sort: Rank' : 'Sort: Suit';

      const playing = state.status === 'playing' && !ui.busy;
      const validSel = ui.selectedCount >= 1 && ui.selectedCount <= 5;
      els.btnPlay.disabled = !(playing && validSel && state.handsLeft > 0);
      els.btnDiscard.disabled = !(playing && validSel && state.discardsLeft > 0);
      els.btnSort.disabled = ui.busy;

      if (!ui.busy) {
        if (ui.preview) {
          const base = ui.preview.events[0];
          hud.setChipsMult(base.chips, base.mult, ui.preview.handName, false);
        } else {
          hud.setChipsMult(0, 0, '', false);
        }
      }
    },

    /**
     * @param {number} chips
     * @param {number} mult
     * @param {string} [label]
     * @param {boolean} [animate]
     */
    setChipsMult(chips, mult, label, animate = true) {
      if (label !== undefined) els.handName.textContent = label || ' ';
      if (chips !== shownChips) {
        els.chips.textContent = fmt(chips);
        if (animate) pulse(els.chips);
      }
      if (mult !== shownMult) {
        els.mult.textContent = fmtMult(mult);
        if (animate) pulse(els.mult);
      }
      shownChips = chips;
      shownMult = mult;
    },

    /** @param {string} text */
    flashTotal(text) {
      els.handName.textContent = `= ${text}`;
      pulse(els.handName);
    },

    /**
     * Count the round score up from → to.
     * @param {number} from
     * @param {number} to
     */
    addToRoundScore(from, to) {
      const obj = { v: from };
      return new Promise((resolve) => {
        gsap.to(obj, {
          v: to,
          duration: 0.6,
          ease: 'power2.out',
          onUpdate: () => (els.roundScore.textContent = fmt(obj.v)),
          onComplete: () => {
            pulse(els.roundScore);
            resolve(undefined);
          },
        });
      });
    },

    /**
     * Floating "+11" above a card.
     * @param {string} text
     * @param {number} x
     * @param {number} y
     * @param {'chips' | 'mult' | 'koz' | 'retrigger'} kind
     */
    float(text, x, y, kind) {
      const node = document.createElement('div');
      node.className = `floater ${kind}`;
      node.textContent = text;
      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
      els.floaters.appendChild(node);
      gsap
        .timeline({ onComplete: () => node.remove() })
        .fromTo(node, { scale: 0.4, opacity: 0, y: 0 }, { scale: 1.1, opacity: 1, duration: 0.12, ease: 'back.out(3)' })
        .to(node, { scale: 1, y: -34, opacity: 0, duration: 0.8, ease: 'power2.out' });
    },

    /** @param {string} msg */
    toast(msg) {
      els.toast.textContent = msg;
      gsap.killTweensOf(els.toast);
      gsap.fromTo(els.toast, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.15 });
      gsap.to(els.toast, { opacity: 0, delay: 1.2, duration: 0.3 });
    },

    /**
     * @param {{ title: string, body: string, kind: 'won' | 'lost', actions: { label: string, primary?: boolean, onClick: () => void }[] }} opts
     */
    showOverlay({ title, body, kind, actions }) {
      const o = els.overlay;
      o.className = `overlay ${kind}`;
      o.replaceChildren();
      const card = document.createElement('div');
      card.className = 'overlay-card';
      const h = document.createElement('h2');
      h.textContent = title;
      const p = document.createElement('p');
      p.textContent = body;
      const row = document.createElement('div');
      row.className = 'overlay-actions';
      for (const a of actions) {
        const b = document.createElement('button');
        b.textContent = a.label;
        if (a.primary) b.className = 'play';
        b.addEventListener('click', a.onClick);
        row.appendChild(b);
      }
      card.append(h, p, row);
      o.appendChild(card);
      o.hidden = false;
      gsap.fromTo(card, { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(2)' });
    },
  };

  return hud;
}
