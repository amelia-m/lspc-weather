import { describe, expect, it } from 'vitest';
import { fiveSmRowFromFtAgl } from '../src/config/thresholds';
import { SITE } from '../src/config/site';

/* 14 CFR 105.17's 5 SM row is "More than 1,200 feet above the surface and
 * at or above 10,000 feet MSL" (read at the eCFR's API, 2026-12-06). Where
 * it starts above a field was worked from the second half alone, which is
 * wrong at a field of 8,800 ft MSL or higher. */
describe('where 105.17’s 5 SM row starts above a field', () => {
  it('is 10,000 ft MSL less the field’s elevation at this drop zone', () => {
    expect(fiveSmRowFromFtAgl(SITE.dz.elevationFt)).toBe(10_000 - SITE.dz.elevationFt);
  });

  it('is 10,000 ft MSL less the elevation up to a field at 8,799 ft', () => {
    expect(fiveSmRowFromFtAgl(0)).toBe(10_000);
    expect(fiveSmRowFromFtAgl(5_000)).toBe(5_000);
    expect(fiveSmRowFromFtAgl(8_799)).toBe(1_201);
  });

  it('never starts at or below 1,200 ft above the ground, however high the field', () => {
    expect(fiveSmRowFromFtAgl(8_800)).toBe(1_201);
    expect(fiveSmRowFromFtAgl(9_500)).toBe(1_201);
    expect(fiveSmRowFromFtAgl(10_500)).toBe(1_201);
  });
});
