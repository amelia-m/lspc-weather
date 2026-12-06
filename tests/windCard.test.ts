import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { foldCount, folded, inView } from './support/fold';
import { SurfaceWindObserved } from '../src/components/SurfaceWindPanel';
import { WindsAloftPanel } from '../src/components/WindsAloftPanel';
import { resolveThresholds } from '../src/config/thresholds';
import { normalizeMetar } from '../src/domain/normalize';
import { METAR_FIXTURE } from '../src/api/fixtures/metar';

/* The Wind card (the maintainer, 2026-12-04): the Surface wind card rolled
 * into Winds aloft as one card that leads the Jumpers tab, the observed wind
 * and its limits above the forecast table, with "just make the observed
 * visually distinct from the forcast". The Pilots tab keeps the table as it
 * was. App chooses between the two by the tab; these are the two forms. */
const report = normalizeMetar({ ...METAR_FIXTURE[0], wdir: 190, wspd: 12, wgst: 22 });
const levels = [
  { altitudeFtAgl: 0, altitudeFtMsl: 1182, directionDeg: 200, speedKt: 9, tempC: 10 },
  { altitudeFtAgl: 1000, altitudeFtMsl: 2182, directionDeg: 210, speedKt: 18, tempC: 8 },
];
const table = { levels, source: 'open-meteo', validity: { validMs: Date.parse('2026-10-31T03:00:00Z') }, unit: 'kt', onUnitChange: () => {} };
const observedHalf = createElement(SurfaceWindObserved, {
  current: report,
  thresholds: resolveThresholds('student'),
  label: 'Student · USPA BSR',
  unit: 'kt',
});
const windCard = (extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(createElement(WindsAloftPanel, { ...table, surface: observedHalf, limits: resolveThresholds('student'), ...extra } as never));
const pilotsCard = renderToStaticMarkup(createElement(WindsAloftPanel, { ...table, observed: report } as never));
const text = (html: string): string => html.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, '');

