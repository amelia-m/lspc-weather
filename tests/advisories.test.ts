import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { evaluateAdvisories, thunderstormWhere } from '../src/domain/advisories';
import { AdvisoryPanel } from '../src/components/AdvisoryPanel';
import { CeilingSkyPanel } from '../src/components/CeilingSkyPanel';
import { MetarPanel } from '../src/components/MetarPanel';
import { PrecipPanel } from '../src/components/PrecipPanel';
import { SurfaceWindObserved } from '../src/components/SurfaceWindPanel';
import { SettingsPanel } from '../src/components/SettingsPanel';
import {
  CITATIONS,
  DEFAULT_THRESHOLDS,
  EDITABLE_LIMIT_KEYS,
  editedLimits,
  isEdited,
  resolveThresholds,
  withOverrides,
} from '../src/config/thresholds';
import type { Thresholds } from '../src/config/thresholds';
import {
  FLIGHT_CATEGORY_GUIDANCE,
  HOP_AND_POP_FACT,
  VISIBILITY_ROW,
  VISIBILITY_ROWS,
  VISIBILITY_RULE,
  visibilityGuidance,
  visibilityRowsUnder,
  type VisibilityRow,
} from '../src/config/thresholds';
import { CHECKLIST } from '../src/config/citationsChecklist';

/** What the flag says of each row setting, literally, so a test fails on a
 *  wrong wording rather than compare `visibilityFigure` with itself: how it
 *  holds the reading unedited, and what an edited figure stands in place of
 *  (the 5 SM figure is both rows only when the profile says so). */
const HOLDS: Record<VisibilityRow, string> = {
  'below-10000-msl': 'holds the surface reading to the 3 SM row.',
  'at-or-above-10000-msl': 'holds the surface reading to the 5 SM row.',
  both:
    'holds the surface reading to both rows, 5 SM (a full-altitude exit) and 3 SM (a hop-and-pop), and says which it is under. ' +
    'Hop-and-pop exits at LSPC are well below 10,000 ft MSL (the maintainer, 2026-10-31; confirmation asked on the citations page), so a hop-and-pop is in the 3 SM row throughout.',
};
const IN_PLACE_OF: Record<VisibilityRow, string> = {
  'below-10000-msl': 'the 3 SM row it otherwise uses',
  'at-or-above-10000-msl': 'the 5 SM row it otherwise uses',
  both: 'both rows it otherwise holds the reading to (5 SM and 3 SM)',
};
import type { SpeedUnit } from '../src/domain/units';
import type { HourlyPoint, WeatherSnapshot } from '../src/domain/types';
import { normalizeMetar, normalizeNwsObservation } from '../src/domain/normalize';
import { METAR_FIXTURE } from '../src/api/fixtures/metar';
import { withoutGlossaryLinks } from './support/glossaryLinks';

const now = Date.parse('2025-06-27T13:30:00Z');

/** Minimal hourly point at `now + hoursAhead`, with overrides. */
const hourAhead = (hoursAhead: number, over: Partial<HourlyPoint> = {}): HourlyPoint => ({
  time: now + hoursAhead * 3600_000,
  skyCoverPct: null,
  ceilingFtAgl: null,
  ceilingForecast: true,
  visibilityForecast: true,
  visibilitySm: null,
  windSpeedKt: null,
  windGustKt: null,
  windDirectionDeg: null,
  precipProbPct: null,
  thunderProbPct: null,
  precipAmountIn: null,
  tempC: null,
  ...over,
});

function snapshot(overrides: Partial<WeatherSnapshot> = {}): WeatherSnapshot {
  return {
    current: normalizeMetar(METAR_FIXTURE[0]),
    hourly: [],
    daily: [],
    windsAloft: [],
    sun: null,
    densityAltitude: null,
    taf: null,
    ...overrides,
  };
}

