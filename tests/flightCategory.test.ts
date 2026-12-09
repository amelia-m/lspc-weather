import { describe, expect, it } from 'vitest';
import { flightCategory, observedFlightCategory } from '../src/domain/flightCategory';
import { normalizeNwsObservation } from '../src/domain/normalize';

describe('flightCategory', () => {
  it('classifies clear/high conditions as VFR', () => {
    expect(flightCategory(null, 10)).toBe('VFR'); // no ceiling, 10 SM
    expect(flightCategory(5000, 10)).toBe('VFR');
  });

  it('classifies by the worse of ceiling and visibility', () => {
    // Good visibility, marginal ceiling → MVFR
    expect(flightCategory(2000, 10)).toBe('MVFR');
    // Good ceiling, IFR visibility → IFR
    expect(flightCategory(5000, 2)).toBe('IFR');
    // Both limiting; take the worse (LIFR ceiling beats IFR vis)
    expect(flightCategory(400, 2)).toBe('LIFR');
  });

  it('applies the standard boundary values', () => {
    expect(flightCategory(3000, 10)).toBe('MVFR'); // 3000 ceiling is MVFR, not VFR
    expect(flightCategory(3001, 10)).toBe('VFR');
    expect(flightCategory(1000, 10)).toBe('MVFR');
    expect(flightCategory(999, 10)).toBe('IFR');
    expect(flightCategory(500, 10)).toBe('IFR');
    expect(flightCategory(499, 10)).toBe('LIFR');
    expect(flightCategory(5000, 5)).toBe('MVFR'); // 5 SM is MVFR
    expect(flightCategory(5000, 5.1)).toBe('VFR');
    expect(flightCategory(5000, 3)).toBe('MVFR');
    expect(flightCategory(5000, 2.9)).toBe('IFR');
    expect(flightCategory(5000, 1)).toBe('IFR');
    expect(flightCategory(5000, 0.5)).toBe('LIFR');
  });

  it('handles missing data', () => {
    expect(flightCategory(null, null)).toBeNull();
    expect(flightCategory(2000, null)).toBe('MVFR'); // ceiling only
    expect(flightCategory(null, 2)).toBe('IFR'); // visibility only, no ceiling
  });
});

/* VFR needs a ceiling above 3,000 ft AND visibility above 5 miles. A report
 * with no sky group has no ceiling to read, so it can be MVFR/IFR/LIFR on
 * visibility alone ("and/or") but never VFR. flightCategory alone cannot tell
 * "no ceiling" from "not reported": a clear METAR also yields a null ceiling,
 * which is why the observation-level wrapper exists. */
describe('observedFlightCategory', () => {
  const obs = (rawMessage: string, visibilityM: number | null) =>
    normalizeNwsObservation(
      {
        properties: {
          timestamp: '2026-09-23T03:55:00+00:00',
          rawMessage,
          visibility: { unitCode: 'wmoUnit:m', value: visibilityM },
        },
      },
      'KPMV',
    );

  it('never returns VFR from a report with no sky group', () => {
    expect(observedFlightCategory(obs('KPMV 230355Z AUTO 08003KT 10SM 15/13 A3028', 16090))).toBeNull();
    expect(observedFlightCategory(obs('', null))).toBeNull();
  });

  it('never returns VFR from a ceiling layer whose height was not measured', () => {
    // BKN/// is a broken layer, height unknown: evidence of a ceiling, not of
    // its absence. flightCategory alone would read the null base as unlimited.
    expect(observedFlightCategory(obs('KPMV 230355Z AUTO 08003KT 10SM BKN/// 15/13 A3028', 16090))).toBeNull();
    expect(observedFlightCategory(obs('KPMV 230355Z AUTO 08003KT 10SM VV/// 15/13 A3028', 16090))).toBeNull();
    expect(observedFlightCategory(obs('KPMV 230355Z AUTO 08003KT 2SM BR OVC/// 15/13 A3028', 3219))).toBe('IFR');
    // A FEW/// is not a ceiling layer; the sky is known and clear of ceiling.
    expect(observedFlightCategory(obs('KPMV 230355Z AUTO 08003KT 10SM FEW/// 15/13 A3028', 16090))).toBe('VFR');
  });

  /* Regression, 2026-12-09: a ceiling with no visibility group read VFR
   * (the review of 2026-12-08, item 3). VFR needs both halves; the ceiling
   * alone can still establish MVFR, IFR, or LIFR. The visibility is the
   * decode's here (null), as both feeds read it today. */
  it('never returns VFR from a report with a sky but no visibility', () => {
    expect(observedFlightCategory(obs('KPMV 230355Z AUTO 08003KT OVC050 15/13 A3028', null))).toBeNull();
    // The one such KPMV report in 17,553 to 2026-12-06 had a clear sky.
    expect(observedFlightCategory(obs('KPMV 221515Z AUTO CLR RMK AO2 PWINO TSNO', null))).toBeNull();
    expect(observedFlightCategory(obs('KPMV 230355Z AUTO 08003KT OVC008 15/13 A3028', null))).toBe('IFR');
    expect(flightCategory(2500, null)).toBe('MVFR');
  });

  it('still classifies below VFR on visibility alone when the sky is unreported', () => {
    expect(observedFlightCategory(obs('KPMV 230355Z AUTO 08003KT 2SM BR 15/13 A3028', 3219))).toBe('IFR');
  });

  it('classifies a reported sky as flightCategory does', () => {
    expect(observedFlightCategory(obs('KPMV 230355Z AUTO 08003KT 10SM CLR 15/13 A3028', 16090))).toBe('VFR');
    // The 2026-09-23 report: overcast at 2,700 ft is MVFR.
    expect(observedFlightCategory(obs('KPMV 230355Z AUTO 08003KT 10SM OVC027 15/13 A3028', 16090))).toBe('MVFR');
  });
});
