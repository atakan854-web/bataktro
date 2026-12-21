// @ts-check
import { createStandardDeck, ENHANCEMENTS, SUITS } from './cards.js';
import { HANDS } from './evaluate.js';
import { cost, jokers } from './jokers.js';
import { hashSeed } from './rng.js';

export const colors = ['#ffbd55', '#7cd7c4', '#ed8575', '#c1adff', '#f8e6bf', '#aed576'];
export const fresh = () => ({
  v: 1,
  name: 'Player',
  color: colors[0],
  changes: [],
  album: [],
  combos: {},
  stamps: {},
  daily: null,
  stats: { runs: 0, best: 0, wins: 0, tables: 0 },
});
export const points = (c) => (c.kind === 'joker' ? cost(c.id) : ['copy', 'boost'].includes(c.kind) ? 2 : 1);
const key = (c) => c.kind + '/' + c.id;
const base = createStandardDeck();
export function check(ok, msg = 'That action is unavailable.') {
  if (!ok) throw Error(msg);
}

// Only accept edits to a known 52-card deck. Never trust cards or totals sent over the wire.
export function build(changes, permanent = true) {
  check(Array.isArray(changes) && changes.length <= 100, 'Invalid deck.');
  const cards = new Map(base.map((c) => [c.id, { ...c }]));
  const held = [];
  const seen = new Set();
  let budget = 0;
  for (const c of changes) {
    check(typeof c.id === 'string' && !seen.has(key(c)));
    seen.add(key(c));
    if (c.kind === 'copy') {
      check(/^[SHDC](?:[2-9]|1[0-4])#[1-9]\d{0,3}$/.test(c.id));
      cards.set(c.id, { ...base.find((b) => b.id === c.id.split('#')[0]), id: c.id });
    }
    if (c.kind === 'joker') {
      check(Object.hasOwn(jokers, c.id));
      held.push(c.id);
    }
    budget += points(c);
  }
  for (const { kind, id, value } of changes) {
    if (kind === 'joker' || kind === 'copy') continue;
    const card = cards.get(id);
    check(card && (!id.includes('#') || kind !== 'remove'), 'Save the copy first.');
    if (kind === 'remove') {
      check(!seen.has('boost/' + id) && !seen.has('suit/' + id));
      cards.delete(id);
    } else if (kind === 'boost') {
      check(typeof value === 'string' && Object.hasOwn(ENHANCEMENTS, value));
      card.enhancement = value;
    } else if (kind === 'suit') {
      check(SUITS.includes(value) && value !== id[0]);
      card.suit = value;
    } else throw Error('Invalid card change.');
  }
  check(cards.size >= 40 && cards.size <= 60, 'Keep 40–60 cards in your deck.');
  check(
    held.length <= (permanent ? 3 : 5),
    permanent ? 'You can equip up to 3 Jokers.' : 'All Joker slots are full.',
  );
  if (permanent) check(budget <= 30, 'This exceeds the 30-point limit. Undo a change first.');
  return { cards: [...cards.values()], held, budget };
}

export function apply(changes, c) {
  if (c.kind === 'remove' || c.kind === 'drop')
    return [
      ...changes.filter((x) => x.id !== c.id),
      ...(!c.id.includes('#') && c.kind === 'remove' ? [c] : []),
    ];
  const rest = changes.filter((x) => key(x) !== key(c));
  return c.kind === 'suit' && c.value === c.id[0] ? rest : [...rest, c];
}

export function undo(changes, c) {
  return changes.filter((x) => key(x) !== key(c) && !(c.kind === 'copy' && x.id === c.id));
}

export function validate(p) {
  check(
    p.v === 1 &&
      typeof p.name === 'string' &&
      p.name.trim().length &&
      p.name.length <= 18 &&
      colors.includes(p.color),
    'Invalid profile.',
  );
  for (const k of Object.keys(fresh().stats)) check(Number.isSafeInteger(p.stats[k]) && p.stats[k] >= 0);
  const { held } = build(p.changes);
  if (p.pins != null)
    check(
      Array.isArray(p.pins) &&
        p.pins.length <= 54 &&
        new Set(p.pins).size === p.pins.length &&
        p.pins.every((x) => Number.isInteger(x) && x >= 0 && x < 54),
    );
  if (p.wearing != null) check(!!p.pins?.includes(p.wearing));
  if (p.openingCard != null)
    check(
      typeof p.openingCard === 'string' &&
        /^[SHDC](?:[2-9]|1[0-4])(?:#[1-9][0-9]{0,3})?$/.test(p.openingCard),
    );
  if (p.letter != null)
    check(
      Number.isInteger(p.letter.place) &&
        p.letter.place >= 0 &&
        p.letter.place < 18 &&
        Number.isInteger(p.letter.seat) &&
        p.letter.seat > 0 &&
        p.letter.seat < 4 &&
        ['minnow', 'rook', 'moth', 'twin', 'fox', 'thief', 'smith', 'star'].includes(p.letter.deck),
    );
  if (p.echo != null) check(typeof p.echo === 'string' && Object.hasOwn(HANDS, p.echo));
  p.album ??= [];
  p.stamps ??= {};
  p.combos ??= {};
  check(typeof p.combos === 'object' && !Array.isArray(p.combos));
  for (const [key, best] of Object.entries(p.combos)) {
    check(
      Object.hasOwn(HANDS, key) &&
        Number.isFinite(best?.score) &&
        best.score >= 0 &&
        Number.isSafeInteger(best.wins) &&
        best.wins > 0,
    );
    if (best.chipLine !== undefined || best.multLine !== undefined)
      check([best.chipLine, best.multLine].every((s) => typeof s === 'string' && s.length <= 16384));
    if (best.effects !== undefined) {
      check(
        Array.isArray(best.effects) &&
          best.effects.length <= 2048 &&
          best.effects.every((id) => typeof id === 'string' && /^[a-z]{1,18}$/.test(id)),
      );
      check([best.previous, best.chips, best.mult].every((n) => Number.isFinite(n) && n >= 0));
    }
    check(
      Array.isArray(best.cards) &&
        best.cards.length > 0 &&
        best.cards.length <= 5 &&
        best.cards.every(
          (c) =>
            SUITS.includes(c?.suit) &&
            Number.isInteger(c.rank) &&
            c.rank >= 2 &&
            c.rank <= 14 &&
            (!c.enhancement ||
              (typeof c.enhancement === 'string' && Object.hasOwn(ENHANCEMENTS, c.enhancement))),
        ),
    );
  }
  p.daily ??= null;
  check(
    Array.isArray(p.album) &&
      p.album.length <= Object.keys(jokers).length &&
      p.album.every((id) => typeof id === 'string' && Object.hasOwn(jokers, id)),
  );
  p.album = [...new Set([...p.album, ...held])];
  check(
    p.stamps &&
      typeof p.stamps === 'object' &&
      !Array.isArray(p.stamps) &&
      Object.values(p.stamps).every((v) => Number.isInteger(v) && Number(v) >= 0 && Number(v) <= 8),
  );
  if (p.longest !== undefined) check(Number.isSafeInteger(p.longest) && p.longest >= 0);
  if (p.daily)
    check(
      typeof p.daily.day === 'string' &&
        Number.isSafeInteger(p.daily.best) &&
        p.daily.best >= 0 &&
        p.daily.best <= 18,
    );
  return p;
}

export async function backup(p) {
  const json = JSON.stringify(validate(p));
  const packed = await new Response(
    new Blob([json]).stream().pipeThrough(new CompressionStream('deflate')),
  ).arrayBuffer();
  return (
    'BTK1-' +
    hashSeed(json).toString(16) +
    '-' +
    btoa(String.fromCharCode(...new Uint8Array(packed)))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '')
  );
}
export async function restore(code) {
  const m = /^BTK1-([\da-f]+)-([a-zA-Z0-9_-]+)$/.exec(code.trim());
  check(m && code.length < 20000);
  const bytes = Uint8Array.from(atob(m[2].replaceAll('-', '+').replaceAll('_', '/')), (s) => s.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const out = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    check(size < 50000);
    out.push(value);
  }
  const json = await new Blob(out).text();
  check(hashSeed(json).toString(16) === m[1]);
  return validate(JSON.parse(json));
}
export function equip(p, id) {
  check(p.album.includes(id));
  const active = p.changes.some((c) => c.kind === 'joker' && c.id === id);
  const next = active
    ? p.changes.filter((c) => !(c.kind === 'joker' && c.id === id))
    : [...p.changes, { kind: 'joker', id }];
  build(next);
  p.changes = next;
}
export function canEquip(p, id) {
  try {
    build([...p.changes, { kind: 'joker', id }]);
    return true;
  } catch {
    return false;
  }
}
