import { describe, expect, it } from 'vitest';
import { IEM_CURRENT_FIXTURE, IEM_CURRENT_HEIGHTLESS_FIXTURE, IEM_CURRENT_IFR_FIXTURE } from '../src/api/fixtures/iemCurrent';
import { normalizeIemCurrent } from '../src/domain/iem';
import { evaluateAdvisories, guidanceParts } from '../src/domain/advisories';
import { observedFlightCategory } from '../src/domain/flightCategory';
import { resolveThresholds } from '../src/config/thresholds';
import type { WeatherSnapshot } from '../src/domain/types';

/* The low report in the test data (the maintainer, 2026-12-04: "or expand
 * the test data", of the Flight category card's comparison, which the fair
 * fixture never draws). It is only worth having while it trips the flags
 * it is there to show. */
describe('the low-weather fixture', () => {
  const record = IEM_CURRENT_IFR_FIXTURE.data![0]!;
  const current = normalizeIemCurrent(record, 'KPMV')!;
  const now = Date.parse(record.utc_valid!) + 5 * 60_000;
  const flags = evaluateAdvisories(
    { current, hourly: [], daily: [], windsAloft: [], sun: null, densityAltitude: null, taf: null } as unknown as WeatherSnapshot,
    resolveThresholds('student'),
    now,
    'kt',
  );

  it('is LIFR under an overcast at 400 ft with 2 1/2 SM, and a wind under every limit', () => {
    expect(observedFlightCategory(current)).toBe('LIFR');
    expect(current.visibilitySm).toBe(2.5);
    expect(current.ceilingFtAgl).toBe(400);
    expect(current.wind).toMatchObject({ speedKt: 6, gustKt: null });
  });

  it('fires the visibility, flight-category and sky-cover flags and no wind flag', () => {
    expect(flags.map((a) => a.id).sort()).toEqual(['flight-category', 'overcast', 'visibility']);
  });

  it('draws the comparison a fair day cannot: both halves in the flight-category flag’s lead', () => {
    const lead = guidanceParts(flags.find((a) => a.id === 'flight-category')!).lead;
    expect(lead).toContain('Visibility 2 1/2 SM is under 3 SM');
    expect(lead).toContain('The ceiling at 400 ft AGL is under 2,000 ft, the lowest opening altitude');
  });

  it('is not what a build shows unless asked for: the fair report by default', () => {
    expect(IEM_CURRENT_FIXTURE).not.toBe(IEM_CURRENT_IFR_FIXTURE);
    expect(IEM_CURRENT_FIXTURE.data![0]!.raw).toContain('10SM FEW035 BKN045');
  });
});

/* The heightless-layer fixture (2026-12-08): only worth having while it
 * still reads as a ceiling the report does not establish. */
describe('the heightless-layer fixture', () => {
  it('leaves the ceiling unknown under a measured overcast, and the overcast flag naming the layer below', () => {
    const record = IEM_CURRENT_HEIGHTLESS_FIXTURE.data![0]!;
    const current = normalizeIemCurrent(record, 'KPMV')!;
    expect(current.ceilingFtAgl).toBeNull();
    expect(observedFlightCategory(current)).toBeNull();
    const flags = evaluateAdvisories(
      { current, hourly: [], daily: [], windsAloft: [], sun: null, densityAltitude: null, taf: null } as unknown as WeatherSnapshot,
      resolveThresholds('student'),
      Date.parse(record.utc_valid!) + 5 * 60_000,
      'kt',
    );
    expect(flags.find((a) => a.id === 'overcast')?.value).toBe('Overcast at 4,000 ft AGL, broken layer below it of unknown height');
  });
});
