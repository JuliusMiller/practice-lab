import { useLayoutEffect, useRef } from 'react';

/**
 * Keyboard shortcuts for the visible module. The handler returns true when it
 * used the key, which then gets preventDefault(). Keys typed into form fields
 * (the seed box) and keys with Ctrl, Alt or Cmd are left alone.
 *
 * Layout effects attach the listener as soon as the module is on screen, and keep
 * the handler current after every render, so a fast key press never meets a stale one.
 */
export function useKeys(active: boolean, handler: (event: KeyboardEvent) => boolean): void {
  const latest = useRef(handler);

  useLayoutEffect(() => {
    latest.current = handler;
  });

  useLayoutEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (latest.current(event)) event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active]);
}
