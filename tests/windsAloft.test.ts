import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WindsAloftPanel } from '../src/components/WindsAloftPanel';
import { WINDS_ALOFT_LEVELS_AGL } from '../src/config/site';
import type { WindsAloftLevel } from '../src/domain/types';
import {
  interpAngle,
  interpolateWindsAloft,
  levelDiffs,
  windsAloftTop,
  type RawWindSample,
} from '../src/domain/windsAloft';
import {
  fullProfile,
  REQUESTED_TOP_FT_AGL,
  SHORT_PROFILE_TOP_FT_AGL,
  shortProfile,
} from './support/openMeteoProfiles';

describe('interpAngle', () => {
  it('takes the short arc across north', () => {
    expect(((interpAngle(350, 10, 0.5) % 360) + 360) % 360).toBeCloseTo(0, 5);
  });
  it('interpolates linearly within a quadrant', () => {
    expect(interpAngle(90, 180, 0.5)).toBeCloseTo(135, 5);
  });
});

describe('interpolateWindsAloft', () => {
  const samples: RawWindSample[] = [
    { heightFtMsl: 1200, speedKt: 10, directionDeg: 200 },
    { heightFtMsl: 4200, speedKt: 30, directionDeg: 220 },
  ];

  it('interpolates speed at a midpoint altitude', () => {
    const out = interpolateWindsAloft(samples, 1182, [1518]); // 1182+1518=2700 MSL, midpoint
    expect(out).toHaveLength(1);
    expect(out[0].speedKt).toBe(20);
    expect(out[0].altitudeFtMsl).toBe(2700);
  });

  it('drops altitudes outside the sampled range rather than clamping to it', () => {
    // Both of these used to come back clamped, 10 kt at the ground and 30 kt
    // at 100,000 ft: from samples that say nothing about either height.
    const out = interpolateWindsAloft(samples, 0, [0, 100000]);
    expect(out).toEqual([]);
  });

  /* The NOAA FD bulletin's lowest level is 3,000 ft MSL, about 1,800 ft above
   * this DZ, and it carries no surface level. Clamping filled the Surface and
   * 1,000 ft rows from it: live on 2026-09-22 the card read "Surface E 9 kt"
   * while the KPMV METAR reported NE 3 kt. These assert the rows are absent in
   * exactly that arrangement. */
  describe('a bulletin with no surface level', () => {
    const fd: RawWindSample[] = [
      { heightFtMsl: 3000, speedKt: 9, directionDeg: 90 },
      { heightFtMsl: 6000, speedKt: 4, directionDeg: 328 },
      { heightFtMsl: 9000, speedKt: 10, directionDeg: 284 },
    ];

    it('lists no level below its lowest', () => {
      const out = interpolateWindsAloft(fd, 1182, [0, 1000, 2000, 3000]);
      expect(out.map((l) => l.altitudeFtAgl)).toEqual([2000, 3000]);
    });

    it('does not report the 3,000 ft MSL wind as the surface wind', () => {
      const out = interpolateWindsAloft(fd, 1182, [0]);
      expect(out).toEqual([]);
    });
  });

  /* Open-Meteo's 10 m sample IS the ground wind, so it may fill the short gap
   * down to the published field elevation, the model's surface height and the
   * DZ's field elevation differ by a few tens of feet, which is not a layer of
   * atmosphere. Without this the primary path would lose its Surface row.
   *
   * The surface sample sits ABOVE the field elevation here, which is what puts
   * the target below the lowest sample and so actually reaches the isSurface
   * branch. An earlier version of this test used 1,178 ft against a 1,182 ft
   * field: the target was above the sample, the value came from the
   * interpolation loop, and the test passed identically with the flag deleted;
   * it pinned nothing. The paired case below is what proves the flag is load
   * bearing. */
  const SURFACE_ABOVE_FIELD: RawWindSample[] = [
    { heightFtMsl: 1200, speedKt: 6, directionDeg: 36, isSurface: true },
    { heightFtMsl: 4200, speedKt: 30, directionDeg: 220 },
  ];

  it('fills down to field elevation from a surface sample', () => {
    const out = interpolateWindsAloft(SURFACE_ABOVE_FIELD, 1182, [0]);
    expect(out).toHaveLength(1);
    expect(out[0].speedKt).toBe(6);
    expect(out[0].directionDeg).toBe(36);
  });

  // Review of 2026-12-09, lane 2 finding 1: a pressure level a few feet
  // over the model's ground, under its 10 m wind, made the lowest sample
  // one that is not the surface wind, and the Surface row was dropped.
  it('fills down from the surface sample when a pressure level sits just under it', () => {
    const levelUnder: RawWindSample[] = [{ heightFtMsl: 1190, speedKt: 9, directionDeg: 50 }, ...SURFACE_ABOVE_FIELD];
    const out = interpolateWindsAloft(levelUnder, 1182, [0]);
    expect(out).toHaveLength(1);
    expect(out[0].speedKt).toBe(6);
    expect(out[0].directionDeg).toBe(36);
  });

  it('drops the same row when no sample is the surface wind', () => {
    const notSurface: RawWindSample[] = SURFACE_ABOVE_FIELD.map((s) => ({
      heightFtMsl: s.heightFtMsl,
      speedKt: s.speedKt,
      directionDeg: s.directionDeg,
    }));
    expect(interpolateWindsAloft(notSurface, 1182, [0])).toEqual([]);
  });

  /* A target sitting exactly ON a sample is a value the source states, so it is
   * kept at both ends. The bottom test was `<=` and dropped it there while the
   * top kept it: at a field elevation on the whole-thousand grid that quietly
   * deleted the bulletin's own lowest row. */
  it('keeps a target that lands exactly on the lowest or highest sample', () => {
    const fd: RawWindSample[] = [
      { heightFtMsl: 3000, speedKt: 9, directionDeg: 90 },
      { heightFtMsl: 6000, speedKt: 4, directionDeg: 328 },
    ];
    const out = interpolateWindsAloft(fd, 1000, [2000, 5000]);
    expect(out.map((l) => l.altitudeFtAgl)).toEqual([2000, 5000]);
    expect(out[0].speedKt).toBe(9); // the 3,000 ft MSL row, verbatim
    expect(out[1].speedKt).toBe(4); // the 6,000 ft MSL row, verbatim
  });

  it('returns nothing when there are no samples', () => {
    expect(interpolateWindsAloft([], 1182, [3000])).toEqual([]);
  });

  it('interpolates temperature when present and is null when absent', () => {
    const withTemp: RawWindSample[] = [
      { heightFtMsl: 1200, speedKt: 10, directionDeg: 200, tempC: 20 },
      { heightFtMsl: 4200, speedKt: 30, directionDeg: 220, tempC: 0 },
    ];
    const out = interpolateWindsAloft(withTemp, 1182, [1518]); // midpoint
    expect(out[0].tempC).toBe(10);

    const noTemp = interpolateWindsAloft(samples, 1182, [1518]);
    expect(noTemp[0].tempC).toBeNull();
  });
});

