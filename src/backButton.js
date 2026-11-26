import { useEffect, useRef } from 'react';

/**
 * Android back button: the most recently opened sheet or dialog closes first; only when none is open
 * does App.jsx navigate (exercise → Today, other tabs → Today, Today → app to the background).
 * A sheet registers itself while open with useBackClose(open, close).
 */
const closers = [];

export function useBackClose(open, close) {
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => {
    if (!open) return undefined;
    const closer = () => latest.current();
    closers.push(closer);
    return () => {
      const i = closers.lastIndexOf(closer);
      if (i >= 0) closers.splice(i, 1);
    };
  }, [open]);
}

// Closes the top sheet, if any; true when one was closed.
export function closeTopSheet() {
  const closer = closers.pop();
  if (!closer) return false;
  closer();
  return true;
}
