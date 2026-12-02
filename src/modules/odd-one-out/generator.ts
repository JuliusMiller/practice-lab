/**
 * Odd-one-out tasks: nine figures, eight follow a rule.
 *
 * Each template draws a random candidate and keeps it only if the rule picks out
 * exactly one figure and no simpler feature (a count, a slot, a symmetry, another
 * rotation sequence…) would point to a different one. Rejected candidates are redrawn.
 */
import { plural } from '../../lib/format.ts';
import { range, sum, type Rng } from '../../lib/rng.ts';

export type ShapeName = 'dot' | 'ring' | 'circle' | 'square' | 'diamond' | 'tri' | 'pent';

/** A shape in one of the nine slots of a 3×3 layout (0 = top left, 8 = bottom right). */
export interface Placed {
  t: ShapeName;
  s: number;
}

export type ShapesFigure = { kind: 'shapes'; el: Placed[] };
/** An arrow, rotated clockwise by `angle` degrees from pointing up. */
export type ArrowFigure = { kind: 'arrow'; angle: number };
/** A big shape, black (filled) or white, with a small dot in corner 0–3 (clockwise from top left). */
export type CycleFigure = { kind: 'cycle'; filled: boolean; corner: number; big: 'circle' | 'square' | 'hexagon' };
/** A 4×4 pattern of cells, row by row, 1 = black. */
export type PatternFigure = { kind: 'pattern'; cells: number[] };
export type Figure = ShapesFigure | ArrowFigure | CycleFigure | PatternFigure;

export interface OddOneOutTask {
  template: number;
  figures: Figure[];
  /** Index (0–8) of the figure that breaks the rule. */
  odd: number;
  /** The rule, shown after answering. */
  why: string;
}

const count = (f: ShapesFigure, t: ShapeName): number => f.el.filter((e) => e.t === t).length;
const repeat = (t: ShapeName, n: number): ShapeName[] => Array.from({ length: n }, () => t);

function place(types: readonly ShapeName[], rng: Rng): ShapesFigure {
  const slots = rng.shuffle(range(9));
  return { kind: 'shapes', el: types.map((t, j) => ({ t, s: slots[j] })) };
}

/** What sits in each slot ('-' when empty). */
const slotFeatures = range(9).map((s) => (f: ShapesFigure) => f.el.find((e) => e.s === s)?.t ?? '-');
/** Whether each slot is used. */
const occupancyFeatures = range(9).map((s) => (f: ShapesFigure) => f.el.some((e) => e.s === s));

/**
 * False if any feature makes a figure other than `odd` unique among the nine,
 * because then a solver could defend that figure as the odd one out.
 */
function uniqueOk<T>(items: readonly T[], odd: number, features: readonly ((item: T) => unknown)[]): boolean {
  for (const feature of features) {
    const values = items.map(feature);
    const tally = new Map<unknown, number>();
    for (const v of values) tally.set(v, (tally.get(v) ?? 0) + 1);
    for (let i = 0; i < items.length; i++) if (i !== odd && tally.get(values[i]) === 1) return false;
  }
  return true;
}

/** Symmetric about the vertical centre line (left half mirrors right half). */
export const vsym = (cells: readonly number[]): boolean => range(16).every((j) => cells[j] === cells[Math.floor(j / 4) * 4 + 3 - (j % 4)]);
/** Symmetric about the horizontal centre line. */
const hsym = (cells: readonly number[]): boolean => range(16).every((j) => cells[j] === cells[(3 - Math.floor(j / 4)) * 4 + (j % 4)]);

interface Candidate {
  task: OddOneOutTask;
  ok: boolean;
}

type Template = (rng: Rng) => Candidate;

