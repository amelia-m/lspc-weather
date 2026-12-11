import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WindsAloftPanel } from '../src/components/WindsAloftPanel';
import { METAR_STATION_OFFSET } from '../src/config/site';
import { normalizeMetar } from '../src/domain/normalize';
import { METAR_FIXTURE } from '../src/api/fixtures/metar';
import { resolveThresholds, withOverrides } from '../src/config/thresholds';

/* KPMV's observation at the foot of the Winds aloft table (the maintainer,
 * 2026-10-30): the one measured figure on a forecast card, so it must name
 * the station, its distance, the report's time, and that it is a report,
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
/** The report's own row (the second of the body, after the heading): its
 *  cells of text, the speed bar's cell left out (it has tests of its own). */
const cells = (body: string): string[] => {
  const row = body.split('<tr')[2] ?? '';
  return [...row.matchAll(/<td(?! class="aloft-bar-cell")[^>]*>(.*?)<\/td>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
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
    expect(head).toMatch(/^<th colSpan="6" scope="rowgroup"><span class="aloft-observed-span"><span class="aloft-observed-line"><strong>Observed at KPMV<\/strong>/);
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
    // "Sfc" to the eye, as the forecast's surface row reads; "Surface" to a
    // screen reader (the two spans' text, in that order).
    // The direction in the forecast rows' two cells: the compass point
    // after its arrow, then the degrees, no brackets (2026-12-04).
    expect(cells(observedBody(card(report)))).toEqual(['Sfc Surface', '↑ S', '190°', '12 kt', '36°F']);
    expect(cells(observedBody(card(report, { unit: 'mph', tempUnit: 'C' })))).toEqual(['Sfc Surface', '↑ S', '190°', '14 mph', '2°C']);
    expect(observedBody(card(report))).toContain('<span>S</span></span></td><td class="aloft-deg">190°</td>');
    expect(observedBody(card(report))).toContain('<td><span aria-hidden="true" title="Surface">Sfc</span><span class="sr-only">Surface</span></td>');
    // The arrow points where the wind pushes, as the forecast rows' do.
    expect(observedBody(card(report))).toContain('transform:rotate(10deg)');
  });

  it('puts a gust on a row of its own, its word in the Wind column and its figure under the speed’s, and no such row without one', () => {
    // In the Speed cell after the speed, the gust widened that column and
    // wrapped every forecast row's direction on a phone (2026-12-02).
    const gustRow = (html: string): string[] | null => {
      const m = /<tr class="aloft-observed-gust"><td><\/td><td colSpan="2" class="aloft-observed-gust-label">(.*?)<\/td><td class="aloft-speed">(.*?)<\/td><td class="aloft-bar-cell" aria-hidden="true">.*?<\/td><td><\/td><\/tr>/.exec(observedBody(html));
      return m ? [m[1]!, m[2]!.replace(/<[^>]+>/g, '')] : null;
    };
    expect(gustRow(card(report))).toEqual(['gusting', '22 kt']);
    expect(gustRow(card(report, { unit: 'mph' }))).toEqual(['gusting', '25 mph']);
    expect(gustRow(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 190, wspd: 12, wgst: null })))).toBeNull();
  });

  it('says "no gust reported" under the speed of a wind reported without one, and not under a calm, a wind not reported or a gust', () => {
    // The maintainer, 2026-12-02, of a live row with a speed and nothing
    // under it. The report's fact in the Wind card's limit lines' words; not
    // "no gusts", since a station reports a gust only past a 10 kt swing.
    const noGustRow = (c: ReturnType<typeof normalizeMetar> | (object & { wind: object })): string | null =>
      /<tr class="aloft-observed-gust"><td colSpan="3"><\/td><td colSpan="3" class="aloft-observed-nogust">(.*?)<\/td><\/tr>/.exec(observedBody(card(c as never)))?.[1]?.replace(/<[^>]+>/g, '') ?? null;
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

  it('keeps a gust reported with no steady speed, and says in the speed’s cell that the speed is not reported', () => {
    // Until this fix the row showed the direction and an empty speed cell,
    // the gust on its row with nothing above it to read it against.
    const body = observedBody(card({ ...report!, wind: { directionDeg: 190, speedKt: null, gustKt: 23 } } as never));
    expect(cells(body)).toContain('not reported');
    expect(body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).toMatch(/gusting 23 kt/);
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
    expect(lone).toContain('<td class="aloft-speed"><span>12</span> kt</td>');
  });

  it('says in words what a report does not give, and draws no arrow without a direction', () => {
    // With no direction the words take both of the direction's cells.
    const calmBody = observedBody(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 0, wspd: 0, wgst: null })));
    expect(calmBody).toContain('<td colSpan="2">Calm</td>');
    expect(calmBody).not.toContain('aloft-deg');
    const calm = cells(calmBody);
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
    expect(noTemp[4]).toBe('Not reported');
  });

  it('draws the report’s speed and its gust each as a bar on the forecast rows’ scale, and no bar for a wind not reported', () => {
    // The maintainer, 2026-12-04: "gust gets a bar too". 12 kt and 22 kt
    // of the bar's 50.
    const bars = (html: string): string[] => [...observedBody(html).matchAll(/<td class="aloft-bar-cell" aria-hidden="true">(?:<span class="speed-bar"><span style="width:([\d.]+)%"><\/span><\/span>)?<\/td>/g)].map((m) => m[1] ?? 'none');
    expect(bars(card(report))).toEqual(['24.0', '44.0']);
    // The bar is the speed's, not the unit's.
    expect(bars(card(report, { unit: 'mph' }))).toEqual(['24.0', '44.0']);
    // No gust: one bar, and the words under the speed reach across its column.
    expect(bars(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 170, wspd: 9, wgst: null })))).toEqual(['18.0']);
    // A calm is a speed, of nothing: an empty bar. A wind not reported has none.
    expect(bars(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 0, wspd: 0, wgst: null })))).toEqual(['0.0']);
    expect(bars(card({ ...report!, wind: { directionDeg: null, speedKt: null, gustKt: null } }))).toEqual(['none']);
  });

  it('marks a reported wind or gust past the bar’s end with ">", each on its own bar', () => {
    const overs = (c: ReturnType<typeof normalizeMetar>, extra: Record<string, unknown> = {}): number => (observedBody(card(c, extra)).match(/<b class="speed-over">&gt;<\/b>/g) ?? []).length;
    // 30 kt gusting 55: the gust's bar alone. 60 gusting 87: both.
    expect(overs(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 190, wspd: 30, wgst: 55 }))).toBe(1);
    expect(overs(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 190, wspd: 60, wgst: 87 }))).toBe(2);
    expect(overs(report)).toBe(0);
    // The mark comes after a limit's ticks, inside the bar.
    const strong = observedBody(card(normalizeMetar({ ...METAR_FIXTURE[0], wdir: 190, wspd: 60, wgst: 87 }), { limits: resolveThresholds('student') }));
    expect(strong).toMatch(/<i class="speed-tick speed-tick-wind band-caution" style="left:24\.0%"><\/i><b class="speed-over">&gt;<\/b><\/span><\/td>/);
  });

  it('ticks the profile’s limits on the report’s bars: the wind limit on the speed’s and the gust’s, the gust ceiling on the gust’s alone', () => {
    // The maintainer, 2026-12-04: "the bars on the observed and surface
    // rows should show the limits on the bar when in student mode". The
    // caution is held to the higher of wind and gust, the ceiling to the gust.
    const ticks = (html: string): string[][] =>
      [...observedBody(html).matchAll(/<span class="speed-bar"><span style="width:[\d.]+%"><\/span>(.*?)<\/span><\/td>/g)].map((m) =>
        [...m[1]!.matchAll(/<i class="speed-tick speed-tick-(wind|gust) (band-caution|band-gust)" style="left:([\d.]+)%"><\/i>/g)].map((t) => `${t[1]} ${t[2]} at ${t[3]}`),
      );
    // Student on the BSR: 12 kt of the bar's 50, and no gust ceiling.
    expect(ticks(card(report, { limits: resolveThresholds('student') }))).toEqual([['wind band-caution at 24.0'], ['wind band-caution at 24.0']]);
    // A waiver tier: 15.6 kt on the speed's bar and a 17.4 kt gust ceiling
    // on the gust's; its caution reads the steady wind alone (2026-12-09).
    expect(ticks(card(report, { limits: resolveThresholds('waiver:21+') }))).toEqual([
      ['wind band-caution at 31.3'],
      ['gust band-gust at 34.8'],
    ]);
    // The ticks are the limit's place, whatever the unit shown.
    expect(ticks(card(report, { limits: resolveThresholds('student'), unit: 'mph' }))).toEqual([['wind band-caution at 24.0'], ['wind band-caution at 24.0']]);
    // Licensed with no limit set, a tab that takes no profile, and a test
    // that passes none: no tick.
    expect(ticks(card(report, { limits: resolveThresholds('licensed') }))).toEqual([[], []]);
    expect(ticks(card(report, { limits: null }))).toEqual([[], []]);
    expect(ticks(card(report))).toEqual([[], []]);
    // A licensed reader's own limits are ticked like a published one.
    expect(ticks(card(report, { limits: withOverrides(resolveThresholds('licensed'), { windCautionKt: 18, gustCautionKt: 22 }) }))).toEqual([
      ['wind band-caution at 36.0'],
      ['wind band-caution at 36.0', 'gust band-gust at 44.0'],
    ]);
  });

  it('ticks the forecast’s Surface row with the wind limit and no other row, and not at all in the As Schulze view', () => {
    const levels = [
      { altitudeFtAgl: 0, altitudeFtMsl: 1182, directionDeg: 200, speedKt: 9, tempC: 10 },
      { altitudeFtAgl: 1000, altitudeFtMsl: 2182, directionDeg: 210, speedKt: 18, tempC: 8 },
    ];
    const forecastTicks = (html: string): string[] => {
      const body = html.slice(html.indexOf('<tbody>'), html.indexOf('</tbody>'));
      return body.split('<tr>').slice(1).map((row) => [...row.matchAll(/speed-tick-(wind|gust) [a-z-]+" style="left:([\d.]+)%"/g)].map((t) => `${t[1]} at ${t[2]}`).join(', '));
    };
    // Top row first: 1,000 ft has none, the Surface row the wind limit. No
    // gust ceiling there: a forecast row has no gust to hold it to.
    expect(forecastTicks(card(null, { levels, limits: resolveThresholds('waiver:21+') }))).toEqual(['', 'wind at 31.3']);
    expect(forecastTicks(card(null, { levels, limits: resolveThresholds('licensed') }))).toEqual(['', '']);
    // His Surface row is a wind a couple of hundred feet up, not a ground
    // wind: no ground-wind limit is drawn on it.
    expect(forecastTicks(card(null, { levels, limits: resolveThresholds('student'), method: 'schulze', schulzeAvailable: true }))).toEqual(['', '']);
    // The report's bars keep theirs in that view.
    expect(observedBody(card(report, { levels, limits: resolveThresholds('student'), method: 'schulze', schulzeAvailable: true }))).toContain('speed-tick-wind');
  });

  it('names the ticked limits under the table in the Wind card’s words, says which rows carry them, and sends the reader there for the figures', () => {
    const key = (html: string): string => /<p class="muted small aloft-bar-key aloft-tick-key">(.*?)<\/p>/.exec(html)?.[1]?.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, '') ?? '';
    expect(key(card(report, { limits: resolveThresholds('student') }))).toBe('Ticks on the Surface rows: Caution ≥ 12 kt. Too coarse to read a knot from: the Wind card on the Jumpers tab has the figures.');
    expect(key(card(report, { limits: resolveThresholds('waiver:21+'), unit: 'mph' }))).toBe(
      'Ticks on the Surface rows: Caution ≥ 18 mph, Gust ceiling 20 mph (on the gust). Too coarse to read a knot from: the Wind card on the Jumpers tab has the figures.',
    );
    // A reader's own limits are called theirs here too.
    expect(key(card(report, { limits: withOverrides(resolveThresholds('licensed'), { windCautionKt: 18 }) }))).toContain('Your limit ≥ 18 kt');
    // With no report, only the forecast's Surface row is ticked, and the
    // gust ceiling, drawn nowhere, is not named.
    expect(key(card(null, { limits: resolveThresholds('waiver:21+') }))).toBe('Ticks on the Surface row: Caution ≥ 15.6 kt. Too coarse to read a knot from: the Wind card on the Jumpers tab has the figures.');
    // In the As Schulze view, only the report's.
    expect(key(card(report, { limits: resolveThresholds('waiver:21+'), method: 'schulze', schulzeAvailable: true }))).toContain('Ticks on the observed row: Caution ≥ 15.6 kt, Gust ceiling 17.4 kt (on the gust).');
    // A limit is named only where its tick is drawn. A report with no gust
    // has no gust bar, so the ceiling is not named; a reader whose only
    // own limit is a gust ceiling has one tick, on the gust, and no other.
    const noGust = normalizeMetar({ ...METAR_FIXTURE[0], wdir: 170, wspd: 9, wgst: null });
    expect(key(card(noGust, { limits: resolveThresholds('waiver:21+') }))).toBe('Ticks on the Surface rows: Caution ≥ 15.6 kt. Too coarse to read a knot from: the Wind card on the Jumpers tab has the figures.');
    const ceilingOnly = withOverrides(resolveThresholds('licensed'), { gustCautionKt: 22 });
    expect(key(card(report, { limits: ceilingOnly }))).toBe('Ticks on the observed row: Your gust ceiling 22 kt (on the gust). Too coarse to read a knot from: the Wind card on the Jumpers tab has the figures.');
    expect(card(noGust, { limits: ceilingOnly })).not.toContain('aloft-tick-key');
    expect(card(noGust, { limits: ceilingOnly })).not.toContain('speed-tick');
    // No limit, no line; and the limit's colour is its name's colour.
    expect(card(report, { limits: resolveThresholds('licensed') })).not.toContain('aloft-tick-key');
    expect(card(report)).not.toContain('aloft-tick-key');
    expect(card(report, { limits: resolveThresholds('waiver:21+') })).toContain('<span class="band-gust-text">Gust ceiling 17.4 kt</span>');
  });

  it('shows nothing before the report has loaded, and the Surface-row note still points at it', () => {
    expect(card(null)).not.toContain('aloft-observed');
    expect(card(report)).toContain('the observed wind is under the table and on the Current conditions card');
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
