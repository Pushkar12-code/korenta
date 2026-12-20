import { useEffect, useRef } from 'react';

/**
 * Lightweight silent auto-refresh hook:
 * - Refetches immediately when the browser tab regains focus or becomes visible.
 * - Runs a silent background refresh every `intervalMs` (default 45s) ONLY while visible.
 * - Throttles focus/visibilitychange bursts so returning to a tab never double-fetches.
 */
export default function useAutoRefresh(callback, intervalMs = 45000, enabled = true) {
  const callbackRef = useRef(callback);
  const lastRunRef = useRef(0);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return undefined;

    const runIfVisible = (respectThrottle = false) => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (respectThrottle && now - lastRunRef.current < 1500) return;
      lastRunRef.current = now;
      callbackRef.current?.();
    };

    const handleFocus = () => runIfVisible(true);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        runIfVisible(true);
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    const timer = window.setInterval(() => {
      runIfVisible(false);
    }, intervalMs);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(timer);
    };
  }, [intervalMs, enabled]);
}