describe('evaluateAdvisories', () => {
  it('does not flag gust spread, no published source sets a spread', () => {
    // The fixture gusts 22 kt on 12 kt sustained, a 10 kt spread that used to
    // raise "Gusty wind" at the app's own 8 kt. Nobody publishes a spread
    // threshold, so the flag went the way of the other untraceable ones.
    const out = evaluateAdvisories(snapshot(), DEFAULT_THRESHOLDS.student, now);
    expect(out.some((a) => a.id === 'gust-spread')).toBe(false);
  });

  it('every advisory carries a citation that points somewhere', () => {
    const out = evaluateAdvisories(snapshot(), DEFAULT_THRESHOLDS.student, now);
    expect(out.length).toBeGreaterThan(0);
    for (const a of out) {
      expect(a.citations[0].url).toMatch(/^https:\/\//);
      expect(a.citations[0].source.length).toBeGreaterThan(0);
    }
  });

  it('never emits a go/no-go verdict, only info/forecast/watch/caution levels', () => {
    const out = evaluateAdvisories(snapshot(), DEFAULT_THRESHOLDS.student, now);
    for (const a of out) {
      expect(['info', 'forecast', 'watch', 'caution']).toContain(a.level);
    }
  });

  it('flags low visibility against 14 CFR 105.17', () => {
    const current = normalizeMetar({ ...METAR_FIXTURE[0], visib: 2 });
    const out = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now);
    const vis = out.find((a) => a.id === 'visibility');
    expect(vis?.level).toBe('caution');
    expect(vis?.citations[0].source).toContain('105.17');
  });

  it('does not flag flight category when conditions are VFR', () => {
    // Base fixture: ceiling 4500 ft, 10 SM → VFR.
    const out = evaluateAdvisories(snapshot(), DEFAULT_THRESHOLDS.student, now);
    expect(out.some((a) => a.id === 'flight-category')).toBe(false);
  });

  it('flags an IFR flight category (from visibility) citing the AIM category def', () => {
    const current = normalizeMetar({ ...METAR_FIXTURE[0], visib: 2 });
    const out = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now);
    const fc = out.find((a) => a.id === 'flight-category');
    expect(fc?.level).toBe('caution');
    expect(fc?.value).toContain('IFR');
    // VFR/MVFR/IFR/LIFR are defined in the AIM, not 14 CFR 91.155, which
    // the flag cites second, for the pilot's minimums its guidance names.
    expect(fc?.citations[0].source).toContain('AIM');
  });

  it('flags a marginal (MVFR) ceiling as watch', () => {
    // Lower the BKN base to 2000 ft → MVFR ceiling. The text is read first,
    // so it has to carry the change, not only the decode.
    const current = normalizeMetar({
      ...METAR_FIXTURE[0],
      rawOb: METAR_FIXTURE[0].rawOb.replace('BKN045', 'BKN020'),
      clouds: [{ cover: 'BKN', base: 2000 }],
    });
    const out = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now);
    const fc = out.find((a) => a.id === 'flight-category');
    expect(fc?.level).toBe('watch');
    expect(fc?.value).toContain('MVFR');
  });

  /* Regression, 2026-12-09 (the review of 2026-12-08, item 9): a VCTS, a
   * storm 5 to 10 miles off, was worded "reported at the station". */
  it('says where the report puts a thunderstorm: at the station, or in the vicinity', () => {
    expect(
      ['+TSRA', '-VCTSRA', 'VCTS BR', 'VCTS TSRA', '-RA', 'TSNO', 'TSGR', 'BR,TSRA', '-RA,VCTS'].map(thunderstormWhere),
    ).toEqual(['station', 'vicinity', 'vicinity', 'station', null, null, 'station', 'station', 'vicinity']);
    const precip = (wx: string) =>
      markup(createElement(PrecipPanel, { current: normalizeMetar({ ...METAR_FIXTURE[0], wxString: wx }), hourly: [] }));
    expect(precip('VCTS')).toContain('thunderstorm reported in the vicinity, 5 to 10 statute miles from the station');
    expect(precip('TSRA')).toContain('thunderstorm reported at the station');
    const flagOn = (wx: string) =>
      evaluateAdvisories(snapshot({ current: normalizeMetar({ ...METAR_FIXTURE[0], wxString: wx }) }), DEFAULT_THRESHOLDS.student, now).find((a) => a.id === 'thunderstorm');
    expect(flagOn('VCTS')?.guidance).toContain('in the vicinity (VC): 5 to 10 statute miles from the station, not at it');
    expect(flagOn('VCTS')?.citations).toContain(CITATIONS.fmh1Obs);
    expect(flagOn('TSRA')?.guidance).toContain('reported at the station');
    // #citations A6 puts both sentences, as the flag shows them, and every
    // source the flag cites to the instructor (the review of 2026-12-09
    // found A6 quoting a sentence the flag no longer showed).
    const a6 = CHECKLIST.find((e) => e.id === 'A6')!;
    for (const wx of ['TSRA', 'VCTS']) {
      const flag = flagOn(wx)!;
      expect(a6.claim).toContain(flag.guidance);
      for (const c of flag.citations) expect(a6.sources).toContain(c);
    }
  });

  it('flags a thunderstorm from present weather', () => {
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wxString: 'TSRA' });
    const out = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now);
    expect(out.some((a) => a.id === 'thunderstorm' && a.level === 'caution')).toBe(true);
  });

  it('renders advisory wind values in the selected unit (mph)', () => {
    // Sustained 20 kt gusting 28 kt, over the waiver gust ceiling so both a
    // wind flag and a gust flag are on screen in the same unit.
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 20, wgst: 28 });
    const t = resolveThresholds('waiver:0-5');
    const kt = evaluateAdvisories(snapshot({ current }), t, now, 'kt');
    const mph = evaluateAdvisories(snapshot({ current }), t, now, 'mph');

    expect(kt.find((a) => a.id === 'surface-wind')?.value).toContain('20 kt');
    expect(mph.find((a) => a.id === 'surface-wind')?.value).toMatch(/2[0-9] mph/);

    const gustMph = mph.find((a) => a.id === 'gust-limit');
    expect(gustMph?.value).toContain('mph');
    expect(gustMph?.value).not.toMatch(/\bkt\b/);
  });


  it('after-sunset advisory cites 14 CFR 105.19 and invents no "night rating"', () => {
    const snap = snapshot({ sun: { sunrise: now - 8 * 3600_000, sunset: now - 3600_000 } });
    const out = evaluateAdvisories(snap, DEFAULT_THRESHOLDS.student, now);
    const day = out.find((a) => a.id === 'daylight');
    expect(day?.level).toBe('caution');
    expect(day?.citations[0].source).toContain('105.19');
    // USPA has no "night rating": night jumps need a B license, not a rating.
    expect(JSON.stringify(out).toLowerCase()).not.toContain('night rating');
  });

  /* sunTimes gives the local solar day, which rolls over at solar midnight,
   * so before dawn `sun` is that morning's sunrise and the evening's sunset.
   * The flag checked only "after sunset" and went quiet from about 1:25 AM
   * until sunrise, though 14 CFR 105.19 runs from sunset to sunrise. */
  it('flags the hours before sunrise too, not only after sunset', () => {
    const preDawn = snapshot({ sun: { sunrise: now + 3 * 3600_000, sunset: now + 15 * 3600_000 } });
    const day = evaluateAdvisories(preDawn, DEFAULT_THRESHOLDS.student, now).find((a) => a.id === 'daylight');
    expect(day?.level).toBe('caution');
    expect(day?.value).toBe('Before sunrise');
    expect(day?.citations[0].source).toContain('105.19');
    // And not in daylight.
    const midday = snapshot({ sun: { sunrise: now - 5 * 3600_000, sunset: now + 5 * 3600_000 } });
    expect(evaluateAdvisories(midday, DEFAULT_THRESHOLDS.student, now).find((a) => a.id === 'daylight')).toBeUndefined();
  });

  /* The guidance makes two claims from two authorities: the FAA light
   * requirement and a USPA licence claim. It used to offer only 14 CFR 105.19,
   * so a reader checking the licence half landed on a reg that says nothing
   * about licences. Both must be reachable from the flag. */
  it('after-sunset advisory cites the SIM for its USPA claim, not just the reg', () => {
    const snap = snapshot({ sun: { sunrise: now - 8 * 3600_000, sunset: now - 3600_000 } });
    const day = evaluateAdvisories(snap, DEFAULT_THRESHOLDS.student, now).find(
      (a) => a.id === 'daylight',
    );
    expect(day?.guidance).toMatch(/USPA/);
    expect(day?.citations[1]?.url).toBe('https://www.uspa.org/sim/5-3#3A');
    // SIM 5-3 B says participants "should" meet B-licence requirements; it is
    // not a BSR, so the flag must not upgrade it to a requirement.
    expect(day?.guidance).not.toMatch(/USPA (also )?requires/i);
  });

  /* The data field being set is not the same as the reader seeing a link.
   * Deleting the second source's block from AdvisoryPanel, when it had one,
   * left the whole suite green, because every assertion checked the advisory
   * object. This renders the panel and looks for the second source on
   * screen. */
  it('renders both sources on a flag that carries two', () => {
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 20, wgst: 24 });
    const advisories = evaluateAdvisories(
      snapshot({ current }),
      resolveThresholds('waiver:0-5'),
      now,
    );
    const html = renderToStaticMarkup(
      createElement(AdvisoryPanel, {
        advisories,
        profile: '0–5 jumps',
        hasWindLimit: true,
      }),
    );
    expect(html).toContain('Sources:');
    expect(html).toContain('https://www.uspa.org/sim/2-2');
    expect(html).toContain('lspc-waivered-wind-limits');
  });

  /* The waiver guidance quotes the club's numbers and then the BSR-excursion
   * rule, which is the SIM's rather than the club's. Both must be reachable
   * from the flag: the SIM citation existed in the config for a while wired to
   * nothing at all. */
  it('waiver-tier wind flag cites the SIM waiver rule as well as club policy', () => {
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 20, wgst: 24 });
    const wind = evaluateAdvisories(
      snapshot({ current }),
      resolveThresholds('waiver:0-5'),
      now,
    ).find((a) => a.id === 'surface-wind');
    expect(wind?.citations[0].url).toContain('lspc-waivered-wind-limits');
    expect(wind?.citations[1]?.url).toBe('https://www.uspa.org/sim/2-2#2B');
  });

  it('LSPC waiver (0–5 jumps) flags wind over 15 mph and gust at/over the 16 mph ceiling', () => {
    // 14 kt ≈ 16 mph sustained, gusting 15 kt ≈ 17 mph.
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 14, wgst: 15 });
    const out = evaluateAdvisories(snapshot({ current }), resolveThresholds('waiver:0-5'), now);
    const wind = out.find((a) => a.id === 'surface-wind');
    const gust = out.find((a) => a.id === 'gust-limit');
    expect(wind?.level).toBe('caution');
    expect(wind?.citations[0].source).toContain('LSPC');
    expect(gust?.level).toBe('caution');
    expect(gust?.citations[0].source).toContain('LSPC');
  });

  it('states the gust and the waiver ceiling in the SAME unit', () => {
    // The 0-5 tier ceiling is 16 mph = 13.9 kt, so a 14 kt gust is genuinely
    // over it. Printing the waiver's native mph beside a kt gust read as
    // "14 vs 16": apparent headroom, contradicting the caution being raised.
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 10, wgst: 14 });
    const t = resolveThresholds('waiver:0-5');

    const inKt = evaluateAdvisories(snapshot({ current }), t, now, 'kt')
      .find((a) => a.id === 'gust-limit');
    expect(inKt?.value).toContain('gusting 14 kt');
    // The ceiling keeps a decimal in kt so the posted mph figure survives the
    // conversion: see the tier-collision test below.
    expect(inKt?.value).toContain('ceiling 13.9 kt');
    expect(inKt?.value).not.toContain('mph');

    const inMph = evaluateAdvisories(snapshot({ current }), t, now, 'mph')
      .find((a) => a.id === 'gust-limit');
    expect(inMph?.value).toContain('gusting 16 mph');
    expect(inMph?.value).toContain('ceiling 16 mph');
    expect(inMph?.value).not.toContain(' kt');
  });

  it('non-waiver profiles do not emit a gust-limit advisory', () => {
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 14, wgst: 30 });
    const out = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now);
    expect(out.some((a) => a.id === 'gust-limit')).toBe(false);
  });

  it('unreported wind speed (null) yields no surface-wind or gust-spread advisory', () => {
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: null, wgst: null });
    const out = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now);
    expect(out.some((a) => a.id === 'surface-wind')).toBe(false);
    expect(out.some((a) => a.id === 'gust-spread')).toBe(false);
  });

  it('fires on a gust alone when the sustained speed is null: the BSR caution reads it, a waiver tier its gust ceiling', () => {
    // A 15 kt gust with no sustained reading. The student caution (12 kt)
    // reads the higher of wind and gust. A waiver tier holds the gust to its
    // gust ceiling only (2026-12-09, the sign's two columns), so 0-5's
    // sustained-wind caution has nothing to read and stays silent.
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: null, wgst: 15 });
    expect(evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now).find((a) => a.id === 'surface-wind')?.level).toBe('caution');
    const out = evaluateAdvisories(snapshot({ current }), resolveThresholds('waiver:0-5'), now);
    expect(out.find((a) => a.id === 'surface-wind')).toBeUndefined();
    expect(out.find((a) => a.id === 'gust-limit')?.level).toBe('caution');
  });

  /* Regression, 2026-12-09 (the review of 2026-12-08, item 7): on 21+ a
   * 17 kt gust (19.6 mph) raised a caution at the 18 mph sustained figure
   * though it was under the 20 mph gust ceiling. */
  it('holds a waiver tier’s gust to its gust ceiling, not to the sustained-wind figure', () => {
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 10, wgst: 17 });
    const out = evaluateAdvisories(snapshot({ current }), resolveThresholds('waiver:21+'), now);
    expect(out.some((a) => a.id === 'surface-wind' || a.id === 'gust-limit')).toBe(false);
  });

  it('flags gusts over the student limit even when the sustained speed is well under it', () => {
    // Sustained 7 kt is fine, but gusting 14 kt (~16 mph) exceeds the ~12 kt student caution.
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 7, wgst: 14 });
    const out = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now);
    const wind = out.find((a) => a.id === 'surface-wind');
    expect(wind?.level).toBe('caution');
    expect(wind?.value).toBe('7 kt, gusting 14 kt: gust at or above the 12 kt caution');
  });

  // The maintainer, 2026-12-06, of a screenshot that read "13 mph (11 kt),
  // gusting 20 mph (gusts at or above the caution)": the reading, then
  // which of the two reached the band and the band's figure, in one unit.
  it('words the wind flag as the reading and what it reached, in the reader’s unit', () => {
    const value = (wspd: number, wgst: number | null, unit: 'kt' | 'mph') =>
      evaluateAdvisories(snapshot({ current: normalizeMetar({ ...METAR_FIXTURE[0], wspd, wgst }) }), DEFAULT_THRESHOLDS.student, now, unit).find(
        (a) => a.id === 'surface-wind',
      )?.value;
    expect(value(11, 17, 'mph')).toBe('13 mph, gusting 20 mph: gust at or above the 14 mph caution');
    // The steady wind at the band: it is the wind that is named, gust or no gust.
    expect(value(15, null, 'kt')).toBe('15 kt: wind at or above the 12 kt caution');
    expect(value(13, 20, 'kt')).toBe('13 kt, gusting 20 kt: wind at or above the 12 kt caution');
  });

  it('sustained speed alone still raises the advisory when no gust is reported', () => {
    // 12 kt sustained, no gust: exactly the USPA student caution band.
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 12, wgst: null });
    const out = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now);
    expect(out.find((a) => a.id === 'surface-wind')?.level).toBe('caution');
  });

  it('raises nothing below the published limit, where the old watch band used to fire', () => {
    // 11 kt sustained sat in the app's own "watch" band (caution − 2 kt) and
    // raised a flag. Nobody publishes an early-warning speed, so the only level
    // left is the sourced one and 11 kt is under it.
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 11, wgst: null });
    const out = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now);
    expect(out.some((a) => a.id === 'surface-wind')).toBe(false);
  });

  it('waiver tiers flag at the posted limit, not 3 mph under it', () => {
    // The 0–5 tier posts 15 mph (13.03 kt). The app used to raise a watch from
    // 12 mph (10.4 kt): a number that appears nowhere on the posted sign, and
    // that an 11 kt wind crossed.
    const t = resolveThresholds('waiver:0-5');
    const under = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 11, wgst: null });
    const at = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 14, wgst: null });
    expect(
      evaluateAdvisories(snapshot({ current: under }), t, now).some((a) => a.id === 'surface-wind'),
    ).toBe(false);
    expect(
      evaluateAdvisories(snapshot({ current: at }), t, now).find((a) => a.id === 'surface-wind')
        ?.level,
    ).toBe('caution');
  });

  it('surface-wind advisory fires on a gust reading alone (sustained unreported)', () => {
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: null, wgst: 14 });
    const out = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now);
    const wind = out.find((a) => a.id === 'surface-wind');
    expect(wind?.level).toBe('caution');
    expect(wind?.value).toContain('gusting 14 kt');
  });

  it('no surface-wind advisory when both sustained and gust are under the published limit', () => {
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 5, wgst: 9 });
    const out = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now);
    expect(out.some((a) => a.id === 'surface-wind')).toBe(false);
  });

  it('flags the student limit while the licensed profile stays silent', () => {
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 13, wgst: null });
    const s = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now);
    const l = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.licensed, now);
    expect(s.some((a) => a.id === 'surface-wind')).toBe(true);
    expect(l.some((a) => a.id === 'surface-wind')).toBe(false);
  });
});

