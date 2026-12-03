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
/** The report's own row (the second of the body, after the heading). */
const cells = (body: string): string[] => {
  const row = body.split('<tr')[2] ?? '';
  return [...row.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
};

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
    expect(head).toMatch(/^<th colSpan="4" scope="rowgroup"><span class="aloft-observed-span"><span class="aloft-observed-line"><strong>Observed at KPMV<\/strong>/);
    // Two lines, each its own element (her words, 2026-12-02: "Break up
    // this text", then the caveat as "(report, not forecast)" to the right
    // of the heading): what it is and that it is a report; where and when.
    const lines = [...head.matchAll(/<span class="aloft-observed-line">(.*?)<\/span>(?= ?<span class="aloft-observed-line">|<\/span>$)/g)].map((m) => m[1]!);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe('<strong>Observed at KPMV</strong> <span class="aloft-observed-kind">(report, not forecast)</span>');
    expect(lines[1]).toMatch(
      new RegExp(
        `^${Math.round(METAR_STATION_OFFSET.distanceMi)} mi ${METAR_STATION_OFFSET.compass} of the DZ · (Mon|Tue|Wed|Thu|Fri|Sat|Sun) \\d{1,2}:\\d{2} (AM|PM) · (\\d+ days ago|\\d+ h( \\d+ min)? ago|\\d+ min ago|just now)$`,
      ),
    );
    // The longer caveat it replaced is gone, not kept beside it.
    expect(head).not.toContain('A report, not a row');
    // Read as text (a screen reader, a copy), the lines do not run together.
    expect(head.replace(/<[^>]+>/g, '')).toContain(`Observed at KPMV (report, not forecast) ${Math.round(METAR_STATION_OFFSET.distanceMi)} mi`);
  });

  it('prints the report’s drift arrow and wind, its speed and its temperature in the forecast rows’ columns and units', () => {
    // The arrow is in the Wind cell, before the direction's words, as on
    // the forecast rows (the maintainer, 2026-12-03; it had a fifth column).
    expect(cells(observedBody(card(report)))).toEqual(['Surface', '↑ S (190°)', '12 kt', '36°F']);
    expect(cells(observedBody(card(report, { unit: 'mph', tempUnit: 'C' })))).toEqual(['Surface', '↑ S (190°)', '14 mph', '2°C']);
    // The arrow points where the wind pushes, as the forecast rows' do.
    expect(observedBody(card(report))).toContain('transform:rotate(10deg)');
  });

  it('puts a gust on a row of its own, its word in the Wind column and its figure under the speed’s, and no such row without one', () => {
    // In the Speed cell after the speed, the gust widened that column and
    // wrapped every forecast row's direction on a phone (2026-12-02).
    const gustRow = (html: string): string[] | null => {
      const m = /<tr class="aloft-observed-gust"><td><\/td><td class="aloft-observed-gust-label">(.*?)<\/td><td>(.*?)<\/td><td><\/td><\/tr>/.exec(observedBody(html));
      return m ? [m[1]!, m[2]!.replace(/<[^>]+>/g, '')] : null;
    };
    expect(gustRow(card(report))).toEqual(['gusting', '22 kt']);
    expect(gustRow(card(report, { unit: 'mph' }))).toEqual(['gusting', '25 mph']);
    expect(gustRow(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 190, wspd: 12, wgst: null })))).toBeNull();
  });

  it('says "no gust reported" under the speed of a wind reported without one, and not under a calm, a wind not reported or a gust', () => {
    // The maintainer, 2026-12-02, of a live row with a speed and nothing
    // under it. The report's fact in the Surface wind card's words; not
    // "no gusts", since a station reports a gust only past a 10 kt swing.
    const noGustRow = (c: ReturnType<typeof normalizeMetar> | (object & { wind: object })): string | null =>
      /<tr class="aloft-observed-gust"><td colSpan="2"><\/td><td colSpan="2" class="aloft-observed-nogust">(.*?)<\/td><\/tr>/.exec(observedBody(card(c as never)))?.[1]?.replace(/<[^>]+>/g, '') ?? null;
    expect(noGustRow(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 170, wspd: 9, wgst: null }))).toBe('no gust reported');
    // A variable wind and one whose direction the feed dropped are winds too.
    expect(noGustRow({ ...report!, wind: { directionDeg: null, speedKt: 4, gustKt: null } })).toBe('no gust reported');
    expect(noGustRow(report)).toBeNull();
    expect(noGustRow(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 0, wspd: 0, wgst: null }))).toBeNull();
    expect(noGustRow({ ...report!, wind: { directionDeg: null, speedKt: null, gustKt: null } })).toBeNull();
    // One line under the speed at most: never both.
    expect(observedBody(card(report)).split('aloft-observed-gust"').length - 1).toBe(1);
    expect(observedBody(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 170, wspd: 9, wgst: null }))).split('aloft-observed-gust"').length - 1).toBe(1);
  });

  it('sets the speed’s and the gust’s figures to the longer one’s width, so kt sits under kt, and leaves a lone speed as the forecast rows’ are', () => {
    // The maintainer, 2026-12-02: "5 kt" over "gusting 12 kt" put one kt
    // well right of the other.
    const figures = (html: string): string[] => [...observedBody(html).matchAll(/<span class="aloft-figure" style="min-width:(\d+ch)">(\d+)<\/span> (kt|mph)/g)].map((m) => `${m[2]} ${m[3]} in ${m[1]}`);
    expect(figures(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 190, wspd: 5, wgst: 12 })))).toEqual(['5 kt in 2ch', '12 kt in 2ch']);
    expect(figures(card(report))).toEqual(['12 kt in 2ch', '22 kt in 2ch']);
    // 87 kt is 100 mph: three figures wide in mph, two in kt.
    const strong = normalizeMetar({ ...METAR_FIXTURE[0], wdir: 190, wspd: 60, wgst: 87 });
    expect(figures(card(strong))).toEqual(['60 kt in 2ch', '87 kt in 2ch']);
    expect(figures(card(strong, { unit: 'mph' }))).toEqual(['69 mph in 3ch', '100 mph in 3ch']);
    // No gust: no width set, the figure flush left like the rows above.
    const lone = observedBody(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 190, wspd: 12, wgst: null })));
    expect(lone).not.toContain('aloft-figure');
    expect(lone).toContain('<td><span>12</span> kt</td>');
  });

  it('says in words what a report does not give, and draws no arrow without a direction', () => {
    const calm = cells(observedBody(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 0, wspd: 0, wgst: null }))));
    expect(calm.slice(1, 3)).toEqual(['Calm', '0 kt']);
    const variable = cells(observedBody(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 'VRB', wspd: 4, wgst: null, rawOb: 'KPMV 271320Z AUTO VRB04KT 10SM CLR 28/19 A2996' }))));
    expect(variable.slice(1, 3)).toEqual(['Variable', '4 kt']);
    // A direction the feed dropped is not "variable": the report did not
    // say so (format.ts, describeWind).
    const dropped = cells(observedBody(card({ ...report!, wind: { ...report!.wind, directionDeg: null } })));
    expect(dropped.slice(1, 3)).toEqual(['Direction not reported', '12 kt']);
    // None of the three has a direction, and none an arrow: the words
    // above are the whole of each Wind cell.
    expect(observedBody(card({ ...report!, wind: { ...report!.wind, directionDeg: null } }))).not.toContain('aloft-arrow');
    expect(observedBody(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 0, wspd: 0, wgst: null })))).not.toContain('aloft-arrow');
    expect(observedBody(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 'VRB', wspd: 4, wgst: null, rawOb: 'KPMV 271320Z AUTO VRB04KT 10SM CLR 28/19 A2996' })))).not.toContain('aloft-arrow');
    // And a report with a direction has one.
    expect(observedBody(card(report))).toContain('aloft-arrow');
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
