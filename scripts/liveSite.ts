/**
 * Load the deployed site in a browser and say whether a reader would meet a
 * fault: every page (Jumpers, Pilots, Canopy, two pages of the trial layout at beta/, #citations, #parity, #wind-errors, #winds-method, #about, #share, the
 * ceiling-error page and, since 2026-11-11, the talk) at 1280, 390, and 320 px,
 * live data. Since 2026-12-09 it also counts each page's requests to the
 * weather hosts, and a page of the app that shows no weather fails on one. What counts as a fault is src/domain/liveSite.ts; this file
 * drives the browser and prints.
 * Run daily and after each deploy by .github/workflows/live-site.yml, which
 * opens an issue labelled `live-site` when a page fails.
 *
 *   npx tsx scripts/liveSite.ts
 *
 * The sandbox's browser trusts the egress proxy only when told its CA keys
 * (CLAUDE.md, "The deployed site in a browser"); there, run with
 *   LIVE_SPKI=<hashes> LIVE_USE_PROXY=1 \
 *   PLAYWRIGHT_MODULE=/opt/node22/lib/node_modules/playwright/index.mjs \
 *   CHROMIUM_PATH=<the browser under /opt/pw-browsers, which moves with the image>
 * A GitHub runner needs none of that.
 *
 * From the sandbox (LIVE_USE_PROXY set) the pages' Open-Meteo requests are
 * answered from the repo's test data unless LIVE_OPEN_METEO=live is given:
 * its limit is counted by address, the sandbox shares its addresses, and a
 * full run is about 130 of the day's 10,000 calls (scripts/openMeteoStub.ts).
 * A run made that way says so, and has not checked Open-Meteo's own answer.
 * LIVE_OPEN_METEO=stub does the same anywhere; a runner sets neither.
 *
 * LIVE_PAGES names the pages to check ("Jumpers,Parity"); unset, all.
 * LIVE_SITE_URL names another site to check, such as a local build served
 * over http. LIVE_CLOCK (an ISO instant) pins the browser's clock, in the
 * DZ's time zone, before each load: the workflow's second leg builds the
 * fixture site and checks it with the clock at 11:45 PM Central, the half
 * hour in which the forecast hour stepper's readout carries a weekday and
 * once pushed its +1 h button off a 320 px page (issue #249, 2026-10-31),
 * which the daily run, in the morning, never met. The fixtures anchor
 * their hours to the page's Date.now(), so a pinned clock still finds an
 * hour. Against live data a pinned clock would pick a forecast hour the
 * data does not hold, so the live leg never sets it.
 *
 * Exit status 1 when any page fails at any width (on both of its loads).
 */
// The functions handed to page.evaluate run in the page, so they need the
// DOM's types; the scripts' tsconfig has only Node's.
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import {
  disclaimerWalkFaults,
  judgeLoad,
  openMeteoNeverAnswered,
  pagePasses,
  weatherHostOf,
  type DisclaimerWalk,
  type LoadObservation,
  type LoadVerdict,
  type SourceRow,
} from '../src/domain/liveSite';
import { TAF_RELAY_SET } from '../src/config/tafRelay';
import { collectOverflowing, measureHourNavs } from './liveSiteDom';
import { ALLOWED_ORIGINS as RELAY_ORIGINS } from '../relay/src/station';
import { SITE, SITE_URL } from '../src/config/site';
import { SHARE_QR_ROWS } from '../src/config/shareQrRows';
import { qrDarkRuns } from '../src/domain/qrPath';
import { DISCLAIMER_ACK_LABEL } from '../src/domain/disclaimerSeen';
import { OPEN_METEO_ROUTE, openMeteoLoadCost, stubOpenMeteo } from './openMeteoStub';
import { routeOf, routeShowsWeather } from '../src/config/views';
import { openMeteoCallWeight } from '../src/domain/openMeteoUsage';