/* Borrowed authority: a flag firing on a number the app invented must not wear
 * a USPA or FAA source line. The citation is the only part of a flag a reader
 * can check, so a wrong one is worse than none; it looks verified. */
describe('flags whose trigger no published source sets', () => {
  /** These fired on thresholds the app invented, ceiling bands, a dew-point
   *  spread, a chance of rain, a chance of storms, a density altitude so many
   *  feet above the field, so many minutes before sunset. No rule, BSR, or club
   *  policy puts a number on any of them, so there is nothing a reader could
   *  check. They were removed rather than relabelled: on a page whose premise is
   *  that every flag is traceable, an untraceable flag is the defect.
   *
   *  `daylight` is the one id that still exists: its after-sunset half fires on
   *  an astronomical fact and cites 14 CFR 105.19 (covered above). Only the
   *  "last load" watch in front of it is gone, which is why it is listed here
   *  against a snapshot where the sun has not yet set. */
  const REMOVED_FLAGS = [
    'ceiling',
    'dewpoint-spread',
    'precip',
    'thunder-forecast',
    'density-altitude',
    'daylight',
  ];

  /** Conditions that would have tripped every one of them at once. */
  function wouldHaveTripped() {
    return snapshot({
      current: normalizeMetar({
        ...METAR_FIXTURE[0],
        clouds: [{ cover: 'BKN', base: 2000 }],
        temp: 20,
        dewp: 19,
      }),
      hourly: [hourAhead(2, { precipProbPct: 60, thunderProbPct: 35 })],
      // +3,600 ft above the field, past every DA band the app used to draw
      // (2,000 / 3,500 ft student, 2,500 / 4,000 ft licensed).
      densityAltitude: {
        densityAltitudeFt: 4800,
        pressureAltitudeFt: 1500,
        isaDeviationC: 15,
        fieldElevationFt: 1200,
        humidDensityAltitudeFt: null,
        stationPressureInHg: 28.62,
        oatC: 30,
        dewpointC: null,
      },
      // 20 minutes of daylight left: inside both old "last load" watches
      // (45 min student, 30 licensed), but the sun is still up, so 105.19,
      // the only sourced half of that flag, does not apply yet.
      sun: { sunrise: now - 8 * 3600_000, sunset: now + 20 * 60_000 },
    });
  }

  it.each(REMOVED_FLAGS)('%s does not fire, even in conditions that would trip it', (id) => {
    const out = evaluateAdvisories(wouldHaveTripped(), DEFAULT_THRESHOLDS.student, now);
    expect(out.find((a) => a.id === id)).toBeUndefined();
  });

  it('every surviving flag carries a citation to a source outside this app', () => {
    const out = evaluateAdvisories(wouldHaveTripped(), DEFAULT_THRESHOLDS.student, now);
    expect(out.length).toBeGreaterThan(0);
    for (const a of out) {
      expect(a.citations.length, `${a.id} has no citation`).toBeGreaterThan(0);
      for (const c of a.citations) expect(c.url, `${a.id} cites an in-app URL`).toMatch(/^https:\/\//);
      // Each authority once: a repeated link would read as a second source.
      expect(new Set(a.citations.map((c) => c.url)).size, `${a.id} cites a source twice`).toBe(a.citations.length);
    }
  });
});

/* The licensed profile is the sharp edge of the rule above: its guidance says
 * no USPA limit binds a licensed jumper, and both bands it used to fire on
 * (17 kt watch, 25 kt caution) were this dashboard's own. Nothing published
 * sets a surface-wind trigger for licensed jumpers, so no surface-wind flag
 * fires for them at any speed. The Wind card still prints the reading
 * and says it has no sourced limit to draw, the reader judges it. */
describe('surface wind where no published limit exists (licensed)', () => {
  const winds: Array<[number | null, number | null]> = [
    [13, null], // over the student limit
    [18, null], // over the old 17 kt watch
    [26, null], // over the old 25 kt caution
    [30, 45], // far over both, gusting harder still
    [null, 40], // gust alone, which used to be enough on its own
  ];

  it.each(winds)('raises no surface-wind flag at %s kt sustained / %s kt gust', (wspd, wgst) => {
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd, wgst });
    const out = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.licensed, now);
    expect(out.some((a) => a.id === 'surface-wind')).toBe(false);
  });

  it('still flags the same wind for a profile whose limit someone published', () => {
    // The wind is not the difference, the existence of a source is.
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 30, wgst: 45 });
    for (const id of ['student', 'waiver:0-5', 'waiver:21+'] as const) {
      const out = evaluateAdvisories(snapshot({ current }), resolveThresholds(id), now);
      expect(out.find((a) => a.id === 'surface-wind')?.level, id).toBe('caution');
    }
  });

  it('leaves the other licensed flags alone', () => {
    // Removing the wind flag must not quietly take the sourced ones with it.
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 30, wgst: 45, visib: 2 });
    const out = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.licensed, now);
    expect(out.some((a) => a.id === 'visibility')).toBe(true);
    expect(out.some((a) => a.id === 'flight-category')).toBe(true);
  });
});

