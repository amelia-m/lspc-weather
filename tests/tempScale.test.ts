import { describe, expect, it } from 'vitest';
import { TEMP_SCALE_STOPS, contrastRatio, luminance, tempColour, tempRgb, tempScaleGradient, tempScalePercent, type Rgb } from '../src/domain/tempScale';

/* The Winds aloft temperatures' colour (the maintainer, 2026-12-03): one
 * fixed scale, violet to green. The properties that keep it a picture of
 * the figure and not a judgement are held here: no step, and legible. */

/** The card's background, and the observed row's band over it (app.css:
 *  --panel #171c24, and rgba(179, 194, 209, 0.13) on it). */
const PANEL: Rgb = [23, 28, 36];
const BAND: Rgb = [0, 1, 2].map((k) => Math.round(PANEL[k]! + ([179, 194, 209][k]! - PANEL[k]!) * 0.13)) as unknown as Rgb;

describe('a temperature as a colour', () => {
  it('is each stop’s own colour at the stop, and halfway between two stops halfway between their colours', () => {
    for (const [c, rgb] of TEMP_SCALE_STOPS) expect(tempRgb(c), `${c} °C`).toEqual(rgb);
    // -10 °C, between -20 (130, 150, 255) and 0 (70, 170, 255).
    expect(tempRgb(-10)).toEqual([100, 160, 255]);
    // 17.5 °C, between 10 (60, 200, 190) and 25 (70, 210, 110).
    expect(tempRgb(17.5)).toEqual([65, 205, 150]);
    expect(tempColour(0)).toBe('rgb(70, 170, 255)');
  });

  it('holds the end colours past the ends: a colder or hotter reading is still on the scale', () => {
    expect(tempRgb(-60)).toEqual(TEMP_SCALE_STOPS[0]![1]);
    expect(tempRgb(55)).toEqual(TEMP_SCALE_STOPS[TEMP_SCALE_STOPS.length - 1]![1]);
  });

  it('has no step: a tenth of a degree never moves a colour by more than two in 255, anywhere on the scale', () => {
    // A threshold would show as a jump. The steepest stretch here is 150
    // over 13 degrees, a little over one per tenth.
    let worst = 0;
    for (let t = -45; t < 45; t += 0.1) {
      const a = tempRgb(t);
      const b = tempRgb(t + 0.1);
      worst = Math.max(worst, ...[0, 1, 2].map((k) => Math.abs(a[k]! - b[k]!)));
    }
    expect(worst).toBeGreaterThan(0);
    expect(worst).toBeLessThanOrEqual(2);
  });

  it('is the same colour for the same temperature whatever else is in the table', () => {
    // One fixed scale, not one stretched to a table's range: nothing but
    // the temperature goes in.
    expect(tempRgb.length).toBe(1);
    expect(tempColour(12.3)).toBe(tempColour(12.3));
  });

  it('reads as small text on the card and on the observed row’s band, at every temperature', () => {
    // WCAG's 4.5 to 1 for text under 18 pt. The band is the lighter of the
    // two backgrounds, so the harder.
    expect(luminance(BAND)).toBeGreaterThan(luminance(PANEL));
    for (let t = -45; t <= 45; t += 0.5) {
      expect(contrastRatio(tempRgb(t), PANEL), `${t} °C on the card`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(tempRgb(t), BAND), `${t} °C on the band`).toBeGreaterThanOrEqual(4.5);
    }
    // The measure itself: black on white is 21, a colour on itself 1.
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
    expect(contrastRatio(PANEL, PANEL)).toBe(1);
  });
});

describe('the scale’s key', () => {
  it('places a temperature along the bar by its degrees, held to the bar’s ends', () => {
    expect(tempScalePercent(-40)).toBe(0);
    expect(tempScalePercent(38)).toBe(100);
    expect(tempScalePercent(-1)).toBeCloseTo(50, 5);
    expect(tempScalePercent(-70)).toBe(0);
    expect(tempScalePercent(60)).toBe(100);
  });

  it('draws the bar from the same stops, each at its own place', () => {
    const g = tempScaleGradient();
    expect(g.startsWith('linear-gradient(90deg, rgb(186, 130, 255) 0.0%, ')).toBe(true);
    expect(g.endsWith('rgb(220, 220, 90) 100.0%)')).toBe(true);
    expect(g).toContain('rgb(70, 170, 255) 51.3%');
    expect(g.match(/rgb\(/g)).toHaveLength(TEMP_SCALE_STOPS.length);
  });
});
