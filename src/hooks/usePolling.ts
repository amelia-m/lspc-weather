import { useEffect, useRef } from 'react';
import { pollDelayMs } from '../domain/polling';

/**
 * Run `callback` immediately, then every `intervalMs`. Polling pauses while the
 * tab is hidden and fires once on refocus so a backgrounded tab doesn't hammer
 * the APIs but is fresh when you look at it again.
 *
 * With `enabled` false nothing runs and nothing is scheduled: a page that
 * shows none of what the callback fetches does not ask for it. Switched on
 * again, the first run waits out what is left of the interval since the
 * last one (`pollDelayMs`), so a reader stepping away from the dashboard
 * and back is asked for no more than one who stayed.
 */
export function usePolling(callback: () => void, intervalMs: number, enabled = true): void {
  const saved = useRef(callback);
  saved.current = callback;
  const lastRun = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    let first: ReturnType<typeof setTimeout> | undefined;

    const run = (): void => {
      lastRun.current = Date.now();
      saved.current();
    };
    const stop = (): void => {
      if (timer) clearInterval(timer);
      if (first) clearTimeout(first);
      timer = undefined;
      first = undefined;
    };
    const start = (): void => {
      stop();
      timer = setInterval(run, intervalMs);
    };
    const onVisibility = (): void => {
      if (document.hidden) {
        stop();
      } else {
        run();
        start();
      }
    };

    // The initial fetch, or on a return to a page that polls, the fetch
    // that was due anyway.
    const wait = pollDelayMs(lastRun.current, Date.now(), intervalMs);
    if (wait === 0) {
      run();
      start();
    } else {
      first = setTimeout(() => {
        run();
        start();
      }, wait);
    }
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [intervalMs, enabled]);
}