describe('the Wind card on the Jumpers tab', () => {
  const html = windCard();

  it('is called Wind and says in its subtitle what its two halves are', () => {
    expect(html).toMatch(/<h2 id="[^"]*">Wind<\/h2>/);
    expect(html).toContain('observed at the surface, forecast aloft');
  });

  it('puts the observed surface wind first, in a band of its own, and the forecast under a heading outside it', () => {
    const band = html.indexOf('<section class="surface-observed" aria-label="Surface wind, observed nearby">');
    const bandEnd = html.indexOf('</section>', band);
    const forecast = html.indexOf('<h3 class="wind-half-title">Winds aloft');
    expect(band).toBeGreaterThan(-1);
    expect(forecast).toBeGreaterThan(bandEnd);
    // Everything of the observation is inside the band: the line, what a
    // report cannot show, the bar and the limit lines.
    const inBand = html.slice(band, bandEnd);
    for (const piece of ['wind-observed', 'wind-report-limit', 'wind-scale', 'wind-checks']) expect(inBand).toContain(piece);
    // And nothing of the forecast is.
    expect(inBand).not.toContain('aloft-table');
    expect(html.indexOf('aloft-table')).toBeGreaterThan(forecast);
  });

  it('says on each half’s heading which it is, on chips that differ by more than the word', () => {
    expect(html).toContain('<h3 class="wind-half-title">Surface wind <span class="wind-half-kind wind-half-observed">observed nearby</span>');
    expect(html).toContain('<h3 class="wind-half-title">Winds aloft <span class="wind-half-kind wind-half-forecast">forecast</span>');
    // Whose limits the observed half draws stays on its heading.
    expect(html).toContain('<span class="wind-half-note muted small">Student · USPA BSR</span>');
  });

  // Her word of the card, 2026-12-06: "Observed row at bottom for easy
  // comparison". From 2026-12-04 the card drew no row once it had the
  // observed half; the half is at the card's top, a table away from the
  // forecast's Surface row.
  it('draws the report as a row under the table as well, next to the forecast’s Surface row, with the limits ticked on its bars', () => {
    const both = windCard({ observed: report });
    const row = both.indexOf('<tbody class="aloft-observed">');
    expect(row).toBeGreaterThan(both.indexOf('<section class="surface-observed"'));
    // The forecast's rows run from the top down, so the Surface row is the
    // last of them and the report's body starts right after it.
    const forecastRows = both.slice(both.indexOf('<tbody>'), row);
    expect(forecastRows.lastIndexOf('<tr>')).toBe(forecastRows.lastIndexOf('<tr><td><span aria-hidden="true" title="Surface">Sfc</span>'));
    const body = both.slice(row, both.indexOf('</tbody>', row));
    expect(text(body)).toContain('Observed at KPMV');
    expect(text(body)).toContain('gusting');
    // 12 kt gusting 22 kt on a student's 14 mph limit: the limit is ticked
    // on the speed's bar and on the gust's.
    expect(body.match(/speed-tick-wind/g)).toHaveLength(2);
    expect(text(both)).toContain('The Surface row is the model’s 10 m wind; the observed wind is the row under it, and at the top of this card with its limits.');
    expect(text(both)).toContain('Ticks on the Surface rows: Caution ≥ 12 kt.');
  });

  it('says where the observed wind is when no report is passed for the table', () => {
    expect(html).not.toContain('aloft-observed');
    expect(text(html)).toContain('The Surface row is the model’s 10 m wind; the observed wind is at the top of this card.');
    expect(text(windCard({ method: 'schulze', schulzeAvailable: true }))).toContain(
      'In this view the Surface row is built his way, not the model’s 10 m wind; the observed wind is at the top of this card.',
    );
  });

  it('sends a reader of the Surface row’s tick to the limit lines above it', () => {
    expect(text(html)).toContain('Ticks on the Surface row: Caution ≥ 12 kt. Too coarse to read a knot from: the limit lines at the top of this card have the figures.');
  });

  it('names both halves’ sources on its Data line', () => {
    const foot = text(html.slice(html.indexOf('<footer class="panel-sources">')));
    expect(foot).toMatch(/^Data: Open-Meteo.*· observed: IEM observation.*NWS observation/);
  });

  it('has one fold, holding the forecast gust’s comparison and the Schulze notes, with every caveat still in view', () => {
    expect(foldCount(html)).toBe(1);
    expect(folded(html)).toContain('forecast-gust-note');
    expect(folded(html)).toContain('href="#winds-method"');
    const seen = text(inView(html));
    expect(seen).not.toContain('gusting hours');
    expect(seen).toContain('The latest report, not a forecast.');
    expect(seen).toContain('It cannot show a wind that is changing now, or the wind at the DZ.');
    expect(seen).toContain('A model forecast for the DZ, not a measurement.');
  });

  it('keeps the observed half and the forecast gust’s note when the winds aloft have not loaded', () => {
    const empty = windCard({ levels: [], source: null, validity: null });
    expect(empty).toContain('surface-observed');
    expect(empty).toContain('No winds-aloft data.');
    expect(foldCount(empty)).toBe(1);
    expect(folded(empty)).toContain('forecast-gust-note');
    expect(folded(empty)).not.toContain('#winds-method');
  });
});

describe('the Winds aloft card on the Pilots tab', () => {
  it('keeps its name, the table and the report under it, with no observed half, heading chips or jumper limits', () => {
    expect(pilotsCard).toMatch(/<h2 id="[^"]*">Winds aloft<\/h2>/);
    expect(pilotsCard).toContain('freefall drift / spot');
    expect(pilotsCard).toContain('<tbody class="aloft-observed">');
    for (const piece of ['surface-observed', 'wind-half-title', 'wind-checks', 'speed-tick', 'forecast-gust-note']) expect(pilotsCard).not.toContain(piece);
    expect(text(pilotsCard)).toContain('the observed wind is under the table and on the Current conditions card.');
    expect(text(pilotsCard.slice(pilotsCard.indexOf('<footer class="panel-sources">')))).not.toContain('observed:');
  });
});
