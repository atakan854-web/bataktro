// @ts-check
import { createStandardDeck, ENHANCEMENTS, SUITS } from './cards.js';
import { cost, jokers } from './jokers.js';
import { hashSeed } from './rng.js';

export const colors = ['#ffbd55', '#7cd7c4', '#ed8575', '#c1adff', '#f8e6bf', '#aed576'];
export const fresh = () => ({
  v: 1,
  name: 'Oyuncu',
  color: colors[0],
  changes: [],
  stats: { runs: 0, best: 0, wins: 0, tables: 0 },
});
export const points = (c) => (c.kind === 'joker' ? cost(c.id) : ['copy', 'boost'].includes(c.kind) ? 2 : 1);
const key = (c) => c.kind + '/' + c.id;
const base = createStandardDeck();
export function check(ok, msg = 'Geçersiz işlem') {
  if (!ok) throw Error(msg);
}

// Only accept edits to a known 52-card deck. Never trust cards or totals sent over the wire.
export function build(changes, permanent = true) {
  check(Array.isArray(changes) && changes.length <= 100, 'Geçersiz deste');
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
    check(card && (!id.includes('#') || kind !== 'remove'), 'Önce kopyayı kaydet');
    if (kind === 'remove') {
      check(!seen.has('boost/' + id) && !seen.has('suit/' + id));
      cards.delete(id);
    } else if (kind === 'boost') {
      check(typeof value === 'string' && Object.hasOwn(ENHANCEMENTS, value));
      card.enhancement = value;
    } else if (kind === 'suit') {
      check(SUITS.includes(value) && value !== id[0]);
      card.suit = value;
    } else throw Error('Geçersiz kart işlemi');
  }
  check(cards.size >= 40 && cards.size <= 60, 'Deste 40–60 kart olmalı');
  check(held.length <= (permanent ? 3 : 5), permanent ? 'En fazla 3 kalıcı joker' : 'Jokerlerin dolu');
  if (permanent) check(budget <= 30, '30 puanı aşıyor. Önce bir değişikliği geri al.');
  return { cards: [...cards.values()], held, budget };
}

export function apply(changes, c) {
  if (c.kind === 'remove' || c.kind === 'drop')
    return [...changes.filter((x) => x.id !== c.id), ...(!c.id.includes('#') && c.kind === 'remove' ? [c] : [])];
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
    'Geçersiz profil',
  );
  for (const k of Object.keys(fresh().stats)) check(Number.isSafeInteger(p.stats[k]) && p.stats[k] >= 0);
  build(p.changes);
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