// `||`, not `??`: the workflow sets both from a matrix expression that is
// the empty string on the live leg.
const BASE = process.env.LIVE_SITE_URL || SITE_URL;
const CLOCK = process.env.LIVE_CLOCK ? new Date(process.env.LIVE_CLOCK) : null;
if (CLOCK && Number.isNaN(CLOCK.getTime())) {
  console.error(`LIVE_CLOCK is not an ISO instant: ${process.env.LIVE_CLOCK}`);
  process.exit(2);
}
const OPEN_METEO_MODE = process.env.LIVE_OPEN_METEO || (process.env.LIVE_USE_PROXY ? 'stub' : 'live');
if (OPEN_METEO_MODE !== 'stub' && OPEN_METEO_MODE !== 'live') {
  console.error(`LIVE_OPEN_METEO is "stub" or "live", not: ${process.env.LIVE_OPEN_METEO}`);
  process.exit(2);
}
const STUB_OPEN_METEO = OPEN_METEO_MODE === 'stub';
let openMeteoStubbed = 0;
// What a live run sent, counted from the pages' own requests: a fixture
// build (the late-evening leg) sends none, whatever this script expects.
let openMeteoSent = 0;
let openMeteoSentCalls = 0;
const OPEN_METEO_API = OPEN_METEO_ROUTE.replace('**', '');
let openMeteoRefused = 0;
let openMeteoRefusal: string | null = null;
let openMeteoRefusalRead: Promise<void> = Promise.resolve();
const PAGES: { name: string; path: string }[] = [
  { name: 'Jumpers', path: '' },
  { name: 'Pilots', path: '#pilots' },
  { name: 'Canopy', path: '#canopy' },
  // The trial layout (option C, src/domain/trialNav.ts): the build's copy of
  // the page at beta/, which Pages serves only if the file is there. Its
  // first page, and the one whose two cards share an hour.
  { name: 'Trial: Now', path: 'beta/' },
  { name: 'Trial: Hourly', path: 'beta/#aloft' },
  { name: 'Citations', path: '#citations' },
  { name: 'Parity', path: '#parity' },
  { name: 'Wind errors', path: '#wind-errors' },
  { name: 'Winds method', path: '#winds-method' },
  { name: 'About', path: '#about' },
  { name: 'Share', path: '#share' },
  { name: 'Ceiling errors', path: 'ceiling-errors/index.html' },
  // The talk, a reveal.js deck in one file (public/talk/, scripts/renderTalk.sh).
  { name: 'Talk', path: 'talk/index.html' },
];
const WIDTHS = [1280, 390, 320];
// The least the Share page's QR code may measure, a side, quiet zone
// included: the maintainer's figure for a phone (2026-11-30). At 320 px the
// card leaves it 258.
const SHARE_QR_MIN_PX = 240;
// How long a card may stay pending before the check counts it. The app
// polls the observation every 2 minutes; the first fetch of every source
// has come back within 20 seconds in every load from the sandbox.
const SETTLE_MS = 60_000;

// The module path is an argument so the sandbox can name its global copy;
// on a runner the workflow installs `playwright` beside the script.
const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await pw.chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  // The proxy is given as Chromium's own flags, not Playwright's `proxy`
  // option: Playwright adds a rule sending localhost through the proxy too,
  // which answered a local build (LIVE_SITE_URL=http://localhost:…) 405.
  args: [
    ...(process.env.LIVE_SPKI ? [`--ignore-certificate-errors-spki-list=${process.env.LIVE_SPKI}`] : []),
    ...(process.env.LIVE_USE_PROXY && process.env.HTTPS_PROXY
      ? [`--proxy-server=${process.env.HTTPS_PROXY}`, '--proxy-bypass-list=localhost;127.0.0.1']
      : []),
  ],
});
const siteOrigin = new URL(BASE).origin;
// The `#` part of a page's path, which names its route (src/config/views.ts).
const hashOf = (pagePath: string): string => (pagePath.includes('#') ? pagePath.slice(pagePath.indexOf('#')) : '');