describe('citations that name a regulation', () => {
  it('the flight-category flag names 14 CFR 91.155 only with the section’s own link beside the AIM’s', () => {
    // The AIM is non-regulatory and does not contain 91.155, so a guidance
    // that names the section under the AIM's link alone offers a source that
    // cannot support the rule named. Named, it is the second link, read and
    // logged like any other citation; the AIM stays the categories' source.
    // The guidance names 105.17 by what it is; the comparison that follows
    // under IFR names it by number, and the flag then links it too.
    const current = normalizeMetar({ ...METAR_FIXTURE[0], visib: 2 });
    const fc = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now).find(
      (a) => a.id === 'flight-category',
    );
    expect(fc?.citations[0]).toBe(CITATIONS.aimFlightCategory);
    expect(fc?.guidance).toMatch(/91\.155/);
    expect(fc?.citations[1]).toBe(CITATIONS.far91155);
    expect(CITATIONS.far91155.url).toContain('section-91.155');
    // The comparison names 105.17 by number; so that section is linked too.
    expect(fc?.guidance).toMatch(/105\.17/);
    expect(fc?.citations).toContain(CITATIONS.far10517);
  });

  /* The maintainer, 2026-11-03: make the flag print the comparison. Under
   * IFR and LIFR the flag sets the report's figures against the published
   * ones its guidance names, by the half of the report that put the
   * category there, and links each section named. MVFR gets none: the
   * figures do not settle it. */
  describe('the flight-category flag prints the comparison under IFR and LIFR', () => {
    const fc = (current: ReturnType<typeof normalizeMetar>) =>
      evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now).find((a) => a.id === 'flight-category');

    it('by visibility: the reading against the lowest row of 105.17, and 105.17 linked', () => {
      const a = fc(normalizeMetar({ ...METAR_FIXTURE[0], visib: 2 }));
      expect(a?.value).toContain('IFR');
      expect(a?.guidance).toContain('Visibility 2 SM is under 3 SM.');
      expect(a?.guidance).toContain('3 SM is the lowest row of 14 CFR 105.17’s table, which has no airspace column.');
      expect(a?.guidance).not.toMatch(/opening altitude/);
      expect(a?.citations.slice(2)).toEqual([CITATIONS.far10517]);
    });

    it('by an overcast ceiling: the base against the lowest opening altitude, both sections linked, no gaps', () => {
      const current = normalizeMetar({
        ...METAR_FIXTURE[0],
        rawOb: METAR_FIXTURE[0].rawOb.replace('BKN045', 'OVC008'),
        clouds: [{ cover: 'OVC', base: 800 }],
      });
      const a = fc(current);
      expect(a?.value).toContain('IFR');
      // The lowest altitude 2-1 I lets anyone open at, and the students'
      // own beside it (the maintainer, 2026-12-04: "student opening minimum
      // is higher").
      expect(a?.guidance).toContain('The ceiling at 800 ft AGL is under 2,000 ft, the lowest opening altitude (students and A license: 3,000 ft).');
      // Whose figures they are follows, with what follows from them.
      expect(a?.guidance).toContain(
        '2,000 ft AGL is the lowest minimum container opening altitude in BSR 2-1 I, and 3,000 ft its minimum for students and A-license holders. Every canopy opens above a ceiling under the lowest;',
      );
      expect(a?.guidance).toContain('into or through a cloud');
      expect(a?.guidance).not.toMatch(/Visibility \d/);
      expect(a?.guidance).not.toMatch(/gaps/);
      expect(a?.citations.slice(2)).toEqual([CITATIONS.far10517, CITATIONS.uspaOpeningAltitude]);
    });

    it('by a broken ceiling: the gaps caveat; by both halves: both comparisons', () => {
      const current = normalizeMetar({
        ...METAR_FIXTURE[0],
        rawOb: METAR_FIXTURE[0].rawOb.replace('BKN045', 'BKN004'),
        clouds: [{ cover: 'BKN', base: 400 }],
        visib: 0.5,
      });
      const a = fc(current);
      expect(a?.value).toContain('LIFR');
      expect(a?.guidance).toContain('Visibility 1/2 SM is under 3 SM');
      expect(a?.guidance).toContain('The ceiling at 400 ft AGL is under 2,000 ft, the lowest opening altitude');
      expect(a?.guidance).toContain('A broken ceiling has gaps');
    });

    it('under MVFR, the guidance alone', () => {
      const current = normalizeMetar({
        ...METAR_FIXTURE[0],
        rawOb: METAR_FIXTURE[0].rawOb.replace('BKN045', 'BKN020'),
        clouds: [{ cover: 'BKN', base: 2000 }],
      });
      const a = fc(current);
      expect(a?.value).toContain('MVFR');
      expect(a?.guidance).toBe(FLIGHT_CATEGORY_GUIDANCE);
      expect(a?.citations).toEqual([CITATIONS.aimFlightCategory, CITATIONS.far91155]);
    });

    it('renders every section the comparison names as a link', () => {
      // The data field is not the reader's link (see the two-sources test
      // above): the panel must print the further sources.
      const current = normalizeMetar({
        ...METAR_FIXTURE[0],
        rawOb: METAR_FIXTURE[0].rawOb.replace('BKN045', 'OVC008'),
        clouds: [{ cover: 'OVC', base: 800 }],
      });
      const advisories = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now);
      const html = renderToStaticMarkup(createElement(AdvisoryPanel, { advisories, profile: 'Student', hasWindLimit: true }));
      expect(html).toContain('Sources:');
      for (const c of [CITATIONS.aimFlightCategory, CITATIONS.far91155, CITATIONS.far10517, CITATIONS.uspaOpeningAltitude]) {
        expect(html).toContain(`href="${c.url}"`);
      }
    });
  });

  it('neither gust spread nor winds aloft raises a flag on an invented speed', () => {
    // Both carried a real citation, but the number that made them appear was
    // the app's: an 8/10 kt spread, and 20/30 kt aloft. A flag nobody can check
    // the trigger of is still a flag nobody can check. The winds-aloft guidance
    // it used to carry now stands on the winds-aloft card for any wind.
    const current = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 6, wgst: 16 });
    const windsAloft = [
      { altitudeFtAgl: 9000, altitudeFtMsl: 10182, directionDeg: 270, speedKt: 45, tempC: null },
    ];
    for (const id of ['student', 'licensed', 'waiver:0-5'] as const) {
      const out = evaluateAdvisories(snapshot({ current, windsAloft }), resolveThresholds(id), now);
      expect(out.some((a) => a.id === 'gust-spread'), `gust-spread fired for ${id}`).toBe(false);
      expect(out.some((a) => a.id === 'winds-aloft'), `winds-aloft fired for ${id}`).toBe(false);
    }
  });
});

/* The two panels below are rendered to static markup rather than asserted on
 * through the evaluator alone, because the defect they fix is not in the
 * evaluator's output: it is in what the page says ABOUT that output. An empty
 * advisory list is correct for a licensed jumper at any wind speed; the bug was
 * a page that printed "no conditions flagged" over a 60 kt gust with nothing to
 * say it could never have flagged it. */

/** Render a panel with no DOM: these components are pure of effects, so static
 *  markup is enough to assert on the words a reader gets. */
const markup = (el: Parameters<typeof renderToStaticMarkup>[0]): string =>
  renderToStaticMarkup(el);

const windPanel = (t: Thresholds, label: string, unit: SpeedUnit, current: unknown): string =>
  markup(
    createElement(SurfaceWindObserved, {
      current: current as never,
      thresholds: t,
      label,
      unit,
    }),
  );

// A report with a gust group and no steady speed: the flag read the gust and
// fired, while the card said "Wind not reported" and its limit lines read
// "no wind reported", so the card and the list disagreed on one report.
describe('a gust with no steady wind: the card and the flag read the same report', () => {
  const base = normalizeMetar({ ...METAR_FIXTURE[0], wdir: 190, wspd: 12, wgst: 22 });
  const current = { ...base, wind: { ...base.wind, speedKt: null, gustKt: 23 } };
  for (const id of ['student', 'waiver:0-5', 'waiver:21+'] as const) {
    it(`on ${id}, a limit line is over exactly when a wind flag fires`, () => {
      const t = resolveThresholds(id);
      const flagged = evaluateAdvisories(snapshot({ current }), t, now).some((a) => a.id === 'surface-wind' || a.id === 'gust-limit');
      const html = windPanel(t, id, 'kt', current);
      expect(html.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ')).toMatch(/gusting\s+23 kt/);
      expect(html.includes('wind-check-status over')).toBe(flagged);
      // The premise: 23 kt is past every one of these profiles' gust figures.
      expect(flagged).toBe(true);
    });
  }
});

describe('an empty advisory list is not an all-clear', () => {
  // 45 kt gusting 60, VFR, sun well up: nothing here is flaggable for a
  // licensed jumper, because no published source sets them a wind limit.
  const gale = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 45, wgst: 60 });
  const galeSnapshot = snapshot({
    current: gale,
    sun: { sunrise: now - 5 * 3600_000, sunset: now + 5 * 3600_000 },
  });

  it('licensed in a 60 kt gust really does flag nothing', () => {
    // Not a regression to fix by reintroducing a trigger, nobody published
    // one. It is the premise of the two assertions that follow.
    expect(evaluateAdvisories(galeSnapshot, DEFAULT_THRESHOLDS.licensed, now)).toHaveLength(0);
  });

  it('says why wind can never appear in the list instead of stopping at "nothing flagged"', () => {
    const out = evaluateAdvisories(galeSnapshot, DEFAULT_THRESHOLDS.licensed, now);
    const html = markup(
      createElement(AdvisoryPanel, {
        advisories: out,
        profile: 'Licensed',
        hasWindLimit: false,
      }),
    );
    expect(html).toContain('No flags from the available data');
    // The clause that keeps the empty state a statement about the app rather
    // than about the weather, plus where the reader goes for the number.
    expect(html).toContain('Surface wind is never flagged on the Licensed profile');
    expect(html).toContain('read the speed on the Wind card');
    expect(html).toContain('not clearance to jump');
    // Who decides, after that (the maintainer, 2026-12-04): a licensed
    // jumper is sent to their own judgment, not to an instructor.
    expect(html).toContain('Use your own judgment, and follow the drop zone’s guidance and USPA’s Basic Safety Requirements.');
    expect(html).not.toContain('Check with your instructor');
  });

  it('adds the clause only where no published limit exists', () => {
    // A student's empty list means the wind WAS checked against a sourced
    // limit and came back under it. Qualifying that would be noise.
    const html = markup(
      createElement(AdvisoryPanel, {
        advisories: [],
        profile: 'Student',
        student: true,
        hasWindLimit: true,
      }),
    );
    expect(html).toContain('No flags from the available data');
    expect(html).not.toContain('never flagged');
    expect(html).toContain('not clearance to jump');
    expect(html).toContain('Check with your instructor, and follow the drop zone’s guidance and USPA’s Basic Safety Requirements.');
    expect(html).not.toContain('Use your own judgment');
  });

  it('carries the licensed profile’s sourced guidance on the surface-wind card at any speed', () => {
    // The BSR-cited absence and the PIC referral are non-numeric, so removing
    // the invented 25 kt trigger did not make them uncheckable; they belong on
    // the card the way the winds-aloft guidance does, not only when a flag
    // fires (it never does here).
    for (const current of [gale, normalizeMetar({ ...METAR_FIXTURE[0], wspd: 3, wgst: null }), null]) {
      const html = windPanel(DEFAULT_THRESHOLDS.licensed, 'Licensed', 'kt', current);
      expect(html).toContain('No published limit for this profile');
      expect(html).toContain('no surface-wind flag appears under');
      expect(html).toContain('ask the pilot.');
      // The BSR cited for the ABSENCE of a limit, reachable as a link.
      expect(html).toContain(CITATIONS.uspaLicensedWinds.url);
    }
  });

  it('names the round-reserve limit the student band does not check, in the fold below the band', () => {
    // 10 kt is 11.5 mph: over the BSR's 10 mph round-reserve maximum, under
    // the 12 kt band, so no flag fires. The card is then the only place a
    // student on a round reserve can learn the band is not their limit. In
    // a fold since 2026-12-05, her word: no student rig here carries one.
    const breezy = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 10, wgst: null });
    const t = DEFAULT_THRESHOLDS.student;
    expect(evaluateAdvisories(snapshot({ current: breezy }), t, now, 'kt').some((a) => a.id === 'surface-wind')).toBe(false);
    const note = (html: string) => /<p class="muted small">A lower limit[\s\S]*?<\/p>/.exec(html)?.[0] ?? '';
    for (const current of [breezy, null]) {
      const kt = note(withoutGlossaryLinks(windPanel(t, 'Student', 'kt', current)));
      expect(kt).toContain('A lower limit, 8.7 kt, is published for solo students on round reserves.');
      // The figure is the BSR's; that it binds nobody here is the club's
      // fact, dated, after what the band leaves unchecked.
      expect(kt).toContain('The band and flag use 12 kt, the ram-air figure rounded down to whole knots, so neither checks it. No student rig at LSPC carries a round reserve (LSPC’s rigger coordinator, as confirmed by the maintainer, 2026-10-26; confirmation asked on the citations page), so it binds no student here.');
      expect(kt).toContain(CITATIONS.uspaStudentWinds.url);
      expect(note(windPanel(t, 'Student', 'mph', current))).toContain('A lower limit, 10 mph,');
    }
    // The student ground-wind ref, not the licensed one at the same URL.
    expect(t.windBandCaveat?.citation).toBe(CITATIONS.uspaStudentWinds);
  });

  it('names the caution as edited, and goes once the band checks the lower limit', () => {
    const t = DEFAULT_THRESHOLDS.student;
    const edited = (windCautionKt: number) => windPanel(withOverrides(t, { windCautionKt }), 'Student', 'kt', null);
    expect(edited(10)).toContain('The band and flag use 10 kt, as edited in Settings, not a published figure, so neither');
    // Readings are whole knots: 8 kt is 9.2 mph and 9 kt is 10.4 mph, so a
    // 9 kt caution flags every reading over 10 mph and the note must go.
    expect(edited(9)).not.toContain('A lower limit');
    expect(edited(9.5)).toContain('A lower limit');
  });

  it('leaves the round-reserve question to the club on the waiver tiers', () => {
    // Whether the waiver reaches the 10 mph figure is A5's question, not the
    // card's to settle.
    expect(windPanel(resolveThresholds('waiver:0-5'), 'Waiver', 'kt', null)).not.toContain('A lower limit');
  });

  it('says on Licensed that no published limit is drawn, and names a sourced profile alone', () => {
    const licensed = windPanel(DEFAULT_THRESHOLDS.licensed, 'Licensed', 'kt', gale);
    expect(licensed).toContain('Licensed, no published limit');
    // A sourced profile's subtitle is its name; its source is on the
    // citation line.
    const student = windPanel(DEFAULT_THRESHOLDS.student, 'Student · USPA BSR', 'kt', gale);
    expect(student).toContain('>Student · USPA BSR<');
    expect(student).not.toContain('no published limit');
  });
});

