/**
 * Two things the Winds aloft table draws from a figure, both the
 * maintainer's word of 2026-12-04 on two mock-ups of the day before: a bar
 * beside each wind speed, and the altitudes in thousands ("10k") with the
 * unit in the column's heading, to make the bars room.
 *
 * What keeps the bar a picture of the figure and not a judgement on it, the
 * same three things as the temperatures' colour (tempScale.ts):
 *
 * - **Length only, one colour.** A neutral slate, none of a flag's. She
 *   asked first whether to colour the speeds as funjumpr does (orange to
 *   red); those are this app's caution and watch colours, no published
 *   limit on a wind aloft exists to hold a red to, and the speed flags were
 *   removed from this card for that.
 * - **One fixed scale.** A full bar is `SPEED_BAR_FULL_KT` every day. A
 *   scale stretched to each table's own fastest wind would draw a calm day
 *   and a windy one alike.
 * - **No step.** The length moves evenly with the speed; nothing happens
 *   at any figure but the end of the bar, which the key under the table
 *   states.
 *
 * Pure.
 */

/** The speed that fills a bar, in knots. 60 since 2026-12-04, down from
 *  the mock-ups' 80 the same day (the maintainer, on the figures below:
 *  "let's change the bar max so we can better differentiate more realistic
 *  winds"). Measured at Omaha's evening balloon over three years, on
 *  afternoons fit to jump by KPMV's reports (docs/winds-aloft-speeds.md):
 *  the fastest wind below 13,000 ft AGL was 33 kt at the median and under
 *  60 kt on 555 of 576, and below 10,000 ft on 568. A wind at or past the
 *  end draws a full bar, and the key says "or more". */
export const SPEED_BAR_FULL_KT = 60;

/** How much of its bar a speed fills, 0 to 100. A speed that is not a
 *  number fills none. */
export function speedBarPercent(speedKt: number): number {
  if (!(speedKt > 0)) return 0;
  return Math.min(100, (speedKt / SPEED_BAR_FULL_KT) * 100);
}

/**
 * An altitude as the table's Alt column prints it, in feet with the unit
 * left to the heading: "500", "10k", "1.5k".
 *
 * Exact, never rounded: a height on a hundred prints in thousands, since a
 * tenth of a thousand is a hundred feet, and any other prints in full with
 * no "k" ("2,250"). The table's rows are whole thousands and 500 ft, so
 * the last case is for a level list that changes, not for today's.
 */
export function shortAltitude(ft: number): string {
  if (Math.abs(ft) < 1000) return String(ft);
  if (ft % 100 === 0) return `${ft / 1000}k`;
  return ft.toLocaleString('en-US');
}
