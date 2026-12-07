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
  for (const f of o.otherFailures) notes.push(`other host: ${f}`);
  for (const e of o.consoleErrors) notes.push(`console: ${e}`);
  return { faults, notes };
}

/** A Data health row's error text that is Open-Meteo answering 429, as
 *  `fetchJson` words it ("error: HTTP 429 for api.open-meteo.com"). */
export const isOpenMeteoRefusal = (meta: string): boolean => /\bHTTP 429\b.*\bopen-meteo\.com\b/.test(meta);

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
