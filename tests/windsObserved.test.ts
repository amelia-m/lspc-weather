import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WindsAloftPanel } from '../src/components/WindsAloftPanel';
import { METAR_STATION_OFFSET } from '../src/config/site';
import { normalizeMetar } from '../src/domain/normalize';
import { METAR_FIXTURE } from '../src/api/fixtures/metar';

/* KPMV's observation at the foot of the Winds aloft table (the maintainer,
 * 2026-10-30): the one measured figure on a forecast card, so it must name
 * the station, its distance, the report's time and that it is a report,
 * and sit after the forecast's rows rather than among them. Since
 * 2026-12-02 (her word) it is a row in the table's own columns, in a body
 * of its own under a heading, where it was a sentence under the table. */
const card = (observed: ReturnType<typeof normalizeMetar> | null, extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(WindsAloftPanel, {
      levels: [{ altitudeFtAgl: 0, altitudeFtMsl: 1182, directionDeg: 200, speedKt: 9, tempC: 10 }],
      source: 'open-meteo',
      validity: { validMs: Date.parse('2026-10-31T03:00:00Z') },
      unit: 'kt',
      onUnitChange: () => {},
      observed,
      ...extra,
    } as never),
  );

/** The observed body alone, and its cells' text in order. */
const observedBody = (html: string): string => {
  const i = html.indexOf('<tbody class="aloft-observed">');
  return i < 0 ? '' : html.slice(i, html.indexOf('</tbody>', i));
};
const cells = (body: string): string[] =>
  [...body.matchAll(/<td>(.*?)<\/td>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());

describe('the observation at the foot of the Winds aloft table', () => {
  const report = normalizeMetar({ ...METAR_FIXTURE[0], wdir: 190, wspd: 12, wgst: 22, temp: 2.2 });

  it('is a body of its own after the forecast’s rows, inside the table, so its figures sit in the table’s columns', () => {
    const html = card(report);
    const forecastEnd = html.indexOf('</tbody>');
    const i = html.indexOf('<tbody class="aloft-observed">');
    expect(i).toBeGreaterThan(forecastEnd);
    expect(i).toBeLessThan(html.indexOf('</table>'));
    // The forecast's own body holds none of it.
    expect(html.slice(html.indexOf('<tbody>'), forecastEnd)).not.toContain('Observed');
    // No sentence under the table as well: the report is on the card once.
    expect(html).not.toContain('class="wind-observed"');
  });

  it('heads the row with the station, its distance, the report’s time and age, and that it is a report', () => {
    const body = observedBody(card(report));
    const head = body.slice(body.indexOf('<th'), body.indexOf('</th>'));
    // Across every column, and its first words the bold ones the stylesheet
    // sets in capitals.
    expect(head).toMatch(/^<th colSpan="5" scope="rowgroup"><span class="aloft-observed-span"><strong>Observed at KPMV<\/strong>/);
    // Three lines, each its own element (her word, 2026-12-02, of the
    // first version's one run of text): what it is; where and when; the
    // caveat.
    const lines = [...head.matchAll(/<(strong|span class="aloft-observed-line")>(.*?)<\/(?:strong|span)>/g)].map((m) => m[2]!.replace(/<[^>]+>/g, ''));
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe('Observed at KPMV');
    expect(lines[1]).toMatch(
      new RegExp(
        `^${Math.round(METAR_STATION_OFFSET.distanceMi)} mi ${METAR_STATION_OFFSET.compass} of the DZ · (Mon|Tue|Wed|Thu|Fri|Sat|Sun) \\d{1,2}:\\d{2} (AM|PM) · (\\d+ days ago|\\d+ h( \\d+ min)? ago|\\d+ min ago|just now)$`,
      ),
    );
    expect(lines[2]).toBe('A report, not a row of the forecast above.');
    // Read as text (a screen reader, a copy), the lines do not run together.
    expect(head.replace(/<[^>]+>/g, '')).toContain(`Observed at KPMV ${Math.round(METAR_STATION_OFFSET.distanceMi)} mi`);
  });

  it('prints the report’s wind, speed, temperature and drift arrow in the forecast rows’ columns and units', () => {
    expect(cells(observedBody(card(report)))).toEqual(['Surface', 'S (190°)', '12 kt', '36°F', '↑']);
    expect(cells(observedBody(card(report, { unit: 'mph', tempUnit: 'C' })))).toEqual(['Surface', 'S (190°)', '14 mph', '2°C', '↑']);
    // The arrow points where the wind pushes, as the forecast rows' do.
    expect(observedBody(card(report))).toContain('transform:rotate(10deg)');
  });

  it('puts a gust on a row of its own from the Speed column across, and no such row without one', () => {
    // In the Speed cell the gust widened that column and wrapped every
    // forecast row's direction on a phone (2026-12-02).
    const gustRow = (html: string): string => /<tr class="aloft-observed-gust"><td colSpan="2"><\/td><td colSpan="3">(.*?)<\/td><\/tr>/.exec(observedBody(html))?.[1]?.replace(/<[^>]+>/g, '') ?? 'no gust row';
    expect(gustRow(card(report))).toBe('gusting 22 kt');
    expect(gustRow(card(report, { unit: 'mph' }))).toBe('gusting 25 mph');
    expect(gustRow(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 190, wspd: 12, wgst: null })))).toBe('no gust row');
  });

  it('says in words what a report does not give, and draws no arrow without a direction', () => {
    const calm = cells(observedBody(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 0, wspd: 0, wgst: null }))));
    expect(calm.slice(1, 3)).toEqual(['Calm', '0 kt']);
    expect(calm[4]).toBe('');
    const variable = cells(observedBody(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 'VRB', wspd: 4, wgst: null, rawOb: 'KPMV 271320Z AUTO VRB04KT 10SM CLR 28/19 A2996' }))));
    expect(variable.slice(1, 3)).toEqual(['Variable', '4 kt']);
    expect(variable[4]).toBe('');
    // A direction the feed dropped is not "variable": the report did not
    // say so (format.ts, describeWind).
    const dropped = cells(observedBody(card({ ...report!, wind: { ...report!.wind, directionDeg: null } })));
    expect(dropped.slice(1, 3)).toEqual(['Direction not reported', '12 kt']);
    expect(dropped[4]).toBe('');
    const noWind = cells(observedBody(card({ ...report!, wind: { directionDeg: null, speedKt: null, gustKt: null } })));
    expect(noWind.slice(1, 3)).toEqual(['Not reported', '']);
    const noTemp = cells(observedBody(card({ ...report!, tempC: null })));
    expect(noTemp[3]).toBe('Not reported');
  });

  it('shows nothing before the report has loaded, and the Surface-row note still points at it', () => {
    expect(card(null)).not.toContain('aloft-observed');
    expect(card(report)).toContain('the observed wind is under the table and on the Surface wind card');
  });

  it('shows nothing with no table to set it beside', () => {
    const html = renderToStaticMarkup(
      createElement(WindsAloftPanel, {
        levels: [],
        source: null,
        validity: null,
        unit: 'kt',
        onUnitChange: () => {},
        observed: report,
      } as never),
    );
    expect(html).not.toContain('aloft-observed');
    expect(html).not.toContain('Observed at');
  });
});
