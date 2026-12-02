// @ts-check
/**
 * Seeded random numbers (mulberry32). Same seed → same shuffles → same game.
 * This is what lets two friends play the identical run with `?seed=KAHVE42`.
 */

/**
 * @typedef {Object} Rng
 * @property {() => number} next          float in [0, 1)
 * @property {(n: number) => number} int  integer in [0, n)
 * @property {<T>(arr: readonly T[]) => T} pick
 * @property {<T>(arr: readonly T[]) => T[]} shuffle  returns a NEW shuffled array
 * @property {() => number} getState     save this to resume later
 */

/**
 * FNV-1a hash: turns a text seed into a 32-bit number.
 * @param {string} str
 */
export function hashSeed(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * @param {string | number} seed
 * @param {number} [state] resume from a saved getState() value
 * @returns {Rng}
 */
export function createRng(seed, state) {
  let s = state ?? (typeof seed === 'number' ? seed >>> 0 : hashSeed(seed));

  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /** @param {number} n */
  const int = (n) => Math.floor(next() * n);

  return {
    next,
    int,
    pick: (arr) => arr[int(arr.length)],
    shuffle: (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = int(i + 1);
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    getState: () => s,
  };
}

const SEED_WORDS = ['KAHVE', 'CAY', 'SIMIT', 'KOZ', 'IHALE', 'MASA', 'TAVLA', 'LODOS', 'NAZAR', 'PISTI'];

/** A friendly random seed like "LODOS42" (uses Math.random — only for picking a NEW seed). */
export function randomSeed() {
  const word = SEED_WORDS[Math.floor(Math.random() * SEED_WORDS.length)];
  return word + String(Math.floor(Math.random() * 100)).padStart(2, '0');
}