/**
 * The collapsed winds table keeps a fixed set of key altitudes, chosen for the
 * usual profile whose lowest row is the surface. A profile that starts at
 * 2,000 ft AGL (the NOAA FD bulletin's did, while the app read it, to
 * 2026-11-23; an hour whose low samples came back null would) is not in that
 * set, so the collapsed view opened at 3,000 ft and hid the lowest wind
 * there was. A reader would read 3,000 ft as the floor.
 */
describe('the collapsed winds table never hides the lowest available level', () => {
  const rows = (levels: WindsAloftLevel[], source: 'open-meteo'): string[] => {
    const html = renderToStaticMarkup(
      createElement(WindsAloftPanel, {
        levels,
        source,
        validity: { validMs: Date.parse('2026-09-22T04:00:00Z') },
        unit: 'kt',
        onUnitChange: () => {},
      } as never),
    );
    return [...html.matchAll(/>([\d,]+ ft|Surface)</g)].map((m) => m[1]);
  };
  const level = (agl: number): WindsAloftLevel => ({
    altitudeFtAgl: agl,
    altitudeFtMsl: 1182 + agl,
    directionDeg: 270,
    speedKt: 10,
    tempC: 0,
  });

  it('shows the 2,000 ft row where it is the lowest', () => {
    const high = [2000, 3000, 4000, 5000, 7000, 10000, 13000].map(level);
    expect(rows(high, 'open-meteo')).toContain('2,000 ft');
  });

  it('still collapses the primary path to the key altitudes', () => {
    const om = Array.from({ length: 14 }, (_, i) => level(i * 1000));
    const shown = rows(om, 'open-meteo');
    expect(shown).toContain('Surface');
    expect(shown).not.toContain('2,000 ft'); // not a key altitude, and not lowest
  });
});

