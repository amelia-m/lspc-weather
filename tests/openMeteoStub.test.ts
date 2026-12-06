import { describe, expect, it } from 'vitest';
import { OPEN_METEO_ROUTE, openMeteoLoadCost, openMeteoStubBody, stubOpenMeteo } from '../scripts/openMeteoStub';
import { coerceOpenMeteoTimes, normalizeOpenMeteo, normalizeOpenMeteoDaily, openMeteoDailyUrl, openMeteoWindsUrl } from '../src/domain/normalize';
import { interpolateWindsAloft } from '../src/domain/windsAloft';
import { SITE, WINDS_ALOFT_LEVELS_AGL } from '../src/config/site';

/* The sandbox's stand-in for Open-Meteo (the maintainer, 2026-12-06: "let's
 * be more intentional about rate of requests"). A stub that answered with
 * something the app cannot read would draw an empty card and pass for a
 * fault of the site, so its answers are held to the app's own readers. */
const winds = openMeteoWindsUrl(SITE.dz.lat, SITE.dz.lon);
const daily = openMeteoDailyUrl(SITE.dz.lat, SITE.dz.lon, SITE.timeZone);

describe('the sandbox’s stand-in for Open-Meteo', () => {
  it('answers the app’s winds request with a profile the app can draw', () => {
    const now = Date.now();
    const atNow = normalizeOpenMeteo(coerceOpenMeteoTimes(JSON.parse(openMeteoStubBody(winds))), now);
    const levels = interpolateWindsAloft(atNow.samples, SITE.dz.elevationFt, WINDS_ALOFT_LEVELS_AGL);
    expect(levels.length).toBeGreaterThan(3);
    // The hour it holds is the one the page looks for: the nearest to now.
    expect(Math.abs((atNow.validMs ?? 0) - now)).toBeLessThanOrEqual(3600_000);
  });

  it('answers the 10-day outlook’s request with days, not the winds’ answer', () => {
    expect(normalizeOpenMeteoDaily(JSON.parse(openMeteoStubBody(daily))).length).toBeGreaterThan(0);
    expect(openMeteoStubBody(daily)).not.toBe(openMeteoStubBody(winds));
  });

  it('covers both of the app’s requests by its route', () => {
    const prefix = OPEN_METEO_ROUTE.replace('**', '');
    expect(winds.startsWith(prefix)).toBe(true);
    expect(daily.startsWith(prefix)).toBe(true);
  });

  it('fulfils a routed request with the CORS header a page’s fetch needs, and counts it', async () => {
    let handler: ((route: never) => Promise<void>) | null = null;
    const counter = await stubOpenMeteo({ route: async (_url, h) => { handler = h as never; } });
    const sent: { status: number; headers: Record<string, string>; body: string }[] = [];
    const route = { request: () => ({ url: () => daily }), fulfill: async (r: (typeof sent)[number]) => { sent.push(r); } };
    await handler!(route as never);
    expect(counter.answered()).toBe(1);
    expect(sent[0].status).toBe(200);
    expect(sent[0].headers['access-control-allow-origin']).toBe('*');
    expect(sent[0].body).toBe(openMeteoStubBody(daily));
  });

  it('prices one load of the dashboard as Open-Meteo weighs its two requests', () => {
    // 9.6 for the winds and 1 for the outlook, read in Open-Meteo's server
    // source 2026-10-31 (docs/open-meteo-terms.md).
    expect(openMeteoLoadCost()).toBeCloseTo(10.6, 1);
  });
});