describe('waiver tiers that post different ceilings display different ceilings', () => {
  // The sign reads "gusts less than 19 mph" (10–20 jumps) and "less than
  // 20 mph" (21+). Converted and rounded to whole knots both were "17 kt", so
  // the tier a jumper earned made no visible difference and the dashboard
  // misquoted the policy on a page that asks an instructor to check it against
  // the posted sign.
  const gusty = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 12, wgst: 25 });
  const tiers = ['waiver:10-20', 'waiver:21+'] as const;

  it.each(['kt', 'mph'] as const)('gust-limit advisory distinguishes them in %s', (unit) => {
    const [a, b] = tiers.map(
      (id) =>
        evaluateAdvisories(snapshot({ current: gusty }), resolveThresholds(id), now, unit).find(
          (x) => x.id === 'gust-limit',
        )?.value,
    );
    expect(a).toBeTruthy();
    expect(a).not.toBe(b);
    // Same unit on both figures, a kt gust beside an mph ceiling reads as
    // headroom that is not there.
    expect(a).not.toContain(unit === 'kt' ? 'mph' : ' kt');
  });

  it.each(['kt', 'mph'] as const)('card legend distinguishes them in %s', (unit) => {
    const [a, b] = tiers.map((id) =>
      windPanel(resolveThresholds(id), 'LSPC waiver', unit, gusty),
    );
    const legend = (html: string): string =>
      /Gust ceiling ([^<]*)/.exec(html)?.[1].trim() ?? '';
    expect(legend(a)).toBeTruthy();
    expect(legend(a)).not.toBe(legend(b));
  });

  it('prints the posted mph figures verbatim', () => {
    // In the unit the sign is written in, the display is the sign.
    const [a, b] = tiers.map((id) => windPanel(resolveThresholds(id), 'LSPC waiver', 'mph', gusty));
    expect(a).toContain('Gust ceiling 19 mph');
    expect(b).toContain('Gust ceiling 20 mph');
  });
});

/* Read against the sources on 2026-09-23. Each pins a sentence to what its
 * section actually says, so a later edit cannot drift back to a claim the link
 * would not support. */
describe('guidance matches the section as read', () => {
  it('prints both 105.17 visibility rows, since an exit from this DZ is above 10,000 ft MSL', () => {
    // Brown's is at 1,182 ft MSL; a 10,000 ft AGL exit is in the 5 SM row.
    const current = normalizeMetar({ ...METAR_FIXTURE[0], visib: 2 });
    const vis = evaluateAdvisories(snapshot({ current }), DEFAULT_THRESHOLDS.student, now).find(
      (a) => a.id === 'visibility',
    );
    expect(vis?.guidance).toMatch(/3 SM/);
    expect(vis?.guidance).toMatch(/5 SM/);
    expect(vis?.guidance).toMatch(/10,000 ft MSL/);
    // At the row in use (VISIBILITY_ROW): which one is open on #citations, A8.
    expect(DEFAULT_THRESHOLDS.student.visibilityCautionSm).toBe(VISIBILITY_ROWS[VISIBILITY_ROW].sm);
  });

  it('says whose light 105.19 requires, and from when', () => {
    // 105.19(b): displayed by the person descending, from a properly
    // functioning open parachute until the surface. Not a light on the plane.
    const snap = snapshot({ sun: { sunrise: now - 8 * 3600_000, sunset: now - 3600_000 } });
    const day = evaluateAdvisories(snap, DEFAULT_THRESHOLDS.student, now).find(
      (a) => a.id === 'daylight',
    );
    expect(day?.guidance).toMatch(/the jumper to display a light/);
    expect(day?.guidance).toMatch(/3 statute miles/);
    expect(day?.guidance).toMatch(/open canopy/);
  });

  it('the sky card states 105.17 and no longer claims jumps "require VFR flight conditions"', () => {
    // 105.17 never mentions VFR; the pilot's minimums are 91.155, which the
    // card cites in its own sentence, with the section's link, under
    // 105.17's. MVFR ceiling so the note renders; the text is read first, so
    // it carries the change.
    const current = normalizeMetar({
      ...METAR_FIXTURE[0],
      rawOb: METAR_FIXTURE[0].rawOb.replace('BKN045', 'BKN020'),
      clouds: [{ cover: 'BKN', base: 2000 }],
    });
    const html = markup(createElement(CeilingSkyPanel, { current, hourly: [], thresholds: DEFAULT_THRESHOLDS.student }));
    expect(html).not.toMatch(/VFR flight conditions/);
    expect(html).toMatch(/into or through cloud/);
    expect(html).toMatch(/5 SM/);
    expect(html).toMatch(/1 mile horizontal/);
    expect(html).toContain(CITATIONS.far10517.url);
    expect(html).toMatch(/91\.155/);
    expect(html).toContain(CITATIONS.far91155.url);
    // Every row, in figures: the two Class E altitude bands and Class G by
    // night, not only the day rows a reader after sunset would have to know
    // were not theirs.
    expect(html).toMatch(/Class E below 10,000 ft MSL: 3 SM and 500 ft below/);
    expect(html).toMatch(/Class E at or above 10,000 ft MSL: 5 SM and 1,000 ft below/);
    expect(html).toMatch(/Class G at or below 1,200 ft AGL: by day 1 SM, clear of clouds; by night 3 SM/);
    expect(html).toMatch(/no airspace column/);
    // And how the visibility flag holds the reading, in the flag's words,
    // for a card (not the citations page's wording of the fact).
    const plain = (h: string): string => h.replace(/<!-- -->/g, '').replace(/<\/?strong>/g, '');
    expect(plain(html)).toContain(`The visibility flag ${HOLDS[VISIBILITY_ROW]}`);
    expect(html).not.toContain('this page asks');
    // One line in view, the figures and their sources in a fold, closed (the
    // maintainer, 2026-12-06: "at minimum needs to be broken up but also
    // should probably be collapsed", and "go" once told what the fold holds).
    const lead = html.indexOf('14 CFR 105.17 bars parachute ops into or through cloud and sets flight visibility and distance from cloud.');
    const fold = html.indexOf('<details class="ceil-rules"><summary class="small">The figures and their sources</summary>');
    expect(lead).toBeGreaterThan(-1);
    expect(fold).toBeGreaterThan(lead);
    for (const after of ['3 SM visibility', '5 SM visibility', CITATIONS.far10517.url, CITATIONS.far91155.url, 'The visibility flag', 'no airspace column', 'Class E below 10,000 ft MSL']) {
      expect(html.indexOf(after), after).toBeGreaterThan(fold);
    }
    // Four items: 105.17's two rows, the visibility flag, the pilot.
    expect(html.slice(fold, html.indexOf('</ul>', fold)).match(/<li>/g)).toHaveLength(4);
    // A figure edited in Settings is named as one, as the flag names it; and
    // with no thresholds given the card names no figure rather than guess.
    const row = VISIBILITY_ROWS[VISIBILITY_ROW].sm;
    const edited = withOverrides(DEFAULT_THRESHOLDS.licensed, { visibilityCautionSm: row + 1 });
    const editedHtml = markup(createElement(CeilingSkyPanel, { current, hourly: [], thresholds: edited }));
    const editedLine = `The visibility flag fires below ${row + 1} SM, as edited in Settings, in place of ${IN_PLACE_OF[VISIBILITY_ROW]}.`;
    expect(plain(editedHtml)).toContain(editedLine);
    // An edited figure stays in view, before the fold, and is not said a
    // second time inside it.
    expect(plain(editedHtml).indexOf(editedLine)).toBeLessThan(plain(editedHtml).indexOf('<details class="ceil-rules">'));
    expect(plain(editedHtml).split('The visibility flag')).toHaveLength(2);
    expect(editedHtml).not.toContain('hop-and-pop');
    expect(markup(createElement(CeilingSkyPanel, { current, hourly: [] }))).not.toContain('The visibility flag');
  });
});

