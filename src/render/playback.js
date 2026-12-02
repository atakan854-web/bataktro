// @ts-check
/**
 * Replays scoring events as animation: card bounce + floating number + HUD tick.
 * Speeds up automatically when a hand produces lots of events.
 */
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
  const speed = events.length > 14 ? 14 / events.length : 1;
  const wait = (/** @type {number} */ s) => new Promise((resolve) => gsap.delayedCall(s * speed, resolve));

  for (const e of events) {
    if (e.kind === 'hand') {
      hud.setChipsMult(e.chips, e.mult, e.label);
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
    hud.setChipsMult(e.chips, e.mult);
    await wait(e.kind === 'retrigger' ? 0.32 : 0.24);
  }
}
