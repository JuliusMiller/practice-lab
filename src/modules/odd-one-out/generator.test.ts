import { describe, expect, it } from 'vitest';
import { createRng, range } from '../../lib/rng.ts';
import {
  TEMPLATE_COUNT,
  generateOddOneOutTask,
  generateOddOneOutSet,
  vsym,
  type ArrowFigure,
  type CycleFigure,
  type PatternFigure,
  type ShapesFigure,
} from './generator.ts';

const RUNS = 150;
const count = (f: ShapesFigure, t: string) => f.el.filter((e) => e.t === t).length;

describe('odd-one-out generator', () => {
  it('always finds a task, with nine figures and one odd one', () => {
    for (let t = 0; t < TEMPLATE_COUNT; t++) {
      for (let n = 0; n < RUNS; n++) {
        const task = generateOddOneOutTask(t, createRng('odd-one-out-test', t, n));
        expect(task, `template ${t}, run ${n}`).not.toBeNull();
        if (!task) continue;
        expect(task.figures).toHaveLength(9);
        expect(task.odd >= 0 && task.odd < 9).toBe(true);
        expect(task.template).toBe(t);
      }
    }
  });

  it('is deterministic for a given seed', () => {
    for (let t = 0; t < TEMPLATE_COUNT; t++) {
      const a = generateOddOneOutTask(t, createRng('same', t));
      const b = generateOddOneOutTask(t, createRng('same', t));
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    }
  });

  it('template 0: exactly one figure has a different number of black dots', () => {
    for (let n = 0; n < RUNS; n++) {
      const task = generateOddOneOutTask(0, createRng('t0', n));
      if (!task) throw new Error('no task');
      const dots = task.figures.map((f) => count(f as ShapesFigure, 'dot'));
      const regular = dots[(task.odd + 1) % 9];
      dots.forEach((d, i) => expect(d === regular).toBe(i !== task.odd));
    }
  });

  it('template 1: only the odd figure lacks a square or diamond', () => {
    for (let n = 0; n < RUNS; n++) {
      const task = generateOddOneOutTask(1, createRng('t1', n));
      if (!task) throw new Error('no task');
      task.figures.forEach((f, i) => {
        const fourSided = count(f as ShapesFigure, 'square') + count(f as ShapesFigure, 'diamond') > 0;
        expect(fourSided).toBe(i !== task.odd);
      });
    }
  });

  it('template 2: the arrows follow one rotation step except the odd one', () => {
    for (let n = 0; n < RUNS; n++) {
      const task = generateOddOneOutTask(2, createRng('t2', n));
      if (!task) throw new Error('no task');
      const angles = task.figures.map((f) => (f as ArrowFigure).angle);
      // some start s and step d (multiples of 45°) explain all arrows but the odd one
      let fits = 0;
      for (let s = 0; s < 360; s += 45) {
        for (let d = 0; d < 360; d += 45) {
          const bad = range(9).filter((i) => angles[i] !== (s + d * i) % 360);
          if (bad.length === 1 && bad[0] === task.odd) fits++;
          expect(bad.length === 0 || (bad.length === 1 && bad[0] !== task.odd)).toBe(false);
        }
      }
      expect(fits).toBeGreaterThan(0);
    }
  });

  it('template 3: fill alternates and the dot moves one corner per step, except at the odd figure', () => {
    for (let n = 0; n < RUNS; n++) {
      const task = generateOddOneOutTask(3, createRng('t3', n));
      if (!task) throw new Error('no task');
      const figs = task.figures as CycleFigure[];
      const refIndex = (task.odd + 1) % 9; // a regular figure
      const ref = figs[refIndex];
      const fits = (i: number, dir: number) =>
        figs[i].corner === (((ref.corner + dir * (i - refIndex)) % 4) + 4) % 4 &&
        figs[i].filled === (Math.abs(i - refIndex) % 2 === 0 ? ref.filled : !ref.filled);
      const regular = range(9).filter((i) => i !== task.odd);
      const directions = [1, 3].filter((dir) => regular.every((i) => fits(i, dir)));
      expect(directions.length).toBeGreaterThan(0);
      for (const dir of directions) expect(fits(task.odd, dir)).toBe(false);
    }
  });

  it('template 4: circles equal squares everywhere except the odd figure', () => {
    for (let n = 0; n < RUNS; n++) {
      const task = generateOddOneOutTask(4, createRng('t4', n));
      if (!task) throw new Error('no task');
      task.figures.forEach((f, i) => {
        const equal = count(f as ShapesFigure, 'circle') === count(f as ShapesFigure, 'square');
        expect(equal).toBe(i !== task.odd);
      });
    }
  });

  it('template 5: only the odd pattern is not mirror-symmetric', () => {
    for (let n = 0; n < RUNS; n++) {
      const task = generateOddOneOutTask(5, createRng('t5', n));
      if (!task) throw new Error('no task');
      task.figures.forEach((f, i) => expect(vsym((f as PatternFigure).cells)).toBe(i !== task.odd));
    }
  });

  it('a set has 20 tasks: each template three times plus extra rotation and alternation tasks', () => {
    for (let n = 0; n < 5; n++) {
      const set = generateOddOneOutSet(createRng('set', n));
      expect(set).toHaveLength(20);
      const perTemplate = range(TEMPLATE_COUNT).map((t) => set.filter((task) => task.template === t).length);
      expect(perTemplate).toEqual([3, 3, 4, 4, 3, 3]);
    }
  });
});