async function load(page: { name: string; path: string }, width: number): Promise<LoadObservation> {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, ...(CLOCK ? { timezoneId: SITE.timeZone } : {}) });
  // Installed before the page loads, so the fixtures (anchored to
  // Date.now() at import) and the hour chosen as nearest the clock both
  // see the pinned time; the clock runs on from it.
  if (CLOCK) await ctx.clock.install({ time: CLOCK });
  const stub = STUB_OPEN_METEO ? await stubOpenMeteo(ctx) : null;
  const p = await ctx.newPage();
  const o: LoadObservation = {
    page: page.name,
    width,
    pageErrors: [],
    ownFailures: [],
    otherFailures: [],
    consoleErrors: [],
    scrollWidth: 0,
    viewportWidth: width,
    crashed: false,
    sources: null,
    checks: [],
    // The static pages are not the app and have no route to ask.
    showsWeather: page.path.endsWith('.html') ? undefined : routeShowsWeather(routeOf(hashOf(page.path))),
    weatherRequests: [],
  };
  const own = (url: string) => url.startsWith(siteOrigin);
  const short = (url: string) => url.replace(/\?.*$/, '?…').slice(0, 120);
  p.on('pageerror', (e: Error) => o.pageErrors.push(e.message.slice(0, 200)));
  // Every request to a weather host, for the whole life of the page: the
  // pop-up's walk on Canopy loads it again, and a fetch started by that
  // second load is the page's too. A request the stub answers is counted
  // all the same, since the page asked.
  p.on('request', (r: { url(): string }) => {
    const host = weatherHostOf(r.url());
    if (host) o.weatherRequests?.push(host);
  });
  if (!stub)
    p.on('request', (r: { url(): string }) => {
      if (!r.url().startsWith(OPEN_METEO_API)) return;
      openMeteoSent += 1;
      openMeteoSentCalls += openMeteoCallWeight(r.url());
    });
  p.on('console', (m: { type(): string; text(): string }) => {
    if (m.type() === 'error') o.consoleErrors.push(m.text().slice(0, 160));
  });
  p.on('response', (r: { status(): number; url(): string; text(): Promise<string> }) => {
    if (r.status() >= 400) (own(r.url()) ? o.ownFailures : o.otherFailures).push(`${r.status()} ${short(r.url())}`);
    // Which of Open-Meteo's limits refused the runner's address (a minute's,
    // an hour's, a day's): its answer says, and the status alone does not.
    // Two runs were refused on 2026-12-06 and the logs kept only "429".
    if (r.status() === 429 && r.url().startsWith(OPEN_METEO_API)) {
      openMeteoRefused += 1;
      if (openMeteoRefusal === null) {
        openMeteoRefusal = '';
        openMeteoRefusalRead = r
          .text()
          .then((body) => {
            openMeteoRefusal = body.replace(/\s+/g, ' ').slice(0, 200);
          })
          .catch(() => undefined);
      }
    }
  });
  p.on('requestfailed', (r: { url(): string; failure(): { errorText: string } | null }) => {
    // A request the page itself abandoned (a navigation, an aborted retry)
    // is not a failure of the server.
    const why = r.failure()?.errorText ?? 'failed';
    if (why === 'net::ERR_ABORTED') return;
    (own(r.url()) ? o.ownFailures : o.otherFailures).push(`${why} ${short(r.url())}`);
  });
  // Anything that throws from here on (a crashed tab, a navigation that
  // destroys the page's context) is a fault of this load, not the end of
  // the run: the other pages and widths are still checked, and this one
  // gets its second load.
  try {
    await observe(p, page, o);
  } catch (e) {
    o.pageErrors.push(`the check could not read the page: ${(e as Error).message.split('\n')[0]}`);
  } finally {
    if (stub) openMeteoStubbed += stub.answered();
    await ctx.close().catch(() => undefined);
  }
  return o;
}

