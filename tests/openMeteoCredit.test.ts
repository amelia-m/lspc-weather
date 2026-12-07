import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppFooter } from '../src/components/AppFooter';
import { AboutPage } from '../src/components/AboutPage';
import { SITE_PAGES } from '../src/components/sitePages';
import { AdvisoryPanel } from '../src/components/AdvisoryPanel';
import { DailyForecastPanel } from '../src/components/DailyForecastPanel';
import { WindsAloftPanel } from '../src/components/WindsAloftPanel';
import { DriftPanel } from '../src/components/DriftPanel';
import { ParityPage } from '../src/components/ParityPage';
import { WindErrorsPage } from '../src/components/WindErrorsPage';
import { surfaceSampleSection } from '../src/domain/windErrors';
import { summarizeParity } from '../src/domain/paritySummary';
import { DATA_SOURCES } from '../src/config/sources';

/* Open-Meteo's terms (open-meteo.com/en/licence, read 2026-10-08) license its
 * data under CC BY 4.0: credit, a link to the licence, a note of what was
 * changed, and a link to Open-Meteo beside wherever its data are shown. And
 * the converse: a Data line that credits Open-Meteo for data it did not
 * supply is a source claim the reader cannot check. */
const LICENCE = `<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>`;
// The card's Data line, or '' when it has none. A missing footer is not an
// error (a card with nothing to credit has none), but it must not leave a
// slice of the card behind for a not.toContain to pass on vacuously.
const dataLine = (html: string) => {
  const i = html.indexOf('<footer class="panel-sources">');
  return i < 0 ? '' : html.slice(i);
};

describe('Open-Meteo in the cards’ Data lines', () => {
  const level = { altitudeFtAgl: 3000, altitudeFtMsl: 4182, directionDeg: 270, speedKt: 10, tempC: 0 };
  const winds = (source: 'open-meteo' | null) =>
    renderToStaticMarkup(
      createElement(WindsAloftPanel, {
        levels: source === null ? [] : [level],
        source,
        validity: { validMs: Date.parse('2026-09-22T04:00:00Z') },
        unit: 'kt',
        onUnitChange: () => {},
      } as never),
    );
  const daily = (source: 'open-meteo' | 'nws-gridpoint' | null) =>
    renderToStaticMarkup(
      createElement(DailyForecastPanel, { daily: [], source, hourly: [], unit: 'kt', onUnitChange: () => {} }),
    );

  it('credits Open-Meteo with its licence beside its own data', () => {
    expect(dataLine(winds('open-meteo'))).toContain(`>Open-Meteo</a> (${LICENCE})`);
    expect(dataLine(daily('open-meteo'))).toContain(`>Open-Meteo</a> (${LICENCE})`);
  });

  // The line names the usual source whatever answered, but only what is in
  // use is written as the card's data: everything before "usually".
  const [credited, usually] = [(l: string) => l.split(' · usually ')[0], (l: string) => l.split(' · usually ')[1] ?? ''];

  it('on a fallback, credits the fallback, says so, and names the usual source after it', () => {
    const line = dataLine(daily('nws-gridpoint'));
    expect(credited(line)).toContain(`>${DATA_SOURCES.nwsForecast.label}</a>`);
    expect(credited(line)).toContain('fallback in use');
    expect(credited(line)).not.toContain('Open-Meteo');
    expect(usually(line)).toContain(`>Open-Meteo</a> (${LICENCE})`);
  });

  it('with nothing loaded, says so and credits nobody, but still names the usual source', () => {
    const drift = (source: 'open-meteo' | null) =>
      renderToStaticMarkup(createElement(DriftPanel, { levels: [], source } as never));
    expect(dataLine(drift('open-meteo'))).toContain(`>Open-Meteo</a> (${LICENCE})`);
    for (const html of [winds(null), daily(null), drift(null)]) {
      const line = dataLine(html);
      expect(line).toContain('Data: none loaded · usually ');
      expect(usually(line)).toContain(`>Open-Meteo</a> (${LICENCE})`);
      expect(line).not.toContain('fallback in use');
      expect(line).not.toContain(DATA_SOURCES.markschulze.label);
    }
    // Only the outlook has a fallback to name. The winds cards had NOAA's FD
    // bulletin until 2026-11-23, after NCEP stopped issuing it for CONUS
    // (last 2026-11-03); they name no second source now.
    expect(usually(dataLine(daily(null)))).toContain(`>${DATA_SOURCES.nwsForecast.label}</a></span> as the fallback`);
    for (const html of [winds(null), drift(null)]) {
      expect(dataLine(html)).not.toContain('fallback');
      expect(html).not.toContain('NOAA winds aloft');
    }
    // The winds card offers Schulze's tool in its body instead.
    expect(winds(null)).toContain('is another place to look.');
    // The outlook's hourly detail is the NWS gridpoint's on both paths.
    expect(dataLine(daily('open-meteo'))).toContain(`>${DATA_SOURCES.nwsForecast.label}</a>`);
    // No flag reads a forecast: the observation and the computed sun times.
    const flags = dataLine(
      renderToStaticMarkup(createElement(AdvisoryPanel, { advisories: [], profile: 'Student', hasWindLimit: true })),
    );
    expect(flags).not.toContain('Open-Meteo');
    expect(flags).not.toContain(DATA_SOURCES.nwsForecast.label);
    expect(flags).toContain(DATA_SOURCES.computed.label);
  });
});

