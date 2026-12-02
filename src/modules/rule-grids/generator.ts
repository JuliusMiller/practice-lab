/**
 * Rule-grid tasks: two example 3×3 grids follow a hidden rule; exactly two of four
 * candidate grids follow it too.
 *
 * A task is kept only if none of 727 simple hypotheses a solver might try
 * (counts, rows, columns, diagonals, symmetry, cell equalities…) fits both
 * examples and also picks out a different pair of candidates.
 */
import { range, type Rng } from '../../lib/rng.ts';

/** Nine cells, row by row. 0 = circle, 1 = square, 2 = triangle, 3 = plus. */
export type Grid = number[];
type Test = (g: Grid) => boolean;

export interface Rule {
  test: Test;
  /** A random grid that follows the rule. */
  make: () => Grid;
  why: string;
}

export interface RuleGridTask {
  examples: [Grid, Grid];
  options: Grid[];
  /** The two option indexes that follow the rule, ascending. */
  answer: [number, number];
  why: string;
  test: Test;
}

const SHAPES = [
  ['circle', 'circles'],
  ['square', 'squares'],
  ['triangle', 'triangles'],
  ['plus', 'pluses'],
] as const;
const many = (x: number): string => SHAPES[x][1];

const ROWS = [[0, 1, 2], [3, 4, 5], [6, 7, 8]];
const COLS = [[0, 3, 6], [1, 4, 7], [2, 5, 8]];
const DIAGS = [[0, 4, 8], [2, 4, 6]];
const CORNERS = [0, 2, 6, 8];
const BLOCKS = [0, 1, 3, 4].map((p) => [p, p + 1, p + 3, p + 4]);

export const count = (g: Grid, x: number): number => g.filter((v) => v === x).length;
const allX = (g: Grid, cells: readonly number[], x: number): boolean => cells.every((i) => g[i] === x);
const uniform = (g: Grid, cells: readonly number[]): boolean => cells.every((i) => g[i] === g[cells[0]]);
const rowCounts = (g: Grid, x: number): number[] => ROWS.map((r) => r.filter((i) => g[i] === x).length);
const colCounts = (g: Grid, x: number): number[] => COLS.map((c) => c.filter((i) => g[i] === x).length);
export const sameArray = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((v, i) => v === b[i]);
/** Every row reads the same left to right as right to left. */
const rowsPalindromic: Test = (g) => ROWS.every((r) => g[r[0]] === g[r[2]]);
/** Top row equals bottom row. */
const topEqualsBottom: Test = (g) => COLS.every((c) => g[c[0]] === g[c[2]]);
const sameCells = (g: Grid, a: readonly number[], b: readonly number[]): boolean => a.every((i, j) => g[i] === g[b[j]]);

/** Every simple rule a solver might try. */
const HYPOTHESES: readonly Test[] = (() => {
  const h: Test[] = [];
  const lines = [...ROWS, ...COLS, ...DIAGS, CORNERS, ...BLOCKS];
  for (let x = 0; x < 4; x++) {
    for (let i = 0; i < 9; i++) h.push((g) => g[i] === x);
    for (const cells of lines) h.push((g) => allX(g, cells, x));
    h.push((g) => BLOCKS.some((b) => allX(g, b, x)));
    for (let k = 0; k <= 9; k++) h.push((g) => count(g, x) === k);
    for (let k = 1; k <= 8; k++) h.push((g) => count(g, x) >= k, (g) => count(g, x) <= k);
    h.push((g) => count(g, x) % 2 === 0);
    for (const p of [[1, 2, 3], [3, 2, 1], [0, 1, 2], [2, 1, 0], [1, 1, 1]]) {
      h.push((g) => sameArray(rowCounts(g, x), p), (g) => sameArray(colCounts(g, x), p));
    }
    for (let k = 0; k <= 3; k++) {
      h.push((g) => ROWS.filter((r) => allX(g, r, x)).length === k, (g) => COLS.filter((c) => allX(g, c, x)).length === k);
    }
    h.push((g) => ROWS.every((r) => r.some((i) => g[i] === x)), (g) => COLS.every((c) => c.some((i) => g[i] === x)));
    for (let y = 0; y < 4; y++) if (y !== x) h.push((g) => count(g, x) === count(g, y), (g) => count(g, x) > count(g, y));
    for (let j = 0; j < 3; j++) {
      for (let k = 0; k <= 3; k++) h.push((g) => rowCounts(g, x)[j] === k, (g) => colCounts(g, x)[j] === k);
    }
    h.push((g) => allX(g, [0, 2, 4, 6, 8], x), (g) => allX(g, [1, 3, 5, 7], x));
    for (let j = 0; j < 3; j++) h.push((g) => ROWS[j].some((i) => g[i] === x), (g) => COLS[j].some((i) => g[i] === x));
    for (let a = 0; a <= 9; a++) {
      for (let z = a + 1; z <= 9; z++) {
        h.push((g) => {
          const n = count(g, x);
          return n >= a && n <= z;
        });
      }
    }
    h.push((g) => CORNERS.some((i) => g[i] === x), ...DIAGS.map((d): Test => (g) => d.some((i) => g[i] === x)));
    for (let j = 0; j < 3; j++) h.push((g) => rowCounts(g, x)[j] >= 2, (g) => colCounts(g, x)[j] >= 2);
    for (let y = x + 1; y < 4; y++) {
      // some shape x sits directly next to (left, right, above or below) a shape y
      h.push((g) =>
        range(9).some(
          (i) => g[i] === x && [i - 3, i + 3, i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1].some((j) => j >= 0 && j < 9 && g[j] === y),
        ),
      );
    }
  }
  for (let m = 1; m <= 3; m++) {
    h.push(
      (g) => ROWS.every((r) => new Set(r.map((i) => g[i])).size === m),
      (g) => COLS.every((c) => new Set(c.map((i) => g[i])).size === m),
    );
  }
  for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) h.push((g) => g[i] === g[j]);
  h.push((g) => range(9).every((i) => g[i] === g[(i % 3) * 3 + Math.floor(i / 3)])); // transpose
  for (const cells of lines) h.push((g) => uniform(g, cells));
  const linePairs = [
    [ROWS[0], ROWS[1]], [ROWS[0], ROWS[2]], [ROWS[1], ROWS[2]],
    [COLS[0], COLS[1]], [COLS[0], COLS[2]], [COLS[1], COLS[2]],
  ];
  for (const [a, b] of linePairs) h.push((g) => sameCells(g, a, b));
  h.push(
    (g) => ROWS.every((r) => uniform(g, r)),
    (g) => COLS.every((c) => uniform(g, c)),
    rowsPalindromic,
    topEqualsBottom,
    (g) => range(9).every((i) => g[i] === g[8 - i]), // 180° rotation
    (g) => g[0] === g[8],
    (g) => g[2] === g[6],
  );
  for (let m = 1; m <= 4; m++) h.push((g) => new Set(g).size === m);
  return h;
})();