/* Seen on the deployed site on 2026-09-23: the KPMV METAR read OVC027 while
 * the Current conditions card said "Clear", the Ceiling card "No ceiling", the
 * pill VFR, and no flag fired, because api.weather.gov's decoded cloudLayers
 * was empty and the app trusted it over the METAR text. These render the two
 * cards and the flags from that report, and from a report with no sky at all. */
describe('a live observation whose API decode is empty', () => {
  const live = (rawMessage: string) =>
    normalizeNwsObservation(
      {
        properties: {
          timestamp: '2026-09-23T03:55:00+00:00',
          rawMessage,
          visibility: { unitCode: 'wmoUnit:m', value: 16090 },
          cloudLayers: [],
        },
      },
      'KPMV',
    );
  const overcast = live('KPMV 230355Z AUTO 08003KT 10SM OVC027 15/13 A3028 RMK AO2 T01530132');
  const unreported = live('');

  it('flags the overcast and the MVFR category from the METAR text', () => {
    const out = evaluateAdvisories(snapshot({ current: overcast }), DEFAULT_THRESHOLDS.student, now);
    expect(out.some((a) => a.id === 'overcast')).toBe(true);
    expect(out.find((a) => a.id === 'flight-category')?.value).toContain('MVFR');
  });

  it('says only what 14 CFR 105.17 says about an overcast, in the FAA’s word for it', () => {
    // 105.17 bars operations into or through a cloud, not under one; and
    // "Solid Overcast" is usairnet's phrase, the FAA's is plain "Overcast".
    const g = evaluateAdvisories(snapshot({ current: overcast }), DEFAULT_THRESHOLDS.student, now).find(
      (a) => a.id === 'overcast',
    )!.guidance;
    // The rule first (the sentence the list keeps in view), then the
    // clearances, then the report's own words.
    expect(g).toBe(
      '14 CFR 105.17 bars parachute operations into or through a cloud. It requires staying at least 500 ft below cloud under 10,000 ft MSL, 1,000 ft at or above (the field is at 1,182 ft MSL). The overcast (OVC) layer was reported at 2,700 ft above KPMV.',
    );
    // 105.17 is about any cloud: a lower broken layer is named beside it.
    const layered = evaluateAdvisories(
      snapshot({ current: live('KPMV 230355Z AUTO 08003KT 10SM BKN015 OVC035 15/13 A3028 RMK AO2') }),
      DEFAULT_THRESHOLDS.student,
      now,
    ).find((a) => a.id === 'overcast')!;
    expect(layered.value).toBe('Overcast at 3,500 ft AGL');
    expect(layered.guidance).toContain('The lowest cloud reported is BKN at 1,500 ft, under the overcast.');
    expect(layered.guidance).toContain('The overcast (OVC) layer was reported at 3,500 ft above KPMV.');
    expect(g).not.toMatch(/solid|no gaps/i);
    const flag = evaluateAdvisories(snapshot({ current: overcast }), DEFAULT_THRESHOLDS.student, now).find(
      (a) => a.id === 'overcast',
    )!;
    expect(flag.value).toBe('Overcast at 2,700 ft AGL');
    // An overcast with no measured height still flags, and says so.
    const blind = evaluateAdvisories(
      snapshot({ current: live('KPMV 230355Z AUTO 08003KT 10SM OVC/// 15/13 A3028 RMK AO2') }),
      DEFAULT_THRESHOLDS.student,
      now,
    ).find((a) => a.id === 'overcast');
    expect(blind?.value).toBe('Overcast, base not reported');
    expect(blind?.guidance).toMatch(/^14 CFR 105\.17 bars parachute operations into or through a cloud\./);
    expect(blind?.guidance).toMatch(/The overcast \(OVC\) layer was reported at KPMV, its base not measured\.$/);
    expect(blind?.guidance).not.toMatch(/[Cc]ompare/);
  });

  it('says "OVC 2,700 ft", not "Clear", on the Current conditions card', () => {
    const html = markup(createElement(MetarPanel, { current: overcast, unit: 'kt', onUnitChange: () => {} }));
    expect(html).toContain('OVC 2,700 ft');
    expect(html).not.toMatch(/>Clear</);
  });

  /* Regression, 2026-12-09 (the review of 2026-12-08, item 10): an
   * automated CLR printed "Clear" and "No ceiling", though its sensor sees
   * no higher than 12,000 ft (ASOS User's Guide, p. 25). */
  it('says an automated sky is clear of cloud only at or below 12,000 ft', () => {
    const clr = live('KPMV 230355Z AUTO 08003KT 10SM CLR 15/13 A3028 RMK AO2');
    const sky = markup(createElement(CeilingSkyPanel, { current: clr, hourly: [] }));
    expect(sky).toContain('None at or below 12,000 ft');
    expect(sky).not.toContain('No ceiling');
    const metar = markup(createElement(MetarPanel, { current: clr, unit: 'kt', onUnitChange: () => {} }));
    expect(metar).toContain('No cloud detected at or below 12,000 ft');
    expect(metar).not.toMatch(/>Clear</);
    // An automated report with clouds but no ceiling says the same of the ceiling.
    const few = live('KPMV 230355Z AUTO 08003KT 10SM FEW050 15/13 A3028 RMK AO2');
    expect(markup(createElement(CeilingSkyPanel, { current: few, hourly: [] }))).toContain('None at or below 12,000 ft');
    // A record with no report text (api.weather.gov serves some) is taken
    // as automated: the narrower claim.
    const textless = { ...live('KPMV 230355Z AUTO 08003KT 10SM FEW050 15/13 A3028 RMK AO2'), raw: '' };
    expect(markup(createElement(CeilingSkyPanel, { current: textless, hourly: [] }))).toContain('None at or below 12,000 ft');
    // An observer's SKC is a clear sky, and says so.
    const skc = live('KPMV 230355Z 08003KT 10SM SKC 15/13 A3028');
    expect(markup(createElement(CeilingSkyPanel, { current: skc, hourly: [] }))).toContain('No ceiling');
  });

  it('says "Height not reported" for a BKN///, not "No ceiling", and shows no VFR pill', () => {
    const heightless = live('KPMV 230355Z AUTO 08003KT 10SM BKN/// 15/13 A3028 RMK AO2');
    const sky = markup(createElement(CeilingSkyPanel, { current: heightless, hourly: [] }));
    expect(sky).toContain('Height not reported');
    expect(sky).not.toContain('No ceiling');
    expect(sky).not.toContain('VFR');
    const metar = markup(createElement(MetarPanel, { current: heightless, unit: 'kt', onUnitChange: () => {} }));
    expect(metar).toMatch(/<dd>BKN<\/dd>/);
  });

  it('says "Height not reported", not the overcast above it, for a heightless broken layer under an overcast', () => {
    // Until 2026-12-08 this printed "4,000 ft AGL": the broken layer was
    // dropped and the overcast taken for the ceiling.
    const under = live('KPMV 230355Z AUTO 08003KT 10SM BKN/// OVC040 15/13 A3028 RMK AO2');
    const sky = markup(createElement(CeilingSkyPanel, { current: under, hourly: [] }));
    expect(sky).toContain('Height not reported');
    expect(sky).not.toContain('4,000 ft AGL');
    expect(sky).toContain('Reported layers: BKN height not reported, OVC040');
    expect(sky).not.toContain('VFR');
  });

  it('asks what the layers establish before printing a ceiling figure, whatever figure an observation carries', () => {
    // An observation built elsewhere (a cached record, another reader)
    // carrying the old reading of the same layers.
    const stale = { ...live('KPMV 230355Z AUTO 08003KT 10SM BKN/// OVC040 15/13 A3028 RMK AO2'), ceilingFtAgl: 4000 };
    const sky = markup(createElement(CeilingSkyPanel, { current: stale, hourly: [] }));
    expect(sky).toContain('Height not reported');
    expect(sky).not.toContain('4,000 ft AGL');
  });

  it('says "Not reported" rather than "Clear" or "No ceiling" when there is no sky group, and shows no VFR pill', () => {
    const metar = markup(createElement(MetarPanel, { current: unreported, unit: 'kt', onUnitChange: () => {} }));
    expect(metar).toContain('Not reported');
    expect(metar).not.toMatch(/>Clear</);
    const sky = markup(createElement(CeilingSkyPanel, { current: unreported, hourly: [] }));
    expect(sky).toContain('Not reported');
    expect(sky).not.toContain('No ceiling');
    expect(sky).not.toContain('VFR');
    expect(evaluateAdvisories(snapshot({ current: unreported }), DEFAULT_THRESHOLDS.student, now).some((a) => a.id === 'flight-category')).toBe(false);
  });
});

