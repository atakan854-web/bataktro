// @ts-check
/**
 * Replays scoring events as animation: card bounce + floating number + HUD tick.
 * Speeds up automatically when a hand produces lots of events.
 */
import { tone } from '../ui/common.js';
import gsap from 'gsap';

/** @typedef {import('../core/scoring.js').ScoringEvent} ScoringEvent */

/**
 * @param {ScoringEvent} e
 * @returns {'chips' | 'mult' | 'koz' | 'retrigger'}
 */
function floatKind(e) {
  if (e.kind === 'koz') return 'koz';
  if (e.kind === 'retrigger') return 'retrigger';
  if (e.addMult || e.xMult) return 'mult';
  return 'chips';
}

/**
 * @param {readonly ScoringEvent[]} events
 * @param {{ view: import('./table.js').TableView, hud: ReturnType<typeof import('../ui/hud.js').createHud> }} deps
 */
export async function playback(events, { view, hud }) {
  const speed = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.04 : Math.min(0.56, 5 / events.length);
  const wait = (/** @type {number} */ s) => new Promise((resolve) => gsap.delayedCall(s * speed, resolve));

  for (const e of events) {
    tone(e.kind === 'total' ? 880 : 330 + events.indexOf(e) * 36, 0.13);
    if (e.kind === 'hand') {
      hud.setChipsMult(e.chips, e.mult, 'Taban · ' + e.chips + ' fiş × ' + e.mult);
      await wait(0.4);
      continue;
    }
    if (e.kind === 'total') {
      hud.flashTotal(e.label);
      await wait(0.55);
      continue;
    }
    if (e.cardId) {
      view.pop(e.cardId);
      const p = view.screenPosAbove(e.cardId);
      if (p) hud.float(e.label, p.x, p.y, floatKind(e));
    }
    const origin = e.jokerId
      ? hud.jokerName(e.jokerId)
      : e.kind === 'card'
        ? 'Kart'
        : e.kind === 'enhancement'
          ? 'Güç'
          : '';
    hud.setChipsMult(e.chips, e.mult, origin ? origin + ' · ' + e.label : e.label);
    await wait(e.kind === 'retrigger' ? 0.32 : 0.24);
  }
}
