/**
 * Free-form hole layouts for the grid memory task: holes scattered over a wide
 * field, never overlapping, redrawn for every task.
 */
import type { Rng } from '../../lib/rng.ts';

export interface Layout {
  /** Field width and height in px. */
  W: number;
  H: number;
  /** Hole diameter. */
  d: number;
  /** Minimum distance between hole centres. */
  m: number;
  /** Minimum distance from a hole centre to the field edge. */
  pad: number;
  /** Hole centres. */
  pts: [number, number][];
}

/**
 * 22–30 holes on fields at least 640 px wide, 18–24 on narrower ones (fewer only
 * if they cannot be placed). The field is 16:9 when wide, 4:3 or 4:5 on smaller
 * screens, and at most 60% of the viewport height (but never under 280 px).
 * The result depends on the width, so the same seed gives the same layout only on the same width.
 */
export function makeLayout(width: number, viewportHeight: number, rng: Rng): Layout {
  const W = Math.max(280, Math.min(820, width || 820));
  const wide = W >= 640;
  const H = Math.round(Math.min(W / (wide ? 16 / 9 : W >= 480 ? 4 / 3 : 4 / 5), Math.max(280, viewportHeight * 0.6)));
  const d = Math.max(34, Math.min(46, W * 0.058));
  const m = d * 1.45;
  const pad = d * 0.75;
  for (let n = wide ? 22 + rng.int(9) : 18 + rng.int(7); n >= 8; n--) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const pts: [number, number][] = [];
      let misses = 0;
      while (pts.length < n && misses < 3000) {
        const p: [number, number] = [pad + rng.next() * (W - 2 * pad), pad + rng.next() * (H - 2 * pad)];
        if (pts.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) >= m)) pts.push(p);
        else misses++;
      }
      if (pts.length === n) return { W, H, d, m, pad, pts };
    }
  }
  return { W, H, d, m, pad, pts: [[W / 2, H / 2]] };
}