const TEMPLATES: readonly Template[] = [
  // 0: every figure has exactly k black dots
  (rng) => {
    const k = 2 + rng.int(3);
    const odd = rng.int(9);
    const figures = range(9).map((i) => {
      const dots = i === odd ? k + (rng.int(2) ? 1 : -1) : k;
      const rings = 1 + rng.int(3);
      return place([...repeat('dot', dots), ...repeat('ring', rings)], rng);
    });
    const features = [(f: ShapesFigure) => count(f, 'ring'), (f: ShapesFigure) => f.el.length, ...slotFeatures];
    const ok = uniqueOk(figures, odd, features) && figures.every((f, i) => (count(f, 'dot') === k) !== (i === odd));
    return {
      ok,
      task: {
        template: 0,
        figures,
        odd,
        why: `Every figure has exactly ${plural(k, 'black dot')}. Figure ${odd + 1} has ${count(figures[odd], 'dot')}.`,
      },
    };
  },

  // 1: every figure contains a four-sided shape
  (rng) => {
    const odd = rng.int(9);
    const four: ShapeName[] = ['square', 'diamond'];
    const other: ShapeName[] = ['tri', 'circle', 'pent'];
    const figures = range(9).map((i) => {
      const n = 2 + rng.int(2);
      const types =
        i === odd
          ? range(n).map(() => rng.pick(other))
          : [rng.pick(four), ...range(n - 1).map(() => rng.pick([...four, ...other]))];
      return place(rng.shuffle(types), rng);
    });
    const kinds: ShapeName[] = ['square', 'diamond', 'tri', 'circle', 'pent'];
    const features = [
      (f: ShapesFigure) => f.el.length,
      ...kinds.flatMap((t) => [(f: ShapesFigure) => count(f, t), (f: ShapesFigure) => count(f, t) > 0]),
      ...occupancyFeatures,
    ];
    return {
      ok: uniqueOk(figures, odd, features),
      task: {
        template: 1,
        figures,
        odd,
        why: `Every figure contains at least one four-sided shape (a square or a diamond). Figure ${odd + 1} has none.`,
      },
    };
  },

  // 2: the arrow turns by a fixed step from figure to figure
  (rng) => {
    const step = rng.pick([90, -90, 45, -45]);
    const start = 45 * rng.int(8);
    const odd = rng.int(9);
    const angles = range(9).map((i) => (((start + step * i) % 360) + 360) % 360);
    angles[odd] = (angles[odd] + (Math.abs(step) === 90 ? 180 : rng.pick([90, 180, 270]))) % 360;
    // No other start angle and step may explain all nine arrows, or all but one other than `odd`.
    let ok = true;
    for (let s = 0; s < 360 && ok; s += 45) {
      for (let d = 0; d < 360 && ok; d += 45) {
        const bad = range(9).filter((i) => angles[i] !== (s + d * i) % 360);
        if (bad.length === 0 || (bad.length === 1 && bad[0] !== odd)) ok = false;
      }
    }
    return {
      ok,
      task: {
        template: 2,
        figures: angles.map((angle): ArrowFigure => ({ kind: 'arrow', angle })),
        odd,
        why: `Each arrow turns ${Math.abs(step)}° ${step > 0 ? 'clockwise' : 'anticlockwise'} from the one before. Arrow ${odd + 1} points the wrong way.`,
      },
    };
  },

  // 3: the big shape alternates black/white while a dot moves round the corners
  (rng) => {
    const odd = rng.int(9);
    const f0 = rng.int(2);
    const c0 = rng.int(4);
    const dir = rng.pick([1, 3]);
    const breakFill = rng.int(2) === 0;
    const big = rng.pick(['circle', 'square', 'hexagon'] as const);
    const fill = range(9).map((i) => (f0 + i) % 2);
    const corner = range(9).map((i) => (c0 + dir * i) % 4);
    if (breakFill) fill[odd] ^= 1;
    else corner[odd] = (corner[odd] + 1 + rng.int(3)) % 4;
    // No periodic fill pattern (period 1–4) combined with any corner sequence may fit
    // all nine figures, or all but one other than `odd`.
    let ok = true;
    for (let p = 1; p <= 4 && ok; p++) {
      for (let m = 0; m < 1 << p && ok; m++) {
        for (let s = 0; s < 4 && ok; s++) {
          for (let d = 0; d < 4 && ok; d++) {
            const bad = range(9).filter((i) => fill[i] !== ((m >> i % p) & 1) || corner[i] !== (s + d * i) % 4);
            if (bad.length === 0 || (bad.length === 1 && bad[0] !== odd)) ok = false;
          }
        }
      }
    }
    return {
      ok,
      task: {
        template: 3,
        figures: range(9).map((i): CycleFigure => ({ kind: 'cycle', filled: fill[i] === 1, corner: corner[i], big })),
        odd,
        why: `The big shape alternates black and white, and the small dot moves one corner ${
          dir === 1 ? 'clockwise' : 'anticlockwise'
        } each step. Figure ${odd + 1} ${breakFill ? 'breaks the black and white alternation' : 'has its dot in the wrong corner'}.`,
      },
    };
  },

  // 4: as many circles as squares
  (rng) => {
    const odd = rng.int(9);
    const regular = rng.shuffle([1, 1, 1, 2, 2, 2, 3, 3]);
    let r = 0;
    const figures = range(9).map((i) => {
      let circles: number;
      let squares: number;
      if (i === odd) {
        circles = 1 + rng.int(3);
        squares = circles === 1 ? 2 : circles === 3 ? 2 : rng.pick([1, 3]);
      } else {
        circles = squares = regular[r++];
      }
      return place(rng.shuffle([...repeat('circle', circles), ...repeat('square', squares)]), rng);
    });
    const features = [
      (f: ShapesFigure) => count(f, 'circle'),
      (f: ShapesFigure) => count(f, 'square'),
      (f: ShapesFigure) => f.el.length,
      ...slotFeatures,
    ];
    const ok =
      uniqueOk(figures, odd, features) && figures.every((f, i) => (count(f, 'circle') === count(f, 'square')) !== (i === odd));
    return {
      ok,
      task: {
        template: 4,
        figures,
        odd,
        why: `In every figure the number of circles equals the number of squares. Figure ${odd + 1} has ${plural(
          count(figures[odd], 'circle'),
          'circle',
        )} and ${plural(count(figures[odd], 'square'), 'square')}.`,
      },
    };
  },

  // 5: every pattern is mirror-symmetric about its vertical centre line
  (rng) => {
    const odd = rng.int(9);
    const symmetric = (): number[] => {
      const cells = Array.from({ length: 16 }, () => 0);
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 2; col++) {
          const v = rng.next() < 0.45 ? 1 : 0;
          cells[row * 4 + col] = v;
          cells[row * 4 + 3 - col] = v;
        }
      }
      return cells;
    };
    const figures = range(9).map((i): PatternFigure => {
      let cells: number[];
      do cells = symmetric();
      while (sum(cells) < 4 || sum(cells) > 12);
      if (i === odd) cells[rng.int(16)] ^= 1;
      return { kind: 'pattern', cells };
    });
    const features = [(f: PatternFigure) => hsym(f.cells), (f: PatternFigure) => sum(f.cells)];
    const ok = uniqueOk(figures, odd, features) && figures.every((f, i) => vsym(f.cells) !== (i === odd));
    return {
      ok,
      task: {
        template: 5,
        figures,
        odd,
        why: `Every pattern is mirror-symmetric about its vertical centre line. Pattern ${odd + 1} is not.`,
      },
    };
  },
];

export const TEMPLATE_COUNT = TEMPLATES.length;

/** One valid task of the given template, or null if 20,000 draws found none (not seen in practice). */
export function generateOddOneOutTask(template: number, rng: Rng): OddOneOutTask | null {
  for (let n = 0; n < 20_000; n++) {
    const candidate = TEMPLATES[template](rng);
    if (candidate.ok) return candidate.task;
  }
  return null;
}

/** A 20-task set like the real test: each template three times, plus two extra rotation and alternation tasks. */
export function generateOddOneOutSet(rng: Rng): OddOneOutTask[] {
  const order = rng.shuffle([...range(6), ...range(6), ...range(6), 2, 3]);
  return order.map((t) => generateOddOneOutTask(t, rng)).filter((task): task is OddOneOutTask => task !== null);
}
