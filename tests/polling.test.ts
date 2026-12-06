import { describe, expect, it } from 'vitest';
import { pollDelayMs } from '../src/domain/polling';
import { routeOf, routeShowsWeather, VIEW_HASH } from '../src/config/views';

/* The weather is not fetched on a page that shows none (the maintainer,
 * 2026-12-06: "yes"). Two rules carry it: which pages those are, and when
 * a poll switched back on first runs. */
describe('which pages fetch the weather', () => {
  it('fetches on the Jumpers tab, the plain address, and on Pilots', () => {
    expect(routeShowsWeather(null)).toBe(true);
    expect(routeShowsWeather(routeOf(VIEW_HASH.pilots))).toBe(true);
    // A hash that names no page (a place of the trial layout, a card's
    // anchor) is the Jumpers tab.
    expect(routeShowsWeather(routeOf('#aloft'))).toBe(true);
  });

  it('does not fetch on Canopy or on any page behind the dashboard', () => {
    for (const route of [VIEW_HASH.canopy, '#citations', '#parity', '#wind-errors', '#winds-method', '#about', '#share'].map(routeOf)) {
      expect(route, 'a page the app knows').not.toBeNull();
      expect(routeShowsWeather(route), String(route)).toBe(false);
    }
  });

  it('does not take a word every object answers to for a tab', () => {
    expect(routeShowsWeather('toString')).toBe(false);
  });
});

describe('when a poll switched on first runs', () => {
  const TEN_MIN = 600_000;

  it('runs at once when it has never run', () => {
    expect(pollDelayMs(null, 1_000_000, TEN_MIN)).toBe(0);
  });

  it('waits out the rest of the interval after a short absence, so a reader who stepped away is asked for no more than one who stayed', () => {
    const last = 1_000_000;
    expect(pollDelayMs(last, last + 60_000, TEN_MIN)).toBe(TEN_MIN - 60_000);
    expect(pollDelayMs(last, last + TEN_MIN - 1, TEN_MIN)).toBe(1);
  });

  it('runs at once when the last run is an interval old or older', () => {
    expect(pollDelayMs(1_000_000, 1_000_000 + TEN_MIN, TEN_MIN)).toBe(0);
    expect(pollDelayMs(1_000_000, 1_000_000 + 3 * TEN_MIN, TEN_MIN)).toBe(0);
  });

  it('waits one interval at most when the clock has gone backwards', () => {
    expect(pollDelayMs(1_000_000, 400_000, TEN_MIN)).toBe(TEN_MIN);
  });
});