/**
 * `interpolateWindsAloft` drops the rows above the highest sample, which is
 * right, but a dropped row is invisible. With the levels above 700 hPa
 * missing the profile ends at 9,000 ft AGL while the app asked for 13,000; the
 * report has to say where it stops so the missing rows read as a hole in the
 * data and not a display choice.
 */
describe('the 500 ft row', () => {
  // The landing pattern's altitude. It is asked for as a target like every
  // other row and interpolated between the samples that bracket it, the
  // surface sample and the 950 hPa level in the fixture, so it carries a
  // wind of its own rather than a copy of the surface or 1,000 ft row.
  it('is requested, and sits between its neighbours', () => {
    expect(WINDS_ALOFT_LEVELS_AGL).toContain(500);
    const levels = fullProfile();
    const at = (ft: number) => levels.find((l) => l.altitudeFtAgl === ft);
    const row = at(500);
    expect(row).toBeDefined();
    const lo = at(0)!;
    const hi = at(1000)!;
    expect(row!.speedKt).toBeGreaterThanOrEqual(Math.min(lo.speedKt, hi.speedKt));
    expect(row!.speedKt).toBeLessThanOrEqual(Math.max(lo.speedKt, hi.speedKt));
    expect(row!.speedKt).not.toBe(lo.speedKt);
  });
});

describe('windsAloftTop says where the profile ends against what was asked for', () => {
  it('reports a complete profile as reaching the requested top', () => {
    const top = windsAloftTop(fullProfile(), WINDS_ALOFT_LEVELS_AGL);
    expect(top.highestFtAgl).toBe(REQUESTED_TOP_FT_AGL);
    expect(top.requestedFtAgl).toBe(REQUESTED_TOP_FT_AGL);
    expect(top.stopsShort).toBe(false);
  });

  it('reports the 700 hPa top when the levels above 700 hPa are missing', () => {
    const levels = shortProfile();
    // The fixture arrangement the test is about: rows above 9,000 ft are gone.
    expect(Math.max(...levels.map((l) => l.altitudeFtAgl))).toBe(SHORT_PROFILE_TOP_FT_AGL);
    const top = windsAloftTop(levels, WINDS_ALOFT_LEVELS_AGL);
    expect(top.highestFtAgl).toBe(SHORT_PROFILE_TOP_FT_AGL);
    expect(top.requestedFtAgl).toBe(REQUESTED_TOP_FT_AGL);
    expect(top.stopsShort).toBe(true);
  });

  it('does not claim a truncated profile when there are no levels at all', () => {
    const top = windsAloftTop([], WINDS_ALOFT_LEVELS_AGL);
    expect(top.highestFtAgl).toBeNull();
    expect(top.stopsShort).toBe(false);
  });
});

/**
 * Every "up to" on the card is derived from the profile's real top. The toggle
 * and the collapsed note used to hard-code the configured 13k, so a profile
 * that ended at 9,000 ft was still offered as running to 13k, and nothing said
 * the rows above 9,000 ft were absent rather than folded.
 */
describe('the winds table says where its rows stop', () => {
  const markup = (levels: WindsAloftLevel[]): string =>
    renderToStaticMarkup(
      createElement(WindsAloftPanel, {
        levels,
        source: 'open-meteo',
        validity: { validMs: Date.parse('2026-09-22T04:00:00Z') },
        unit: 'kt',
        onUnitChange: () => {},
      } as never),
    );
  const short = SHORT_PROFILE_TOP_FT_AGL.toLocaleString();
  const requested = REQUESTED_TOP_FT_AGL.toLocaleString();

  describe('with the levels above 700 hPa missing', () => {
    const html = markup(shortProfile());

    it('states, in words, the altitude above which the report has no wind', () => {
      expect(html).toContain(
        `This report has no wind above ${short} ft AGL, so the rows above it are not shown. ` +
          `The table normally runs to ${requested} ft.`,
      );
    });

    it('offers the expand toggle only up to the altitude the data reaches', () => {
      expect(html).toContain(`Show more altitudes (more increments, up to ${short} ft)`);
      expect(html).not.toContain(`up to ${requested} ft`);
      expect(html).not.toContain('13k');
    });

    it('describes the collapsed view by the rows it actually holds', () => {
      // The key set's 10,000 ft row is gone with the profile, so the collapsed
      // view ends at 7,000 ft and must not call that LSPC's usual max.
      expect(html).toContain(
        `Showing key altitudes to 7,000 ft. Expand for every level up to ${short} ft.`,
      );
      expect(html).not.toContain('usual max');
    });
  });

  describe('with a complete profile', () => {
    const html = markup(fullProfile());

    it('says nothing about missing rows', () => {
      expect(html).not.toContain('no wind above');
      expect(html).not.toContain('rows above it');
    });

    it('offers the toggle up to the configured top', () => {
      expect(html).toContain(`Show more altitudes (more increments, up to ${requested} ft)`);
      expect(html).toContain(
        `Showing key altitudes to 10,000 ft (LSPC’s usual max). Expand for every level up to ${requested} ft.`,
      );
    });
  });
});

