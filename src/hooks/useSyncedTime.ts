import { useEffect, useRef, useState } from 'react';

/**
 * Central zero-drift time hook.
 * Computes timestamps from Date.now() + syncOffsetMs, schedules timeouts aligned to
 * exact second boundaries, and snaps immediately on browser visibilitychange recovery.
 */
export function useSyncedTime(offsetMs: number, highPrecision = false): number {
  const offsetRef = useRef(offsetMs);
  offsetRef.current = offsetMs;

  const [nowMs, setNowMs] = useState<number>(() => Date.now() + offsetMs);

  useEffect(() => {
    setNowMs(Date.now() + offsetMs);
  }, [offsetMs]);

  useEffect(() => {
    if (highPrecision) {
      let rafId = 0;
      const tick = () => {
        setNowMs(Date.now() + offsetRef.current);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(rafId);
    }

    let timeoutId = 0;
    const scheduleNextSecond = () => {
      const current = Date.now() + offsetRef.current;
      setNowMs(current);
      const msIntoSecond = ((current % 1000) + 1000) % 1000;
      const delay = Math.max(20, 1000 - msIntoSecond + 5);
      timeoutId = window.setTimeout(scheduleNextSecond, delay);
    };

    scheduleNextSecond();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        window.clearTimeout(timeoutId);
        scheduleNextSecond();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [highPrecision]);

  return nowMs;
}
