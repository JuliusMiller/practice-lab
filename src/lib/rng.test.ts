import { describe, expect, it } from 'vitest';
import { createRng, hashString, mulberry32, range } from './rng.ts';

/** The widely published reference version of mulberry32. */
function referenceMulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('hashString (FNV-1a, 32 bit)', () => {
  it('matches the standard test vectors', () => {
    expect(hashString('')).toBe(0x811c9dc5);
    expect(hashString('a')).toBe(0xe40c292c);
    expect(hashString('foobar')).toBe(0xbf9cf968);
  });
});

describe('mulberry32', () => {
  it('matches the reference implementation', () => {
    for (const seed of [1, 42, 123456789, 0xdeadbeef]) {
      const mine = mulberry32(seed);
      const ref = referenceMulberry32(seed);
      for (let i = 0; i < 10_000; i++) expect(mine()).toBe(ref());
    }
  });

  it('stays in [0, 1)', () => {
    const next = mulberry32(7);
    for (let i = 0; i < 100_000; i++) {
      const x = next();
      expect(x >= 0 && x < 1).toBe(true);
    }
  });
});

describe('createRng', () => {
  it('gives the same sequence for the same labels', () => {
    const a = createRng('seed', 'rule-grids', 1, 0);
    const b = createRng('seed', 'rule-grids', 1, 0);
    for (let i = 0; i < 1000; i++) expect(a.next()).toBe(b.next());
  });

  it('gives different sequences for different labels', () => {
    const a = createRng('seed', 'rule-grids', 1, 0);
    const b = createRng('seed', 'rule-grids', 1, 1);
    const xs = range(20).map(() => a.next());
    const ys = range(20).map(() => b.next());
    expect(xs).not.toEqual(ys);
  });

  it('int(n) covers 0..n-1 roughly evenly', () => {
    const rng = createRng('int');
    const counts = Array.from({ length: 6 }, () => 0);
    for (let i = 0; i < 60_000; i++) counts[rng.int(6)]++;
    for (const c of counts) {
      expect(c).toBeGreaterThan(9_400);
      expect(c).toBeLessThan(10_600);
    }
  });

  it('shuffle returns a permutation and leaves the input alone', () => {
    const rng = createRng('shuffle');
    const input = range(10);
    const out = rng.shuffle(input);
    expect(input).toEqual(range(10));
    expect([...out].sort((x, y) => x - y)).toEqual(range(10));
  });

  it('pick only returns members of the array', () => {
    const rng = createRng('pick');
    const items = ['a', 'b', 'c'];
    for (let i = 0; i < 100; i++) expect(items).toContain(rng.pick(items));
  });
});