const randomGrid = (rng: Rng): Grid => range(9).map(() => rng.int(4));
/** A shape other than x. */
const other = (x: number, rng: Rng): number => (x + 1 + rng.int(3)) % 4;

/** The rules tasks are built from. Each draws its parameters (shape, row, count…) from rng. */
export const FAMILIES: readonly ((rng: Rng) => Rule)[] = [
  (rng) => {
    const c = rng.int(3);
    const x = rng.int(4);
    return {
      test: (g) => allX(g, COLS[c], x),
      make: () => {
        const g = randomGrid(rng);
        for (const i of COLS[c]) g[i] = x;
        return g;
      },
      why: `The ${['left', 'middle', 'right'][c]} column is all ${many(x)}.`,
    };
  },
  (rng) => {
    const r = rng.int(3);
    const x = rng.int(4);
    return {
      test: (g) => allX(g, ROWS[r], x),
      make: () => {
        const g = randomGrid(rng);
        for (const i of ROWS[r]) g[i] = x;
        return g;
      },
      why: `The ${['top', 'middle', 'bottom'][r]} row is all ${many(x)}.`,
    };
  },
  (rng) => {
    const x = rng.int(4);
    return {
      test: (g) => allX(g, CORNERS, x),
      make: () => {
        const g = randomGrid(rng);
        for (const i of CORNERS) g[i] = x;
        return g;
      },
      why: `All four corners are ${many(x)}.`,
    };
  },
  (rng) => {
    const d = rng.int(2);
    const x = rng.int(4);
    return {
      test: (g) => allX(g, DIAGS[d], x),
      make: () => {
        const g = randomGrid(rng);
        for (const i of DIAGS[d]) g[i] = x;
        return g;
      },
      why: `The diagonal from ${d ? 'top right to bottom left' : 'top left to bottom right'} is all ${many(x)}.`,
    };
  },
  (rng) => ({
    test: rowsPalindromic,
    make: () => {
      const g = randomGrid(rng);
      for (const r of ROWS) g[r[2]] = g[r[0]];
      return g;
    },
    why: 'Each row reads the same from left to right as from right to left.',
  }),
  (rng) => ({
    test: topEqualsBottom,
    make: () => {
      const g = randomGrid(rng);
      for (const c of COLS) g[c[2]] = g[c[0]];
      return g;
    },
    why: 'The top row and the bottom row are identical.',
  }),
  (rng) => ({
    test: (g) => COLS.every((c) => uniform(g, c)),
    make: () => {
      const top = [rng.int(4), rng.int(4), rng.int(4)];
      return range(9).map((i) => top[i % 3]);
    },
    why: 'Each column contains only one kind of shape.',
  }),
  (rng) => {
    const x = rng.int(4);
    const k = 2 + rng.int(3);
    return {
      test: (g) => count(g, x) === k,
      make: () => {
        const cells = rng.shuffle(range(9)).slice(0, k);
        return range(9).map((i) => (cells.includes(i) ? x : other(x, rng)));
      },
      why: `There are exactly ${k} ${many(x)}.`,
    };
  },
  (rng) => {
    const x = rng.int(4);
    const target = rng.int(2) ? [3, 2, 1] : [1, 2, 3];
    return {
      test: (g) => sameArray(rowCounts(g, x), target),
      make: () => {
        const g = range(9).map(() => other(x, rng));
        ROWS.forEach((r, j) => {
          for (const i of rng.shuffle(r).slice(0, target[j])) g[i] = x;
        });
        return g;
      },
      why: `The number of ${many(x)} per row goes ${target.join(', ')} from top to bottom.`,
    };
  },
  (rng) => {
    const x = rng.int(4);
    return {
      test: (g) => BLOCKS.some((b) => allX(g, b, x)),
      make: () => {
        const g = randomGrid(rng);
        for (const i of rng.pick(BLOCKS)) g[i] = x;
        return g;
      },
      why: `Each grid contains a 2×2 block of ${many(x)}.`,
    };
  },
  (rng) => {
    const x = rng.int(4);
    const y = other(x, rng);
    const rest = [0, 1, 2, 3].filter((z) => z !== x && z !== y);
    return {
      test: (g) => count(g, x) === count(g, y),
      make: () => {
        const k = 1 + rng.int(4);
        const order = rng.shuffle(range(9));
        return range(9).map((i) => {
          const j = order.indexOf(i);
          return j < k ? x : j < 2 * k ? y : rng.pick(rest);
        });
      },
      why: `There are as many ${many(x)} as ${many(y)}.`,
    };
  },
];

