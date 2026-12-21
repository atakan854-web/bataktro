// @ts-check
/**
 * The scoring pipeline. Computes the score instantly and returns the
 * STORY of how it got there as a list of events. The renderer replays
 * those events one by one — that's where the juice lives.
 *
 * Order:
 *  1. hand base (+ level)
 *  2. each scoring card left → right: chips, trump bonus, enhancement, card jokers (Echo repeats this)
 *  3. cards held in hand        (jokers only — joker hooks)
 *  4. jokers left → right        (independent effects — joker hooks)
 *  5. total = chips × mult
 */
import { chipValue, hasSuit, rankLabel, SUIT_SYMBOL } from './cards.js';
import { evaluateHand, HANDS } from './evaluate.js';

/** @typedef {import('./cards.js').Card} Card */
/** @typedef {import('./cards.js').Suit} Suit */
/** @typedef {import('./evaluate.js').HandType} HandType */

/**
 * What a joker hook returns. Applied in order: chips, then mult, then ×mult.
 * @typedef {{ chips?: number, mult?: number, xmult?: number } | null | undefined} Delta
 */

/**
 * Serializable joker IDs resolve to these hooks at scoring time.
 * @typedef {Object} JokerLike
 * @property {string} id
 * @property {string} name
 * @property {{
 *   onCardScored?: (ctx: ScoreContext, card: Card) => Delta,
 *   onHeld?: (ctx: ScoreContext, card: Card) => Delta,
 *   onHandScored?: (ctx: ScoreContext) => Delta,
 * }} hooks
 */

/**
 * @typedef {Object} ScoreContext
 * @property {Suit | null} koz
 * @property {Partial<Record<HandType, number>>} [handLevels]  default level 1
 * @property {JokerLike[]} [jokers]
 * @property {number} [count]
 * @property {HandType} [handType]   filled in by scoreHand for hooks
 * @property {readonly Card[]} [played]
 * @property {readonly Card[]} [held]
 */

/**
 * @typedef {Object} ScoringEvent
 * @property {'hand' | 'card' | 'koz' | 'enhancement' | 'retrigger' | 'joker' | 'total'} kind
 * @property {string} label     short text to float above the source, e.g. "+11", "Trump +11", "×2"
 * @property {string} [cardId]
 * @property {string} [jokerId]
 * @property {number} [addChips]
 * @property {number} [addMult]
 * @property {number} [xMult]
 * @property {number} chips     running total AFTER this event
 * @property {number} mult      running total AFTER this event
 */

/**
 * @typedef {Object} ScoreResult
 * @property {HandType} handType
 * @property {string} handName
 * @property {string[]} scoringIds
 * @property {number} chips
 * @property {number} mult
 * @property {number} score
 * @property {ScoringEvent[]} events
 */

/**
 * Does this card count as trump?
 * @param {Card} card
 * @param {Suit | null} koz
 */
export function isTrump(card, koz) {
  return koz !== null && hasSuit(card, koz);
}

/**
 * @param {readonly Card[]} played  cards in the order the player played them
 * @param {readonly Card[]} held     cards left in hand
 * @param {ScoreContext} ctx
 * @returns {ScoreResult}
 */
export function scoreHand(played, held, ctx) {
  const { type, scoringIds } = evaluateHand(played);
  const base = HANDS[type];
  const level = ctx.handLevels?.[type] ?? 1;
  const fullCtx = { ...ctx, handType: type, scoringIds, count: scoringIds.length, played, held };
  const jokers = ctx.jokers ?? [];

  let chips = base.chips + base.levelChips * (level - 1);
  let mult = base.mult + base.levelMult * (level - 1);
  /** @type {ScoringEvent[]} */
  const events = [];

  events.push({
    kind: 'hand',
    label: level > 1 ? `${base.name} Lv. ${level}` : base.name,
    chips,
    mult,
  });

  /**
   * Apply a delta and record it as an event.
   * @param {Omit<ScoringEvent, 'chips' | 'mult' | 'label' | 'addChips' | 'addMult' | 'xMult'>} meta
   * @param {Delta} delta
   * @param {string} [prefix]
   */
  const apply = (meta, delta, prefix = '') => {
    if (!delta) return;
    const parts = [];
    if (delta.chips) {
      chips += delta.chips;
      parts.push(`+${delta.chips}`);
    }
    if (delta.mult) {
      mult += delta.mult;
      parts.push(`+${delta.mult} multiplier`);
    }
    if (delta.xmult && delta.xmult !== 1) {
      mult *= delta.xmult;
      parts.push(`×${delta.xmult} multiplier`);
    }
    if (!parts.length) return;
    events.push({
      ...meta,
      label: (prefix ? prefix + ' ' : '') + parts.join(' '),
      addChips: delta.chips,
      addMult: delta.mult,
      xMult: delta.xmult,
      chips,
      mult,
    });
  };

  // 2. Scoring cards, in played order.
  for (const card of played) {
    if (!scoringIds.includes(card.id)) continue;
    const triggers = card.enhancement === 'cifte' ? 2 : 1;

    for (let t = 0; t < triggers; t++) {
      if (t > 0) events.push({ kind: 'retrigger', cardId: card.id, label: 'Echo!', chips, mult });

      const value = chipValue(card.rank);
      apply({ kind: 'card', cardId: card.id }, { chips: value });

      if (isTrump(card, ctx.koz)) {
        apply({ kind: 'koz', cardId: card.id }, { chips: value }, `Trump ${SUIT_SYMBOL[ctx.koz]}`);
      }
      if (card.enhancement === 'cilali') apply({ kind: 'enhancement', cardId: card.id }, { chips: 30 });
      if (card.enhancement === 'kizil') apply({ kind: 'enhancement', cardId: card.id }, { mult: 4 });

      for (const j of jokers) {
        apply({ kind: 'joker', jokerId: j.id, cardId: card.id }, j.hooks.onCardScored?.(fullCtx, card));
      }
    }
  }

  // 3. Held-in-hand effects.
  for (const card of held) {
    for (const j of jokers) {
      apply({ kind: 'joker', jokerId: j.id, cardId: card.id }, j.hooks.onHeld?.(fullCtx, card));
    }
  }

  // 4. Independent joker effects, left → right.
  for (const j of jokers) {
    apply({ kind: 'joker', jokerId: j.id }, j.hooks.onHandScored?.(fullCtx));
  }

  // 5. Count exact decimal multipliers before flooring. A chain such as
  // 1.6 × 1.65 × 1.5 × 1.5 can otherwise turn 78,408 into 78,407.
  let score = Math.floor(chips * mult);
  if (events.some((e) => e.xMult && !Number.isInteger(e.xMult))) {
    let numerator = BigInt(events[0].mult);
    let denominator = 1n;
    for (const e of events) {
      if (e.addMult) numerator += BigInt(e.addMult) * denominator;
      if (e.xMult) {
        const [whole, part = ''] = String(e.xMult).split('.');
        numerator *= BigInt(whole + part);
        denominator *= 10n ** BigInt(part.length);
      }
    }
    mult = Number(numerator) / Number(denominator);
    score = Number((BigInt(chips) * numerator) / denominator);
  }
  events.push({ kind: 'total', label: score.toLocaleString('en-US'), chips, mult });

  return { handType: type, handName: base.name, scoringIds, chips, mult, score, events };
}

/**
 * Human-readable card name for logs/tooltips, e.g. "A♥".
 * @param {Card} card
 */
export const cardName = (card) => `${rankLabel(card.rank)}${SUIT_SYMBOL[card.suit]}`;
