import { describe, expect, it } from 'vitest';
import {
  DISCLAIMER_RETURNS_AFTER_DAYS,
  DISCLAIMER_WORDING,
  disclaimerAck,
  disclaimerIsShort,
} from '../src/domain/disclaimerSeen';

/* When the banner is the short line. The failure guarded is the note never
 * showing in full, so each case below that is not a plain, recent tap on
 * these words has to come out "in full". */
describe('when the banner is the short line', () => {
  const DAY = 24 * 60 * 60 * 1000;
  const tap = Date.UTC(2026, 10, 30, 18, 0);
  const stored = disclaimerAck(tap);

  it('is in full for a reader who has not tapped', () => {
    expect(disclaimerIsShort(null, tap)).toBe(false);
    expect(disclaimerIsShort('', tap)).toBe(false);
  });

  it('is short after a tap, the same minute, three weeks on and two months on', () => {
    expect(disclaimerIsShort(stored, tap)).toBe(true);
    expect(disclaimerIsShort(stored, tap + 21 * DAY)).toBe(true);
    // Past the 30 days it first shipped with: the maintainer's 90 holds.
    expect(disclaimerIsShort(stored, tap + 60 * DAY)).toBe(true);
  });

  it('is in full again once the period has run, and not a moment before', () => {
    const end = tap + DISCLAIMER_RETURNS_AFTER_DAYS * DAY;
    expect(disclaimerIsShort(stored, end - 1)).toBe(true);
    expect(disclaimerIsShort(stored, end)).toBe(false);
    expect(disclaimerIsShort(stored, end + 90 * DAY)).toBe(false);
  });

  it('is in full again when the words have changed since the tap', () => {
    const old = disclaimerAck(tap, '2026-01-01');
    expect(disclaimerIsShort(old, tap + DAY)).toBe(false);
    // The same record against the words it was tapped on is short: the
    // wording is what decided it, not the record's shape.
    expect(disclaimerIsShort(old, tap + DAY, '2026-01-01')).toBe(true);
  });

  it('is in full when the clock is behind the tap', () => {
    expect(disclaimerIsShort(stored, tap - DAY)).toBe(false);
  });

  it('is in full on anything it cannot read as a tap', () => {
    for (const junk of [
      'true',
      '1',
      'null',
      '[]',
      'not json',
      '{}',
      JSON.stringify({ wording: DISCLAIMER_WORDING }),
      JSON.stringify({ wording: DISCLAIMER_WORDING, at: String(tap) }),
      JSON.stringify({ wording: DISCLAIMER_WORDING, at: null }),
      JSON.stringify({ at: tap }),
    ]) {
      expect(disclaimerIsShort(junk, tap + DAY), junk).toBe(false);
    }
  });
});