/** A grid that breaks the rule: a rule-following grid with one or two cells changed. */
function breakRule(rule: Rule, rng: Rng): Grid | null {
  for (let n = 0; n < 300; n++) {
    const g = rule.make();
    const changes = 1 + rng.int(2);
    for (let j = 0; j < changes; j++) {
      const i = rng.int(9);
      g[i] = other(g[i], rng);
    }
    if (!rule.test(g)) return g;
  }
  return null;
}

/** True if no hypothesis fits both examples and picks out a different pair of options. */
export function isUnambiguous(examples: readonly Grid[], options: readonly Grid[], answer: readonly number[]): boolean {
  for (const h of HYPOTHESES) {
    if (h(examples[0]) && h(examples[1])) {
      const picked = [0, 1, 2, 3].filter((i) => h(options[i]));
      if (picked.length === 2 && !sameArray(picked, answer)) return false;
    }
  }
  return true;
}

/** Used only if generation ever fails ten times in a row (never seen in testing). */
export const FALLBACK_TASK: RuleGridTask = {
  examples: [
    [0, 2, 0, 1, 2, 0, 2, 2, 2],
    [3, 0, 3, 3, 3, 0, 2, 2, 2],
  ],
  options: [
    [3, 3, 2, 2, 3, 0, 2, 2, 2],
    [3, 3, 2, 0, 0, 0, 2, 2, 2],
    [1, 2, 1, 0, 1, 0, 1, 2, 2],
    [1, 1, 2, 0, 2, 0, 1, 2, 2],
  ],
  answer: [0, 1],
  why: 'The bottom row is all triangles.',
  test: (g) => allX(g, ROWS[2], 2),
};

/** One task, or null if 20,000 draws found none (not seen in practice). */
export function generateRuleGridTask(rng: Rng, family = rng.int(FAMILIES.length)): RuleGridTask | null {
  let fam = family;
  for (let n = 0; n < 20_000; n++) {
    if (n > 0 && n % 4000 === 0) fam = rng.int(FAMILIES.length);
    const rule = FAMILIES[fam](rng);
    const examples: [Grid, Grid] = [rule.make(), rule.make()];
    const drawn = [rule.make(), rule.make(), breakRule(rule, rng), breakRule(rule, rng)];
    if (drawn.some((g) => g === null)) continue;
    const slots = rng.shuffle([0, 1, 2, 3]);
    const options: Grid[] = [];
    slots.forEach((s, j) => {
      options[s] = drawn[j] as Grid;
    });
    const answer: [number, number] = slots[0] < slots[1] ? [slots[0], slots[1]] : [slots[1], slots[0]];
    const six = [...examples, ...options];
    const duplicate = six.some((a, i) => six.some((b, j) => j > i && sameArray(a, b)));
    if (duplicate) continue;
    if (!examples.every(rule.test)) continue;
    if (!sameArray([0, 1, 2, 3].filter((i) => rule.test(options[i])), answer)) continue;
    if (!isUnambiguous(examples, options, answer)) continue;
    return { examples, options, answer, why: rule.why, test: rule.test };
  }
  return null;
}
