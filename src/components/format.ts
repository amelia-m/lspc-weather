import { agoText } from '../domain/reportAge';
import { SITE } from '../config/site';
import type { CurrentConditions } from '../domain/types';
import { compass, fmtSpeed, toSpeed, type SpeedUnit } from '../domain/units';
import { shortHour } from '../domain/localClock';
import { round } from '../domain/units';

/** "10pm": the hour alone, as the hourly chart's axis and the precip
 *  card's blocks print it, where "10:00 PM" would wrap on a phone. */
export const fmtShortHour = (ms: number): string => shortHour(ms, SITE.timeZone);

/** A report's surface wind in words, one wording for every card that prints
 *  it as a phrase (Current conditions; the Winds aloft card's row takes the
 *  same words by the cell, `windCells` below): "SSW (200°) 12 kt, gusting 22 kt",
 *  "Calm", "— (not reported)". A direction of null is "variable" only when
 *  the report says VRB; a direction the feed dropped (IEM's drct missing,
 *  NWS's failing QC) is "direction not reported", since a one-word label
 *  asserts as much as a sentence and the report did not say variable. */
export function describeWind(c: CurrentConditions, unit: SpeedUnit): string {
  const { directionDeg, speedKt, gustKt } = c.wind;
  if (speedKt == null && gustKt == null) return '— (not reported)';
  if (speedKt === 0) return 'Calm';
  const dir =
    directionDeg != null
      ? `${compass(directionDeg)} (${directionDeg}°)`
      : /\bVRB\d/.test(c.raw)
        ? 'variable'
        : 'direction not reported';
  const g = gustKt != null ? `, gusting ${fmtSpeed(gustKt, unit)}` : '';
  // A gust with no steady speed: a decoded record whose speed failed the
  // feed's check (the text always carries the speed with a gust). The gust
  // is still a reading, and the flag reads it, so it is said here too.
  if (speedKt == null) return `${dir}, wind not reported${g}`;
  return `${dir} ${fmtSpeed(speedKt, unit)}${g}`;
}

/** The same report's wind as the cells of a winds table row (the Winds
 *  aloft card's observed row, since 2026-12-02): the direction's words in
 *  the Wind column (the compass point alone since 2026-12-04, its degrees
 *  being `fromDeg`, which the card prints in a column of their own), the
 *  steady speed in Speed with the gust apart, and the bearing an arrow can
 *  be drawn from, null where the report gives none. The words are
 *  `describeWind`'s, for the same reasons; a missing figure is said in
 *  words, since a dash in a marked row read as a figure.
 *
 *  A speed is its figure and its unit apart (the figure rounded as
 *  `fmtSpeed` rounds it), so the card can set the speed's and the gust's
 *  figures to one width and their units under each other (the maintainer,
 *  2026-12-02).
 *
 *  `noGust` is a wind reported without a gust, which the card states as
 *  "no gust reported", the Wind card's words. Not "no gusts": a
 *  station reports a gust only when the wind varied by 10 knots or more
 *  between peaks and lulls (HourlyKey.tsx cites the NWS glossary), so a
 *  report with no gust is not a steady wind. */
export interface SpeedParts {
  value: string;
  unit: SpeedUnit;
}
const speedParts = (kt: number, unit: SpeedUnit): SpeedParts => ({ value: String(round(toSpeed(kt, unit), 0)), unit });

