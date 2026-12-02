import { describe, expect, it } from 'vitest';
import { createRng, range } from '../../lib/rng.ts';
import { chiral, makeQuestion, mirror, rotate, same } from './patterns.ts';

const RUNS = 2000;

describe('pattern helpers', () => {
  it('rotate turns clockwise and four turns give the original', () => {
    // 2×2: [a b / c d] turned clockwise is [c a / d b]
    expect(rotate([1, 2, 3, 4], 2)).toEqual([3, 1, 4, 2]);
    const p = range(16);
    expect(rotate(rotate(rotate(rotate(p, 4), 4), 4), 4)).toEqual(p);
  });

  it('mirror flips left to right', () => {
    expect(mirror([1, 2, 3, 4], 2)).toEqual([2, 1, 4, 3]);
  });

  it('chiral rejects shapes whose mirror image is a rotation', () => {
    expect(chiral([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])).toBe(false);
    // an L-like shape with a tail is chiral
    expect(chiral([1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0])).toBe(true);
  });
});

describe('shape questions', () => {
  const mirrorHalf = (left: number[]) => range(12).map((i) => left[Math.floor(i / 3) * 3 + 2 - (i % 3)]);

  it('round 1: yes exactly when the right half mirrors the left', () => {
    let yes = 0;
    for (let n = 0; n < RUNS; n++) {
      const q = makeQuestion(1, createRng('r1', n));
      if (q.round !== 1) throw new Error('wrong round');
      expect(same(q.right, mirrorHalf(q.left))).toBe(q.yes);
      if (q.yes) yes++;
    }
    expect(yes / RUNS).toBeGreaterThan(0.4);
    expect(yes / RUNS).toBeLessThan(0.6);
  });

  it('round 2: yes exactly when the second shape is a rotation (never the unrotated original)', () => {
    for (let n = 0; n < RUNS; n++) {
      const q = makeQuestion(2, createRng('r2', n));
      if (q.round !== 2) throw new Error('wrong round');
      let isRotation = false;
      let isMirroredRotation = false;
      let a = q.first;
      let m = mirror(q.first, 4);
      for (let k = 0; k < 4; k++) {
        if (same(a, q.second)) isRotation = true;
        if (same(m, q.second)) isMirroredRotation = true;
        a = rotate(a, 4);
        m = rotate(m, 4);
      }
      expect(isRotation).toBe(q.yes);
      expect(isMirroredRotation).toBe(!q.yes);
      expect(same(q.first, q.second)).toBe(false);
    }
  });

  it('round 3: yes exactly when a ± b = c', () => {
    for (let n = 0; n < RUNS; n++) {
      const q = makeQuestion(3, createRng('r3', n));
      if (q.round !== 3) throw new Error('wrong round');
      const expected = q.plus ? q.a.map((v, i) => v | q.b[i]) : q.a.map((v, i) => (v === 1 && q.b[i] === 0 ? 1 : 0));
      expect(same(q.c, expected)).toBe(q.yes);
      if (q.plus) expect(q.a.some((v, i) => v === 1 && q.b[i] === 1)).toBe(false); // added shapes never overlap
      else expect(q.b.every((v, i) => v === 0 || q.a[i] === 1)).toBe(true); // only filled cells are removed
    }
  });
});
