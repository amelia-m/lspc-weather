import { describe, expect, it } from 'vitest';
import { ceilingFromLayers, ceilingState, normalizeMetar, normalizeNwsObservation, parseSkyGroups, reportedLayersText } from '../src/domain/normalize';
import { normalizeIemCurrent } from '../src/domain/iem';
import { reportedCeiling } from '../src/domain/ceilingHeights';
import { observedFlightCategory } from '../src/domain/flightCategory';
import { decodeTaf, periodFlightCategory } from '../src/domain/taf';
import { evaluateAdvisories } from '../src/domain/advisories';
import { DEFAULT_THRESHOLDS } from '../src/config/thresholds';
import type { CurrentConditions, SkyLayer, WeatherSnapshot } from '../src/domain/types';

/* A ceiling layer whose height the sensor did not measure (`BKN///`) is not
 * a missing layer. Until 2026-12-08 every feed dropped it and took the
 * lowest of the rest, so `BKN/// OVC040` printed a 4,000 ft ceiling under a
 * broken layer of unknown height (docs/plans/2026-12-08-heightless-ceiling.md).
 * From the text, the ceiling is the first BKN/OVC/VV layer in report order;
 * from a feed's decode, any heightless one makes it unknown. */

const L = (cover: SkyLayer['cover'], baseFtAgl: number | null): SkyLayer => ({ cover, baseFtAgl });

describe('the one ceiling rule', () => {
  it.each([
    ['BKN/// OVC040', null, 'height-unknown'],
    ['FEW008 BKN/// OVC030', null, 'height-unknown'],
    ['VV///', null, 'height-unknown'],
    ['BKN/// OVC///', null, 'height-unknown'],
    ['OVC005 BKN///', 500, 'known'],
    ['BKN010 OVC///', 1000, 'known'],
    ['FEW020 SCT040', null, 'known'],
    ['CLR', null, 'known'],
  ] as const)('reads %s from the text as %s, %s', (sky, ftAgl, state) => {
    expect(ceilingFromLayers(parseSkyGroups(`KPMV 081755Z AUTO 18010KT 10SM ${sky} 05/01 A3000`), true)).toEqual({ ftAgl, state });
  });

  it('reads no layers as not reported', () => {
    expect(ceilingFromLayers([], true)).toEqual({ ftAgl: null, state: 'unreported' });
  });

  it('holds a decode to the strict rule: a heightless ceiling layer anywhere makes the ceiling unknown', () => {
    expect(ceilingFromLayers([L('OVC', 500), L('BKN', null)], false)).toEqual({ ftAgl: null, state: 'height-unknown' });
    expect(ceilingFromLayers([L('OVC', 4000), L('BKN', 1200)], false)).toEqual({ ftAgl: 1200, state: 'known' });
  });

  it('agrees with the archive chart, the observation, and the TAF on the same layers', () => {
    for (const sky of ['BKN/// OVC040', 'OVC005 BKN///', 'BKN010 OVC///', 'FEW020', 'OVC120']) {
      const layers = parseSkyGroups(`KPMV 081755Z AUTO 18010KT 10SM ${sky} 05/01 A3000`);
      const rule = ceilingFromLayers(layers, true);
      const chart = reportedCeiling(layers, 99_999);
      expect(chart, sky).toBe(rule.state === 'known' ? (rule.ftAgl ?? 'none') : null);
      const taf = decodeTaf(`KOFF 081700Z 0818/0918 18010KT P6SM ${sky}`, Date.UTC(2026, 11, 8, 17))!;
      expect(taf.periods[0].ceilingFtAgl, sky).toBe(rule.ftAgl);
    }
  });
});

