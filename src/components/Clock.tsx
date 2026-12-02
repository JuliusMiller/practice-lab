import { formatClock } from '../lib/format.ts';

interface ClockProps {
  /** Remaining ms, or null for untimed practice. */
  remaining: number | null;
  /** Turns claret at or below this many ms. */
  lowAt: number;
  /** Small line under the time, e.g. "3 right of 5". */
  note: string;
}

export function Clock({ remaining, lowAt, note }: ClockProps) {
  const low = remaining !== null && remaining <= lowAt;
  return (
    <div className={low ? 'clock low' : 'clock'} role="timer">
      {remaining === null ? 'Untimed' : formatClock(remaining)}
      <small>{note}</small>
    </div>
  );
}
