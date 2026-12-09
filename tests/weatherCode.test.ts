import { describe, expect, it } from 'vitest';
import { weatherCode } from '../src/components/weatherCode';

/* Regression, 2026-12-09 (the review of 2026-12-08, item 11): freezing
 * drizzle, freezing rain, and hail were printed as plain drizzle, rain, and
 * thunderstorm. Codes from Open-Meteo's table, read 2026-12-09. */
describe('the outlook’s weather-code labels', () => {
  it('names freezing drizzle, freezing rain, and hail apart from the rest', () => {
    const label = (c: number) => weatherCode(c).label;
    expect([56, 57].map(label)).toEqual(['Freezing drizzle', 'Freezing drizzle']);
    expect([51, 53, 55].map(label)).toEqual(['Drizzle', 'Drizzle', 'Drizzle']);
    expect([66, 67].map(label)).toEqual(['Freezing rain', 'Freezing rain']);
    expect([61, 63, 65].map(label)).toEqual(['Rain', 'Rain', 'Rain']);
    expect([96, 99].map(label)).toEqual(['Thunderstorm, hail', 'Thunderstorm, hail']);
    expect([95, 97].map(label)).toEqual(['Thunderstorm', 'Thunderstorm']);
    // A code outside Open-Meteo's table is shown as a code, never guessed.
    expect(label(98)).toBe('Code 98');
  });
});