describe('each feed', () => {
  const RAW = (sky: string) => `KPMV 081755Z AUTO 18010KT 10SM ${sky} 05/01 A3000 RMK AO2`;
  const iem = (raw: string, decode: { skyc1?: string | null; skyc2?: string | null; skyl1?: number | null; skyl2?: number | null } = {}) =>
    normalizeIemCurrent({ station: 'PMV', utc_valid: '2026-12-08T17:55:00Z', raw, sknt: 10, drct: 180, vsby: 10, ...decode }, 'KPMV')!;
  const awc = (rawOb: string, clouds: Array<{ cover: string; base: number | null }> = []) =>
    normalizeMetar({ icaoId: 'KPMV', obsTime: Date.UTC(2026, 11, 8, 17, 55) / 1000, rawOb, temp: 5, dewp: 1, wdir: 180, wspd: 10, wgst: null, visib: 10, altim: 1016, wxString: null, clouds });
  const nws = (rawMessage: string, cloudLayers: Array<{ amount: string; base: { unitCode: string; value: number | null } }> = []) =>
    normalizeNwsObservation(
      { properties: { timestamp: '2026-12-08T17:55:00+00:00', rawMessage, visibility: { unitCode: 'wmoUnit:m', value: 16090 }, cloudLayers } },
      'KPMV',
    );
  const feeds: Array<[string, (raw: string) => CurrentConditions]> = [['IEM', (r) => iem(r)], ['aviationweather.gov', (r) => awc(r)], ['api.weather.gov', (r) => nws(r)]];

  it.each(feeds)('%s: a heightless broken layer under an overcast leaves the ceiling unknown', (_name, read) => {
    const c = read(RAW('BKN/// OVC040'));
    expect(c.ceilingFtAgl).toBeNull();
    expect(ceilingState(c)).toBe('height-unknown');
    expect(observedFlightCategory(c)).toBeNull();
  });

  it.each(feeds)('%s: a heightless layer above a measured ceiling leaves it known', (_name, read) => {
    const c = read(RAW('OVC005 BKN///'));
    expect(c.ceilingFtAgl).toBe(500);
    expect(ceilingState(c)).toBe('known');
    expect(observedFlightCategory(c)).toBe('IFR');
  });

  // Decode only: the text has no sky group, so each feed's own layers are
  // read, and their order for a heightless layer is not established.
  const NO_SKY = 'KPMV 081755Z AUTO 18010KT 10SM 05/01 A3000 RMK AO2';
  it('IEM decode: a heightless layer, wherever listed, leaves the ceiling unknown', () => {
    for (const d of [{ skyc1: 'BKN', skyl1: null, skyc2: 'OVC', skyl2: 4000 }, { skyc1: 'OVC', skyl1: 500, skyc2: 'BKN', skyl2: null }]) {
      const c = iem(NO_SKY, d);
      expect([c.ceilingFtAgl, ceilingState(c)]).toEqual([null, 'height-unknown']);
    }
  });
  it('aviationweather.gov decode: the same', () => {
    const c = awc(NO_SKY, [{ cover: 'OVC', base: 500 }, { cover: 'BKN', base: null }]);
    expect([c.ceilingFtAgl, ceilingState(c)]).toEqual([null, 'height-unknown']);
  });
  it('api.weather.gov decode: the same', () => {
    const c = nws(NO_SKY, [
      { amount: 'BKN', base: { unitCode: 'wmoUnit:m', value: null } },
      { amount: 'OVC', base: { unitCode: 'wmoUnit:m', value: 1219 } },
    ]);
    expect([c.ceilingFtAgl, ceilingState(c)]).toEqual([null, 'height-unknown']);
  });
});

