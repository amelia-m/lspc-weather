/**
 * The hourly chart's second panel: the NWS forecast's ceiling and its own
 * weather words, with one line drawn from the reader's exit altitude and
 * 14 CFR 105.17 (the maintainer, 2026-12-11, option A of two: a panel of
 * its own under the wind plot, "y" to a line at exit altitude plus 105.17's
 * distance below cloud, and the opening-altitude line dropped).
 *
 * Pure: hours and figures in, figures out.
 */

/** 105.17's rows change at 10,000 ft MSL: under it a parachute operation
 *  keeps 500 ft below cloud, at or above it 1,000 ft (Class E, and Class G
 *  above 1,200 ft AGL; read at the eCFR 2026-11-03, `CITATIONS.far10517`).
 *  An exit is always above 1,200 ft AGL here (the Drift card offers 3,000 ft
 *  and up), so the Class G row at or below 1,200 ft, "clear of clouds" by
 *  day, never applies. */
export const ROW_CHANGE_FT_MSL = 10_000;
export const BELOW_CLOUD_LOW_ROW_FT = 500;
export const BELOW_CLOUD_HIGH_ROW_FT = 1_000;

/** 105.17's distance below cloud for an exit at this height over this field. */
export function clearanceBelowCloudFt(exitFtAgl: number, fieldFtMsl: number): number {
  return exitFtAgl + fieldFtMsl >= ROW_CHANGE_FT_MSL ? BELOW_CLOUD_HIGH_ROW_FT : BELOW_CLOUD_LOW_ROW_FT;
}

/** The lowest cloud base that keeps 105.17's distance below cloud at the exit:
 *  arithmetic on the reader's exit and the rule's figure. It settles none of
 *  the rule's other parts (above and beside cloud, flight visibility, a gap
 *  in a broken layer), which the chart's key says. */
export function exitCloudLineFtAgl(exitFtAgl: number, fieldFtMsl: number): number {
  return exitFtAgl + clearanceBelowCloudFt(exitFtAgl, fieldFtMsl);
}

/** The panel's top, ft AGL: 12,000 ft (the Ceiling & sky card's top), or
 *  higher in steps of 2,000 ft so the exit line stays 1,000 ft or more under
 *  the top edge, where a ceiling above the axis is marked. */
export function skyAxisTopFt(lineFtAgl: number | null): number {
  if (lineFtAgl == null) return 12_000;
  return Math.max(12_000, Math.ceil((lineFtAgl + 1_000) / 2_000) * 2_000);
}

/** One entry of the gridpoint's `weather` property, as api.weather.gov serves
 *  it (read for the DZ's gridpoint 2026-12-11: `coverage`, `weather`,
 *  `intensity`, all null on a dry week). */
export interface RawWeatherValue {
  coverage?: string | null;
  weather?: string | null;
  intensity?: string | null;
}

/** NWS's own words for an hour's weather, "chance light rain showers", or
 *  null when it forecasts none. Its codes are snake case words, printed as
 *  words and in its order; nothing is added, ranked, or dropped, so the
 *  label is the forecast's and not a judgement of the app's. */
export function weatherLabel(values: readonly RawWeatherValue[] | null | undefined): string | null {
  const words = (s: string | null | undefined): string => (s ?? '').replace(/_/g, ' ').trim();
  const parts = (values ?? [])
    .filter((v) => words(v.weather) !== '')
    .map((v) => [words(v.coverage), words(v.intensity), words(v.weather)].filter((w) => w !== '').join(' '));
  return parts.length > 0 ? parts.join(', ') : null;
}

/** Runs of hours with the same weather words, by index, for one mark each. */
export function weatherSpans(labels: readonly (string | null | undefined)[]): { first: number; last: number; label: string }[] {
  const out: { first: number; last: number; label: string }[] = [];
  labels.forEach((label, i) => {
    if (label == null) return;
    const prev = out[out.length - 1];
    if (prev && prev.label === label && prev.last === i - 1) prev.last = i;
    else out.push({ first: i, last: i, label });
  });
  return out;
}
