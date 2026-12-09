/**
 * What the daily live-site check (scripts/liveSite.ts,
 * .github/workflows/live-site.yml) counts as a fault on a page it loaded.
 * The browser work is the script's; this is the reading of what it saw, so
 * the line between a fault and a note can be tested without a browser.
 *
 * A fault is something a reader of the deployed site would meet: a script
 * error, a crash screen, a page wider than the phone, a file of the site's
 * own that will not load, or a card whose source the app itself marks as
 * failed or still loading after the check has waited. A note is something
 * that may be the network rather than the site: a console error, or another
 * host's request failing, which the app retries (on 2026-10-17 Open-Meteo's
 * first request failed on most loads from the sandbox and filled on the
 * retry; docs/open-questions.md, "Live-site smoke test").
 */
import { TAF_RELAY_FAILED } from './sourceProvenance';
import { connectSources } from '../config/tafRelay';

/** One source on the Data health card, as its list item showed it. */
export interface SourceRow {
  name: string;
  /** The item's state class: `source ok`, `source error` and so on. */
  state: 'ok' | 'stale' | 'error' | 'pending' | 'idle';
  /** The item's right-hand text: "2 min ago", "stale", "error: …". */
  meta: string;
  /** The provenance chip's text, when the row has one: "fallback KOMA ·
   *  KOFF fetch failed". */
  detail?: string;
  /** The row's `data-flags` (SourceProvenance.flags). */
  flags?: string[];
}

/** What one load of one page at one width showed. */
export interface LoadObservation {
  page: string;
  width: number;
  /** Uncaught script errors. */
  pageErrors: string[];
  /** The site's own requests answered 400 or above, or not answered. */
  ownFailures: string[];
  /** Other hosts' requests that failed: notes, since the app retries them. */
  otherFailures: string[];
  /** Console errors: notes, since a retried request logs one too. */
  consoleErrors: string[];
  scrollWidth: number;
  viewportWidth: number;
  /** The elements past the viewport's right edge, read only when the page
   *  is wider than it (scripts/liveSiteDom.ts); absent otherwise. */
  overflowing?: OverflowingBox[];
  /** The forecast hour stepper rows (`.fc-nav`, on the Winds aloft and
   *  drift cards), each as where its box ends and where its content ends,
   *  in CSS px from the page's left; absent on a page without one. */
  hourNavs?: HourNavBox[];
  /** The error boundary's screen was showing. */
  crashed: boolean;
  /** The Data health card's rows, or null on a page without the card. */
  sources: SourceRow[] | null;
  /** The page's own checks: the radar image drew, the summary loaded. */
  checks: { name: string; ok: boolean; detail?: string }[];
  /** Whether the page draws anything from the weather feeds
   *  (`routeShowsWeather`); absent for a page the app's routes do not
   *  cover (the static pages), of which the rule below asks nothing. */
  showsWeather?: boolean;
  /** The weather host of each request the page made to one (`weatherHostOf`),
   *  an entry a request, over the whole load, a reload included. */
  weatherRequests?: string[];
}

/** One element past the viewport's edge: its tag, id, and classes as a
 *  selector-like path, where its right edge is, how wide it is, and the
 *  index (in the same list) of its nearest ancestor that is also past the
 *  edge, or null. */
export interface OverflowingBox {
  path: string;
  right: number;
  width: number;
  parent: number | null;
}

/** The elements to name for a sideways scroll: the innermost ones past
 *  the edge (an ancestor is past it only because a descendant is), the
 *  farthest out first, at most `max`. Issue #208 gave a width and nothing
 *  to look at; this is what a repeat should give. */
export function overflowReport(boxes: OverflowingBox[], max = 5): string[] {
  const hasChildPast = new Set(boxes.map((b) => b.parent).filter((p): p is number => p != null));
  return boxes
    .map((b, i) => ({ b, i }))
    .filter(({ i }) => !hasChildPast.has(i))
    .sort((x, y) => y.b.right - x.b.right)
    .slice(0, max)
    .map(({ b }) => `${b.path} (right edge ${b.right} px, ${b.width} px wide)`);
}

/** One forecast hour stepper row: the right edge of its box and of the
 *  farthest-right thing in it (its +1 h button, normally). Issue #249
 *  (2026-10-31): the row's content ran past its box, then past the page,
 *  only in the last half hour before midnight Central, when the readout
 *  carries a weekday; the page-width rule saw it only once the page itself
 *  widened, and in the sandbox's narrower font it never did. */
export interface HourNavBox {
  box: number;
  content: number;
}