async function observe(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Playwright's types are not installed here
  p: any,
  page: { name: string; path: string },
  o: LoadObservation,
): Promise<void> {
  try {
    await p.goto(BASE + page.path, { waitUntil: 'networkidle', timeout: 90_000 });
  } catch (e) {
    o.pageErrors.push(`page did not load: ${(e as Error).message.split('\n')[0]}`);
  }
  // Scroll to the end and back so lazily loaded images (the radar loop) are
  // asked for, then wait for the Data health card to settle.
  await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await p.waitForTimeout(1500);
  await p.evaluate(() => window.scrollTo(0, 0));
  await p
    .waitForFunction(() => !document.querySelector('li.source.pending'), null, { timeout: SETTLE_MS })
    .catch(() => undefined);
  await p.waitForTimeout(2000);

  const seen = await p.evaluate(() => {
    const text = document.body.innerText;
    const rows = [...document.querySelectorAll('li.source')].map((li) => ({
      name: (li.querySelector('.source-name')?.textContent ?? '').trim().split('\n')[0],
      state: (li.className.split(' ').find((c: string) => c !== 'source') ?? 'idle') as SourceRow['state'],
      meta: (li.querySelector('.source-meta')?.textContent ?? '').trim(),
      // The chip's label and its text run together in textContent
      // ("fallbackKOMA · …"), so a space goes between them.
      detail:
        (li.querySelector('.source-detail')?.textContent ?? '')
          .replace(/\s+/g, ' ')
          .trim()
          .replace(/^(primary|fallback)(?=\S)/, '$1 ') || undefined,
      flags: (li.getAttribute('data-flags') ?? '').split(' ').filter(Boolean),
    }));
    const radar = document.querySelector<HTMLImageElement>('img.radar-img');
    const qr = document.querySelector('svg.share-qr');
    const qrBox = qr?.getBoundingClientRect();
    return {
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
      crashed: text.includes('Something went wrong'),
      rows,
      radar: radar ? { complete: radar.complete, natural: radar.naturalWidth } : null,
      radarFailed: text.includes('Radar image unavailable'),
      paritySummary: text.includes('The summary could not be read') ? 'error' : text.includes('Loading the latest summary') ? 'loading' : 'ok',
      windErrors: text.includes('The wind figures could not be read')
        ? 'error'
        : text.includes('Loading the wind figures')
          ? 'loading'
          : text.includes('No wind figures have been published')
            ? 'missing'
            : document.querySelectorAll('svg.werr-svg').length,
      ceilingMeta: document.querySelector('#meta .error')?.textContent ?? null,
      ceilingCharts: document.querySelectorAll('#ch-size svg, #ch-spread svg, #ch-band svg').length,
      panels: document.querySelectorAll('.panel').length,
      slides: document.querySelectorAll('.reveal .slides section').length,
      hourNavs: document.querySelector('.fc-nav') != null,
      sectionBar: [...document.querySelectorAll('nav.section-bar button')].map((b) => (b.textContent ?? '').trim()),
      placeBar: [...document.querySelectorAll('nav.place-bar a')].map((a) => (a.textContent ?? '').trim() + (a.getAttribute('aria-current') ? '*' : '')),
      flagBar: ((d) => (d ? { open: d.open, text: (d.querySelector('summary')?.textContent ?? '').trim() } : null))(
        document.querySelector<HTMLDetailsElement>('details.flag-bar'),
      ),
      cardIds: [...document.querySelectorAll('[data-card]')].map((c) => c.getAttribute('data-card') ?? ''),
      canopyCards: ['Exit weight & wing loading', 'Canopy Risk Quotient'].filter((t) => text.includes(t)).length,
      advisoryList: document.querySelector('.advisory-panel') != null,
      // The banner above the flags: whether it is the short line, and the
      // buttons it offers.
      banner: ((d) =>
        d
          ? {
              short: d.classList.contains('disclaimer-short'),
              buttons: [...d.querySelectorAll('button')].map((b) => (b.textContent ?? '').trim()),
            }
          : null)(document.querySelector('.disclaimer')),
      // The Share page's code as drawn: its box, how many runs of dark
      // modules its path holds (one subpath each), and where the address
      // under it leads.
      share: qrBox
        ? {
            width: Math.round(qrBox.width),
            height: Math.round(qrBox.height),
            right: Math.round(qrBox.right),
            runs: (qr?.querySelector('path')?.getAttribute('d') ?? '').split('M').length - 1,
            href: document.querySelector('.share-url a')?.getAttribute('href') ?? null,
          }
        : null,
    };
  });
  if (seen.hourNavs) o.hourNavs = await p.evaluate(measureHourNavs);
  o.scrollWidth = seen.scrollWidth;
  o.viewportWidth = seen.viewportWidth;
  // Which elements, when the page is wider than the viewport: issue #208
  // (2026-10-24) recorded the width alone and could not be traced.
  if (seen.scrollWidth > seen.viewportWidth + 1) o.overflowing = await p.evaluate(collectOverflowing);
  o.crashed = seen.crashed;
  o.sources = seen.rows.length ? seen.rows : null;
  if (page.name === 'Jumpers') {
    o.checks.push({
      name: 'radar image drew',
      ok: !seen.radarFailed && !!seen.radar?.complete && (seen.radar?.natural ?? 0) > 0,
      detail: seen.radarFailed ? 'the card says the image is unavailable' : `naturalWidth ${seen.radar?.natural ?? 'no image'}`,
    });
  }
  if (['Jumpers', 'Pilots', 'Canopy'].includes(page.name) || page.name.startsWith('Trial: ')) {
    // A browser that has not tapped the note's button (this one never has)
    // is shown the note in full, with the button that shortens it (since
    // 2026-11-30; src/domain/disclaimerSeen.ts, which holds the button's
    // words). The short line on a first visit is the fault: a reader who
    // never saw the note.
    o.checks.push({
      name: 'the note above the flags is in full on a first visit',
      ok: seen.banner != null && !seen.banner.short && seen.banner.buttons.join() === DISCLAIMER_ACK_LABEL,
      detail: seen.banner ? `${seen.banner.short ? 'the short line' : 'in full'}; buttons: ${seen.banner.buttons.join(', ') || 'none'}` : 'no note',
    });
  }
  if (page.name === 'Jumpers' || page.name === 'Pilots') {
    // The layout since 2026-11-27: the bar that jumps between the tab's
    // sections, five places.
    o.checks.push({
      name: 'the section bar drew',
      ok: seen.sectionBar.length === 5,
      detail: seen.sectionBar.length ? seen.sectionBar.join(', ') : 'no bar',
    });
  } else if (page.name !== 'Talk' && page.name !== 'Ceiling errors') {
    // And on no page without sections: Canopy and the pages behind the dashboard.
    o.checks.push({ name: 'no section bar on a page without sections', ok: seen.sectionBar.length === 0, detail: seen.sectionBar.join(', ') || undefined });
  }
  if (page.name.startsWith('Trial: ')) {
    // The trial: its five places with this page marked, the flags as a bar
    // (open on Now, closed elsewhere, and never an empty summary: closed it
    // has to name what is flagged), and the page's own cards.
    const here = page.name.slice('Trial: '.length);
    o.checks.push({
      name: 'the trial drew its five places with this one marked',
      ok: seen.placeBar.length === 5 && seen.placeBar.includes(`${here}*`),
      detail: seen.placeBar.join(', ') || 'no bar',
    });
    o.checks.push({
      name: 'the trial drew its flag bar',
      ok: seen.flagBar != null && seen.flagBar.text.length > 0 && seen.flagBar.open === (here === 'Now'),
      detail: seen.flagBar ? `${seen.flagBar.open ? 'open' : 'closed'}: ${seen.flagBar.text.slice(0, 60)}` : 'no flag bar',
    });
    const want = here === 'Now' ? 'windsAloft' : 'hourly';
    o.checks.push({ name: 'the trial page drew its cards', ok: seen.cardIds[0] === want, detail: seen.cardIds.join(', ') || 'no cards' });
  } else if (page.name !== 'Talk' && page.name !== 'Ceiling errors') {
    // The standard layout carries none of the trial's pieces.
    o.checks.push({ name: 'no trial bar on a standard page', ok: seen.placeBar.length === 0 && seen.flagBar == null, detail: seen.placeBar.join(', ') || undefined });
  }
  if (page.name === 'Canopy') {
    // The tab about the wing: both its cards, and none of the weather's
    // lists, which would read as bearing on a wing-loading sum.
    o.checks.push({
      name: 'the Canopy tab drew its two cards and no weather list',
      ok: seen.canopyCards === 2 && seen.rows.length === 0 && !seen.advisoryList,
      detail: `${seen.canopyCards} of 2 cards, ${seen.rows.length} Data health rows, advisory list ${seen.advisoryList ? 'shown' : 'absent'}`,
    });
  }
  if (page.name === 'Share') {
    // The code drew whole (every run of dark modules the committed rows
    // hold), square, at a size a phone can scan, inside the page; and the
    // address under it is the deployed site's even on a build served
    // somewhere else, as the fixture leg's is.
    const runs = qrDarkRuns(SHARE_QR_ROWS).length;
    const s = seen.share;
    o.checks.push({
      name: 'the QR code drew',
      ok:
        s != null &&
        s.runs === runs &&
        s.width >= SHARE_QR_MIN_PX &&
        Math.abs(s.width - s.height) <= 1 &&
        s.right <= seen.viewportWidth,
      detail: s
        ? `${s.runs} of ${runs} runs of modules, ${s.width} x ${s.height} px (at least ${SHARE_QR_MIN_PX}), right edge at ${s.right} of ${seen.viewportWidth} px`
        : 'no code on the page',
    });
    o.checks.push({ name: 'the address under the code is the deployed site', ok: s?.href === SITE_URL, detail: s?.href ?? 'no link' });
  }
  if (page.name === 'Parity') o.checks.push({ name: 'parity summary loaded', ok: seen.paritySummary === 'ok', detail: seen.paritySummary });
  if (page.name === 'Wind errors') {
    o.checks.push({
      name: 'wind figures drew',
      ok: typeof seen.windErrors === 'number' && seen.windErrors > 0,
      detail: typeof seen.windErrors === 'number' ? `${seen.windErrors} charts` : seen.windErrors,
    });
  }
  if (page.name === 'Ceiling errors') {
    o.checks.push({ name: 'ceiling data file loaded', ok: seen.ceilingMeta == null, detail: seen.ceilingMeta ?? undefined });
    o.checks.push({ name: 'ceiling charts drew', ok: seen.ceilingCharts === 3, detail: `${seen.ceilingCharts} of 3` });
  } else if (page.name === 'Talk') {
    // A deck, not the app: no cards, no Data health card. The slides are
    // in the file, so fewer than a dozen means the file did not load whole.
    o.checks.push({ name: 'the deck rendered', ok: seen.slides >= 12, detail: `${seen.slides} slides` });
  } else {
    o.checks.push({ name: 'cards rendered', ok: seen.panels > 0, detail: `${seen.panels} panels` });
  }
  if (page.name === 'Canopy') {
    // The pop-up worked as a reader would work it. On Canopy because it
    // carries the note and asks no weather host anything, so the reload
    // costs Open-Meteo nothing; and last on the page, since it changes it.
    // No reload under a pinned clock. The first run on a runner (2026-12-07)
    // failed there at two widths of three, "the tap did not hold over a
    // reload", where the sandbox's browser passed. The likely cause, not
    // seen directly: the runner's Playwright puts the pinned clock back to
    // its start on a navigation, so the tap just stored reads as made in
    // the future, which disclaimerIsShort refuses. A reader's clock does
    // not go back; the live leg, unpinned, makes the reload.
    const faults = disclaimerWalkFaults(await walkDisclaimer(p, CLOCK === null), DISCLAIMER_ACK_LABEL);
    o.checks.push({ name: 'the disclaimer pop-up opens, holds the keyboard, closes by its button, and stays closed', ok: faults.length === 0, detail: faults.join('; ') || undefined });
  }
}

