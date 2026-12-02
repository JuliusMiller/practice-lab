import { describe, expect, it } from 'vitest';
import { createRng } from '../../lib/rng.ts';
import { FALLBACK_TASK, FAMILIES, generateRuleGridTask, isUnambiguous, sameArray, type RuleGridTask, type Grid } from './generator.ts';

const RUNS_PER_FAMILY = 15;

function checkTask(task: RuleGridTask) {
  const { examples, options, answer, test } = task;
  expect(examples.every(test)).toBe(true);
  expect(answer).toHaveLength(2);
  expect(answer[0]).toBeLessThan(answer[1]);
  // exactly the two answer options follow the rule
  expect([0, 1, 2, 3].filter((i) => test(options[i]))).toEqual(answer);
  // all six grids differ
  const six: Grid[] = [...examples, ...options];
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) expect(sameArray(six[i], six[j])).toBe(false);
  // cells hold shapes 0–3
  for (const g of six) {
    expect(g).toHaveLength(9);
    for (const v of g) expect(Number.isInteger(v) && v >= 0 && v <= 3).toBe(true);
  }
  // no simpler hypothesis points to a different pair
  expect(isUnambiguous(examples, options, answer)).toBe(true);
}

describe('rule-grid generator', () => {
  it('builds valid, unambiguous tasks for every rule family', () => {
    for (let family = 0; family < FAMILIES.length; family++) {
      for (let n = 0; n < RUNS_PER_FAMILY; n++) {
        const task = generateRuleGridTask(createRng('rule-grids-test', family, n), family);
        expect(task, `family ${family}, run ${n}`).not.toBeNull();
        if (task) checkTask(task);
      }
    }
  });

  it('is deterministic for a given seed', () => {
    for (let n = 0; n < 10; n++) {
      const a = generateRuleGridTask(createRng('same', n));
      const b = generateRuleGridTask(createRng('same', n));
      expect(a).not.toBeNull();
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    }
  });

  it('mixes rule families when no family is requested', () => {
    const seen = new Set<string>();
    for (let n = 0; n < 60; n++) {
      const task = generateRuleGridTask(createRng('mix', n));
      if (task) seen.add(task.why.split(' ').slice(0, 3).join(' '));
    }
    expect(seen.size).toBeGreaterThanOrEqual(8);
  });

  it('the fallback task is valid', () => {
    checkTask(FALLBACK_TASK);
  });
});
