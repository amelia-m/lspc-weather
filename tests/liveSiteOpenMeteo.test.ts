import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  OPEN_METEO_ROWS,
  WEATHER_HOSTS,
  isOpenMeteoTimeout,
  judgeLoad,
  openMeteoNeverAnswered,
  weatherHostOf,
  weatherRequestFault,
  type LoadObservation,
} from '../src/domain/liveSite';
import { DataFreshness } from '../src/components/DataFreshness';
import { DATA_SOURCES } from '../src/config/sources';
import { TAF_RELAY_URL, connectSources } from '../src/config/tafRelay';
import type { SourceKey, SourceStatus } from '../src/domain/types';

/* Two rules of the live-site check, both of 2026-12-09: Open-Meteo timing
 * out from the check's address is a note, and a page that shows no weather
 * asking a weather host is a fault. */

const clean: LoadObservation = {
  page: 'Jumpers',
  width: 390,
  pageErrors: [],
  ownFailures: [],
  otherFailures: [],
  consoleErrors: [],
  scrollWidth: 390,
  viewportWidth: 390,
  crashed: false,
  sources: [{ name: 'Observation', state: 'ok', meta: '2 min ago' }],
  checks: [],
};

// A failed request as scripts/liveSite.ts writes it: the reason, then the
// address with its query cut.
const TIMED_OUT = 'net::ERR_TIMED_OUT https://api.open-meteo.com/v1/forecast?…';
const FAILED = 'net::ERR_FAILED https://api.open-meteo.com/v1/forecast?…';

const load = (name: string, meta: string, otherFailures: string[] = []) =>
  judgeLoad({ ...clean, otherFailures, sources: [{ name, state: 'error', meta }] });

describe('Open-Meteo timing out from the check’s address', () => {

  // docs/live-checks-tally.md, "Taken again, 2026-12-07": 8 of a month's 15
  // failed runs were this, each failing the check for nothing of the site's.
  it('is a note when the row reads "Failed to fetch" and the load saw Open-Meteo’s requests time out', () => {
    const v = load('Winds aloft', 'error: Failed to fetch', [TIMED_OUT, TIMED_OUT, TIMED_OUT]);
    expect(v.faults).toEqual([]);
    expect(v.notes[0]).toBe('Winds aloft: error: Failed to fetch (Open-Meteo timed out from this address; not the site)');
    expect(load('10-day outlook', 'error: Failed to fetch', [TIMED_OUT]).faults).toEqual([]);
  });

  it('is a note when the row’s own text names the timeout and the host', () => {
    // The app's own 20 s limit (TimeoutError, src/api/http.ts): the request
    // is abandoned, so the load's failures hold nothing of it.
    const v = load('Winds aloft', 'error: Request timed out after 20 s (api.open-meteo.com)');
    expect(v.faults).toEqual([]);
    expect(v.notes).toEqual(['Winds aloft: error: Request timed out after 20 s (api.open-meteo.com) (Open-Meteo timed out from this address; not the site)']);
  });

  it('stays a fault on "Failed to fetch" with nothing to say Open-Meteo timed out', () => {
    // Nothing failed that the check saw.
    expect(load('Winds aloft', 'error: Failed to fetch').faults).toEqual(['Winds aloft: error: Failed to fetch']);
    // Another host timed out, not Open-Meteo.
    expect(load('Winds aloft', 'error: Failed to fetch', ['net::ERR_TIMED_OUT https://api.weather.gov/points/…']).faults).toHaveLength(1);
    // A host that only carries the name in its address.
    expect(load('Winds aloft', 'error: Failed to fetch', ['net::ERR_TIMED_OUT https://example.org/api.open-meteo.com/']).faults).toHaveLength(1);
    // Open-Meteo failed another way: a CORS refusal or a blocked request is
    // ERR_FAILED, and it reads "Failed to fetch" on the row as well.
    expect(load('Winds aloft', 'error: Failed to fetch', [FAILED]).faults).toHaveLength(1);
    // Both on one load: nothing says which attempt the row's error is.
    expect(load('Winds aloft', 'error: Failed to fetch', [TIMED_OUT, FAILED]).faults).toHaveLength(1);
    // An HTTP status among the failures is not a timeout either.
    expect(load('Winds aloft', 'error: Failed to fetch', ['503 https://api.open-meteo.com/v1/forecast?…']).faults).toHaveLength(1);
  });

  it('stays a fault for any other error on the row, whatever timed out on the load', () => {
    for (const meta of ['error: HTTP 500 for api.open-meteo.com', 'error: HTTP 503 for api.open-meteo.com', 'error: Unexpected token < in JSON at position 0']) {
      expect(load('Winds aloft', meta, [TIMED_OUT]).faults, meta).toEqual([`Winds aloft: ${meta}`]);
    }
    // Another host's own timeout, named on the row.
    expect(load('Winds aloft', 'error: Request timed out after 12 s (api.weather.gov)').faults).toHaveLength(1);
  });

  it('is asked only of the rows read from Open-Meteo', () => {
    // The same words on the NWS row are api.weather.gov's failure.
    expect(load('NWS forecast', 'error: Failed to fetch', [TIMED_OUT]).faults).toEqual(['NWS forecast: error: Failed to fetch']);
    expect(isOpenMeteoTimeout({ name: 'TAF', meta: 'error: Request timed out after 20 s (api.open-meteo.com)' }, [])).toBe(false);
  });

  it('names the rows as the Data health card does', () => {
    // The list is written in the domain, the labels in the component: the
    // rows linked to Open-Meteo on the card are the list, no more or fewer.
    const ok: SourceStatus = { ok: true, fetchedAt: null, stale: false, error: null, pending: false };
    const status = Object.fromEntries(
      (['metar', 'nws', 'windsAloft', 'taf', 'daily', 'nbm', 'nbs'] as SourceKey[]).map((k) => [k, ok]),
    ) as Record<SourceKey, SourceStatus>;
    const html = renderToStaticMarkup(createElement(DataFreshness, { status, lastUpdated: null, onRefresh: () => {}, now: 0 }));
    const linked = html
      .split('<li ')
      .slice(1)
      .map((li) => /<span class="source-name"><a href="([^"]+)"[^>]*>([^<]+)<\/a>/.exec(li))
      .filter((m) => m?.[1] === DATA_SOURCES.openMeteo.url)
      .map((m) => m?.[2]);
    expect(linked).toEqual([...OPEN_METEO_ROWS]);
  });
});