/** Work the disclaimer's pop-up on the page as loaded (a first visit) and
 *  say what happened at each step; src/domain/liveSite.ts reads it. The
 *  page functions are strings: tsx would add a helper to a named inner
 *  function that the page does not have. */
async function walkDisclaimer(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Playwright's types are not installed here
  p: any,
  reload: boolean,
): Promise<DisclaimerWalk> {
  const focusText = "(document.activeElement && document.activeElement !== document.body ? (document.activeElement.textContent || '').trim() : '')";
  const open = "document.querySelector('.disclaimer-modal') != null";
  const line = "document.querySelector('.disclaimer-short') != null";
  const overflow = 'document.body.style.overflow';
  const w: DisclaimerWalk = {
    opened: await p.evaluate(open),
    focusOnOpen: '',
    bodyOverflowOpen: '',
    openAfterEscape: false,
    tabPresses: 0,
    tabsInside: 0,
    closedByButton: false,
    lineAfterButton: false,
    focusAfterButton: '',
    bodyOverflowClosed: '',
    lineAfterReload: null,
    reopened: false,
  };
  if (!w.opened) return w;
  w.focusOnOpen = await p.evaluate(focusText);
  w.bodyOverflowOpen = await p.evaluate(overflow);
  await p.keyboard.press('Escape');
  w.openAfterEscape = await p.evaluate(open);
  // Twice round its stops, forward, then once back.
  const stops: number = await p.evaluate("document.querySelectorAll('.disclaimer-modal a[href], .disclaimer-modal button, .disclaimer-modal summary').length");
  for (const key of [...Array<string>(stops * 2).fill('Tab'), ...Array<string>(stops).fill('Shift+Tab')]) {
    await p.keyboard.press(key);
    w.tabPresses += 1;
    if (await p.evaluate("document.activeElement != null && document.activeElement.closest('.disclaimer-modal') != null")) w.tabsInside += 1;
  }
  await p.click('.disclaimer-button');
  w.closedByButton = !(await p.evaluate(open));
  w.lineAfterButton = await p.evaluate(line);
  w.focusAfterButton = await p.evaluate(focusText);
  w.bodyOverflowClosed = await p.evaluate(overflow);
  if (reload) {
    await p.reload({ waitUntil: 'load' });
    await p.waitForSelector('.disclaimer', { timeout: 30_000 });
    w.lineAfterReload = (await p.evaluate(line)) && !(await p.evaluate(open));
  }
  if (w.lineAfterReload !== false && (await p.evaluate(line))) {
    await p.click('.disclaimer-link');
    w.reopened = await p.evaluate(open);
  }
  return w;
}

