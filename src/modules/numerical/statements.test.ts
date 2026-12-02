import { describe, expect, it } from 'vitest';
import { SHEETS, costTotal, forecast2026, revenueTotal, staffTotal } from './data.ts';
import { COMPACT_COUNT, STATEMENTS, type Answer } from './statements.ts';

const tally = (answers: Answer[]) => ({
  T: answers.filter((a) => a === 'T').length,
  F: answers.filter((a) => a === 'F').length,
  C: answers.filter((a) => a === 'C').length,
});

describe('numerical case', () => {
  it('has 37 statements: 14 True, 12 False, 11 Cannot say', () => {
    expect(STATEMENTS).toHaveLength(37);
    expect(tally(STATEMENTS.map((s) => s.answer))).toEqual({ T: 14, F: 12, C: 11 });
  });

  it('the compact version (first 18) is balanced 6 / 6 / 6', () => {
    expect(tally(STATEMENTS.slice(0, COMPACT_COUNT).map((s) => s.answer))).toEqual({ T: 6, F: 6, C: 6 });
  });

  it('every True/False answer is recomputed from the data', () => {
    STATEMENTS.forEach((s, i) => {
      if (s.answer === 'C') {
        expect(s.check, `statement ${i + 1} is Cannot say and must not have a check`).toBeUndefined();
        return;
      }
      expect(s.check, `statement ${i + 1} needs a check`).toBeTypeOf('function');
      expect(s.check?.(), `statement ${i + 1}: ${s.text}`).toBe(s.answer === 'T');
    });
  });

  it('every statement points at an existing sheet', () => {
    for (const s of STATEMENTS) {
      expect(s.sheet).toBeGreaterThanOrEqual(0);
      expect(s.sheet).toBeLessThan(SHEETS.length);
    }
  });

  it('totals match the figures quoted in the explanations', () => {
    expect([0, 1, 2, 3].map(revenueTotal)).toEqual([800, 836, 870, 930]);
    expect([0, 1, 2, 3].map(costTotal)).toEqual([660, 713, 734, 784]);
    expect([staffTotal(0), staffTotal(1)]).toEqual([3000, 3000]);
    expect(forecast2026('Skin care')).toBeCloseTo(284.08, 6);
    expect(forecast2026('Hair care')).toBeCloseTo(193.8, 6);
    expect(forecast2026('Oral care')).toBeCloseTo(135, 6);
    expect(forecast2026('Home care')).toBeCloseTo(357.41, 6);
  });
});
