import { describe, expect, it } from 'vitest';
import { formatClock, plural } from './format.ts';
import { cleanSeed, randomSeed } from './seed.ts';

describe('seeds', () => {
  it('randomSeed makes 6 readable characters', () => {
    for (let i = 0; i < 200; i++) expect(randomSeed()).toMatch(/^[a-km-np-z2-9]{6}$/);
  });

  it('cleanSeed keeps letters, digits, dash and underscore', () => {
    expect(cleanSeed('  my seed!  ')).toBe('myseed');
    expect(cleanSeed('team_A-2026')).toBe('team_A-2026');
    expect(cleanSeed('%%%')).toBe('');
    expect(cleanSeed('x'.repeat(50))).toHaveLength(32);
  });
});

describe('format', () => {
  it('formats the clock, rounding up', () => {
    expect(formatClock(720_000)).toBe('12:00');
    expect(formatClock(59_001)).toBe('01:00');
    expect(formatClock(1)).toBe('00:01');
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(-5)).toBe('00:00');
  });

  it('pluralises', () => {
    expect(plural(1, 'dot')).toBe('1 dot');
    expect(plural(3, 'dot')).toBe('3 dots');
  });
});