// The relay's failure counts only when it is set and serves the origin
// being checked: a local build on another port is refused by design.
const relayServesOrigin = TAF_RELAY_SET && RELAY_ORIGINS.includes(new URL(BASE).origin);

console.log(`Checking ${BASE}${CLOCK ? ` with the clock at ${CLOCK.toISOString()} (${SITE.timeZone})` : ''}`);
// Which way Open-Meteo is answered, said before anything is spent. The
// cost is each load's two requests as Open-Meteo weighs them, for every
// page that shows weather loaded once (`routeShowsWeather`: Jumpers,
// Pilots, and the trial layout's pages; until 2026-12-06 every page of the
// app asked, 66 requests and about 350 calls a run), and a page failing
// its first load is loaded again. The static pages are not the app.
const WEATHER_PAGES = PAGES.filter((p) => !p.path.endsWith('.html') && routeShowsWeather(routeOf(hashOf(p.path)))).length;
const live = STUB_OPEN_METEO
  ? 'Open-Meteo is answered from the repo\u2019s test data: its own answer is not checked by this run.'
  : `Open-Meteo is asked live where the site asks it: on live data, about ${Math.round(WEATHER_PAGES * WIDTHS.length * openMeteoLoadCost())} of its calls for every page at every width; a fixture build asks nothing.`;
