import { describe, expect, it } from 'vitest';
import { normalizeNwsObservation, visibilityFromRaw, windFromRaw } from '../src/domain/normalize';
import { evaluateAdvisories } from '../src/domain/advisories';
import { DEFAULT_THRESHOLDS } from '../src/config/thresholds';
import { OBSERVATION_FIXTURE } from '../src/api/fixtures/observation';
import type { WeatherSnapshot } from '../src/domain/types';

describe('the wind and visibility read from the METAR text', () => {
  it('reads the wind group in knots, a calm or variable wind with no direction, and nothing from the remarks', () => {
    expect(windFromRaw('KP08 011755Z AUTO 21018G27KT 10SM CLR 31/05 A2981 RMK AO2')).toEqual({ directionDeg: 210, speedKt: 18, gustKt: 27 });
    expect(windFromRaw('KPMV 271300Z AUTO 00000KT 10SM CLR 28/19 A2996')).toEqual({ directionDeg: null, speedKt: 0, gustKt: null });
    expect(windFromRaw('KPMV 271300Z AUTO VRB04KT 10SM CLR 28/19 A2996')).toEqual({ directionDeg: null, speedKt: 4, gustKt: null });
    expect(windFromRaw('KPMV 271300Z AUTO 360105KT 10SM CLR 28/19 A2996')).toEqual({ directionDeg: 360, speedKt: 105, gustKt: null });
    // No wind group in the body: the peak wind in the remarks is not one.
    expect(windFromRaw('KPMV 271300Z AUTO /////KT 10SM CLR 28/19 A2996 RMK AO2 PK WND 21030/1255')).toBeNull();
    expect(windFromRaw('')).toBeNull();
  });

  it('reads the visibility in statute miles, mixed fractions included, and leaves an M figure to the decode', () => {
    expect(visibilityFromRaw('KPMV 271300Z AUTO 19012KT 10SM CLR 28/19 A2996')).toBe(10);
    expect(visibilityFromRaw('KPMV 271300Z AUTO 19012KT 1/2SM FG OVC002 08/08 A2996')).toBe(0.5);
    expect(visibilityFromRaw('KPMV 271300Z AUTO 19012KT 1 1/2SM BR OVC004 08/08 A2996')).toBe(1.5);
    expect(visibilityFromRaw('KPMV 271300Z AUTO 19012KT 2 1/2SM BR OVC004 08/08 A2996')).toBe(2.5);
    expect(visibilityFromRaw('KPMV 271300Z AUTO 19012KT M1/4SM FG VV001 08/08 A2996')).toBeNull();
    expect(visibilityFromRaw('KPMV 271300Z AUTO 19012KT CLR 28/19 A2996 RMK AO2 TWR VIS 2SM')).toBeNull();
  });

  /* Regression for the review of 2026-12-08, item 2: when the NWS feed
   * served a report whose decode had no wind (KP08, 2026-12-01), the
   * dashboard showed no wind and raised no wind flag, though the text read
   * the wind. The text is read first now. */
  it('takes the NWS report’s wind from its text when the decode has none, so the student wind flag fires', () => {
    const c = normalizeNwsObservation(
      {
        properties: {
          ...OBSERVATION_FIXTURE.properties,
          rawMessage: 'KPMV 271300Z AUTO 21018G27KT 3SM BR OVC040 28/19 A2996 RMK AO2',
          windSpeed: { value: null },
          windDirection: { value: null },
          windGust: { value: null },
          visibility: { value: null },
        },
      },
      'KPMV',
    );
    expect(c.wind).toEqual({ directionDeg: 210, speedKt: 18, gustKt: 27 });
    expect(c.visibilitySm).toBe(3);
    const snapshot = { current: c, hourly: [], sun: null } as unknown as WeatherSnapshot;
    const flag = evaluateAdvisories(snapshot, DEFAULT_THRESHOLDS.student, c.observedAt + 60_000).find((a) => a.id === 'surface-wind');
    expect(flag?.level).toBe('caution');
  });
});
