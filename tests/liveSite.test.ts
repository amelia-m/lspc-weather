import { describe, expect, it } from 'vitest';
import { judgeLoad, overflowReport, pagePasses, type LoadObservation, type OverflowingBox } from '../src/domain/liveSite';
import { TAF_RELAY_FAILED } from '../src/domain/sourceProvenance';

const clean: LoadObservation = {
  page: 'jumpers',
  width: 390,
  pageErrors: [],
  ownFailures: [],
  otherFailures: [],
  consoleErrors: [],
  scrollWidth: 390,
  viewportWidth: 390,
  crashed: false,
  sources: [{ name: 'Observation', state: 'ok', meta: '2 min ago' }],
  checks: [{ name: 'radar image drew', ok: true }],
};

describe('judgeLoad', () => {
  it('finds nothing wrong with a clean load', () => {
    expect(judgeLoad(clean)).toEqual({ faults: [], notes: [] });
  });

  it('counts what a reader would meet as faults', () => {
    const v = judgeLoad({
      ...clean,
      pageErrors: ['TypeError: x is undefined'],
      crashed: true,
      ownFailures: ['404 /lspc-weather/favicon.svg'],
      scrollWidth: 348,
      viewportWidth: 320,
      sources: [
        { name: 'Observation', state: 'error', meta: 'error: HTTP 500' },
        { name: 'TAF', state: 'pending', meta: 'loading…' },
      ],
      checks: [{ name: 'radar image drew', ok: false, detail: 'naturalWidth 0' }],
    });
    expect(v.faults).toEqual([
      'script error: TypeError: x is undefined',
      'the error screen is showing',
      'site file not served: 404 /lspc-weather/favicon.svg',
      'scrolls sideways: 348 px wide in a 320 px viewport',
      'Observation: error: HTTP 500',
      'TAF: still loading when the check stopped waiting',
      'radar image drew: naturalWidth 0',
    ]);
  });

  it('counts the forecast hour stepper past its row as a fault before the page widens', () => {
    // Issue #249: at 320 px in the last half hour before midnight Central
    // the +1 h button sat past its row's box (298 px in the sandbox's font
    // against a box ending at 289) while the page was still 320 wide; the
    // page-width rule saw it only in the runner's wider font (323 px).
    const v = judgeLoad({ ...clean, width: 320, hourNavs: [{ box: 289, content: 280 }, { box: 289, content: 298 }] });
    expect(v.faults).toEqual(['forecast hour stepper 2 of 2 past its row: content to 298 px in a row ending at 289 px']);
    expect(judgeLoad({ ...clean, hourNavs: [{ box: 289, content: 298 }] }).faults).toEqual([
      'forecast hour stepper past its row: content to 298 px in a row ending at 289 px',
    ]);
    // A pixel of rounding, and a page with no stepper, count nothing.
    expect(judgeLoad({ ...clean, hourNavs: [{ box: 289, content: 290 }] }).faults).toEqual([]);
    expect(judgeLoad({ ...clean, hourNavs: [] }).faults).toEqual([]);
  });

  it('notes what may be the network or a late source, and does not count it', () => {
    const v = judgeLoad({
      ...clean,
      otherFailures: ['net::ERR_FAILED https://api.open-meteo.com/v1/forecast'],
      consoleErrors: ['Access to fetch … blocked by CORS policy'],
      sources: [{ name: 'Observation', state: 'stale', meta: 'stale' }],
      scrollWidth: 391,
    });
    expect(v.faults).toEqual([]);
    expect(v.notes).toEqual([
      'Observation: stale',
      'other host: net::ERR_FAILED https://api.open-meteo.com/v1/forecast',
      'console: Access to fetch … blocked by CORS policy',
    ]);
  });

  it('counts the relay’s own failure as a fault, by its flag, only where the relay serves the page', () => {
    const taf = (detail: string, flags: string[] = [], state: 'ok' | 'error' = 'ok') => ({
      ...clean,
      sources: [{ name: 'TAF', state, meta: state === 'ok' ? 'just now' : 'error: x', detail, flags }],
    });
    const relayDown = taf('fallback KOMA · KOFF fetch failed', [TAF_RELAY_FAILED]);
    expect(judgeLoad(relayDown, { relayServesOrigin: true }).faults).toEqual([
      'TAF: fallback KOMA · KOFF fetch failed (the TAF relay)',
    ]);
    // Without the relay, or for an origin it refuses by design, a note.
    expect(judgeLoad(relayDown)).toEqual({ faults: [], notes: ['TAF: fallback KOMA · KOFF fetch failed'] });
    // The words alone are not the fact: no flag, no fault.
    expect(judgeLoad(taf('fallback KOMA · KOFF fetch failed'), { relayServesOrigin: true }).faults).toEqual([]);
    // aviationweather.gov failing behind the relay is another host's outage.
    expect(judgeLoad(taf('fallback KOMA · KOFF upstream failed (502)'), { relayServesOrigin: true })).toEqual({
      faults: [],
      notes: ['TAF: fallback KOMA · KOFF upstream failed (502)'],
    });
    // Offutt's own gaps are nothing at all.
    expect(judgeLoad(taf('fallback KOMA · KOFF TAF ended'), { relayServesOrigin: true })).toEqual({ faults: [], notes: [] });
  });

  // The maintainer, 2026-12-06: "Note, run passes". Three of five runs on
  // GitHub that evening were refused for the runner's shared address.
  it('counts Open-Meteo refusing the checker’s address as a note, and any other winds error as a fault', () => {
    const winds = (meta: string) => judgeLoad({ ...clean, sources: [{ name: 'Winds aloft', state: 'error' as const, meta }] });
    const refused = winds('error: HTTP 429 for api.open-meteo.com');
    expect(refused.faults).toEqual([]);
    expect(refused.notes).toEqual(['Winds aloft: error: HTTP 429 for api.open-meteo.com (Open-Meteo refused this address; its limit, not the site)']);
    expect(winds('error: HTTP 500 for api.open-meteo.com').faults).toHaveLength(1);
    expect(winds('error: Failed to fetch').faults).toHaveLength(1);
    // Another host's 429 is that host's, and still a fault.
    expect(winds('error: HTTP 429 for api.weather.gov').faults).toHaveLength(1);
  });

  it('notes NOAA’s bucket failing behind the relay on the NBM row, and counts any other failure of the row', () => {
    const row = (meta: string) => ({ ...clean, sources: [{ name: 'NBM cloud base', state: 'error' as const, meta }] });
    expect(judgeLoad(row("error: NOAA's NBM bucket failed behind the relay (relay answered 502)"))).toEqual({
      faults: [],
      notes: ["NBM cloud base: error: NOAA's NBM bucket failed behind the relay (relay answered 502)"],
    });
    expect(judgeLoad(row('error: HTTP 530 for lspc-taf-relay.amelia-m.workers.dev')).faults).toEqual(['NBM cloud base: error: HTTP 530 for lspc-taf-relay.amelia-m.workers.dev']);
    // The relay's own 500 (a file read, the block not found: the bulletin's
    // header changed on 2026-11-03) is a fault, not the bucket's note.
    expect(judgeLoad(row('error: HTTP 500 for lspc-taf-relay.amelia-m.workers.dev/nbm/KPMV')).faults).toHaveLength(1);
  });

  it('reads the chip on the TAF row only', () => {
    const v = judgeLoad(
      { ...clean, sources: [{ name: 'Winds aloft', state: 'ok', meta: 'just now', detail: 'fallback KOFF fetch failed', flags: [TAF_RELAY_FAILED] }] },
      { relayServesOrigin: true },
    );
    expect(v).toEqual({ faults: [], notes: [] });
  });

  it('does not tell a row already in error twice', () => {
    const v = judgeLoad(
      {
        ...clean,
        sources: [{ name: 'TAF', state: 'error', meta: 'error: HTTP 500', detail: 'fallback KOMA · KOFF fetch failed', flags: [TAF_RELAY_FAILED] }],
      },
      { relayServesOrigin: true },
    );
    expect(v.faults).toEqual(['TAF: error: HTTP 500']);
    expect(v.notes).toEqual([]);
  });

  it('reads a page without the Data health card as having no sources to judge', () => {
    expect(judgeLoad({ ...clean, sources: null }).faults).toEqual([]);
  });
});

