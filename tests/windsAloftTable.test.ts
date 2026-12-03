import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WindsAloftPanel } from '../src/components/WindsAloftPanel';
import { normalizeMetar } from '../src/domain/normalize';
import { METAR_FIXTURE } from '../src/api/fixtures/metar';
import { tempColour } from '../src/domain/tempScale';

/* The Winds aloft table's rows since 2026-12-03 (the maintainer, of
 * funjumpr's table): each temperature in the colour of a fixed scale, the
 * scale's key under the table, and the drift arrow in the Wind cell beside
 * the direction's words, where it had a fifth column. */
const LEVELS = [
  { altitudeFtAgl: 0, altitudeFtMsl: 1182, directionDeg: 200, speedKt: 9, tempC: 25 },
  { altitudeFtAgl: 3000, altitudeFtMsl: 4182, directionDeg: 230, speedKt: 20, tempC: 10 },
  // No temperature at this level: an hour whose sample came back without one.
  { altitudeFtAgl: 5000, altitudeFtMsl: 6182, directionDeg: 250, speedKt: 28, tempC: null },
  { altitudeFtAgl: 10000, altitudeFtMsl: 11182, directionDeg: 280, speedKt: 35, tempC: -20 },
];
const card = (extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(WindsAloftPanel, {
      levels: LEVELS,
      source: 'open-meteo',
      validity: { validMs: Date.parse('2026-10-31T03:00:00Z') },
      unit: 'kt',
      onUnitChange: () => {},
      ...extra,
    } as never),
  );
const forecastRows = (html: string): string[] => {
  const body = html.slice(html.indexOf('<tbody>'), html.indexOf('</tbody>'));
  return body.split('<tr>').slice(1);
};

describe('the Winds aloft table’s rows', () => {
  it('has four columns, and draws each row’s drift arrow in the Wind cell before the direction’s words', () => {
    const html = card();
    expect(html).toContain('<thead><tr><th>Alt (AGL)</th><th>Wind</th><th>Speed</th><th>Temp</th></tr></thead>');
    const rows = forecastRows(html);
    expect(rows).toHaveLength(4);
    for (const row of rows) expect(row.match(/<td/g), row).toHaveLength(4);
    // The top row is the highest level: from 280, so pushed toward 100.
    expect(rows[0]).toContain('<td><span class="aloft-wind"><span class="aloft-arrow" style="transform:rotate(100deg)" aria-hidden="true">↑</span><span>W (280°)</span></span></td>');
    // The surface, from 200: pushed toward 20.
    expect(rows[3]).toContain('style="transform:rotate(20deg)" aria-hidden="true">↑</span><span>SSW (200°)</span></span></td>');
    // One arrow a row, and none left in a cell of its own.
    for (const row of rows) expect(row.match(/aloft-arrow/g)).toHaveLength(1);
    expect(html).not.toContain('aria-label="drift"');
  });

  it('colours each temperature by the fixed scale, from the figure’s own degrees, in either unit', () => {
    const rows = forecastRows(card());
    expect(rows[0]).toContain(`<td class="aloft-temp" style="color:${tempColour(-20)}">-4°F</td>`);
    expect(rows[2]).toContain(`<td class="aloft-temp" style="color:${tempColour(10)}">50°F</td>`);
    expect(rows[3]).toContain(`<td class="aloft-temp" style="color:${tempColour(25)}">77°F</td>`);
    // The colour is the temperature's, not the unit's: the same in °C.
    expect(forecastRows(card({ tempUnit: 'C' }))[0]).toContain(`<td class="aloft-temp" style="color:${tempColour(-20)}">-20°C</td>`);
    // Three different temperatures, three different colours.
    expect(new Set([tempColour(-20), tempColour(10), tempColour(25)]).size).toBe(3);
  });

  it('gives a level with no temperature no colour', () => {
    expect(forecastRows(card())[1]).toMatch(/<td class="aloft-temp">\u2014<\/td>/);
  });

  it('colours the observed row’s temperature on the same scale', () => {
    const report = normalizeMetar({ ...METAR_FIXTURE[0], wdir: 190, wspd: 12, wgst: null, temp: 2.2 });
    const html = card({ observed: report });
    const observed = html.slice(html.indexOf('<tbody class="aloft-observed">'));
    expect(observed).toContain(`<td class="aloft-temp" style="color:${tempColour(report!.tempC!)}">36°F</td>`);
    // And a report with no temperature says so, uncoloured.
    const none = card({ observed: { ...report!, tempC: null } });
    expect(none.slice(none.indexOf('<tbody class="aloft-observed">'))).toContain('<td class="aloft-temp">Not reported</td>');
  });
});

describe('the temperature scale’s key', () => {
  const key = (html: string): string => {
    const i = html.indexOf('<div class="temp-scale">');
    return i < 0 ? '' : html.slice(i, html.indexOf('</p>', i));
  };

  it('is under the table, in view, with the scale as a bar and a line saying the colour is temperature only', () => {
    const html = card();
    expect(html.indexOf('<div class="temp-scale">')).toBeGreaterThan(html.indexOf('</table>'));
    // Not in a fold: a colour with no key in view reads as a verdict.
    expect(html.slice(0, html.indexOf('<div class="temp-scale">')).lastIndexOf('<details')).toBeLessThan(html.slice(0, html.indexOf('<div class="temp-scale">')).lastIndexOf('</details>') + 1);
    const k = key(html);
    expect(k).toContain('class="temp-scale-bar" style="background:linear-gradient(90deg, rgb(186, 130, 255) 0.0%');
    expect(k.replace(/<[^>]+>/g, ' ')).toContain('The temperatures’ colour is temperature only, on one fixed scale. It marks no limit.');
  });

  it('labels the bar in the card’s unit, the ends inside the card', () => {
    const marks = (html: string): string[] => [...key(html).matchAll(/<span(?: class="(temp-scale-first|temp-scale-last)")? style="left:([\d.]+)%">([^<]+)<\/span>/g)].map((m) => `${m[3]} at ${m[2]}${m[1] ? ` (${m[1]})` : ''}`);
    expect(marks(card())).toEqual(['-40°F at 0.0 (temp-scale-first)', '-4°F at 25.6', '32°F at 51.3', '68°F at 76.9', '100°F at 100.0 (temp-scale-last)']);
    expect(marks(card({ tempUnit: 'C' }))).toEqual(['-40°C at 0.0 (temp-scale-first)', '-20°C at 25.6', '0°C at 51.3', '20°C at 76.9', '38°C at 100.0 (temp-scale-last)']);
  });

  it('is not drawn where the table has no temperature to colour', () => {
    const bare = card({ levels: LEVELS.map((l) => ({ ...l, tempC: null })) });
    expect(bare).not.toContain('temp-scale');
    expect(card({ levels: [] })).not.toContain('temp-scale');
  });
});
