/**
 * When a poll that has just been switched on should first run.
 *
 * A page that shows no weather does not poll for it (the maintainer,
 * 2026-12-06: the Canopy tab and the pages behind the dashboard asked
 * Open-Meteo for the winds and the outlook on every load, 10.6 of the
 * reader's address's calls for figures the page never drew). The poll is
 * switched on again when the reader comes back to a page that does. Asking
 * at once on every return would spend the same calls a reader saved by
 * ducking into #citations for a minute, so the first run waits out what is
 * left of the interval since the last one: nothing is asked sooner than it
 * would have been had the poll never stopped, and a poll that has never
 * run, or last ran an interval or more ago, runs at once.
 *
 * `lastRunMs` is null for a poll that has not run. A clock that has gone
 * backwards (now before the last run) waits one interval at most.
 */
export function pollDelayMs(lastRunMs: number | null, nowMs: number, intervalMs: number): number {
  if (lastRunMs == null) return 0;
  return Math.min(intervalMs, Math.max(0, lastRunMs + intervalMs - nowMs));
}
