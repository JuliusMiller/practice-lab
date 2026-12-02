/**
 * The shape questions shown between dots (the distractor task).
 * Patterns are arrays of 0/1 cells, row by row.
 */
import { range, type Rng } from '../../lib/rng.ts';

export type Round = 1 | 2 | 3;

export type ShapeQuestion =
  /** Round 1: two 4×3 halves. Yes if the right half mirrors the left. */
  | { round: 1; yes: boolean; left: number[]; right: number[] }
  /** Round 2: two 4×4 shapes. Yes if the second is the first rotated (not mirrored). */
  | { round: 2; yes: boolean; first: number[]; second: number[] }
  /** Round 3: a ± b = c on 4×4 patterns. Yes if the equation holds. */
  | { round: 3; yes: boolean; plus: boolean; a: number[]; b: number[]; c: number[] };

export const ROUND_NAMES: Readonly<Record<Round, string>> = { 1: 'Mirror', 2: 'Rotation', 3: 'Add or remove' };

/** Rotate an n×n pattern 90° clockwise. */
export const rotate = (p: readonly number[], n: number): number[] =>
  range(n * n).map((i) => p[(n - 1 - (i % n)) * n + Math.floor(i / n)]);

/** Mirror an n×n pattern left to right. */
export const mirror = (p: readonly number[], n: number): number[] =>
  range(n * n).map((i) => p[Math.floor(i / n) * n + (n - 1 - (i % n))]);

export const same = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((v, i) => v === b[i]);

/** n cells with exactly k of them set, at random positions. */
function randomPattern(n: number, k: number, rng: Rng): number[] {
  const cells = Array.from({ length: n }, () => 0);
  for (const i of rng.shuffle(range(n)).slice(0, k)) cells[i] = 1;
  return cells;
}

/** True if no rotation of the mirrored 4×4 pattern equals any rotation of the original. */
export function chiral(p: readonly number[]): boolean {
  const rotations: number[][] = [];
  let r = p.slice();
  for (let j = 0; j < 4; j++) {
    rotations.push(r);
    r = rotate(r, 4);
  }
  let m = mirror(p, 4);
  for (let j = 0; j < 4; j++) {
    if (rotations.some((x) => same(x, m))) return false;
    m = rotate(m, 4);
  }
  return true;
}

export function questionText(q: ShapeQuestion): string {
  if (q.round === 1) return 'Is the right half a mirror image of the left half?';
  if (q.round === 2) return 'Is the right shape the left one, just rotated? (No if it is also mirrored.)';
  return q.plus ? 'Do the first two patterns added together give the third?' : 'Does the first pattern minus the second give the third?';
}

export function makeQuestion(round: Round, rng: Rng): ShapeQuestion {
  const yes = rng.chance();

  if (round === 1) {
    const left = randomPattern(12, 4 + rng.int(4), rng);
    const right = range(12).map((i) => left[Math.floor(i / 3) * 3 + 2 - (i % 3)]);
    if (!yes) right[rng.int(12)] ^= 1;
    return { round, yes, left, right };
  }

  if (round === 2) {
    let first: number[];
    // Chiral (a mirror image can never be a rotation) and not 180°-symmetric
    // (so the rotated copy always looks different from the original).
    do first = randomPattern(16, 5 + rng.int(3), rng);
    while (!chiral(first) || same(rotate(rotate(first, 4), 4), first));
    let second = yes ? first.slice() : mirror(first, 4);
    const turns = 1 + rng.int(3);
    for (let j = 0; j < turns; j++) second = rotate(second, 4);
    return { round, yes, first, second };
  }

  const plus = rng.chance();
  let a: number[];
  const b = Array.from({ length: 16 }, () => 0);
  let c: number[];
  if (plus) {
    const order = rng.shuffle(range(16));
    const na = 3 + rng.int(3);
    const nb = 2 + rng.int(3);
    a = Array.from({ length: 16 }, () => 0);
    for (const i of order.slice(0, na)) a[i] = 1;
    for (const i of order.slice(na, na + nb)) b[i] = 1;
    c = a.map((v, i) => v | b[i]);
  } else {
    a = randomPattern(16, 5 + rng.int(3), rng);
    const filled = range(16).filter((i) => a[i] === 1);
    for (const i of rng.shuffle(filled).slice(0, 2 + rng.int(2))) b[i] = 1;
    c = a.map((v, i) => (v === 1 && b[i] === 0 ? 1 : 0));
  }
  if (!yes) c[rng.int(16)] ^= 1;
  return { round, yes, plus, a, b, c };
}