console.log(live);
let failed = 0;
// The verdict that stood for each load of a page that shows weather, for
// the run's one rule about Open-Meteo (openMeteoNeverAnswered).
const weatherVerdicts: LoadVerdict[] = [];
// LIVE_PAGES names the pages to check, by name, comma-separated: for trying
// a check on one page from the sandbox. The workflow never sets it, so it
// checks them all.
const ONLY = process.env.LIVE_PAGES?.split(',').map((n) => n.trim());
if (ONLY && !ONLY.every((n) => PAGES.some((p) => p.name === n))) {
  console.error(`LIVE_PAGES names a page there is not: ${process.env.LIVE_PAGES}`);
  process.exit(2);
}
for (const page of ONLY ? PAGES.filter((p) => ONLY.includes(p.name)) : PAGES) {
  for (const width of WIDTHS) {
    const verdicts: LoadVerdict[] = [];
    // A second load only when the first had a fault (pagePasses).
    for (let attempt = 0; attempt < 2 && !pagePasses(verdicts); attempt++) {
      verdicts.push(judgeLoad(await load(page, width), { relayServesOrigin }));
    }
    const pass = pagePasses(verdicts);
    if (!pass) failed++;
    if (!page.path.endsWith('.html') && routeShowsWeather(routeOf(hashOf(page.path)))) weatherVerdicts.push(verdicts[verdicts.length - 1]);
    console.log(`${pass ? 'ok  ' : 'FAIL'} ${page.name} at ${width} px${verdicts.length > 1 ? ` (${verdicts.length} loads)` : ''}`);
    verdicts.forEach((v, i) => {
      const tag = verdicts.length > 1 ? `load ${i + 1} ` : '';
      for (const f of v.faults) console.log(`       ${tag}fault: ${f}`);
      for (const n of v.notes) console.log(`       ${tag}note: ${n}`);
    });
  }
}
await openMeteoRefusalRead;
await browser.close();
if (openMeteoRefused > 0) console.log(`Open-Meteo refused ${openMeteoRefused} requests (429). Its answer: ${openMeteoRefusal || 'not read'}`);
console.log(
  STUB_OPEN_METEO
    ? `${openMeteoStubbed} Open-Meteo requests answered from test data, none sent.`
    : `${openMeteoSent} Open-Meteo requests sent, about ${Math.round(openMeteoSentCalls)} of its calls.`,
);
// One slow load is a note; Open-Meteo answering no page at all is not.
const neverAnswered = openMeteoNeverAnswered(weatherVerdicts);
if (neverAnswered) {
  console.log(`FAIL Open-Meteo timed out on every one of the ${weatherVerdicts.length} loads that show weather: down for everyone, or a request too slow to answer. No winds table was looked at.`);
}
console.log(failed ? `${failed} page and width combinations failed on both loads.` : neverAnswered ? 'Every page passed its own checks, and the run fails on Open-Meteo answering none.' : 'Every page passed at every width.');
process.exit(failed || neverAnswered ? 1 : 0);