describe('overflowReport', () => {
  // A card past the edge because its strip is, because a column is: the
  // column is what to look at. A second, unrelated element sits further out.
  const boxes: OverflowingBox[] = [
    { path: 'div.panel', right: 323, width: 300, parent: null },
    { path: 'div.sky-scroll', right: 323, width: 290, parent: 0 },
    { path: 'div.sky-col', right: 323, width: 20, parent: 1 },
    { path: 'img.radar-img', right: 340, width: 340, parent: null },
  ];
  it('names the innermost elements past the edge, farthest out first', () => {
    expect(overflowReport(boxes)).toEqual([
      'img.radar-img (right edge 340 px, 340 px wide)',
      'div.sky-col (right edge 323 px, 20 px wide)',
    ]);
  });
  it('stops at the limit, and gives nothing for nothing', () => {
    const many = Array.from({ length: 8 }, (_, i) => ({ path: `p.x${i}`, right: 330 + i, width: 10, parent: null }));
    expect(overflowReport(many, 3).map((s) => s.split(' ')[0])).toEqual(['p.x7', 'p.x6', 'p.x5']);
    expect(overflowReport([])).toEqual([]);
  });
  it('is written into the sideways-scroll fault when the load recorded any', () => {
    const v = judgeLoad({ ...clean, scrollWidth: 323, viewportWidth: 320, overflowing: boxes });
    expect(v.faults).toEqual([
      'scrolls sideways: 323 px wide in a 320 px viewport; past the edge: img.radar-img (right edge 340 px, 340 px wide); div.sky-col (right edge 323 px, 20 px wide)',
    ]);
  });
});

describe('pagePasses', () => {
  it('passes a page when either load was clean, and fails it when both had faults', () => {
    const bad = { faults: ['x'], notes: [] };
    const good = { faults: [], notes: ['y'] };
    expect(pagePasses([bad, good])).toBe(true);
    expect(pagePasses([good])).toBe(true);
    expect(pagePasses([bad, bad])).toBe(false);
  });
});
