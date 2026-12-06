/**
 * Answer a browser page's Open-Meteo requests from the repo's test data, so
 * a look at the site from the sandbox costs Open-Meteo nothing.
 *
 * Why: Open-Meteo's free limit (10,000 calls a day, 5,000 an hour) is
 * counted by address, and the sandbox leaves by a pool of addresses it
 * shares with other tenants, so the day's allowance is often gone before
 * this repo asks for anything (CLAUDE.md, "Open-Meteo from the sandbox").
 * One load of the dashboard is charged 10.6 calls (the winds request weighs
 * 9.6, the 10-day outlook 1), and the live-site check loads the four pages
 * that show weather at three widths: about 130 calls a run (350 until
 * 2026-12-06, when every page of the app asked). Most looks from the sandbox are at the page's layout or
 * words, which the test data shows as well as a live answer does. So here
 * the stub is the default (the maintainer, 2026-12-06: "let's be more
 * intentional about rate of requests") and a live call is asked for by
 * name, with its cost said first. A GitHub runner has its own address and
 * never uses this.
 *
 * What a stubbed load does not show: that Open-Meteo answered, and what it
 * said. Say so when reporting a check made this way.
 */
import { OPEN_METEO_FIXTURE } from '../src/api/fixtures/openMeteo';
import { OPEN_METEO_DAILY_FIXTURE } from '../src/api/fixtures/openMeteoDaily';
import { openMeteoDailyUrl, openMeteoWindsUrl } from '../src/domain/normalize';
import { openMeteoCallWeight } from '../src/domain/openMeteoUsage';
import { SITE } from '../src/config/site';

/** Every request the app makes to Open-Meteo's API (src/api/openMeteo.ts). */
export const OPEN_METEO_ROUTE = 'https://api.open-meteo.com/**';

/** The test data for one request: the 10-day outlook's for a request that
 *  asks for daily values, the winds' for any other. The fixtures set their
 *  hours from the clock when this module is imported, so a run started now
 *  holds the hour the page will look for. */
export function openMeteoStubBody(url: string): string {
  return JSON.stringify(new URL(url).searchParams.has('daily') ? OPEN_METEO_DAILY_FIXTURE : OPEN_METEO_FIXTURE);
}

/** What Open-Meteo charges one load of the dashboard, in its own calls: the
 *  two requests the app makes, weighed as its server weighs them. */
export function openMeteoLoadCost(): number {
  return (
    openMeteoCallWeight(openMeteoWindsUrl(SITE.dz.lat, SITE.dz.lon)) +
    openMeteoCallWeight(openMeteoDailyUrl(SITE.dz.lat, SITE.dz.lon, SITE.timeZone))
  );
}

interface Routable {
  route(
    url: string,
    handler: (route: {
      request(): { url(): string };
      fulfill(response: { status: number; contentType: string; headers: Record<string, string>; body: string }): Promise<void>;
    }) => Promise<void>,
  ): Promise<void>;
}

/** Route a Playwright page's or context's Open-Meteo requests to the test
 *  data. Returns a counter of the requests answered, to report with the
 *  check. The CORS header is the one Open-Meteo sends: without it the
 *  page's fetch is refused by the browser. */
export async function stubOpenMeteo(target: Routable): Promise<{ answered(): number }> {
  let n = 0;
  await target.route(OPEN_METEO_ROUTE, async (route) => {
    n += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: openMeteoStubBody(route.request().url()),
    });
  });
  return { answered: () => n };
}
