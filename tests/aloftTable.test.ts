import { describe, expect, it } from 'vitest';
import { SPEED_BAR_FULL_KT, shortAltitude, speedBarOver, speedBarPercent } from '../src/domain/aloftTable';

/* The Winds aloft table's speed bars and short altitudes (the maintainer,
 * 2026-12-04): a bar is the speed as a length on one fixed scale, and an
 * altitude is printed in thousands without losing a foot. */
describe('a wind speed as a share of its bar', () => {
  it('is the speed over the full bar’s 50 kt, the same on any day', () => {
    // 50 since 2026-12-04, from 80 and then 60 (the maintainer, of three
    // years of soundings: docs/winds-aloft-speeds.md; "have it max out at
    // 50").
    expect(SPEED_BAR_FULL_KT).toBe(50);
    expect(speedBarPercent(0)).toBe(0);
    expect(speedBarPercent(12.5)).toBe(25);
    expect(speedBarPercent(25)).toBe(50);
    expect(speedBarPercent(50)).toBe(100);
  });

  it('moves evenly with the speed, with no step at any figure under the full bar', () => {
    // A threshold would show as a jump: every knot adds the same length.
    for (let kt = 1; kt <= SPEED_BAR_FULL_KT; kt++) {
      expect(speedBarPercent(kt) - speedBarPercent(kt - 1)).toBeCloseTo(100 / SPEED_BAR_FULL_KT, 10);
    }
  });

  it('is a full bar at and past the scale’s end, and empty for a speed that is not one', () => {
    expect(speedBarPercent(51)).toBe(100);
    expect(speedBarPercent(140)).toBe(100);
    expect(speedBarPercent(-5)).toBe(0);
    expect(speedBarPercent(Number.NaN)).toBe(0);
  });
});

describe('a wind past the bar’s end', () => {
  it('is one over 50 kt, and not one of exactly 50 or under', () => {
    // The bar is full at 50 and can show no more: the card marks the wind
    // that is past it ("a visual indicator if winds go over").
    expect(speedBarOver(50.1)).toBe(true);
    expect(speedBarOver(91)).toBe(true);
    expect(speedBarOver(50)).toBe(false);
    expect(speedBarOver(49)).toBe(false);
    expect(speedBarOver(0)).toBe(false);
    expect(speedBarOver(Number.NaN)).toBe(false);
  });
});

describe('an altitude as the Alt column prints it', () => {
  it('prints whole thousands and hundreds in thousands, and under a thousand as the figure', () => {
    expect(shortAltitude(500)).toBe('500');
    expect(shortAltitude(1000)).toBe('1k');
    expect(shortAltitude(10000)).toBe('10k');
    expect(shortAltitude(13000)).toBe('13k');
    expect(shortAltitude(1500)).toBe('1.5k');
    expect(shortAltitude(12300)).toBe('12.3k');
  });

  it('never rounds: a height off the hundred prints in full, and every short form reads back as the same feet', () => {
    expect(shortAltitude(2250)).toBe('2,250');
    expect(shortAltitude(10050)).toBe('10,050');
    const back = (s: string): number => (s.endsWith('k') ? Math.round(Number(s.slice(0, -1)) * 1000) : Number(s.replace(/,/g, '')));
    for (let ft = 0; ft <= 18000; ft += 50) expect(back(shortAltitude(ft)), shortAltitude(ft)).toBe(ft);
  });
});
