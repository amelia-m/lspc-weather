import type { WindsAloftLevel } from './types';
import { mpsToKt } from './units';

/** A wind sample at a known height MSL, as returned by Open-Meteo. */
export interface RawWindSample {
  heightFtMsl: number;
  speedKt: number;
  directionDeg: number;
  tempC?: number | null;
  /**
   * True only when this sample *is* the surface wind, Open-Meteo's 10 m level.
   *
   * It licenses filling downward from this sample to the field elevation: a
   * 10 m wind is the ground wind, so the few tens of feet between the model's
   * own surface height and the DZ's published field elevation are a datum
   * mismatch, not a layer of atmosphere. A level aloft licenses nothing below
   * itself: see `sampleAt`.
   *
   * `sampleAt` consults it only on the LOWEST sample. Since `normalizeOpenMeteo`
   * drops pressure levels below the model's terrain, the 10 m sample is
   * normally the lowest sample (a level a few feet over the ground can sit
   * under it, and the fill-down reads the flag wherever the sample is in
   * the profile), but the flag only does anything when the requested
   * altitude falls beneath it, i.e. when the DZ's published field elevation is
   * below the model's surface height plus 10 m. Whether it is depends on a DEM
   * lookup. At the point used until 2026-10-08 the model surface was 1,145 ft
   * against the field's 1,182, so the 10 m sample stood at 1,178 ft, under
   * the field, and the Surface row came from the interpolation loop. At the
   * landing area by the pea gravel, SITE.dz since, it is 1,165 ft: the 10 m
   * sample stands at about 1,198 ft, above the field, and the Surface row is
   * the 10 m wind through this flag (checked live that day). A DEM refresh
   * could move it either way, and without the flag that case would drop the
   * Surface row entirely.
   */
  isSurface?: boolean;
  /** Set on Open-Meteo's fixed-height winds (80, 120, and 180 m above its
   *  ground, OPEN_METEO_HEIGHT_LEVELS_M), so a consumer that wants pressure
   *  levels only (the Schulze comparison's raw-profile check) can leave them
   *  out. The interpolation treats every sample alike. */
  fixedHeightM?: number;
}

/**
 * Interpolate wind to the requested AGL jump altitudes.
 *
 * Open-Meteo gives wind at fixed heights (e.g. 10 m, 80 m, 120 m, 180 m) and
 * at pressure levels (e.g. 850/700 hPa with geopotential height). We convert
 * those to a set of MSL samples, then linearly interpolate speed and direction
 * to each desired altitude. Direction is interpolated on the shortest angular
 * arc so 350°→010° crosses through north, not the long way around.
 */
export function interpolateWindsAloft(
  samples: RawWindSample[],
  fieldElevationFt: number,
  targetAltitudesFtAgl: readonly number[],
): WindsAloftLevel[] {
  const sorted = [...samples].sort((a, b) => a.heightFtMsl - b.heightFtMsl);
  if (sorted.length === 0) return [];

  const out: WindsAloftLevel[] = [];
  for (const agl of targetAltitudesFtAgl) {
    const msl = fieldElevationFt + agl;
    const s = sampleAt(sorted, msl);
    // No sample covers this altitude, so there is no wind to report for it.
    // The level is dropped rather than filled from the nearest one: see
    // `sampleAt` for why a clamped value would be an assertion the source
    // never made.
    if (s === null) continue;
    out.push({
      altitudeFtAgl: agl,
      altitudeFtMsl: Math.round(msl),
      speedKt: Math.round(s.speedKt),
      directionDeg: Math.round(((s.directionDeg % 360) + 360) % 360),
      // A tenth, not whole degrees: the card converts to °F when asked, and
      // converting an already-rounded °C could put it a degree off.
      tempC: s.tempC != null ? Math.round(s.tempC * 10) / 10 : null,
    });
  }
  return out;
}

/** Where a winds-aloft profile stops at the top, against what was asked for. */
export interface WindsAloftTop {
  /** Highest altitude AGL the profile reached; null when it has no levels. */
  highestFtAgl: number | null;
  /** Highest altitude AGL that was asked for; null when nothing was. */
  requestedFtAgl: number | null;
  /**
   * True when the profile stops below the highest requested altitude, the
   * rows above `highestFtAgl` were dropped by `interpolateWindsAloft` because
   * no sample covered them, not merely hidden by a collapsed view.
   */
  stopsShort: boolean;
}