describe('the Open-Meteo credit', () => {
  const at = Date.parse('2026-09-25T12:00:00Z');
  const withWinds = summarizeParity(
    [{ kind: 'schulze', at: '2026-09-24T01:00:00Z', aligned: { rows: [{ ft: 1000, dDir: 1, dSpd: 0, dT: 0 }] } }] as never,
    at,
  );
  const usairnetOnly = summarizeParity(
    [{ kind: 'usairnet', at: '2026-09-24T01:00:05Z', v: 2, sameReport: true, fields: [{ name: 'clouds', same: true }] }] as never,
    at,
  );
  const parity = (state: 'ready' | 'loading' | 'missing' | 'error', summary = withWinds) =>
    renderToStaticMarkup(createElement(ParityPage, { summary: state === 'ready' ? summary : null, state }));

  it('credits Open-Meteo, links the licence and says its data are reworked, on every tab’s footer', () => {
    const html = renderToStaticMarkup(createElement(AppFooter));
    expect(html).toContain('>Weather data by Open-Meteo.com</a>');
    expect(html).toContain(LICENCE);
    // The fact of the change stays in view; what is changed is a link away.
    expect(html).toContain(', reworked by this dashboard (<a href="#about">how</a>).');
  });

  it('says what is changed, in full, on #about', () => {
    const html = renderToStaticMarkup(createElement(AboutPage));
    expect(html).toContain('>Weather data by Open-Meteo.com</a>');
    expect(html).toContain(LICENCE);
    expect(html).toContain('the winds aloft, the drift estimate, the 10-day outlook’s day rows, and the');
    expect(html).toContain('second cloud-cover figure on the Ceiling &amp; sky card');
    expect(html).toContain('interpolated from fixed heights and pressure levels to heights above the drop zone');
    expect(html).toContain('weather codes grouped into its own labels');
    expect(html).toContain('When it is unreachable the outlook comes from the NWS forecast and says so, the winds aloft and the drift keep their last answer, marked stale');
  });

  it('keeps the sign-off out of the sources line, last in the footer', () => {
    const html = renderToStaticMarkup(createElement(AppFooter));
    const data = html.slice(0, html.indexOf('<nav'));
    expect(data).toContain('Data: Iowa Environmental Mesonet');
    expect(data).not.toContain('Fly safe');
    expect(html.trimEnd()).toMatch(/<\/nav>Built for fun\. Fly safe\.<\/footer>$/);
  });

  // The maintainer, 2026-11-25: the footer "is getting huge. list the
  // links, but move much of the prose". Names in the footer; each page's
  // line, and the full credit, on #about.
  it('lists the pages behind the dashboard by name in the footer, with no line of description', () => {
    const html = renderToStaticMarkup(createElement(AppFooter));
    const nav = html.slice(html.indexOf('<nav'), html.indexOf('</nav>'));
    expect(SITE_PAGES.length).toBeGreaterThanOrEqual(7);
    expect(nav).toContain('<a href="#about">About this site</a>');
    for (const page of SITE_PAGES) {
      expect(nav).toContain(`href="${page.href}"`);
      expect(nav).toContain(`>${page.label}</a>`);
      expect(html).not.toContain(page.about.replace(/’/g, '’'));
    }
    // What used to stand here, in conditions that printed it: the credit's
    // long account and a page's description.
    expect(html).not.toContain('interpolated from fixed heights');
    expect(html).not.toContain('what nobody has checked yet');
    // Short: a credit line, the names, and a sign-off.
    const words = html.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length;
    expect(words).toBeLessThan(75);
  });

  it('gives each page its line on #about, and says who makes the site and how', () => {
    const html = renderToStaticMarkup(createElement(AboutPage));
    for (const page of SITE_PAGES) {
      expect(html).toContain(`href="${page.href}"`);
      expect(html).toContain(`>${page.label}</a><span class="muted small">: ${page.about}</span>`);
    }
    expect(html).toContain('written by AI coding agents (Anthropic’s Claude Code) at the maintainer’s direction');
    expect(html).toContain('no instructor or S&amp;TA has reviewed them');
    expect(html).toContain('<a href="#">back to the dashboard</a>');
  });

  it('credits the winds and quoted figures on #parity, which has no outlook or drift card', () => {
    // Any summary: the context notes quote Open-Meteo figures even with no
    // winds runs in it.
    for (const html of [parity('ready'), parity('ready', usairnetOnly)]) {
      expect(html).toContain('>Weather data by Open-Meteo.com</a>');
      expect(html).toContain(LICENCE);
      expect(html).toContain('this dashboard’s winds aloft and any other Open-Meteo figure this page');
      expect(html).toContain('Surface row included');
      expect(html).not.toContain('those cards');
    }
  });

  it('is left off #parity while it shows no summary', () => {
    for (const html of [parity('loading'), parity('missing'), parity('error')]) {
      expect(html).not.toContain('Weather data by Open-Meteo.com');
    }
  });
});

describe('Open-Meteo on #wind-errors', () => {
  it('credits it, links the licence, and says what the page does with it, when it draws Open-Meteo data', () => {
    const page = (sections: ReturnType<typeof surfaceSampleSection>[]) =>
      renderToStaticMarkup(
        createElement(WindErrorsPage, { data: { generatedAt: '2026-10-23T12:00:00.000Z', sections }, state: 'ready' }),
      );
    const html = page([surfaceSampleSection([])]);
    expect(html).toContain(DATA_SOURCES.openMeteo.url);
    expect(html).toContain(LICENCE);
    expect(html).toContain('This page shows it reworked: each value less KPMV');
    expect(page([])).not.toContain(DATA_SOURCES.openMeteo.url);
  });
});
