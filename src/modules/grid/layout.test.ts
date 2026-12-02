import { describe, expect, it } from 'vitest';
import { createRng } from '../../lib/rng.ts';
import { makeLayout } from './layout.ts';

describe('hole layouts', () => {
  const cases: [width: number, viewportHeight: number, min: number, max: number][] = [
    [820, 900, 22, 30], // laptop
    [700, 800, 22, 30],
    [560, 800, 18, 24], // small tablet
    [358, 844, 18, 24], // phone
    [280, 600, 18, 24], // smallest supported
  ];

  for (const [width, vh, min, max] of cases) {
    it(`width ${width}: ${min}–${max} holes, inside the field, never overlapping`, () => {
      for (let n = 0; n < 150; n++) {
        const l = makeLayout(width, vh, createRng('layout', width, n));
        expect(l.pts.length).toBeGreaterThanOrEqual(min);
        expect(l.pts.length).toBeLessThanOrEqual(max);
        for (const [x, y] of l.pts) {
          expect(x >= l.pad && x <= l.W - l.pad).toBe(true);
          expect(y >= l.pad && y <= l.H - l.pad).toBe(true);
        }
        for (let i = 0; i < l.pts.length; i++) {
          for (let j = i + 1; j < l.pts.length; j++) {
            const dist = Math.hypot(l.pts[i][0] - l.pts[j][0], l.pts[i][1] - l.pts[j][1]);
            expect(dist).toBeGreaterThanOrEqual(l.m);
          }
        }
        // holes are 1.45 diameters apart, so they never touch
        expect(l.m).toBeGreaterThan(l.d);
      }
    });
  }

  it('is deterministic for a given seed and width', () => {
    const a = makeLayout(820, 900, createRng('same'));
    const b = makeLayout(820, 900, createRng('same'));
    expect(a).toEqual(b);
  });

  it('wide fields are 16:9 and capped at 60% of the viewport height', () => {
    expect(makeLayout(820, 2000, createRng('h')).H).toBe(Math.round(820 / (16 / 9)));
    expect(makeLayout(820, 600, createRng('h')).H).toBe(360);
    expect(makeLayout(820, 300, createRng('h')).H).toBe(280);
  });
});
