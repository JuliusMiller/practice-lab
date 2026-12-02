/** 754 000 ms → "12:34" (rounded up, so the clock reads 00:00 only when time is really up). */
export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** plural(1, 'dot') → "1 dot", plural(3, 'dot') → "3 dots" */
export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

/** 1790 → "1,790" */
export function thousands(n: number): string {
  return n.toLocaleString('en-US');
}