/* A limit edited in Settings is the reader's number, not the source's. Shown
 * under the BSR or the club's sign, it would be a figure nobody published
 * wearing a citation that does not set it. */
describe('a limit edited in Settings is not presented as the published one', () => {
  const windy = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 15, wgst: null });
  const wind = (t: Thresholds) =>
    evaluateAdvisories(snapshot({ current: windy }), t, now, 'kt').find((a) => a.id === 'surface-wind');

  it('says which figure the student flag uses, and what it leaves unchecked below the band', () => {
    const g = wind(withOverrides(DEFAULT_THRESHOLDS.student))?.guidance ?? '';
    expect(g).toContain('On round reserves the maximum is 8.7 kt.');
    expect(g).toContain(
      'The band and flag use 12 kt, the ram-air figure rounded down to whole knots; nothing on this page flags the lower limit for solo students on round reserves. No student rig at LSPC carries a round reserve (LSPC’s rigger coordinator, as confirmed by the maintainer, 2026-10-26; confirmation asked on the citations page), so it binds no student here.',
    );
  });

  it('says the student flag fires at an edited caution, not at a published figure', () => {
    const g = wind(withOverrides(DEFAULT_THRESHOLDS.student, { windCautionKt: 14 }))?.guidance ?? '';
    expect(g).toContain(
      'The band and flag use 14 kt, as edited in Settings, not a published figure; nothing on this page flags the lower limit for solo students on round reserves.',
    );
    expect(g).not.toContain('figure for ram-air canopies');
    // Low enough to flag every whole-knot reading over 10 mph: nothing left
    // unchecked to name.
    const low = wind(withOverrides(DEFAULT_THRESHOLDS.student, { windCautionKt: 9 }))?.guidance ?? '';
    expect(low).toContain('The band and flag use 9 kt, as edited in Settings, not a published figure.');
    expect(low).not.toContain('nothing on this page flags');
    // Nothing unchecked, so no round-reserve fact to give either (the
    // guidance still quotes the BSR's two figures).
    expect(low).not.toContain('binds no student');
    // The source's own figures stay: they are what the link vouches for.
    expect(g).toContain('12.2 kt on ram-air canopies');
  });

  it('does the same for a waiver tier', () => {
    const tier = resolveThresholds('waiver:0-5');
    expect(wind(withOverrides(tier, { windCautionKt: 14 }))?.guidance).toContain('as edited in Settings');
    expect(wind(withOverrides(tier, { windCautionKt: 12 }))?.guidance).toContain('as edited in Settings');
    expect(wind(withOverrides(tier, { windCautionKt: 12 }))?.guidance).toContain('max wind 13 kt');
    expect(wind(withOverrides(tier, { windCautionKt: tier.windCautionKt }))?.guidance).not.toContain('edited');
  });

  it('does not call an edited gust ceiling the waiver ceiling', () => {
    const gusty = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 10, wgst: 20 });
    const gust = (t: Thresholds) =>
      evaluateAdvisories(snapshot({ current: gusty }), t, now, 'kt').find((a) => a.id === 'gust-limit');
    const tier = resolveThresholds('waiver:0-5');
    const plain = gust(withOverrides(tier));
    expect(plain?.value).toContain('waiver ceiling');
    expect(plain?.guidance).not.toContain('edited');
    const edited = gust(withOverrides(tier, { gustCautionKt: 18 }));
    expect(edited?.value).toBe('gusting 20 kt, ceiling 18 kt (edited in Settings)');
    expect(edited?.guidance).toContain("the LSPC waiver's ceiling for this experience tier is 13.9 kt");
  });

  it('says a visibility flag fires at an edited figure', () => {
    // Above the row in use, whichever it is, and below the edited figure.
    const row = VISIBILITY_ROWS[VISIBILITY_ROW].sm;
    const hazy = normalizeMetar({ ...METAR_FIXTURE[0], visib: row + 1 });
    const vis = (t: Thresholds) =>
      evaluateAdvisories(snapshot({ current: hazy }), t, now, 'kt').find((a) => a.id === 'visibility');
    expect(vis(withOverrides(DEFAULT_THRESHOLDS.student))).toBeUndefined();
    expect(vis(withOverrides(DEFAULT_THRESHOLDS.student, { visibilityCautionSm: row + 2 }))?.guidance).toContain(
      `This flag fires below ${row + 2} SM, as edited in Settings, in place of ${IN_PLACE_OF[VISIBILITY_ROW]}.`,
    );
  });

  it('marks an edited figure on the Wind card and names the published ones beside the link', () => {
    const tier = resolveThresholds('waiver:0-5');
    const plain = windPanel(withOverrides(tier), 'Waiver', 'kt', windy);
    expect(plain).not.toContain('edited');
    expect(plain).toContain('Caution and gust ceiling: ');
    const edited = windPanel(withOverrides(tier, { gustCautionKt: 18 }), 'Waiver', 'kt', windy);
    expect(edited).toContain('Gust ceiling 18 kt (edited)');
    expect(edited).not.toContain('Caution ≥ 13 kt (edited)');
    expect(edited.replace(/<!-- -->/g, '')).toContain('Edited in Settings. Published caution 13 kt, gust ceiling 13.9 kt:');
  });

  it('does not call an edited caution a limit in the gust-driven label', () => {
    const gustOnly = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 8, wgst: 11 });
    const value = (t: Thresholds) =>
      evaluateAdvisories(snapshot({ current: gustOnly }), t, now, 'kt').find((a) => a.id === 'surface-wind')?.value;
    expect(value(withOverrides(DEFAULT_THRESHOLDS.student, { windCautionKt: 10 }))).toContain(
      'gust at or above the edited 10 kt caution',
    );
    // On a waiver tier the caution reads the steady wind alone, so 11 kt.
    const steady = normalizeMetar({ ...METAR_FIXTURE[0], wspd: 11, wgst: 13 });
    const waiverValue = evaluateAdvisories(snapshot({ current: steady }), withOverrides(resolveThresholds('waiver:0-5'), { windCautionKt: 10 }), now, 'kt').find(
      (a) => a.id === 'surface-wind',
    )?.value;
    expect(waiverValue).toContain('wind at or above the edited 10 kt caution');
    expect(waiverValue).not.toContain('limit');
  });

  it('says on the advisory list which limits are edited, empty or not', () => {
    const panel = (advisories: ReturnType<typeof evaluateAdvisories>, edited: string[]) =>
      markup(
        createElement(AdvisoryPanel, { advisories, profile: 'Student', hasWindLimit: true, editedLimits: edited }),
      );
    // Caution raised to 20 kt in 15 kt: over the BSR's 12, nothing listed.
    const t = withOverrides(DEFAULT_THRESHOLDS.student, { windCautionKt: 20 });
    const quiet = evaluateAdvisories(snapshot({ current: windy }), t, now, 'kt').filter((a) => a.id === 'surface-wind');
    expect(quiet).toHaveLength(0);
    const empty = panel(quiet, ['Wind: caution']).replace(/<!-- -->/g, '');
    expect(empty).toContain('Edited in Settings:</strong> Wind: caution.');
    expect(empty).toContain('a published limit can be crossed with nothing listed');
    expect(panel(evaluateAdvisories(snapshot(), t, now, 'kt'), ['Wind: caution'])).toContain('Edited in Settings:');
    expect(panel([], [])).not.toContain('Edited in Settings');
  });

  it('shows the published figure beside an edited one in Settings, where the list sends the reader', () => {
    const settings = (t: Thresholds, base: Thresholds) =>
      markup(
        createElement(SettingsPanel, { thresholds: t, base, label: 'x', modified: true, onChange: () => {}, onReset: () => {} }),
      ).replace(/<!-- -->/g, '');
    // Settings is open on Licensed only; there the visibility caution is
    // the one published figure to edit.
    const licensed = DEFAULT_THRESHOLDS.licensed;
    const row = VISIBILITY_ROWS[VISIBILITY_ROW].sm;
    expect(settings(withOverrides(licensed, { visibilityCautionSm: row + 2 }), licensed)).toContain(`· published ${row}`);
    expect(settings(withOverrides(licensed), licensed)).not.toContain(`published ${row}`);
    expect(settings(withOverrides(licensed), licensed)).toContain(
      `14 CFR 105.17’s ${row} SM row${VISIBILITY_ROW === 'both' ? ', the higher of the two the flag holds the reading to' : ''}.`,
    );
  });

  it('treats an override equal to the published value as unedited', () => {
    const t = withOverrides(DEFAULT_THRESHOLDS.student, { windCautionKt: 12 });
    expect(wind(t)?.guidance).toContain('the ram-air figure rounded down to whole knots');
  });
});

