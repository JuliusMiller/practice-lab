import { useEffect, useRef, useState } from 'react';

export interface Timer {
  /** Date.now() when the run started. */
  start: number;
  /** Length of the run in milliseconds. */
  ms: number;
}

/**
 * Remaining milliseconds of a timed run (null when untimed).
 * Calls onExpire once when the time is up.
 */
export function useCountdown(timer: Timer | null, onExpire: () => void): number | null {
  const [now, setNow] = useState(() => Date.now());
  const expire = useRef(onExpire);

  useEffect(() => {
    expire.current = onExpire;
  });

  useEffect(() => {
    if (timer === null) return;
    let fired = false;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (!fired && t - timer.start >= timer.ms) {
        fired = true;
        expire.current();
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [timer]);

  if (timer === null) return null;
  const elapsed = Math.min(timer.ms, Math.max(0, now - timer.start));
  return timer.ms - elapsed;
}