/**
 * Report the top of a profile so the card can say where its rows end.
 *
 * `interpolateWindsAloft` drops every target above the highest sample, which
 * is the honest thing to do with a wind nobody forecast, but a dropped row
 * is invisible. If Open-Meteo served nulls above 700 hPa, the table would
 * end at 9,000 ft while the card's own text still offered every level "up to
 * 13k", and a reader would take the missing rows for a display choice rather
 * than a hole in the report. The bottom of the profile has its counterpart
 * (the drift card's note about the lowest level); this gives the top one.
 *
 * The comparison is against the altitudes that were ASKED for, not a fixed
 * ceiling, so the card and the config cannot drift apart. Levels are
 * contiguous from the lowest covered target to the highest, `sampleAt` only
 * returns null outside the sampled range, so "no wind above the highest
 * level" describes the rows exactly.
 */
export function windsAloftTop(
  levels: readonly WindsAloftLevel[],
  targetAltitudesFtAgl: readonly number[],
): WindsAloftTop {
  const highestFtAgl = levels.length > 0 ? Math.max(...levels.map((l) => l.altitudeFtAgl)) : null;
  const requestedFtAgl = targetAltitudesFtAgl.length > 0 ? Math.max(...targetAltitudesFtAgl) : null;
  return {
    highestFtAgl,
    requestedFtAgl,
    // With no levels at all there is no "highest" for rows to sit above, and
    // the card already says there is no data; that is a different message.
    stopsShort: highestFtAgl != null && requestedFtAgl != null && highestFtAgl < requestedFtAgl,
  };
}

interface Sampled {
  speedKt: number;
  directionDeg: number;
  tempC: number | null;
}

/**
 * Sample the profile at one MSL height, or null where no sample covers it.
 *
 * Outside the sampled range the honest answer is "this source does not say".
 * Returning the nearest sample instead used to put the NOAA FD bulletin's
 * lowest level: 3,000 ft MSL, about 1,800 ft above the DZ, in the Surface
 * and 1,000 ft rows of the winds-aloft table. On a night with an inversion
 * that read "Surface E 9 kt" against a METAR reporting NE 3 kt: a wind from
 * most of a freefall away, printed where a jumper reads ground wind, with
 * nothing on the card to say it was extrapolated. The card has always said
 * that row is omitted on the FD path; this is what omits it.
 *
 * The one extrapolation that is sound runs downward from a sample that is
 * itself the surface wind (`isSurface`): Open-Meteo's 10 m level: because
 * the gap it spans is the mismatch between the model's surface height and the
 * DZ's published field elevation, not a layer of atmosphere.
 */
function sampleAt(sorted: RawWindSample[], msl: number): Sampled | null {
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  // Strictly below / above, so a target sitting exactly ON the lowest or
  // highest sample is a value the source states verbatim and is kept. The
  // bottom test used to be `<=`, which dropped that row at the bottom while the
  // top kept it: a wind the bulletin prints, discarded for being on the edge.
  // Equality at the bottom falls through to the interpolation loop (t = 0);
  // with a single sample first === last and the top test returns it.
  if (msl < first.heightFtMsl) {
    // The surface sample fills down, whether or not it is the lowest: a
    // pressure level can sit a few feet above the model's ground and under
    // its 10 m wind (975 hPa a few feet over the ground here), and taking
    // only the lowest sample's flag dropped the Surface row on those hours
    // (review of 2026-12-09, lane 2 finding 1). The target is then within
    // 33 ft of the ground under both samples, so the 10 m wind is the one
    // that stands for it.
    const surface = sorted.find((s) => s.isSurface);
    return surface ? { speedKt: surface.speedKt, directionDeg: surface.directionDeg, tempC: surface.tempC ?? null } : null;
  }
  if (msl >= last.heightFtMsl)
    return msl === last.heightFtMsl
      ? { speedKt: last.speedKt, directionDeg: last.directionDeg, tempC: last.tempC ?? null }
      : null;

  for (let i = 0; i < sorted.length - 1; i++) {
    const lo = sorted[i];
    const hi = sorted[i + 1];
    if (msl >= lo.heightFtMsl && msl <= hi.heightFtMsl) {
      const span = hi.heightFtMsl - lo.heightFtMsl;
      const t = span === 0 ? 0 : (msl - lo.heightFtMsl) / span;
      const tempC =
        lo.tempC != null && hi.tempC != null ? lo.tempC + t * (hi.tempC - lo.tempC) : null;
      return {
        speedKt: lo.speedKt + t * (hi.speedKt - lo.speedKt),
        directionDeg: interpAngle(lo.directionDeg, hi.directionDeg, t),
        tempC,
      };
    }
  }
  return null;
}

/** Interpolate between two headings along the shortest arc. */
export function interpAngle(a: number, b: number, t: number): number {
  const diff = ((b - a + 540) % 360) - 180; // shortest signed delta in [-180,180)
  return a + diff * t;
}