/* The two tools' Surface rows are different heights: this card's is the
 * model's 10 m wind, Mark Schulze's a line through the pressure levels read at
 * 0 ft (docs/markschulze-altitude-reference.md). Readers see his run higher
 * and need the reason on the card: what each row is shows always, the why in
 * the method page. */
describe('the note on why the Surface row differs from Schulze’s', () => {
  const level = (agl: number): WindsAloftLevel => ({
    altitudeFtAgl: agl,
    altitudeFtMsl: 1182 + agl,
    directionDeg: 270,
    speedKt: 10,
    tempC: 0,
  });
  const markup = (source: 'open-meteo' | undefined, levels: WindsAloftLevel[]): string =>
    renderToStaticMarkup(
      createElement(WindsAloftPanel, {
        levels,
        source,
        validity: { validMs: Date.parse('2026-09-22T04:00:00Z') },
        unit: 'kt',
        onUnitChange: () => {},
      } as never),
    );

  it('says what each Surface row is on the Open-Meteo path', () => {
    const html = markup('open-meteo', Array.from({ length: 14 }, (_, i) => level(i * 1000)));
    expect(html).toContain('The Surface row is the model\u2019s 10\u00a0m wind');
    // The why of the two Surface rows is the method page since 2026-11-22.
    expect(html).toContain('href="#winds-method"');
    // Words, not a verdict or a figure in a colour.
    expect(html).not.toMatch(/class="[^"]*(caution|watch|warn)/);
  });

  it('is absent when no winds source has loaded, beside "No winds-aloft data"', () => {
    const html = markup(undefined, []);
    expect(html).toContain('No winds-aloft data');
    expect(html).not.toContain('Mark Schulze\u2019s <strong>Surface</strong> row');
  });
});

/* The comparison logs the hour's table from a second Open-Meteo model
 * against the app's default (scripts/schulzeCompare.live.ts, from
 * 2026-11-24). The differences are what the log is, so the arithmetic is
 * held here, off the network. */
describe('levelDiffs: one winds table minus another', () => {
  const at = (agl: number, directionDeg: number, speedKt: number, tempC: number | null): WindsAloftLevel => ({
    altitudeFtAgl: agl,
    altitudeFtMsl: 1182 + agl,
    directionDeg,
    speedKt,
    tempC,
  });

  it('subtracts the base, row by row', () => {
    expect(levelDiffs([at(3000, 250, 22, -3.4)], [at(3000, 240, 25, -4)])).toEqual([
      { ft: 3000, dDir: 10, dSpd: -3, dT: 0.6 },
    ]);
  });

  it('takes the direction the short way round north', () => {
    // 350 against 010 is 20 degrees to the left, not 340 to the right.
    expect(levelDiffs([at(1000, 350, 10, 0)], [at(1000, 10, 10, 0)])[0].dDir).toBe(-20);
    expect(levelDiffs([at(1000, 10, 10, 0)], [at(1000, 350, 10, 0)])[0].dDir).toBe(20);
  });

  it('leaves out an altitude only one table reaches, rather than counting it', () => {
    const rows = levelDiffs([at(0, 180, 5, 10), at(500, 190, 8, 9)], [at(500, 200, 8, 9), at(1000, 210, 12, 8)]);
    expect(rows.map((r) => r.ft)).toEqual([500]);
  });

  it('has no temperature difference where either table has none', () => {
    expect(levelDiffs([at(2000, 200, 10, null)], [at(2000, 200, 10, 5)])[0].dT).toBeNull();
    expect(levelDiffs([at(2000, 200, 10, 5)], [at(2000, 200, 10, null)])[0].dT).toBeNull();
  });
});