export interface LoadVerdict {
  faults: string[];
  notes: string[];
  /** A row read from Open-Meteo was in error on this load and passed as a
   *  timeout note (`isOpenMeteoTimeout`). Kept so the run can tell one slow
   *  load from Open-Meteo answering nobody (`openMeteoNeverAnswered`). */
  openMeteoTimedOut?: boolean;
}

export interface JudgeOptions {
  /** Whether the TAF relay is set (src/config/tafRelay.ts) and answers the
   *  page's origin. False for a local build on another port, whose requests
   *  the relay refuses by design. */
  relayServesOrigin?: boolean;
}

export function judgeLoad(o: LoadObservation, opts: JudgeOptions = {}): LoadVerdict {
  const faults: string[] = [];
  const notes: string[] = [];
  let timedOut = false;
  for (const e of o.pageErrors) faults.push(`script error: ${e}`);
  if (o.crashed) faults.push('the error screen is showing');
  for (const f of o.ownFailures) faults.push(`site file not served: ${f}`);
  // A pixel of rounding is not a sideways scroll.
  if (o.scrollWidth > o.viewportWidth + 1) {
    const past = overflowReport(o.overflowing ?? []);
    faults.push(
      `scrolls sideways: ${o.scrollWidth} px wide in a ${o.viewportWidth} px viewport` +
        (past.length ? `; past the edge: ${past.join('; ')}` : ''),
    );
  }
  // The stepper's content past its own box is a fault before it widens the
  // page: a button half outside its row is what a reader meets. A pixel of
  // rounding is not past.
  const navs = o.hourNavs ?? [];
  navs.forEach((n, i) => {
    // Numbered when the page has more than one (the Winds aloft and drift
    // cards each carry one), so two faults are not one line said twice.
    const which = navs.length > 1 ? ` ${i + 1} of ${navs.length}` : '';
    if (n.content > n.box + 1) faults.push(`forecast hour stepper${which} past its row: content to ${n.content} px in a row ending at ${n.box} px`);
  });
  for (const s of o.sources ?? []) {
    // The NBM row reads NOAA's bucket through the relay: the bucket failing
    // behind it (the relay's 502, which the app names as the bucket's) is
    // another host's, a note, as aviationweather.gov's is on the TAF row;
    // anything else on the row is the relay's or the site's, a fault.
    if (s.state === 'error' && s.name.startsWith('NBM') && /NBM bucket/.test(s.meta)) notes.push(`${s.name}: ${s.meta}`);
    // Open-Meteo refusing the address the check runs from (HTTP 429) is a
    // note too, since 2026-12-06 (the maintainer: "Note, run passes"). The
    // free limit is counted by address and a GitHub runner's is shared:
    // three of five runs were refused that evening while another runner's
    // job was answered, each one failing the check and commenting on the
    // issue, and none saying anything about the site or about a reader's
    // own address. Any other error on the row, a 500 or a parse failure,
    // is still a fault.
    else if (s.state === 'error' && isOpenMeteoRefusal(s.meta)) notes.push(`${s.name}: ${s.meta} (Open-Meteo refused this address; its limit, not the site)`);
    // And so is Open-Meteo not answering the check's address in time, since
    // 2026-12-09: 8 of the 15 runs that failed from 2026-11-07 to 12-06 were
    // the winds request timing out from the runner, the rest of each run
    // passing, none the site's (docs/live-checks-tally.md). The row's text
    // is the browser's "Failed to fetch", which names no host and is also
    // what a CORS refusal or a blocked request reads as, so the note rests
    // on what the load saw of Open-Meteo's requests (`isOpenMeteoTimeout`).
    else if (s.state === 'error' && isOpenMeteoTimeout(s, o.otherFailures)) {
      notes.push(`${s.name}: ${s.meta} (Open-Meteo timed out from this address; not the site)`);
      timedOut = true;
    }
    else if (s.state === 'error') faults.push(`${s.name}: ${s.meta}`);
    else if (s.state === 'pending') faults.push(`${s.name}: still loading when the check stopped waiting`);
    // A stale or idle source can be the station or the forecast office
    // being late, not the site; it is shown, not counted.
    else if (s.state !== 'ok') notes.push(`${s.name}: ${s.meta || s.state}`);
    // The TAF row stays "ok" while the card shows a farther station's TAF,
    // so a failed fetch shows on its chip, and the relay's own failure as a
    // flag beside it (TAF_RELAY_FAILED, set from the chain's record, not
    // read from the chip's words). The relay is the site's own: its failure
    // is a fault, so a broken relay opens an issue rather than waiting to be
    // noticed. aviationweather.gov failing behind it ("upstream failed") and
    // another station's failed fetch are other hosts', notes like a late
    // source. Only on the TAF row, and only when it is otherwise ok, so one
    // failure is not told twice.
    if (s.name.startsWith('TAF') && s.state === 'ok') {
      if (opts.relayServesOrigin && s.flags?.includes(TAF_RELAY_FAILED)) {
        faults.push(`${s.name}: ${s.detail ?? 'relay failed'} (the TAF relay)`);
      } else if (s.detail && /fetch failed|upstream failed/.test(s.detail)) {
        notes.push(`${s.name}: ${s.detail}`);
      }
    }
  }
  for (const c of o.checks) if (!c.ok) faults.push(`${c.name}${c.detail ? `: ${c.detail}` : ''}`);
  const asked = weatherRequestFault(o.showsWeather, o.weatherRequests ?? []);
  if (asked) faults.push(asked);
  for (const f of o.otherFailures) notes.push(`other host: ${f}`);
  for (const e of o.consoleErrors) notes.push(`console: ${e}`);
  return timedOut ? { faults, notes, openMeteoTimedOut: true } : { faults, notes };
}