/** Convert an Open-Meteo m/s wind speed to knots for a sample. */
export const windSampleFromMps = (
  heightFtMsl: number,
  speedMps: number,
  directionDeg: number,
): RawWindSample => ({
  heightFtMsl,
  speedKt: mpsToKt(speedMps),
  directionDeg,
});

/** The ground a table counts its altitudes from, ft MSL: its 0 ft row's
 *  MSL altitude. Null where the table has no 0 ft row. */
export function tableGroundFtMsl(levels: readonly WindsAloftLevel[]): number | null {
  return levels.find((l) => l.altitudeFtAgl === 0)?.altitudeFtMsl ?? null;
}

/**
 * The winds-aloft table as Mark Schulze's Winds Aloft builds it, for the
 * card's "as Schulze's tool" view and the comparison with it.
 *
 * His rows are measured from the model's ground (`groundFtMsl`, Open-Meteo's
 * `elevation`), not the field's published elevation, and are straight lines
 * through his pressure levels: each row between the level just below and the
 * level just above it. His Surface row (0 ft) is the same line read at the
 * ground, through a level below the ground where there is one; where there is
 * none, through the two lowest levels extended down. The levels and the
 * ground were read from his API's output; the Surface-row rule is INFERRED
 * from it (his server code is not readable) and matched his ground value in
 * 72 of 72 hours at four sites, direction to the degree and speed within a
 * knot (docs/markschulze-altitude-reference.md). A different formula could
 * fit as well; the comparison logs would show it. Only the ground row is extended;
 * any other row outside his levels is left out, as interpolateWindsAloft does.
 */
export function interpolateAsSchulze(
  levels: RawWindSample[],
  groundFtMsl: number,
  targetAltitudesFtAgl: readonly number[],
): WindsAloftLevel[] {
  const sorted = [...levels].sort((a, b) => a.heightFtMsl - b.heightFtMsl);
  if (sorted.length < 2) return [];
  const out: WindsAloftLevel[] = [];
  for (const agl of targetAltitudesFtAgl) {
    const msl = groundFtMsl + agl;
    const above = sorted.findIndex((s) => s.heightFtMsl >= msl);
    if (above === -1) continue;
    if (above === 0 && msl < sorted[0].heightFtMsl && agl !== 0) continue;
    const [lo, hi] = above === 0 ? [sorted[0], sorted[1]] : [sorted[above - 1], sorted[above]];
    const span = hi.heightFtMsl - lo.heightFtMsl;
    const t = span === 0 ? 0 : (msl - lo.heightFtMsl) / span;
    const tempC = lo.tempC != null && hi.tempC != null ? lo.tempC + t * (hi.tempC - lo.tempC) : null;
    out.push({
      altitudeFtAgl: agl,
      altitudeFtMsl: Math.round(msl),
      speedKt: Math.round(Math.max(0, lo.speedKt + t * (hi.speedKt - lo.speedKt))),
      directionDeg: Math.round(((interpAngle(lo.directionDeg, hi.directionDeg, t) % 360) + 360) % 360),
      tempC: tempC != null ? Math.round(tempC * 10) / 10 : null,
    });
  }
  return out;
}

/** One altitude of one winds table against the same altitude of another. */
export interface LevelDiff {
  ft: number;
  /** Direction difference the short way round, degrees, -180 to 180. */
  dDir: number;
  dSpd: number;
  /** null when either table has no temperature there. */
  dT: number | null;
}

/**
 * One winds table minus another, altitude by altitude: `levels` minus
 * `base`, at the altitudes both have. For the comparison's log
 * (scripts/schulzeCompare.live.ts), where the same hour is built from two
 * Open-Meteo models and the question is how far the tables on screen would
 * move if the model changed. An altitude only one table reaches is left out,
 * not counted as a difference: a model that serves fewer levels shows as
 * fewer rows. Direction goes the short way round, so 350 against 010 is -20,
 * not 340. Speeds are as the tables hold them; temperature to a tenth, the
 * tables' precision.
 */
export function levelDiffs(levels: readonly WindsAloftLevel[], base: readonly WindsAloftLevel[]): LevelDiff[] {
  const byAlt = new Map(base.map((l) => [l.altitudeFtAgl, l]));
  const out: LevelDiff[] = [];
  for (const l of levels) {
    const b = byAlt.get(l.altitudeFtAgl);
    if (!b) continue;
    out.push({
      ft: l.altitudeFtAgl,
      dDir: ((l.directionDeg - b.directionDeg + 540) % 360) - 180,
      dSpd: l.speedKt - b.speedKt,
      dT: l.tempC != null && b.tempC != null ? Math.round((l.tempC - b.tempC) * 10) / 10 : null,
    });
  }
  return out;
}
