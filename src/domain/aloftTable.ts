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
 *   at any figure but the end of the bar, where a wind past it gets a ">"
 *   on the bar's end: the picture saying it has run out, not a word on the
 *   wind. The maintainer, 2026-12-04, asked for "a visual indicator if
 *   winds go over. maybe an ! symbol and different color bar (or an >)".
 *   The ">" is the one built: a "!" and a change of colour are how a
 *   warning looks, and the bar's end is a figure this app chose for the
 *   drawing, which no source sets (CLAUDE.md, the rule that governs
 *   everything here).
 *
 * Pure.
 */

/** The speed that fills a bar, in knots. 50 since 2026-12-04, at the
 *  maintainer's word ("have it max out at 50"), after 80 in the mock-ups
 *  and 60 for an hour ("so we can better differentiate more realistic
 *  winds"). Measured at Omaha's evening balloon over three years, on
 *  afternoons fit to jump by KPMV's reports (docs/winds-aloft-speeds.md):
 *  the fastest wind below 13,000 ft AGL was 33 kt at the median, two
 *  thirds of this bar, and over 50 kt on 63 of 576; below 10,000 ft, on
 *  27. A wind over the end draws a full bar with the ">" on it. */
export const SPEED_BAR_FULL_KT = 50;

/** Whether a speed is past the bar's end, so the bar cannot show how far:
 *  the card marks it. A wind of exactly the end fills the bar and is not
 *  past it. */
export function speedBarOver(speedKt: number): boolean {
  return speedKt > SPEED_BAR_FULL_KT;
}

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