describe('a page that shows no weather asking a weather host', () => {
  it('watches every host the app’s fetchers call, and the radar image’s', () => {
    expect(WEATHER_HOSTS).toEqual(expect.arrayContaining(['api.open-meteo.com', 'api.weather.gov', 'mesonet.agron.iastate.edu', 'radar.weather.gov']));
    for (const origin of connectSources()) expect(WEATHER_HOSTS).toContain(new URL(origin).host);
    expect(WEATHER_HOSTS).toContain(new URL(TAF_RELAY_URL!).host);
  });

  it('tells a weather host’s address from any other', () => {
    expect(weatherHostOf('https://api.open-meteo.com/v1/forecast?latitude=40.9')).toBe('api.open-meteo.com');
    expect(weatherHostOf('https://radar.weather.gov/ridge/standard/KOAX_loop.gif')).toBe('radar.weather.gov');
    // The site's own files, the map tiles, the public site of a source, and
    // a host with a weather host's name inside its path.
    for (const url of [
      'https://amelia-m.github.io/lspc-weather/parity/summary.json',
      'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/14/1/1',
      'https://open-meteo.com/',
      'https://example.org/api.open-meteo.com/v1/forecast',
      'data:image/png;base64,AAAA',
      'not an address',
    ]) {
      expect(weatherHostOf(url), url).toBeNull();
    }
  });

  it('is a fault that names each host and how often it was asked', () => {
    const v = judgeLoad({
      ...clean,
      page: 'Canopy',
      sources: null,
      showsWeather: false,
      weatherRequests: ['api.open-meteo.com', 'mesonet.agron.iastate.edu', 'api.open-meteo.com'],
    });
    expect(v.faults).toEqual(['a page that shows no weather asked a weather host: api.open-meteo.com (2 requests), mesonet.agron.iastate.edu (1 request)']);
  });

  it('is nothing on a page that shows weather, a page not of the app, or a page that asked none', () => {
    const asked = ['api.open-meteo.com', 'api.weather.gov'];
    expect(judgeLoad({ ...clean, showsWeather: true, weatherRequests: asked }).faults).toEqual([]);
    // The static pages carry no answer: the rule is not asked of them.
    expect(judgeLoad({ ...clean, weatherRequests: asked }).faults).toEqual([]);
    expect(judgeLoad({ ...clean, showsWeather: false, weatherRequests: [] }).faults).toEqual([]);
    expect(weatherRequestFault(false, [])).toBeNull();
  });
});

describe('a run in which Open-Meteo answered no page', () => {
  it('is told from the loads themselves: a timeout note marks its load, an answered load and a faulted one do not', () => {
    expect(load('Winds aloft', 'error: Failed to fetch', [TIMED_OUT]).openMeteoTimedOut).toBe(true);
    expect(judgeLoad(clean).openMeteoTimedOut).toBeUndefined();
    expect(load('Winds aloft', 'error: Failed to fetch', [FAILED]).openMeteoTimedOut).toBeUndefined();
  });

  it('fails when every load that shows weather passed only by the timeout note', () => {
    expect(openMeteoNeverAnswered([{ openMeteoTimedOut: true }, { openMeteoTimedOut: true }])).toBe(true);
  });

  it('is a note still when one load was answered, or the run loaded no page that shows weather', () => {
    expect(openMeteoNeverAnswered([{ openMeteoTimedOut: true }, {}])).toBe(false);
    expect(openMeteoNeverAnswered([{}, {}])).toBe(false);
    expect(openMeteoNeverAnswered([])).toBe(false);
  });
});