export function windCells(
  c: CurrentConditions,
  unit: SpeedUnit,
): { wind: string; speed: SpeedParts | null; gust: SpeedParts | null; noGust: boolean; fromDeg: number | null } {
  const { directionDeg, speedKt, gustKt } = c.wind;
  if (speedKt == null && gustKt == null) return { wind: 'Not reported', speed: null, gust: null, noGust: false, fromDeg: null };
  if (speedKt === 0) return { wind: 'Calm', speed: speedParts(0, unit), gust: null, noGust: false, fromDeg: null };
  const wind =
    directionDeg != null
      ? compass(directionDeg)
      : /\bVRB\d/.test(c.raw)
        ? 'Variable'
        : 'Direction not reported';
  return {
    wind,
    // Null with a gust and no steady speed (describeWind has why): the
    // gust is kept, the speed's cell says it is not reported.
    speed: speedKt == null ? null : speedParts(speedKt, unit),
    gust: gustKt != null ? speedParts(gustKt, unit) : null,
    // A wind with no gust group: said, so the row does not leave a reader
    // to wonder whether the gust was left off (the maintainer, 2026-12-02).
    // Not for a calm or a wind not reported, which have said it already.
    noGust: gustKt == null,
    fromDeg: directionDeg,
  };
}

/** "Fri": the weekday alone, at the drop zone, for the hourly chart's axis
 *  when it spans days. */
export const fmtWeekday = (ms: number): string =>
  new Date(ms).toLocaleDateString('en-US', { weekday: 'short', timeZone: SITE.timeZone });

const LOCAL_DATE = new Intl.DateTimeFormat('en-CA', { timeZone: SITE.timeZone });

/** The calendar date at the drop zone, "2026-10-09", to group hours by day.
 *  One formatter for every call: the chart asks once per point. */
export const localDateKey = (ms: number): string => LOCAL_DATE.format(ms);

export const fmtTime = (ms: number): string =>
  new Date(ms).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: SITE.timeZone,
  });

export const fmtClock = (ms: number): string =>
  new Date(ms).toLocaleString('en-US', {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: SITE.timeZone,
  });

/** "Sun, Oct 11, 11:00 AM": the date as well, for a time that can be days
 *  back, where a weekday alone could name the wrong week. */
export const fmtDateClock = (ms: number): string =>
  new Date(ms).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: SITE.timeZone,
  });

/** How long ago, to now, in the words every age on the page uses
 *  (`agoText`): "12 min ago", "1 h 40 min ago". Until 2026-11-24 this
 *  rounded to whole hours as "2 hr ago", which would have sat beside a
 *  report's "1 h 45 min ago" on the same Data health row. */
export const fmtAgo = (ms: number | null): string => (ms == null ? '\u2014' : agoText(ms, Date.now()));

/** An error message for a one-line status: each URL cut to its host. The
 *  fetch errors quote the whole request URL, and Open-Meteo's runs to a
 *  thousand characters, which filled a phone screen on Data health. The
 *  host says which service failed; the full text stays in the source log
 *  and the row's tooltip. */
export const shortError = (msg: string): string => msg.replace(/https?:\/\/([^/\s?#]+)[^\s;)]*/g, '$1');

/** UTC "1800Z". Mark Schulze's Winds Aloft: the tool jumpers cross-check the
 *  winds table against: labels its forecast in exactly this form, so printing
 *  it verbatim turns the comparison into a character match instead of
 *  arithmetic. */
export function fmtZulu(ms: number): string {
  const d = new Date(ms);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}${mm}Z`;
}

/** Label positions (percent along the bar) pushed apart to at least `gap`
 *  and kept inside [lo, hi], in their original order. A tier's two limits
 *  can be one mph apart (the waiver's 10–20 tier: 18 and 19 mph), about 4%
 *  of the bar, and their figures would print over each other. */
export function spreadLabels(xs: readonly number[], gap: number, lo: number, hi: number): number[] {
  const order = xs.map((x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]);
  const out = order.map(([x]) => Math.min(hi, Math.max(lo, x)));
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1] + gap);
  const over = out.length > 0 ? out[out.length - 1] - hi : 0;
  if (over > 0) {
    out[out.length - 1] = hi;
    // Back from the end, moving a label only as far as its neighbour needs.
    for (let i = out.length - 2; i >= 0; i--) out[i] = Math.min(out[i], out[i + 1] - gap);
  }
  const back: number[] = new Array(xs.length);
  order.forEach(([, i], k) => (back[i] = round(Math.max(lo, out[k]), 2)));
  return back;
}