describe('isEdited', () => {
  it('counts any change as an edit, even one that flags the same whole-knot readings', () => {
    const tier = resolveThresholds('waiver:0-5');
    // 14 against the posted 15 mph (13.03 kt) flags the same readings, but
    // the card would print 14 under the club's link, which the sign does not say.
    expect(isEdited(withOverrides(tier, { windCautionKt: 14 }), 'windCautionKt')).toBe(true);
    expect(isEdited(withOverrides(tier, { windCautionKt: tier.windCautionKt }), 'windCautionKt')).toBe(false);
  });

  it('ignores a stored value for a limit Settings does not offer on the profile', () => {
    // Licensed has no published wind limit and no Wind caution row; an old
    // stored value must not be reported as an edit the flags fire at.
    const licensed = withOverrides(DEFAULT_THRESHOLDS.licensed, { windCautionKt: 18 });
    expect(isEdited(licensed, 'windCautionKt')).toBe(false);
    expect(editedLimits(licensed)).toEqual([]);
  });

  it('compares visibility too, and finds nothing on a profile with no record of what was published', () => {
    expect(isEdited(withOverrides(DEFAULT_THRESHOLDS.student, { visibilityCautionSm: 3.25 }), 'visibilityCautionSm')).toBe(true);
    expect(isEdited({ ...DEFAULT_THRESHOLDS.student, windCautionKt: 5 }, 'windCautionKt')).toBe(false);
    expect(editedLimits(withOverrides(DEFAULT_THRESHOLDS.student, { windCautionKt: 5, visibilityCautionSm: 4 }))).toEqual([
      'windCautionKt',
      'visibilityCautionSm',
    ]);
  });

  it('records every editable limit as published', () => {
    const t = withOverrides(resolveThresholds('waiver:0-5'));
    expect(Object.keys(t.published ?? {}).sort()).toEqual([...EDITABLE_LIMIT_KEYS].sort());
  });
});


/* Both 105.17 rows are written out (VISIBILITY_ROWS), so answering A8 on
 * #citations is one constant. These hold each row's flag whichever is in use,
 * built as a profile is (withOverrides records the published figure). */
describe('the 105.17 row the visibility flag uses', () => {
  const at = (row: VisibilityRow, edited?: number) =>
    withOverrides(
      { ...DEFAULT_THRESHOLDS.student, visibilityCautionSm: VISIBILITY_ROWS[row].sm, visibilityRow: row },
      edited == null ? {} : { visibilityCautionSm: edited },
    );
  const flag = (visib: number, t: Thresholds) =>
    evaluateAdvisories(snapshot({ current: normalizeMetar({ ...METAR_FIXTURE[0], visib }) }), t, now).find(
      (a) => a.id === 'visibility',
    );

  it('holds the rows to the section: 3 SM below 10,000 ft MSL, 5 SM at or above', () => {
    // Literal, not derived from the constant under test (eCFR, 2026-09-23).
    expect(VISIBILITY_ROWS['below-10000-msl'].sm).toBe(3);
    expect(VISIBILITY_ROWS['at-or-above-10000-msl'].sm).toBe(5);
  });

  it('at the 3 SM row, flags below 3 SM only, names both rows, and says which it uses', () => {
    expect(flag(4, at('below-10000-msl'))).toBeUndefined();
    const v = flag(2, at('below-10000-msl'));
    expect(v?.guidance).toMatch(/3 SM flight visibility below 10,000 ft MSL, and 5 SM at or above it/);
    expect(v?.guidance).toContain(`This flag ${HOLDS['below-10000-msl']}`);
    expect(v?.value).toBe('2 SM at the surface');
  });

  it('at the 5 SM row, flags below 5 SM, says it holds the reading to that row, and where an exit enters it', () => {
    expect(flag(5, at('at-or-above-10000-msl'))).toBeUndefined();
    const v = flag(4, at('at-or-above-10000-msl'));
    expect(v?.guidance).toContain(`This flag ${HOLDS['at-or-above-10000-msl']}`);
    expect(v?.guidance).not.toContain('hop-and-pop');
    expect(v?.value).toBe('4 SM at the surface');
    // 10,000 ft MSL less the DZ's 1,182 ft: derived, not written down.
    expect(v?.guidance).toContain('at or above 8,818 ft AGL is in the 5 SM row');
  });

  it('on both rows, flags below 5 SM, names each row’s jump and the DZ fact, and the value says which rows the reading is under', () => {
    // The maintainer's answer to A8, 2026-10-31: the rows are MSL, a
    // full-altitude exit from this DZ is in the 5 SM row, a hop-and-pop
    // well under it. The value is a comparison of the reading with the two
    // figures, the guidance the standing text.
    expect(flag(5, at('both'))).toBeUndefined();
    const between = flag(4, at('both'));
    // Each minimum by its figure and the exits it is for (the maintainer,
    // 2026-12-04: "improve the 'under both rows' language to be clearer").
    expect(between?.value).toBe('4 SM at the surface, under the 5 SM minimum for exits at or above 8,818 ft AGL');
    expect(between?.guidance).toBe(`${VISIBILITY_RULE} This flag ${HOLDS.both}`);
    expect(HOLDS.both).toContain(HOP_AND_POP_FACT.sentence);
    expect(flag(2, at('both'))?.value).toBe('2 SM at the surface, under the 3 SM minimum for any exit altitude');
    // In the METAR's fractions, not a decimal (fmtVisibilitySm).
    expect(flag(2.5, at('both'))?.value).toBe('2 1/2 SM at the surface, under the 3 SM minimum for any exit altitude');
    // Exactly 3 SM is not under the 3 SM minimum.
    expect(flag(3, at('both'))?.value).toBe('3 SM at the surface, under the 5 SM minimum for exits at or above 8,818 ft AGL');
    // An edited figure names no row and says which rows nothing.
    expect(flag(4, at('both', 7))?.value).toBe('4 SM at the surface');
    expect(visibilityRowsUnder(at('both', 7), 2)).toBeNull();
    // The figure the flag holds the reading to is the higher row's, and the
    // rows' figures are the section's, literally.
    expect(VISIBILITY_ROWS.both.sm).toBe(VISIBILITY_ROWS['at-or-above-10000-msl'].sm);
    expect(VISIBILITY_ROWS.both.sm).toBe(5);
  });

  it('on any row, an edited figure is named in place of the row, with no row claimed', () => {
    for (const row of Object.keys(VISIBILITY_ROWS) as VisibilityRow[]) {
      const sm = VISIBILITY_ROWS[row].sm;
      const g = flag(sm + 1.5, at(row, sm + 2))?.guidance;
      expect(g).toBe(`${VISIBILITY_RULE} This flag fires below ${sm + 2} SM, as edited in Settings, in place of ${IN_PLACE_OF[row]}.`);
      expect(g).not.toContain('holds the surface reading');
      expect(g).not.toContain('hop-and-pop');
    }
  });

  it('prints an edited figure as typed, so it never reads as the row it replaced', () => {
    // Rounded to a tenth, 3.04 read "fires below 3 SM" while a 3 SM report flagged.
    expect(flag(3, at('below-10000-msl', 3.04))?.guidance).toContain(
      'This flag fires below 3.04 SM, as edited in Settings, in place of the 3 SM row it otherwise uses.',
    );
  });

  it('calls a published figure a row only if 105.17 has one at it', () => {
    expect(visibilityGuidance({ visibilityCautionSm: 4 })).toBe(`${VISIBILITY_RULE} This flag fires below 4 SM.`);
    const fourPublished = withOverrides({ ...DEFAULT_THRESHOLDS.licensed, visibilityCautionSm: 4 }, { visibilityCautionSm: 6 });
    expect(visibilityGuidance(fourPublished)).toBe(
      `${VISIBILITY_RULE} This flag fires below 6 SM, as edited in Settings, in place of 4 SM it otherwise uses.`,
    );
  });

  it("stores each row's A8 answers under a key of its own", () => {
    const keys = Object.values(VISIBILITY_ROWS).map((r) => r.answerKey);
    expect(new Set(keys).size).toBe(keys.length);
    // The 3 SM row keeps the id the answers given before there were two rows are under.
    expect(VISIBILITY_ROWS['below-10000-msl'].answerKey).toBe('A8');
    // The both-rows wording asks two things: the reading, and the DZ fact
    // the 3 SM row's jump rests on, so an instructor can answer each.
    expect(VISIBILITY_ROWS.both.asks).toHaveLength(2);
    expect(VISIBILITY_ROWS.both.asks[1]).toContain(HOP_AND_POP_FACT.claim);
  });

  it('uses the row in use in both profiles and on #citations', () => {
    const row = VISIBILITY_ROWS[VISIBILITY_ROW];
    expect(DEFAULT_THRESHOLDS.student.visibilityCautionSm).toBe(row.sm);
    expect(DEFAULT_THRESHOLDS.licensed.visibilityCautionSm).toBe(row.sm);
    const a8 = CHECKLIST.find((e) => e.id === 'A8')!;
    // The flag's words, with the DZ fact's attribution worded for the page
    // that asks the confirmation rather than pointing the reader to it.
    const onPage = visibilityGuidance(DEFAULT_THRESHOLDS.student, { onCitationsPage: true });
    expect(a8.claim).toBe(onPage);
    expect(a8.claim).not.toContain('confirmation asked on the citations page');
    if (VISIBILITY_ROW === 'both') {
      expect(a8.claim).toContain('(the maintainer, 2026-10-31; this page asks for confirmation)');
      expect(onPage).not.toBe(visibilityGuidance(DEFAULT_THRESHOLDS.student));
    }
    expect(a8.value).toBe(
      VISIBILITY_ROW === 'both'
        ? `Flag fires below ${row.sm} SM, and says which rows the reading is under`
        : `Flag fires below ${row.sm} SM`,
    );
    expect(a8.asks).toEqual(row.asks);
    expect(a8.asks.length).toBeGreaterThan(0);
    // The other wordings are reported under their own figures.
    expect(a8.otherWordings?.map((w) => w.answerKey).sort()).toEqual(
      Object.values(VISIBILITY_ROWS).map((r) => r.answerKey).filter((k) => k !== row.answerKey).sort(),
    );
  });
});