/** A Data health row's error text that is Open-Meteo answering 429, as
 *  `fetchJson` words it ("error: HTTP 429 for api.open-meteo.com"). */
export const isOpenMeteoRefusal = (meta: string): boolean => /\bHTTP 429\b.*\bopen-meteo\.com\b/.test(meta);

/** The Data health rows read from Open-Meteo, by the names the card gives
 *  them (DataFreshness's labels; a test holds this list to the card). A
 *  failed request does not say which row it fed, so the timeout rule is
 *  asked of these rows only: the same "Failed to fetch" on the NWS row is
 *  another host's failure, whatever Open-Meteo did on that load. */
export const OPEN_METEO_ROWS: readonly string[] = ['Winds aloft', '10-day outlook'];

const OPEN_METEO_API_HOST = 'api.open-meteo.com';
/** One of the load's other-host failures (`"<why> <url>"`, as the script
 *  writes them) that is a request to Open-Meteo's API failing in the
 *  network; the first group is Chromium's reason. An HTTP status is not
 *  matched: the app words that on the row itself. */
const OPEN_METEO_NET_FAILURE = new RegExp(`^(net::\\S+) https://${OPEN_METEO_API_HOST.replace(/\./g, '\\.')}/`);

/**
 * Whether a Data health row in error is Open-Meteo timing out, on evidence
 * that it was Open-Meteo and that it was a timeout. Two forms:
 *
 * - the row's own text names both, the app's timeout ("Request timed out
 *   after 20 s (api.open-meteo.com)", `TimeoutError` in src/api/http.ts);
 * - the row reads "Failed to fetch", the browser's word for a request that
 *   got no answer, and the load's failed requests show Open-Meteo's timing
 *   out (`net::ERR_TIMED_OUT`) and none of its requests failing any other
 *   way. A request refused for CORS or reset fails as another reason, and
 *   then the row stays a fault: with both on one load, nothing says which
 *   attempt the row's error came from.
 *
 * Any other text on the row (an HTTP 500, a parse failure) is not a
 * timeout, whatever else timed out on the load.
 */
export function isOpenMeteoTimeout(row: Pick<SourceRow, 'name' | 'meta'>, otherFailures: readonly string[]): boolean {
  if (!OPEN_METEO_ROWS.includes(row.name)) return false;
  if (/\btimed out\b.*\bapi\.open-meteo\.com\b/.test(row.meta)) return true;
  if (!/\bFailed to fetch\b/.test(row.meta)) return false;
  const reasons = otherFailures.flatMap((f) => OPEN_METEO_NET_FAILURE.exec(f)?.[1] ?? []);
  return reasons.length > 0 && reasons.every((r) => r === 'net::ERR_TIMED_OUT');
}

/** The hosts the dashboard reads weather from: the APIs its fetchers call
 *  (the build's connect-src list, so a host added there is watched here)
 *  and the radar loop's image host, which is an `<img>` and in no fetcher. */
export const WEATHER_HOSTS: readonly string[] = [...connectSources().map((origin) => new URL(origin).host), 'radar.weather.gov'];

/** The weather host a request's address is on, or null for any other
 *  address (the site's own files, the map tiles, the page count). */
export function weatherHostOf(url: string, hosts: readonly string[] = WEATHER_HOSTS): string | null {
  let host: string;
  try {
    host = new URL(url).host;
  } catch {
    return null;
  }
  return hosts.includes(host) ? host : null;
}

/**
 * The fault for a page that shows no weather and asked a weather host all
 * the same, naming each host and how often; null when it asked none, or
 * when the page shows weather or is not one of the app's.
 *
 * Why it is a fault: such a page fetching "to have it ready" spends a
 * reader's Open-Meteo calls (10.6 a visit) on figures the page never draws,
 * the cost the maintainer had removed on 2026-12-06 (`routeShowsWeather`,
 * src/config/views.ts). Nothing on the page shows the request, so only a
 * count of them can see it come back.
 */
