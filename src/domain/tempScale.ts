/**
 * A temperature as a colour: one fixed scale from violet through blue and
 * teal to green, with a yellow-green at the hot end.
 *
 * The maintainer, 2026-12-03, of funjumpr's winds table ("I like the color
 * scaling on the temp") and of two mock-ups, this one nearer theirs: "b".
 * It colours the temperatures on the Winds aloft card and nothing else.
 *
 * What keeps it a picture of the figure and not a judgement on it:
 *
 * - **One fixed scale.** A colour is a temperature, the same today as in
 *   July. A scale stretched to each table's own range would paint the same
 *   reading two colours on two days.
 * - **No step.** The colour moves evenly between the stops below, so no
 *   temperature is where a colour "comes on": there is no threshold here,
 *   and a test holds that a tenth of a degree never moves it far.
 * - **Readable at every temperature.** Each colour is light enough for
 *   small text on the card's background and on the observed row's band
 *   (4.5 to 1, held by a test); the two coldest stops as drawn for the
 *   mock-up were not on the band (4.4 and under) and were lightened.
 *
 * The green is hers to have: on the Surface wind card a green end "read as
 * 'fine'" and came off (2026-10-10), which was put to her with the mock-ups.
 * Here it is one stretch of a scale whose key says the colour is
 * temperature only. The wind speeds beside it stay uncoloured: funjumpr's
 * run orange to red, a colour-as-judgement this app removed from the winds
 * aloft.
 *
 * Pure.
 */

export type Rgb = readonly [number, number, number];

/** The scale's stops, coldest first: a temperature in °C and its colour.
 *  Between two stops the colour is a straight line from one to the other;
 *  below the first and above the last it is theirs. */
export const TEMP_SCALE_STOPS: readonly (readonly [number, Rgb])[] = [
  [-40, [186, 130, 255]],
  [-20, [130, 150, 255]],
  [0, [70, 170, 255]],
  [10, [60, 200, 190]],
  [25, [70, 210, 110]],
  [38, [220, 220, 90]],
];

/** The colour of a temperature on the scale. */
export function tempRgb(tempC: number): Rgb {
  const stops = TEMP_SCALE_STOPS;
  const first = stops[0]!;
  const last = stops[stops.length - 1]!;
  if (!(tempC > first[0])) return first[1];
  if (tempC >= last[0]) return last[1];
  for (let i = 1; i < stops.length; i++) {
    const [hi, hiRgb] = stops[i]!;
    if (tempC <= hi) {
      const [lo, loRgb] = stops[i - 1]!;
      const f = (tempC - lo) / (hi - lo);
      return [0, 1, 2].map((k) => Math.round(loRgb[k]! + (hiRgb[k]! - loRgb[k]!) * f)) as unknown as Rgb;
    }
  }
  return last[1];
}

const css = (c: Rgb): string => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;

/** The same, as CSS: "rgb(70, 170, 255)". */
export const tempColour = (tempC: number): string => css(tempRgb(tempC));

/** Where a temperature sits along the scale's key, 0 at its cold end to
 *  100 at its hot end, held to that range. */
export function tempScalePercent(tempC: number): number {
  const lo = TEMP_SCALE_STOPS[0]![0];
  const hi = TEMP_SCALE_STOPS[TEMP_SCALE_STOPS.length - 1]![0];
  return Math.max(0, Math.min(100, ((tempC - lo) / (hi - lo)) * 100));
}

/** The whole scale as a CSS gradient, each stop at its own place, so the
 *  key's bar is the same line the figures' colours are read off. */
export function tempScaleGradient(): string {
  return `linear-gradient(90deg, ${TEMP_SCALE_STOPS.map(([c, rgb]) => `${css(rgb)} ${tempScalePercent(c).toFixed(1)}%`).join(', ')})`;
}

/** Relative luminance of a colour, WCAG 2's formula. */
export function luminance([r, g, b]: Rgb): number {
  const lin = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Contrast of two colours, WCAG 2's ratio: 1 (none) to 21. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