describe('what the page says', () => {
  const read = (sky: string) =>
    normalizeNwsObservation(
      { properties: { timestamp: '2026-12-08T17:55:00+00:00', rawMessage: `KPMV 081755Z AUTO 18010KT 10SM ${sky} 05/01 A3000 RMK AO2`, visibility: { unitCode: 'wmoUnit:m', value: 16090 }, cloudLayers: [] } },
      'KPMV',
    );
  const flags = (current: CurrentConditions) => {
    const snapshot: WeatherSnapshot = { current, hourly: [], daily: [], windsAloft: [], sun: null, densityAltitude: null, taf: null };
    return evaluateAdvisories(snapshot, DEFAULT_THRESHOLDS.student, Date.parse('2026-12-08T18:00:00Z'));
  };

  it('lists the reported layers in the report’s own order and codes, a heightless one named', () => {
    expect(reportedLayersText(parseSkyGroups('KPMV 081755Z 10SM FEW008 BKN/// OVC040 A3000'))).toBe('FEW008, BKN height not reported, OVC040');
    // Nothing measured: nothing to list beyond "Height not reported".
    expect(reportedLayersText(parseSkyGroups('KPMV 081755Z 10SM BKN/// A3000'))).toBeNull();
  });

  it('names the broken layer of unknown height in the overcast flag’s value, which the closed flag bar shows alone', () => {
    const overcast = flags(read('BKN/// OVC040')).find((a) => a.id === 'overcast');
    expect(overcast?.value).toBe('Overcast at 4,000 ft AGL, broken layer below it of unknown height');
    expect(overcast?.lead).toContain('A layer of unknown height is reported below it: broken.');
    // A plain overcast says nothing of one.
    expect(flags(read('OVC040')).find((a) => a.id === 'overcast')?.value).toBe('Overcast at 4,000 ft AGL');
  });

  /* Found by the local review of 2026-12-08: the first cut called a measured
   * layer "the lowest cloud" above a heightless one, left an `OVC///` under a
   * measured overcast unnamed, and ran one sentence per heightless layer. */
  it('does not call a measured layer the lowest cloud when a heightless one is below it', () => {
    const lead = flags(read('BKN/// FEW050 OVC080')).find((a) => a.id === 'overcast')!.lead!;
    expect(lead).toContain('The lowest measured cloud reported is FEW at 5,000 ft');
    expect(lead).not.toContain('The lowest cloud reported');
  });

  it('names an overcast of unknown height below a measured one', () => {
    expect(flags(read('OVC/// OVC040')).find((a) => a.id === 'overcast')?.value).toBe(
      'Overcast at 4,000 ft AGL, overcast layer below it of unknown height',
    );
  });

  it('says "also reported", not "below it", where the layers came from a decode whose order is unknown', () => {
    const decoded = normalizeNwsObservation(
      {
        properties: {
          timestamp: '2026-12-08T17:55:00+00:00',
          visibility: { unitCode: 'wmoUnit:m', value: 16090 },
          cloudLayers: [
            { amount: 'OVC', base: { unitCode: 'wmoUnit:m', value: 1219.2 } },
            { amount: 'BKN', base: { unitCode: 'wmoUnit:m', value: null } },
          ],
        },
      },
      'KPMV',
    );
    const overcast = flags(decoded).find((a) => a.id === 'overcast')!;
    expect(overcast.value).toBe('Overcast at 4,000 ft AGL, broken layer of unknown height also reported');
    expect(overcast.lead).toContain('A layer of unknown height is also reported: broken.');
  });

  it('keeps the lead under 40 words with several heightless layers', () => {
    const lead = flags(read('FEW020 FEW/// SCT/// BKN/// OVC040')).find((a) => a.id === 'overcast')!.lead!;
    expect(lead).toContain('Layers of unknown height are reported below it: few, scattered, broken.');
    expect(lead.split(/\s+/).length).toBeLessThanOrEqual(40);
  });

  it('fires the flight-category flag on a ceiling a heightless layer above it does not hide', () => {
    expect(flags(read('OVC005 BKN///')).some((a) => a.id === 'flight-category')).toBe(true);
    expect(flags(read('BKN/// OVC040')).some((a) => a.id === 'flight-category')).toBe(false);
  });

  it('gives a TAF period with a heightless first ceiling layer no VFR, though the visibility is over 6 SM', () => {
    const taf = decodeTaf('KOFF 081700Z 0818/0918 18010KT P6SM BKN/// OVC040', Date.UTC(2026, 11, 8, 17))!;
    expect(periodFlightCategory(taf.periods, 0)).toBeNull();
    // The visibility can still establish a lower category.
    const low = decodeTaf('KOFF 081700Z 0818/0918 18010KT 2SM BR BKN/// OVC040', Date.UTC(2026, 11, 8, 17))!;
    expect(periodFlightCategory(low.periods, 0)).toBe('IFR');
  });
});
