import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  clearanceBelowCloudFt,
  exitCloudLineFtAgl,
  skyAxisTopFt,
  weatherLabel,
  weatherSpans,
} from '../src/domain/hourlySky';
import { normalizeGridpoint } from '../src/domain/normalize';
import { GRIDPOINT_FIXTURE } from '../src/api/fixtures/gridpoint';
import { HourlySkyChart, HourlySkyKey } from '../src/components/common/HourlySkyChart';
import { HourlyForecastPanel } from '../src/components/HourlyForecastPanel';
import { DriftPanel } from '../src/components/DriftPanel';
import { CITATIONS } from '../src/config/thresholds';
import type { HourlyPoint } from '../src/domain/types';

/* The hourly chart's sky panel (the maintainer, 2026-12-11): the NWS
 * ceiling, its weather words, the precip chance, and one line at the
 * reader's exit plus 14 CFR 105.17's distance below cloud. */

describe('the exit line', () => {
  it('takes 105.17’s 500 ft below cloud under 10,000 ft MSL and 1,000 ft at or above it', () => {
    // A field at 1,182 ft: an exit at 8,817 ft AGL is 9,999 ft MSL.
    expect(clearanceBelowCloudFt(8_817, 1_182)).toBe(500);
    expect(clearanceBelowCloudFt(8_818, 1_182)).toBe(1_000);
    expect(exitCloudLineFtAgl(10_000, 1_182)).toBe(11_000);
    expect(exitCloudLineFtAgl(6_000, 1_182)).toBe(6_500);
  });

  it('keeps the line at least 1,000 ft under the panel’s top', () => {
    expect(skyAxisTopFt(null)).toBe(12_000);
    expect(skyAxisTopFt(11_000)).toBe(12_000);
    expect(skyAxisTopFt(11_500)).toBe(14_000);
    expect(skyAxisTopFt(14_000)).toBe(16_000);
  });
});

describe('NWS’s weather words', () => {
  it('prints the forecast’s own words in its order, and nothing for a dry hour', () => {
    expect(weatherLabel([{ coverage: null, weather: null, intensity: null }])).toBeNull();
    expect(weatherLabel(null)).toBeNull();
    expect(weatherLabel([{ coverage: 'slight_chance', weather: 'rain_showers', intensity: 'light' }])).toBe('slight chance light rain showers');
    expect(
      weatherLabel([
        { coverage: 'likely', weather: 'rain_showers', intensity: null },
        { coverage: 'chance', weather: 'thunderstorms', intensity: null },
      ]),
    ).toBe('likely rain showers, chance thunderstorms');
  });

  it('groups hours in a row with the same words', () => {
    expect(weatherSpans([null, 'a', 'a', 'b', null, 'b'])).toEqual([
      { first: 1, last: 2, label: 'a' },
      { first: 3, last: 3, label: 'b' },
      { first: 5, last: 5, label: 'b' },
    ]);
  });

  it('reads the gridpoint’s weather into each hour, null where it forecasts none', () => {
    const hours = normalizeGridpoint(GRIDPOINT_FIXTURE);
    expect(hours[0].weather).toBeNull();
    expect(hours[6].weather).toBe('chance light rain showers');
    expect(hours[12].weather).toBe('likely rain showers, chance thunderstorms');
    // A gridpoint with no weather field says nothing either way.
    const rest = { ...GRIDPOINT_FIXTURE.properties };
    delete rest.weather;
    expect(normalizeGridpoint({ properties: rest })[6].weather).toBeUndefined();
  });
});

describe('the sky panel', () => {
  const hours: HourlyPoint[] = normalizeGridpoint(GRIDPOINT_FIXTURE).slice(0, 18);
  const exitLine = { exitFtAgl: 10_000, clearanceFt: 1_000, lineFtAgl: 11_000 };
  const text = (html: string): string => html.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

  it('says in its key whose figures the line is, and that 105.17 is more than the line', () => {
    const key = text(renderToStaticMarkup(createElement(HourlySkyKey, { points: hours, exitLine })));
    expect(key).toContain('11,000 ft AGL: your exit, 10,000 ft, plus 1,000 ft below cloud');
    expect(key).toContain('Exit altitude from the Drift card');
    expect(key).toContain('distances above and beside cloud and a flight visibility');
    expect(key).toContain('does not settle it');
    expect(renderToStaticMarkup(createElement(HourlySkyKey, { points: hours, exitLine }))).toContain(CITATIONS.far10517.url);
    // And lists every run of weather words with its hours.
    expect(key).toContain('chance light rain showers');
    expect(key).toContain('likely rain showers, chance thunderstorms');
  });

  it('draws no line and no line’s key where the page has no exit altitude', () => {
    expect(renderToStaticMarkup(createElement(HourlySkyChart, { points: hours }))).not.toContain('hsky-exit');
    expect(text(renderToStaticMarkup(createElement(HourlySkyKey, { points: hours })))).not.toContain('below cloud');
    expect(renderToStaticMarkup(createElement(HourlySkyChart, { points: hours, exitLine }))).toContain('class="hsky-exit"');
  });

  it('takes the precip bars from behind the wind on the hourly card, and draws them in the sky panel', () => {
    const html = renderToStaticMarkup(
      createElement(HourlyForecastPanel, {
        hourly: hours.map((h) => ({ ...h, time: Date.now() + 3_600_000 + (h.time - hours[0].time) })),
        unit: 'kt',
        onUnitChange: () => undefined,
        exitLine,
      }),
    );
    const [wind, sky] = html.split('class="hchart hsky"');
    expect(sky).toBeDefined();
    expect(wind).not.toContain('class="hc-precip"');
    expect(sky).toContain('class="hc-precip"');
  });
});

describe('the Drift card’s exit, shared with the chart', () => {
  it('shows the exit the page holds and hands a change back to it', () => {
    const levels = Array.from({ length: 14 }, (_, i) => ({ altitudeFtAgl: i * 1000, altitudeFtMsl: 1182 + i * 1000, directionDeg: 200, speedKt: 10 + i, tempC: 10 - i }));
    const html = (exitFt?: number) => renderToStaticMarkup(createElement(DriftPanel, { levels, exitFt, onExitChange: () => undefined }));
    expect(html(6_000)).toMatch(/<option value="6000" selected="">/);
    // Without one it opens on its own default, as it did.
    expect(html()).toMatch(/<option value="10000" selected="">/);
  });
});