export function weatherRequestFault(showsWeather: boolean | undefined, requests: readonly string[]): string | null {
  if (showsWeather !== false || requests.length === 0) return null;
  const counts = new Map<string, number>();
  for (const h of requests) counts.set(h, (counts.get(h) ?? 0) + 1);
  const said = [...counts].map(([h, n]) => `${h} (${n} ${n === 1 ? 'request' : 'requests'})`);
  return `a page that shows no weather asked a weather host: ${said.join(', ')}`;
}

/** A page at a width passes when any of its loads had no fault: the check
 *  loads a failing page once more before counting it, so one dropped
 *  request does not open an issue, and a fault on both loads does. */
export const pagePasses = (verdicts: readonly LoadVerdict[]): boolean => verdicts.some((v) => v.faults.length === 0);

/**
 * What the check saw when it worked the disclaimer's pop-up on a first
 * visit: opened, tried to leave it by the keyboard, tapped its button,
 * loaded the page again, and asked for the note in full. The pop-up's
 * behaviour is effects and focus, which a Node render cannot show; until
 * 2026-12-07 it had been run in a browser by hand once and nothing held it.
 */
export interface DisclaimerWalk {
  /** The dialog was on the page when it loaded. */
  opened: boolean;
  /** Text of the focused element once it opened. */
  focusOnOpen: string;
  /** `document.body.style.overflow` while it was open. */
  bodyOverflowOpen: string;
  /** Still a dialog after Escape. */
  openAfterEscape: boolean;
  /** How many presses of Tab were made, and how many left focus inside. */
  tabPresses: number;
  tabsInside: number;
  /** After the button's tap: the dialog gone, the short line drawn. */
  closedByButton: boolean;
  lineAfterButton: boolean;
  /** Text of the focused element after the tap. */
  focusAfterButton: string;
  bodyOverflowClosed: string;
  /** After a reload: the short line, no dialog. Null when no reload was
   *  made (the leg with a pinned clock, which a navigation sets back). */
  lineAfterReload: boolean | null;
  /** After "Read in full": the dialog again. */
  reopened: boolean;
}

/** The faults in a walk of the pop-up, each as a reader would meet it;
 *  empty when it behaved. `ackLabel` is the button's words
 *  (DISCLAIMER_ACK_LABEL), passed in so this module needs no component. */
export function disclaimerWalkFaults(w: DisclaimerWalk, ackLabel: string): string[] {
  const faults: string[] = [];
  if (!w.opened) return ['no pop-up on a first visit'];
  if (w.focusOnOpen !== ackLabel) faults.push(`the keyboard is not on the button when it opens (on "${w.focusOnOpen || 'nothing'}")`);
  if (w.bodyOverflowOpen !== 'hidden') faults.push('the page behind scrolls while it is open');
  if (!w.openAfterEscape) faults.push('Escape closed it');
  if (w.tabPresses === 0 || w.tabsInside !== w.tabPresses) faults.push(`Tab left it (${w.tabsInside} of ${w.tabPresses} presses stayed inside)`);
  if (!w.closedByButton) faults.push('the button did not close it');
  if (!w.lineAfterButton) faults.push('no short line after the button');
  if (w.closedByButton && w.focusAfterButton !== 'Read in full') faults.push(`the keyboard is not on "Read in full" after the button (on "${w.focusAfterButton || 'nothing'}")`);
  if (w.closedByButton && w.bodyOverflowClosed === 'hidden') faults.push('the page still does not scroll after the button');
  if (w.lineAfterReload === false) faults.push('the tap did not hold over a reload');
  if (!w.reopened) faults.push('"Read in full" did not open it again');
  return faults;
}

/**
 * Whether the run saw Open-Meteo answer none of the pages that show
 * weather: every such load passed only by the timeout note. One slow load
 * is the runner's address and a note (8 of a month's 15 failed runs,
 * docs/live-checks-tally.md); every load timing out is either Open-Meteo
 * down for everyone or a request of ours too slow to answer, and a green
 * run would hide both (the maintainer, 2026-12-10, asked what the note
 * costs and took this middle course). False when the run loaded no page
 * that shows weather. A refusal (the 429) is not a timeout and never
 * counts here: that one is the address's allowance, and stays a note.
 */
export function openMeteoNeverAnswered(weatherLoads: readonly Pick<LoadVerdict, 'openMeteoTimedOut'>[]): boolean {
  return weatherLoads.length > 0 && weatherLoads.every((v) => v.openMeteoTimedOut === true);
}
