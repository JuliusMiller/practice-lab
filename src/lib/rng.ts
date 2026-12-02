/**
 * Seeded random numbers.
 *
 * Every generator in the app takes an `Rng` instead of calling Math.random(),
 * so the same seed always produces the same tasks, on every machine.
 * Streams are derived from labels: createRng(seed, 'rule-grids', run, task) gives each
 * task its own independent sequence, so adding a call in one module never
 * changes the tasks of another.
 */
export interface Rng {
  /** Float in [0, 1). */
  next(): number;
  /** Integer in [0, n). */
  int(n: number): number;
  /** True with probability p (default 0.5). */
  chance(p?: number): boolean;
  /** One element of a non-empty array. */
  pick<T>(items: readonly T[]): T;
  /** A shuffled copy (Fisher–Yates). The input is not changed. */
  shuffle<T>(items: readonly T[]): T[];
}

/** 32-bit FNV-1a hash of a string. */
export function hashString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: a small, fast 32-bit generator with a full 2^32 period. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A generator for one labelled stream, e.g. createRng('k3x9q2', 'odd-one-out', 1). */
export function createRng(...labels: (string | number)[]): Rng {
  const next = mulberry32(hashString(labels.join('/')));
  const int = (n: number): number => Math.floor(next() * n);
  function pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error('pick() needs a non-empty array');
    return items[int(items.length)];
  }
  function shuffle<T>(items: readonly T[]): T[] {
    const a = items.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = int(i + 1);
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }
  return { next, int, chance: (p = 0.5) => next() < p, pick, shuffle };
}

/** [0, 1, …, n-1] */
export function range(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

export function sum(values: readonly number[]): number {
  return values.reduce((a, b) => a + b, 0);
}
